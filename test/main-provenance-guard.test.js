import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

async function readOptionalMetadata(t, path, skipReason) {
  try {
    return await readFile(new URL(path, import.meta.url), "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    t.skip(skipReason);
    return null;
  }
}

test("main provenance guard is fail-closed and lease-protected", async () => {
  const source = await readFile(new URL("../scripts/guard-main-provenance.js", import.meta.url), "utf8");
  assert.match(source, /commits\/\$\{after\}\/pulls/);
  assert.match(source, /merge_commit_sha === after/);
  assert.match(source, /pr\.base\?\.ref === "main"/);
  assert.match(source, /--force-with-lease=/);
  assert.match(source, /Untrusted direct update detected/);
});

test("guard workflow runs only for pushes to main with scoped permissions", async t => {
  const source = await readOptionalMetadata(
    t, "../.github/workflows/guard-main-provenance.yml",
    "workflow metadata is intentionally absent from the production Docker context"
  );
  if (source === null) return;
  assert.match(source, /branches: \[main\]/);
  assert.match(source, /contents: write/);
  assert.match(source, /pull-requests: read/);
  assert.match(source, /cancel-in-progress: false/);
});

test("production deployment provenance is fail-closed", async () => {
  const source = await readFile(new URL("../scripts/verify-deployment-provenance.js", import.meta.url), "utf8");
  assert.match(source, /VERCEL_ENV/);
  assert.match(source, /env !== "production"/);
  assert.match(source, /VERCEL_GIT_COMMIT_SHA/);
  assert.match(source, /VERCEL_GIT_COMMIT_REF/);
  assert.match(source, /ref !== "main"/);
  assert.match(source, /Blocked production deployment/);
});

test("Vercel build checks provenance before tests and build", async t => {
  const source = await readOptionalMetadata(
    t, "../vercel.json", "Vercel metadata is intentionally absent from the production Docker context"
  );
  if (source === null) return;
  const config = JSON.parse(source);
  assert.match(config.buildCommand, /^node scripts\/verify-deployment-provenance\.js && /);
});
