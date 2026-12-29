import test from "node:test";
import assert from "node:assert/strict";
import { requestJarvisReply, resolveJarvisProvider } from "../src/services/jarvisProvider.js";
import { chatWithJarvis, jarvisStatus } from "../src/services/jarvisChat.js";

const env = { JARVIS_AI_API_KEY: "test-only-provider-fixture", JARVIS_AI_BASE_URL: "https://custom.example/v1", JARVIS_AI_MODEL: "custom-model" };
const messages = [{ role: "user", content: "Reply with READY." }];

test("custom provider config enables chat and client cannot select route or model", async () => {
  assert.equal(jarvisStatus(env).aiConfigured, true);
  let calls = 0;
  const result = await chatWithJarvis({ messages, model: "other", provider: {} }, {
    env, fetchImpl: async (url, options) => {
      calls += 1;
      assert.equal(url.href, "https://custom.example/v1/chat/completions");
      assert.equal(options.redirect, "error");
      const body = JSON.parse(options.body);
      assert.equal(body.model, "custom-model");
      assert.equal(body.max_completion_tokens, 1000);
      assert.deepEqual(body.messages.at(-1), messages[0]);
      return Response.json({ choices: [{ message: { content: "READY" } }] });
    }
  });
  assert.equal(calls, 1);
  assert.deepEqual(result, { ok: true, reply: "READY", source: "ai" });
});

test("unconfigured provider returns null and chat reports not configured", async () => {
  for (const partial of [{}, { JARVIS_AI_API_KEY: "x" }, { JARVIS_AI_BASE_URL: "https://custom.example/v1", JARVIS_AI_MODEL: "m" }]) {
    assert.equal(resolveJarvisProvider(partial), null);
    assert.equal(jarvisStatus(partial).aiConfigured, false);
  }
  await assert.rejects(requestJarvisReply(messages, { env: {}, fetchImpl: () => assert.fail("must not call") }),
    { message: "jarvis_ai_not_configured" });
});

test("base URL may already include chat completions; unsafe URLs are rejected", () => {
  assert.equal(resolveJarvisProvider({ ...env, JARVIS_AI_BASE_URL: "https://custom.example/v1/chat/completions/" }).endpoint.href,
    "https://custom.example/v1/chat/completions");
  for (const url of ["http://custom.example/v1", "https://name:pass@custom.example/v1", "https://custom.example/v1#x"]) {
    assert.throws(() => resolveJarvisProvider({ ...env, JARVIS_AI_BASE_URL: url }), { message: "jarvis_invalid_provider_url" });
  }
});

test("quota, authentication and billing refusals are specific, redacted, and never retry", async () => {
  for (const [status, code] of [[429, "jarvis_provider_rate_limited"], [401, "jarvis_provider_auth_failed"],
    [403, "jarvis_provider_auth_failed"], [402, "jarvis_provider_billing_required"], [503, "jarvis_provider_unavailable"]]) {
    let calls = 0;
    await assert.rejects(requestJarvisReply(messages, { env, fetchImpl: async () => {
      calls += 1;
      return new Response("private-provider-detail", { status, headers: { "retry-after": "17" } });
    } }), error => {
      assert.equal(error.message, code);
      assert.equal(error.statusCode, status === 429 ? 429 : 502);
      assert.equal(error.retryAfterSeconds, status === 429 ? 17 : undefined);
      assert.doesNotMatch(JSON.stringify(error), /private-provider-detail|test-only-provider-fixture/);
      return true;
    });
    assert.equal(calls, 1);
  }
});

test("empty, partial and oversized provider replies never count as a completed answer", async () => {
  for (const content of [undefined, "", " ", [], "x".repeat(16001)]) {
    await assert.rejects(requestJarvisReply(messages, { env,
      fetchImpl: async () => Response.json({ choices: [{ message: { content } }] }) }), { message: "jarvis_provider_unavailable" });
  }
});
