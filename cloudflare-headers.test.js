import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const source = readFileSync(new URL("./public/_headers", import.meta.url), "utf8");
const blocks = new Map();
let current;
for (const line of source.split(/\r?\n/)) {
  if (!line.trim() || line.trimStart().startsWith("#")) continue;
  if (!/^\s/.test(line)) {
    current = new Map();
    assert.ok(!blocks.has(line.trim()), "duplicate route");
    blocks.set(line.trim(), current);
  } else {
    const i = line.indexOf(":");
    assert.ok(current && i > 0, "invalid header line");
    const name = line.slice(0, i).trim().toLowerCase();
    assert.ok(!current.has(name), "duplicate header");
    current.set(name, line.slice(i + 1).trim());
  }
}

test("Cloudflare static assets declare baseline security headers", () => {
  const h = blocks.get("/*");
  assert.ok(h);
  assert.equal(h.get("content-security-policy"), "base-uri 'none'; object-src 'none'; frame-ancestors 'none'");
  assert.equal(h.get("x-content-type-options"), "nosniff");
  assert.equal(h.get("x-frame-options"), "DENY");
  assert.equal(h.get("referrer-policy"), "no-referrer");
  assert.equal(h.get("permissions-policy"), "camera=(), microphone=(self), geolocation=(), payment=()");
});

test("JARVIS routes discourage indexing without claiming authentication", () => {
  for (const route of ["/jarvis", "/jarvis.html"]) {
    assert.equal(blocks.get(route)?.get("x-robots-tag"), "noindex, nofollow, noarchive");
  }
});
