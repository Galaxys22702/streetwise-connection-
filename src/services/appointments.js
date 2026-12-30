import { timingSafeEqual } from "node:crypto";
import { sendJson } from "../http/response.js";
import { enforceRateLimit } from "./requestRateLimit.js";

const services = ["setup", "transfer", "security", "esim"];
const slots = ["10:00", "13:00", "16:00"];
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const transitions = new Map([
  ["requested", ["confirmed", "cancelled"]],
  ["confirmed", ["completed", "cancelled"]]
]);

export function bookingRange(now) {
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(now);
  const day = n => new Date(Date.parse(today) + n * 86400000).toISOString().slice(0, 10);
  return { min: day(1), max: day(30) };
}

function validRequest(body, range) {
  const { day, service, slot, email, consent } = body;
  return Object.keys(body).length === 6 && consent === true &&
    services.includes(service) && slots.includes(slot) &&
    typeof email === "string" && email.length <= 254 &&
    /^[^@\s<>]+@[^@\s<>.]+(?:\.[^@\s<>.]+)+$/.test(email) &&
    typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    day >= range.min && day <= range.max && Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day;
}

function authorized(req, key) {
  const expected = Buffer.from("Bearer " + key);
  const supplied = Buffer.from(String(req.headers.authorization || ""));
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}

export async function handleAppointments({ req, res, url, readJsonBody, db, env = process.env, now = new Date() }) {
  const owner = url.pathname === "/api/appointments/queue";
  const key = env.SUPPORT_QUEUE_KEY || "";
  const configured = Boolean(db && /^[!-~]{32,256}$/.test(key));
  const enabled = configured && env.SUPPORT_BOOKING_ENABLED === "true";
  const reply = (code, data) => sendJson(res, code, data);
  const fail = (code, error) => reply(code, { error });
  const range = bookingRange(now);
  try {
    if (owner) {
      enforceRateLimit(req, { scope: "support_queue", maxAttempts: 120 });
      if (!configured || !authorized(req, key)) return fail(401, "unauthorized");
    }
    const write = owner ? "PATCH" : "POST";
    if (req.method !== "GET" && req.method !== write) {
      res.setHeader("allow", "GET, " + write);
      return fail(405, "method_not_allowed");
    }
    if (!owner && req.method === "GET") {
      if (!enabled) return reply(200, { enabled: false });
      await db.query("SELECT id FROM streetwise_support.appointments LIMIT 0");
      return reply(200, { enabled: true, ...range, slots });
    }
    if (owner && req.method === "GET") {
      const offset = url.searchParams.get("offset") || "0";
      if (!/^\d{1,7}$/.test(offset)) return fail(400, "invalid_page");
      const result = await db.query(`
        SELECT id, service, email, CAST(day AS TEXT) AS day, slot, status
        FROM streetwise_support.appointments
        ORDER BY CASE WHEN status IN ('requested','confirmed') THEN 0 ELSE 1 END,
                 day, slot, id LIMIT 26 OFFSET $1`, [Number(offset)]);
      return reply(200, { jobs: result.rows.slice(0, 25), more: result.rows.length > 25 });
    }
    if (!owner && !enabled) return fail(503, "booking_closed");
    if (!owner) enforceRateLimit(req, { scope: "support_request", maxAttempts: 5 });
    if (req.headers["content-type"]?.split(";")[0].trim() !== "application/json") {
      return fail(415, "json_required");
    }
    const body = await readJsonBody(req);
    if (typeof body?.id !== "string" || !uuid.test(body.id)) return fail(400, "invalid_request");
    if (owner) {
      if (!transitions.get(body.from)?.includes(body.to)) return fail(400, "invalid_change");
      const result = await db.query(`
        UPDATE streetwise_support.appointments SET status=$1, updated_at=CURRENT_TIMESTAMP
        WHERE id=$2 AND status=$3 RETURNING id`, [body.to, body.id, body.from]);
      return result.rows.length ? reply(200, { updated: true }) : fail(409, "stale_job");
    }
    if (!validRequest(body, range)) return fail(400, "invalid_request");
    // A retried submission must match the original details, even after staff action.
    const params = [body.id, body.service, body.email, body.day, body.slot];
    const created = await db.query(`
      INSERT INTO streetwise_support.appointments (id,service,email,day,slot)
      VALUES ($1,$2,$3,$4,$5) ON CONFLICT (id) DO NOTHING RETURNING id`, params);
    if (!created.rows.length) {
      const same = await db.query(`
        SELECT id FROM streetwise_support.appointments
        WHERE id=$1 AND service=$2 AND email=$3 AND day=$4 AND slot=$5`, params);
      if (!same.rows.length) return fail(409, "request_changed");
    }
    return reply(created.rows.length ? 201 : 200, { received: true, id: body.id });
  } catch (error) {
    if (error.statusCode === 429) {
      res.setHeader("retry-after", String(error.retryAfterSeconds));
      return fail(429, "too_many_attempts");
    }
    if (error.statusCode === 400 || error.statusCode === 413) return fail(error.statusCode, "invalid_request");
    if (owner && error.code === "23505") return fail(409, "slot_reserved");
    return fail(503, "booking_unavailable");
  }
}
