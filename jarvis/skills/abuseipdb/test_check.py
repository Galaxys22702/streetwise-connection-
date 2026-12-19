"""Offline tests; no real provider credentials or network requests."""
import contextlib
import io
import json
import unittest
from unittest.mock import patch
from urllib.error import HTTPError
import check

class CheckTests(unittest.TestCase):
    def run_check(self, args, env=None, payload=None, error=None):
        out, err = io.StringIO(), io.StringIO()
        with patch('sys.argv', ['check.py', *args]), patch.dict('os.environ', env or {}, clear=True), patch('urllib.request.build_opener') as build, contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            response = build.return_value.open
            response.side_effect = error
            response.return_value.__enter__.return_value.read.return_value = payload
            try:
                code = check.main()
            except SystemExit as exc:
                code = exc.code
            return code, out.getvalue(), err.getvalue(), build.call_count, response.call_count

    def test_dry_run(self):
        code, out, _, builds, calls = self.run_check(['8.8.8.8'])
        self.assertEqual((code, builds, calls), (0, 0, 0))
        self.assertFalse(json.loads(out)['network_request'])

    def test_invalid_ips(self):
        for ip in ['127.0.0.1', '10.0.0.1', '224.0.0.1', '::1', 'not-an-ip', 'fe80::1%eth0', '192.0.2.1']:
            with self.subTest(ip=ip):
                code, _, _, builds, calls = self.run_check([ip, '--execute'])
                self.assertEqual((code, builds, calls), (2, 0, 0))

    def test_missing_credentials_or_confirmation(self):
        for env in [{}, {'ABUSEIPDB_API_KEY': 'test-only'}, {'ABUSEIPDB_FREE_PLAN_CONFIRMED': '1'}]:
            code, _, _, builds, calls = self.run_check(['8.8.8.8', '--execute'], env)
            self.assertEqual((code, builds, calls), (1, 0, 0))

    def approved(self, payload=None, error=None):
        return self.run_check(['8.8.8.8', '--execute'], {'ABUSEIPDB_API_KEY': 'test-only', 'ABUSEIPDB_FREE_PLAN_CONFIRMED': '1'}, payload, error)

    def test_success(self):
        code, out, _, builds, calls = self.approved(b'{"data":{"ipAddress":"8.8.8.8","abuseConfidenceScore":20,"totalReports":2}}')
        self.assertEqual((code, builds, calls), (0, 1, 1))
        self.assertEqual(json.loads(out)['abuseConfidenceScore'], 20)

    def test_quota_no_retry(self):
        code, _, err, builds, calls = self.approved(error=HTTPError('https://api.abuseipdb.com/', 429, 'quota', {}, None))
        self.assertEqual((code, builds, calls), (1, 1, 1))
        self.assertIn('429', err)

    def test_invalid_response(self):
        for payload in [b'not-json', b'x' * 65537, b'{"data":{"ipAddress":"1.1.1.1","abuseConfidenceScore":20,"totalReports":2}}', b'{"data":{"ipAddress":"8.8.8.8","abuseConfidenceScore":101,"totalReports":2}}']:
            with self.subTest(payload=payload[:40]):
                code, out, _, builds, calls = self.approved(payload)
                self.assertEqual((code, builds, calls), (1, 1, 1))
                self.assertEqual(out, '')

    def test_no_redirect(self):
        self.assertIsNone(check.NoRedirect().redirect_request(None, None, 302, '', {}, 'https://example.com/'))

if __name__ == '__main__':
    unittest.main()
