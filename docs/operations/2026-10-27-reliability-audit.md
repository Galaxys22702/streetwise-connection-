# Streetwise Connection repair audit — October 27, 2026

## Verified production state

- Main inspected: `a8e53c788f30a123c20fbe79b040186e15d2b079`.
- The storefront at https://streetwise-connection.vercel.app returned HTTP 200. The production smoke script passed public status, health, privacy, consent validation and the blocked cellular/payment routes. The live waitlist was open. No signup was created.
- GitHub statuses show failures for `streetwise-connection--api` and `streetwise-connection-l4jt`, including fresh failures on PR #128. The connected Vercel account lists only `streetwise-connection`; the failing projects/deployments return 404 through this connection. Their current configuration and failure causes cannot be established through this connection. Do not report them repaired or deleted. Inspect them with authorized access to those projects before changing anything.
- The live GitHub Main ruleset has an empty required-status-check list. This differs from `.github/main-ruleset.json`; no live protections were weakened by this repair.

## Changes

- Docker health checks honor PORT instead of always probing 8080.
- Waitlist controls start disabled until status is known. Requests have a ten-second timeout, ambiguous submission timeouts are explained, and failed status refreshes disable the entire form.
- Refresh the homepage with “Real help. Right here.”, ink-and-gold styling, existing Las Vegas support services first, direct booking contact, and planned cellular service clearly separated.

## Validation and remaining limits

Node 24 repository verification passed during this audit.
