#!/usr/bin/env python3
"""Single, explicitly approved, read-only public-IP reputation lookup."""
import argparse
import ipaddress
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ip", help="Public IPv4 or IPv6 address")
    parser.add_argument("--execute", action="store_true", help="Authorize one external lookup")
    args = parser.parse_args()
    try:
        ip = ipaddress.ip_address(args.ip)
        if not ip.is_global or ip.is_multicast or "%" in args.ip:
            raise ValueError()
    except ValueError:
        parser.error("A globally routable unicast IP address is required")
    if not args.execute:
        print(json.dumps({"status": "dry_run", "ip": str(ip), "network_request": False}))
        return 0
    key = os.environ.get("ABUSEIPDB_API_KEY", "")
    if not key or os.environ.get("ABUSEIPDB_FREE_PLAN_CONFIRMED") != "1":
        print("Blocked: missing API key or free-plan confirmation", file=sys.stderr)
        return 1
    query = urllib.parse.urlencode({"ipAddress": str(ip), "maxAgeInDays": 30})
    try:
        request = urllib.request.Request(
            "https://api.abuseipdb.com/api/v2/check?" + query,
            headers={"Key": key, "Accept": "application/json"},
        )
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
        with opener.open(request, timeout=10) as response:
            raw = response.read(65537)
        if len(raw) > 65536:
            raise ValueError()
        data = json.loads(raw)["data"]
        if ipaddress.ip_address(data["ipAddress"]) != ip:
            raise ValueError()
        score = data["abuseConfidenceScore"]
        reports = data["totalReports"]
        if type(score) is not int or not 0 <= score <= 100 or type(reports) is not int or reports < 0:
            raise ValueError()
        print(json.dumps({"status": "ok", "ip": str(ip), "abuseConfidenceScore": score,
                          "totalReports": reports, "windowDays": 30,
                          "note": "Reputation signal only; not proof of wrongdoing"}))
        return 0
    except urllib.error.HTTPError as exc:
        print("Lookup stopped: HTTP " + str(exc.code), file=sys.stderr)
    except (OSError, ValueError, KeyError, TypeError):
        print("Lookup stopped: unavailable or invalid response", file=sys.stderr)
    return 1

if __name__ == "__main__":
    sys.exit(main())
