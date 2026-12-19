---
name: abuseipdb
description: Read-only reputation checks for public IP addresses during authorized defensive network investigations.
---
# AbuseIPDB

Use only for an explicitly authorized defensive investigation of public IPs, not for identifying or tracking people. An IP reputation result is a lead, not proof of abuse. No automatic blocking, reports, bulk lookups, purchases, or account changes.

## Local usage

The companion `check.py` uses Python 3 standard library only. Run manually on an authorized JARVIS Ubuntu host from this directory. First verify that your account is on a free plan and that quota is available. Configure `ABUSEIPDB_API_KEY` privately in the environment; never paste it into chat, command arguments, logs or the repository. Set `ABUSEIPDB_FREE_PLAN_CONFIRMED=1` only after checking your plan.

```bash
python3 check.py --help
```

For one explicitly approved lookup, run `python3 check.py PUBLIC_IP --execute`, replacing PUBLIC_IP with the actual public address. Without --execute the script only validates input and does not connect to the service. Stop on errors or quota exhaustion. No retries. Do not infer identities or physical addresses from IP results.

Official API: https://docs.abuseipdb.com/
This skill is staged, not installed in the running agent. Do not bypass existing JARVIS approval controls.
