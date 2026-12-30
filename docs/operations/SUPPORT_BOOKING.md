# Appointment requests and owner queue

This feature covers independent phone support only. It does not change cellular launch controls, subscribe visitors to marketing, send email, or collect payments. Intake is off by default. The Instagram link remains available on the original booking page, including on static and Cloudflare deployments.

## Preview with synthetic data

1. Use a separate staging PostgreSQL database. Check the database target and take a backup before applying migrations. The Node migration runner applies **all** pending migrations. Use a restricted server role with access to the streetwise_support schema and keep the schema outside public REST access. Never point preview builds at production customer data.
2. Set DATABASE_URL in the staging server environment. Run the following at the repository root with Node 24 and installed dependencies.

```bash
npm run db:migrate
node --test test/appointments.test.js test/booking-page.test.js test/vercel-api-parity.test.js
```

3. Generate an independent random 32-byte key in a password manager using hex format. Configure SUPPORT_QUEUE_KEY as a server-only secret. Enable SUPPORT_BOOKING_ENABLED=true in staging only. Keep PUBLIC_LAUNCH_MODE=waitlist and live orders and payments disabled. Restart the preview. No public environment variable, query parameter or committed file should contain the key.
4. Open /book.html over HTTPS. Request a time with a test email at example.org. Check that the receipt shows a reference and does not claim a confirmed booking. Requests start tomorrow and cover 30 days in Las Vegas time. The suggested starts of 10 AM, 1 PM and 4 PM need owner review before public use.
5. Open /support-queue.html over HTTPS on a private device. Enter the owner key. Test two requests for one slot. Only one can be confirmed at a time. Check completion, cancellation and lock. Refresh to see new requests. Contact customers manually after agreeing on the time. The page forgets access on navigation or after five minutes without a queue request.
6. Disable intake by setting SUPPORT_BOOKING_ENABLED=false and restarting. The authenticated queue remains available for existing requests. Rotate the key or remove it to revoke access. No database deletion is required.

## Before a public release

Review hours, contact consent, data retention and access policies, set shared abuse limits at the edge (the built-in limiter is per process), verify roles and backup recovery, and run the full repository checks. Test on a phone and confirm owner coverage for manual replies. Use the Node or Vercel runtime. The Cloudflare Worker only offers the message fallback. Keep staged and production secrets separate.
