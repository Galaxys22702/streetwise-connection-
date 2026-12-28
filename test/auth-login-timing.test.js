import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = readFileSync(new URL("../src/services/authService.js", import.meta.url), "utf8");

test("login verifies against a dummy hash when the email is unknown", () => {
  assert.match(source, /DUMMY_PASSWORD_HASH/);
  assert.match(
    source,
    /verifyPassword\(\s*normalizedPassword,\s*row \? row\.password_hash : DUMMY_PASSWORD_HASH\s*\)/
  );
  assert.match(source, /if \(!row \|\| !passwordOk\)/);
});
