import test from "node:test";
import assert from "node:assert/strict";
import { createAbuseipdbPreviewTool, abuseipdbPreviewCapability, createToolRegistry, createPolicy } from "../jarvis/src/index.js";

const tool = createAbuseipdbPreviewTool();
const input = { ip: "8.8.8.8" };
const context = { environment: "test", operation: { capability: abuseipdbPreviewCapability, dryRun: true } };

test("preview is offline and never claims public address verified", async () => {
  assert.deepEqual(await tool.execute(input, context), {
    status: "preview_only", ip: "8.8.8.8", networkRequest: false,
    publicAddressVerified: false, liveLookupEnabled: false
  });
});
test("requires explicit dry run and correct operation", async () => {
  for (const ctx of [undefined, {}, { ...context, operation: { ...context.operation, dryRun: false } }, { ...context, operation: { ...context.operation, capability: "other" } }, { ...context, environment: "production" }]) {
    await assert.rejects(tool.execute(input, ctx), /preview_blocked/);
  }
});
test("rejects unexpected arguments and malformed addresses", async () => {
  for (const bad of [{ ip: "bad" }, { ip: "fe80::1%eth0" }, { ip: "8.8.8.8", execute: true }, null]) {
    assert.equal(tool.validateInput(bad), false);
    await assert.rejects(tool.execute(bad, context));
  }
});
test("Guardian denies ungranted actor and production, allows exact preview permission", async () => {
  const registry = createToolRegistry();
  registry.register(tool);
  const policy = createPolicy({ permissions: { owner: [abuseipdbPreviewCapability] } });
  for (const [actorId, environment, expected] of [["other", "test", false], ["owner", "production", false], ["owner", "test", true]]) {
    const decision = await policy.evaluate({ request: { actorId }, tool: registry.get(abuseipdbPreviewCapability), environment });
    assert.equal(decision.allowed, expected);
  }
});
