import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { handleAppointments, bookingRange } from "../src/services/appointments.js";
import { resetRateLimitsForTests } from "../src/services/requestRateLimit.js";
import { isCustomerServicePath } from "../src/config/launchMode.js";

const now = new Date("2026-12-31T05:00:00Z");
const env = { SUPPORT_QUEUE_KEY: randomUUID(), SUPPORT_BOOKING_ENABLED: "true" };
const valid = { id: randomUUID(), email: "test@example.org", service: "setup", day: "2027-01-04", slot: "13:00", consent: true };
const ok = { query: async () => ({ rows: [{ id: valid.id }] }) };
async function call({ method = "POST", owner = false, auth = false, body = valid, db = ok, config = env } = {}) {
  const headers = { "content-type": "application/json" };
  if (auth) headers.authorization = "Bearer " + env.SUPPORT_QUEUE_KEY;
  const req = { method, headers };
  const res = { setHeader() {}, end(data) { this.result = [this.statusCode, JSON.parse(data)]; } };
  const url = new URL("https://example.org/api/appointments" + (owner ? "/queue" : ""));
  await handleAppointments({ req, res, url, db, now, env: config, readJsonBody: async () => body });
  return res.result;
}
test.beforeEach(resetRateLimitsForTests);

test("booking needs explicit opt-in, storage and an owner key", async () => {
  for (const options of [{ config: {} }, { db: null }, { config: { ...env, SUPPORT_QUEUE_KEY: "short" } }]) {
    assert.deepEqual(await call({ ...options, method: "GET" }), [200, { enabled: false }]);
    assert.equal((await call(options))[0], 503);
  }
  assert.deepEqual(bookingRange(now), { min: "2026-12-31", max: "2027-01-29" });
  const publicData = (await call({ method: "GET" }))[1];
  assert.deepEqual(Object.keys(publicData).sort(), ["enabled", "max", "min", "slots"]);
});
test("invalid dates, consent, sensitive extras and invalid fields never reach storage", async () => {
  for (const bad of [{ consent: false }, { day: "2026-12-30" }, { day: "2027-01-32" }, { slot: "03:00" },
    { service: "port" }, { email: "wrong" }, { notes: "extra" }, { id: "bad" }]) {
    resetRateLimitsForTests();
    assert.equal((await call({ body: { ...valid, ...bad } }))[0], 400);
  }
});
test("retry returns only a receipt and conflicts cannot overwrite another request", async () => {
  assert.deepEqual(await call(), [201, { received: true, id: valid.id }]);
  const db = { query: async sql => ({ rows: sql.includes("INSERT") ? [] : [{}] }) };
  assert.deepEqual(await call({ db }), [200, { received: true, id: valid.id }]);
  assert.equal((await call({ db: { query: async () => ({ rows: [] }) } }))[0], 409);
});
test("owner authentication, status transitions, slot conflict and stale updates", async () => {
  const update = { owner: true, method: "PATCH", auth: true, body: { id: valid.id, from: "requested", to: "confirmed" } };
  for (const method of ["GET", "PATCH"]) assert.equal((await call({ owner: true, method }))[0], 401);
  assert.equal((await call({ method: "PATCH" }))[0], 405);
  assert.equal((await call({ ...update, body: { ...update.body, to: "completed" } }))[0], 400);
  assert.equal((await call(update))[0], 200);
  assert.equal((await call({ ...update, db: { query: async () => ({ rows: [] }) } }))[0], 409);
  const db = { query: async () => { throw Object.assign(new Error("private"), { code: "23505" }); } };
  assert.deepEqual(await call({ ...update, db }), [409, { error: "slot_reserved" }]);
  assert.deepEqual(await call({ db }), [503, { error: "booking_unavailable" }]);
});
test("rate limits bound submissions", async () => {
  for (let n = 0; n < 5; n++) assert.equal((await call())[0], 201);
  assert.equal((await call())[0], 429);
});
test("Node and Vercel include both routes, cellular gates remain separate", () => {
  for (const path of ["src/server.js", "api/[...path].js"]) {
    const code = readFileSync(new URL("../" + path, import.meta.url), "utf8");
    assert.match(code, /url.pathname === "\/api\/appointments\/queue"/);
    assert.match(code, /return handleAppointments\(/);
  }
  assert.ok(isCustomerServicePath("/api/payments/checkout"));
  assert.ok(isCustomerServicePath("/api/esims/order"));
});
