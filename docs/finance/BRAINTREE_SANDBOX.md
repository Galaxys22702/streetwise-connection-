# Braintree sandbox integration

Status: foundation only; no Braintree SDK, routes, or transactions are enabled yet.

## Safety boundary

- Keep `PAYMENT_PROVIDER=mock` while the integration is being developed.
- Braintree environment is fixed to `sandbox` for this phase.
- Keep `BRAINTREE_SANDBOX_ENABLED=false` until sandbox credentials are stored securely and the sandbox tests are approved.
- Do not add credentials to Git, issue comments, chat, screenshots, or logs.
- Stripe remains unchanged. Do not change the selected payment provider or enable production payments as part of this work.
- Do not create a real transaction or deploy this branch to production.

## Sandbox credentials

Create or sign in to a Braintree sandbox account at https://sandbox.braintreegateway.com/. In the Control Panel, open **Settings → API** and locate the sandbox Merchant ID, Public Key, and Private Key.

Set these variables in the local, untracked `.env` file or the hosting provider's encrypted environment-variable store:

```env
BRAINTREE_ENVIRONMENT=sandbox
BRAINTREE_MERCHANT_ID=
BRAINTREE_PUBLIC_KEY=
BRAINTREE_PRIVATE_KEY=
BRAINTREE_SANDBOX_ENABLED=false
```

Do not paste the values into ChatGPT or commit them. Keep the enable switch false until the integration code and automated tests are in place.

## Intended request flow

1. An authenticated Streetwise client requests a short-lived Braintree client token from the Streetwise server.
2. The client SDK collects and tokenizes payment details; raw card details do not pass through Streetwise.
3. The client sends the resulting one-time payment-method nonce to the authenticated server.
4. The server validates the Streetwise plan and derives the amount from server-side plan configuration; it never trusts a client-supplied amount.
5. The server submits a sandbox transaction and returns a minimal result.
6. Tests verify missing credentials, unauthenticated access, invalid plans, sandbox-only enforcement, and failed/duplicate requests.

The existing public waitlist-only launch gate remains in force. This document does not enable checkout or claim that payments are operational.
