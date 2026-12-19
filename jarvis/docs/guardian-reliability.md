# Guardian reliability boundaries

The in-memory idempotency store refuses new keys at its configured capacity rather than evicting replay protection. This is deliberate fail-closed backpressure: operators must monitor capacity and plan durable retention before scaling. A process restart still loses all in-memory history; this is not distributed or persistent idempotency. Do not share real mutating tasks across multiple hosts until a shared durable claim store and restart/failure tests exist.

Retry eligibility rejects invalid risk/environment metadata and explicit quota/rate-limit error codes even when included in custom retryable codes. This is a controller-level guarantee only; upstream adapters must preserve structured quota errors for the controller to distinguish them from generic failures. No live inference retries are added.

Verification: run the repository test suite, including test/jarvis-guardian-reliability.test.js. Keep the previous commit available as rollback. Do not deploy or enable additional workers merely because unit tests pass.
