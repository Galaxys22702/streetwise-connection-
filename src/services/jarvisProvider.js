const problem = (message, statusCode = 503) => Object.assign(new Error(message), { statusCode });

export function resolveJarvisProvider(env = process.env) {
  const key = String(env.JARVIS_AI_API_KEY || env.JARVIS_AI_KEY || "").trim();
  const base = String(env.JARVIS_AI_BASE_URL || env.JARVIS_AI_URL || "").trim();
  const model = String(env.JARVIS_AI_MODEL || "").trim();
  if (!key || !base || !model) return null;
  let endpoint;
  try {
    endpoint = new URL(base);
    if (endpoint.protocol !== "https:" || endpoint.username || endpoint.password || endpoint.hash || endpoint.search) throw new Error();
    const path = endpoint.pathname.replace(/\/+$/, "");
    endpoint.pathname = path.endsWith("/chat/completions") ? path : `${path}/chat/completions`;
  } catch {
    throw problem("jarvis_invalid_provider_url");
  }
  return { key, endpoint, model };
}

export async function requestJarvisReply(messages, { env = process.env, fetchImpl = fetch, instructions = "You are Jarvis, a helpful assistant." } = {}) {
  const provider = resolveJarvisProvider(env);
  if (!provider) throw problem("jarvis_ai_not_configured");
  let response;
  try {
    response = await fetchImpl(provider.endpoint, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(30000),
      headers: { "content-type": "application/json", authorization: `Bearer ${provider.key}` },
      body: JSON.stringify({
        model: provider.model,
        messages: [{ role: "system", content: instructions }, ...messages],
        max_completion_tokens: 1000
      })
    });
  } catch {
    throw problem("jarvis_provider_unavailable", 502);
  }
  // Never expose upstream response bodies: they can contain credentials or chat text.
  if (!response.ok) {
    try { await response.body?.cancel(); } catch { /* Discard private error content. */ }
    if (response.status === 429) {
      const retry = Number(response.headers.get("retry-after"));
      const error = problem("jarvis_provider_rate_limited", 429);
      if (Number.isInteger(retry) && retry > 0 && retry <= 3600) error.retryAfterSeconds = retry;
      throw error;
    }
    if ([401, 403].includes(response.status)) throw problem("jarvis_provider_auth_failed", 502);
    if (response.status === 402) throw problem("jarvis_provider_billing_required", 502);
    throw problem("jarvis_provider_unavailable", 502);
  }
  try {
    const data = await response.json();
    const reply = data?.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim() || reply.length > 16000) throw new Error();
    return reply.trim();
  } catch {
    throw problem("jarvis_provider_unavailable", 502);
  }
}
