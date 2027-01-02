# Streetwise and JARVIS blocker audit — November 6, 2026

This audit covers the Streetwise application, HP local runner, production HTTP behavior, dependency security, and delivery checks. It does not certify every feature or a completed production AI conversation.

## Observed production state

| Boundary | Evidence | Conclusion |
| --- | --- | --- |
| Main source | `a015dd5ebe3e005880939bee84bbf9a0479e8e7c` | Includes PR #138, but not the SQLite recovery branch. |
| Streetwise production | Landing page and public status return 200; production smoke passes privacy, health, consent validation and gated service routes | Public waitlist works. No valid signup or payment was created. |
| Streetwise private chat | `/api/jarvis/status` returns 503 `jarvis_disabled` without authentication | This private API is disabled. |
| Vercel auxiliary projects | Main statuses fail for `streetwise-connection--api` and `streetwise-connection-l4jt`; deployment reads return 403 | Their configuration and failure causes remain inaccessible. They were not changed or declared fixed. |

## Repairs in this candidate

1. **Free HP startup.** The Windows launcher uses OpenRouter's free router instead of requiring a paid OpenAI account. `npm run jarvis:local` starts this personal runner without PostgreSQL. The hosted startup retains its real database requirement and points users to the personal command when that requirement is missing.
2. **One provider request implementation.** Private Streetwise chat and the HP runner share OpenRouter ID normalization, a zero prompt/completion price ceiling, a 30-second deadline and redirect rejection. OpenRouter paid models are refused before inference. Specific authentication, account restriction and quota errors replace ambiguous failures. No automatic paid fallback or retry loop is added. Explicit custom HTTPS providers remain available for the private Streetwise API; OpenRouter-specific keys are not forwarded to them.
3. **Hosted process availability.** A raw `GET //[` request previously terminated the Node process with `ERR_INVALID_URL`. Node and Vercel now return HTTP 400. The regression sends a real malformed HTTP request, then verifies the same Node process still serves health successfully.

## Verification and limits

- Baseline: 241 tests passed. Production dependency audit reported zero vulnerabilities.
- Candidate: 254 tests passed in both `npm test` and `npm run verify`; the latter also passed Vercel configuration, safe launch mode and repository-integrity checks.
- The personal local launch command was started without `DATABASE_URL` or an AI key; `/health` returned 200 with offline mode ready.
- Provider tests use substitutes and spend no API credit. They verify zero-price request construction, paid-route refusal, no fallback on 401/402/403/429/503, redaction, and completion-text validation.
- The hosted database expects PostgreSQL, not SQLite. Production database settings and schemas were not changed. Local PostgreSQL processes could not be started under a separate OS identity in this environment. The existing Build targets CI job owns its isolated PostgreSQL 16/container startup check; inspect that run for candidate evidence.
- Windows launcher behavior, physical HP access, live provider authentication, delivery of a complete assistant reply still require their real runtime boundaries.
