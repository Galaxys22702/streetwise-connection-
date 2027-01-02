import assert from "node:assert/strict";
import test from "node:test";
import { createIdempotencyStore, createRetryController, createJarvis, createAuditLog, createMemory, createPolicy, createToolRegistry, createOperationRouter } from "../jarvis/src/index.js";

test("Guardian keeps replay protection at capacity, including in-flight entries", () => {
  const store = createIdempotencyStore({ maxEntries: 1 });
  const request = { operationId: "op", actorId: "operator", capability: "tech.check", environment: "test", input: {} };
  assert.equal(store.reserve("a", request).accepted, true);
  assert.equal(store.reserve("b", request).reason, "idempotency_unavailable");
  assert.equal(store.inspect("a").state, "running");
  assert.equal(store.reserve("a", request).reason, "idempotency_replay");
  store.complete("a");
  assert.equal(store.reserve("b", request).reason, "idempotency_unavailable");
  assert.equal(store.inspect("a").state, "succeeded");
});

test("Guardian blocks a new operation at capacity without calling its tool", async () => {
  let calls = 0;
  const registry = createToolRegistry();
  registry.register({ id: "tech.check", riskTier: 0, execute: async () => ++calls });
  const jarvis = createJarvis({
    registry, audit: createAuditLog(), memory: createMemory(),
    policy: createPolicy({ permissions: { operator: ["tech.check"] } }),
    operationRouter: createOperationRouter({ routes: { "tech.check": "TECH" } }),
    idempotencyStore: createIdempotencyStore({ maxEntries: 1 })
  });
  const req = key => ({ actorId: "operator", capability: "tech.check", metadata: { idempotencyKey: key, environment: "test" } });
  assert.equal((await jarvis.run(req("a"))).ok, true);
  assert.equal((await jarvis.run(req("b"))).error, "idempotency_unavailable");
  assert.equal((await jarvis.run(req("a"))).error, "idempotency_replay");
  assert.equal(calls, 1);
});

test("Guardian retry controller fails closed on unknown risk, environment and quota", () => {
  const retry = createRetryController({ retryableCodes: ["tool_execution_failed", "402", "429", "quota_exhausted", "rate_limited", "insufficient_balance"] });
  const valid = { attempt: 1, errorCode: "tool_execution_failed", riskTier: 0, environment: "test" };
  assert.equal(retry.shouldRetry(valid), true);
  for (const riskTier of [undefined, null, -1, 4, "0", NaN]) assert.equal(retry.shouldRetry({ ...valid, riskTier }), false);
  for (const environment of [undefined, "unknown", null]) assert.equal(retry.shouldRetry({ ...valid, environment }), false);
  for (const errorCode of ["402", "429", "quota_exhausted", "rate_limited", "insufficient_balance"]) assert.equal(retry.shouldRetry({ ...valid, errorCode, explicitRetry: true }), false);
});
