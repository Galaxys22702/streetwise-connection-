# Streetwise Connection℠

**Stay Connected. Stay Streetwise.℠**

Streetwise Connection℠ is an early-stage cellular service brand and control plane being designed around affordable mobile service, strong account security, practical support, and smarter connectivity resilience.

Streetwise does not own towers or licensed radio spectrum. The commercially realistic launch path is an MVNO/MVNE or Telco-as-a-Service relationship with licensed network partners while Streetwise owns the customer experience, plan design, software, support workflow, security layer, and provider orchestration.

**Positioning:** Affordable cellular service without the usual confusion.

Instagram: [@streetwiseconnection](https://www.instagram.com/streetwiseconnection/)

## Current launch state

Launch target updated: **2026-11-21**

- Live now: Mobile setup help in Las Vegas — by appointment, from $25 (Quick phone setup $29, Transfer + setup $49, Security setup $69, eSIM installation help $25)
- Public mode: mobile setup help services live; cellular waitlist only
- Planned public opening target: **January 1, 2027**, subject to all mandatory launch gates
- Commercial cellular sales: disabled
- Customer registration/sign-in: built but disabled publicly
- Live Stripe billing: disabled
- Live eSIM/SIM ordering: disabled
- Voice/SMS service: planned, not enabled
- Phone numbers and number porting: planned, not enabled
- Multi-network/failover features: planned, not enabled
- Security suite: planned, not enabled
- Emergency connectivity reserve: planned, not enabled
- Production waitlist backend: Supabase
- Future customer/order/service database: PostgreSQL
- Domestic commercial evaluation priority: AT&T and 1GLOBAL equally prioritised
- Travel/data integration path: eSIM Go
- Open5GS work: isolated lab validation only, not production service

The production deployment remains intentionally constrained for cellular service. Visitors can book mobile setup help and join the waitlist, but no one can purchase Streetwise cellular service, activate a line, port a number, or create a live paid cellular subscription until provider, legal, regulatory, technical, support, security, and economics gates are complete.

Current launch blockers are external/project-gate items rather than the latest main-branch build: provider onboarding remains unapproved, Nevada formation is not complete, and the official Nevada name check still needs a successful result before filing.

See `docs/launch/PROJECT_STATUS.md` for the current readiness snapshot, `docs/launch/90_DAY_LAUNCH_PLAN.md` for the August 31-November 30 launch-readiness schedule, and `docs/launch/OWNER_ACTIONS.md` for owner/provider/regulator actions that cannot be completed safely in code.

## Streetwise ecosystem

**Streetwise Connection℠** is the umbrella brand for the broader Streetwise ecosystem. **Bread + Master Ventures** is a joint venture project operated under that umbrella, covering practical entrepreneurship, business development, community-focused initiatives, and related ventures developed by Bread and Master.

Master & Bread is therefore treated as a **Streetwise-affiliated venture project**, while individual ventures remain operationally and legally distinct where required. The Bread + Master repository is the planning workspace for those ventures and should not be treated as the cellular service backend or as evidence that any venture is already operating commercially.

Repository: https://github.com/Galaxys22702/bread-master-ventures-repository-


## Product direction

Streetwise is being prepared as a cellular/MVNO brand rather than a data-only eSIM storefront.

The planned service stack is:

1. Mobile data and hotspot access
2. Voice and SMS where supported by the selected wholesale provider
3. Local mobile number support and number portability where contractually available
4. Security-first account controls and SIM-swap protections
5. Scam/phishing and malicious-domain protection where technically and contractually supportable
6. A planned emergency-connectivity reserve, subject to provider plan mechanics
7. Network resilience and failover options where wholesale/network agreements permit them
8. International/travel connectivity without forcing the domestic product to behave like a travel eSIM
9. Residential and small-business multi-line support
10. Clear pricing, usage, throttling, hotspot, roaming, and support disclosures before purchase

None of the planned capabilities above should be advertised as live until they are mapped to an approved provider product and verified end to end.

## Target customer groups

### Residential

Simple cellular service with clear plan terms, compatibility guidance, activation help, practical support, and security-focused account controls.

### Commercial / small business

Multi-line cellular service for small teams, with deployment guidance, central line management, security controls, and support designed for businesses without a large internal IT team.

## Planning prices

These remain planning targets, not approved public cellular offers:

- Streetwise Home — $25/month
- Business Starter — $20/month per line
- Business Volume — $15/month per line for 3+ lines
- Business Pro — $30/month per line

Final pricing must be validated against wholesale connectivity, voice/SMS/number costs, taxes and surcharges, fraud exposure, support burden, international usage, hotspot rules, and contribution margin.

## Provider strategy

### Equal domestic evaluation path: AT&T

As of the September 20 fallback trigger, AT&T remains an active U.S. domestic candidate but no longer has sole evaluation priority. AT&T and 1GLOBAL are now being pursued in parallel at equal priority until written commercial evidence supports a selection.

Streetwise is evaluating the correct AT&T route, including AT&T Partner Exchange and AT&T Wholesale. Public AT&T material is not an approval for Streetwise and must not be represented as one.

The repository therefore treats AT&T as **commercially targeted but technically fail-closed**:

- internal provider candidate: `att-wholesale`
- public AT&T affiliation claim: disabled
- AT&T commercial-contract flag: false
- AT&T live-provisioning flag: false
- AT&T API endpoints/SKUs: intentionally undefined until supplied by AT&T
- AT&T credentials: secret-storage only after approval

Streetwise must not advertise itself as an AT&T reseller, AT&T MVNO, AT&T partner, or AT&T-powered service until the applicable rights are granted in writing.

See `docs/providers/ATT_PROVIDER_APPLICATION_PACKET.md` for the prepared qualification transfer sheet.

### Equal domestic evaluation path: 1GLOBAL

1GLOBAL is now an equal-priority domestic evaluation path so Streetwise can compare real commercial and technical evidence without allowing an unresolved AT&T path to block the launch-readiness schedule.

### Travel/data path: eSIM Go

The existing eSIM Go integration remains useful for travel/short-duration data products and controlled technical testing. It no longer blocks domestic provider selection.

## Existing platform foundation

The repository already contains:

- Supabase-backed production waitlist
- Server-side waitlist validation and abuse controls
- PostgreSQL customer, subscription, payment, eSIM order, usage, business, and compliance foundations
- Customer authentication/session architecture
- Stripe test-mode integration foundations
- Provider abstraction layer
- Mock connectivity provider
- eSIM Go adapter and controlled diagnostics
- Dual-track AT&T/1GLOBAL domestic provider strategy with fail-closed activation gates
- Read-only 1GLOBAL commercial/integration preparation
- Provider economics tooling
- Provider commercial-evidence gate
- Idempotency protections
- Provider webhook infrastructure
- Residential/commercial organisation and service-line models
- Production smoke checks and launch-readiness guardrails
- Nevada formation/licensing packet and regulatory working documents
- Draft privacy, terms, refund, and support documents
- Isolated Open5GS lab scaffold and validation workflow for non-production research
- Streetwise brand/service-mark evidence record
- Current dependency maintenance including Stripe 23.1.0 (locked) and Node.js 24 workflow support

The existing data/eSIM work is not discarded. It becomes the connectivity-provisioning foundation underneath a broader cellular product.

## Architecture direction

Streetwise should remain provider-agnostic. The application should not hard-code its customer experience to one wholesale API.

The future provider capability boundary should be able to represent:

- data plans
- voice
- SMS
- mobile numbers
- number porting
- SIM/eSIM lifecycle
- Wi-Fi calling / VoLTE availability
- network/coverage metadata
- roaming/international service
- usage
- renewals/top-ups
- suspensions/reactivations
- SIM swaps
- provider events/webhooks

See `docs/operations/ARCHITECTURE.md`.

## Safety model

Production must remain in waitlist mode until every applicable launch gate is complete.

Required safety posture:

```text
PUBLIC_LAUNCH_MODE=waitlist
STRIPE_LIVE_MODE_ENABLED=false
ESIM_LIVE_ORDERS_ENABLED=false
```

Do not commit provider API keys, Stripe secrets, database passwords, Supabase service-role keys, SSNs/ITINs, identity documents, banking information, or private licence/provider paperwork.

The Open5GS lab must remain isolated from production customer traffic, live provider credentials, billing, and live SIM/eSIM activation.

## Commercial reality

Streetwise should compete on **affordability + security + resilience + clarity + support**, not price alone.

Contribution margin must include:

```text
retail price
minus wholesale network/data/voice/SMS/number cost
minus payment fees
minus telecom taxes/surcharges
minus support and fraud reserve
minus infrastructure/security tooling
equals contribution margin
```

Do not promise unlimited data, unlimited hotspot, guaranteed network switching, emergency reserve, voice/SMS, a local number, Wi-Fi calling, international coverage, or specific security filtering until the selected provider and implemented system actually support the claim.

## Repository map

**JARVIS on an HP:** [Windows setup and capabilities](jarvis/local/README.md).
**Branch audit:** [October 10 branch inventory and disposition](docs/operations/BRANCH_AUDIT_2026-10-10.md).

```text
api/                Vercel API entry points
src/                application/server code and services
app/                shared AI routing/guard utilities
apps/               isolated connectivity and iPhone pilot applications
jarvis/             JARVIS core modules and local Windows launcher
public/             static website and browser scripts
db/migrations/      PostgreSQL migrations
scripts/            build, syntax checks, tests, migrations, diagnostics
test/               primary Node.js tests
docs/               technical, launch, financial, provider and business documents
lab/                isolated non-production Open5GS validation
moonfire/           MOONFIRE mobile gateway prototype (status-only)
tools/              standalone tool prototypes (incl. tools/moonfire)
integrations/       Git submodules (superpowers, repo-audit-cleanup)
database/           core foundation SQL and database notes
cloudflare-worker.js  Cloudflare Worker entry (wrangler.toml configures it)
.github/workflows/  CI, security and provider/payment/lab validation
```

## Developer setup and verification

Use Node.js **24.x** (the version required by `package.json` and CI) and npm. On Windows, run these in **PowerShell** from the repository root; the same commands work in Bash:

```powershell
npm ci
npm run lint
npm test
npm run build
npm run verify
```

- `npm run lint` is a dependency-free **JavaScript syntax** and JSON configuration check. It is not ESLint or static type checking; this repository has no tracked TypeScript sources or configured type checker.
- `npm test` explicitly runs the project's Node.js tests from required `test/`, optional `apps/`, and the repository root. The Docker builder intentionally includes only `test/`; a full checkout runs the pilot and root-level tests too. The same runner powers Vercel packaging and coverage, excludes vendored submodules, and prevents recursive runner discovery.
- `npm run build` copies `public/` into the generated `dist/` directory using Node, so it works on Windows. **It replaces `dist/` only**; `dist/` is Git-ignored.
- `npm run verify` performs syntax validation, the coverage test suite, Vercel configuration and launch gate checks, repository integrity checks, then the local static build.
- GitHub Actions separately validates Node 24, Docker/database smoke tests, and security scans. A passing local build does **not** prove a successful Vercel, Cloudflare or OpenRouter deployment.

Only run the live production smoke check when you intend to check the deployed service:

```powershell
npm run check:production
```

Keep local `.env` files, credentials, generated output, database files, and host-specific configuration out of Git. Do not commit user records or provider credentials. The default payment and connectivity providers remain mocks during local development.

## Launch timeline

Target launch-readiness date: **November 30, 2026**. Planned public opening target: **January 1, 2027**. December is reserved for final acceptance, controlled production verification, policy/support readiness and launch authorisation. January 1 is a tentative target, not an automatic release; remain waitlist-only unless every mandatory gate passes and the owner explicitly authorises launch. Neither date overrides mandatory provider, legal, regulatory, security, economics, customer-policy or staging gates.

See `docs/launch/90_DAY_LAUNCH_PLAN.md`.

## Next concrete milestones

1. Complete the official Nevada entity-name check successfully immediately before filing, then complete Nevada formation when authorised.
2. Pursue AT&T and 1GLOBAL in parallel at equal domestic evaluation priority and obtain written commercial terms from each viable path.
3. Confirm residential/commercial resale, voice, SMS, local number, number-porting, SIM/eSIM, Wi-Fi calling/VoLTE, domestic use, roaming, network, support, branding and API capabilities for each viable provider.
4. Resolve provider-of-record, Nevada PUCN, FCC/USAC, E911, taxes/surcharges, number-porting, and customer-disclosure responsibilities for the final model.
5. Map real wholesale products to the existing target pricing and validate contribution margin.
6. Expand the provider abstraction only after the selected provider's actual API/contract is known.
7. Run controlled staging provisioning and lifecycle tests.
8. Finalise customer policies and support procedures.
9. Enable live billing and live line activation only after all launch gates pass and the owner explicitly authorises launch.

## Brand usage

Use **Streetwise Connection℠** and **Stay Connected. Stay Streetwise.℠** for current public/common-law service-mark usage. Do not use the ® symbol unless and until the corresponding mark is federally registered and that registration supports the specific usage.
