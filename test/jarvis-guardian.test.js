import assert from "node:assert/strict";
import test from "node:test";
import { createAuditLog, createJarvis, createMemory, createPolicy, createToolRegistry } from "../jarvis/src/index.js";

test("Guardian blocks mutating dry runs before approval or execution", async () => {
  let approvals = 0;
  let executions = 0;
  const registry = createToolRegistry();
  registry.register({ id: "ops.change", riskTier: 1, execute: async () => { executions++; return "changed"; } });
  const jarvis = createJarvis({
    registry, audit: createAuditLog(), memory: createMemory(),
    policy: createPolicy({ permissions: { operator: ["ops.change"] }, approvalVerifier: async () => { approvals++; return true; } })
  });
  const request = { actorId: "operator", capability: "ops.change" };
  const dry = await jarvis.run({ ...request, metadata: { dryRun: true } });
  assert.equal(dry.ok, false);
  assert.equal(dry.error, "dry_run_mutation_blocked");
  assert.equal(approvals, 0);
  assert.equal(executions, 0);
  const normal = await jarvis.run(request);
  assert.equal(normal.ok, true);
  assert.equal(approvals, 1);
  assert.equal(executions, 1);
});

test("Guardian accepts authorized read-only dry runs", async () => {
  const policy = createPolicy({ permissions: { operator: ["tech.status"] } });
  const result = await policy.evaluate({ request: { actorId: "operator", metadata: { dryRun: true } }, tool: { id: "tech.status", riskTier: 0 } });
  assert.equal(result.allowed, true);
});

test("Guardian rejects malformed and inherited grants and invalid risk tiers", async () => {
  const tool = { id: "ops.change", riskTier: 0 };
  for (const permissions of [{ operator: "ops.change.extra" }, Object.create({ operator: ["ops.change"] })]) {
    const result = await createPolicy({ permissions }).evaluate({ request: { actorId: "operator" }, tool });
    assert.equal(result.allowed, false);
    assert.equal(result.reason, "capability_not_authorized");
  }
  const policy = createPolicy({ permissions: { operator: ["ops.change"] } });
  for (const riskTier of [undefined, -1, 4, "0", NaN]) {
    const result = await policy.evaluate({ request: { actorId: "operator" }, tool: { ...tool, riskTier } });
    assert.equal(result.allowed, false);
    assert.equal(result.reason, "invalid_risk_tier");
  }
});
