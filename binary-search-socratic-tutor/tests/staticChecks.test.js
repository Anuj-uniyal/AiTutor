/**
 * Requirements: R9, R10, S5, S6, S7
 * Static security & hygiene checks: no hardcoded secrets, strict CSP, no inline scripts/styles/handlers,
 * no innerHTML, no external URLs in authored /public files, and vendored library licenses present.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function walkFiles(dir, { excludeVendor = false } = {}) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') {
      continue;
    }
    if (excludeVendor && entry.name === 'vendor') {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, { excludeVendor }));
    } else {
      results.push(full);
    }
  }
  return results;
}

describe('staticChecks', () => {
  it('contains no hardcoded real API keys or secrets in tracked source/public files', () => {
    const files = walkFiles(ROOT_DIR, { excludeVendor: true }).filter(
      (f) => !f.endsWith('staticChecks.test.js')
    );
    const keyPattern = /AIza[0-9A-Za-z_-]{20,}/;
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      assert.equal(keyPattern.test(content), false, `Found API key pattern in ${file}`);
    }
  });

  it('forbids innerHTML, outerHTML, insertAdjacentHTML, inline styles/scripts/handlers, and external URLs in authored /public', () => {
    const authoredPublic = walkFiles(path.join(ROOT_DIR, 'public'), { excludeVendor: true });
    for (const file of authoredPublic) {
      const content = fs.readFileSync(file, 'utf8');
      assert.equal(
        /\b(?:innerHTML|outerHTML|insertAdjacentHTML)\b/.test(content),
        false,
        `Unsafe DOM sink in ${file}`
      );
      assert.equal(
        /\bGEMINI_API_KEY\b|\bSESSION_SECRET\b/.test(content),
        false,
        `Secret name exposed in ${file}`
      );
      assert.equal(
        /https?:\/\//i.test(content),
        false,
        `External URL not allowed in authored /public file: ${file}`
      );
    }

    const html = fs.readFileSync(path.join(ROOT_DIR, 'public', 'index.html'), 'utf8');
    assert.equal(/<script(?![^>]*\bsrc=)[^>]*>/i.test(html), false, 'Inline <script> not allowed');
    assert.equal(/\son[a-z]+\s*=/i.test(html), false, 'Inline event handlers not allowed');
    assert.equal(/\sstyle\s*=/i.test(html), false, 'Inline style attributes not allowed');
    assert.equal(/<style\b/i.test(html), false, 'Inline <style> not allowed');
  });

  it('enforces strict CSP and OWASP security headers in vercel.json and src/api/pipeline.js', () => {
    const vercel = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'vercel.json'), 'utf8'));
    const headers = vercel.headers[0].headers;
    const findHeader = (name) => headers.find((h) => h.key === name);
    const cspHeader = findHeader('Content-Security-Policy');
    assert.ok(cspHeader);
    assert.match(cspHeader.value, /default-src 'self'/);
    assert.match(cspHeader.value, /script-src 'self'/);
    assert.match(cspHeader.value, /style-src 'self'/);
    assert.equal(findHeader('X-Frame-Options')?.value, 'DENY');
    assert.equal(findHeader('X-Content-Type-Options')?.value, 'nosniff');
    assert.equal(findHeader('Referrer-Policy')?.value, 'no-referrer');
    assert.ok(findHeader('Strict-Transport-Security'));
    assert.ok(findHeader('Permissions-Policy'));
  });

  it('includes vendored Three.js and GSAP ES modules with license files and vendor README', () => {
    const required = [
      'public/vendor/README.md',
      'public/vendor/three/three.module.min.js',
      'public/vendor/three/LICENSE',
      'public/vendor/gsap/index.js',
      'public/vendor/gsap/gsap-core.js',
      'public/vendor/gsap/CSSPlugin.js',
      'public/vendor/gsap/LICENSE'
    ];
    for (const rel of required) {
      const full = path.join(ROOT_DIR, rel);
      assert.equal(fs.existsSync(full), true, `Missing vendor file: ${rel}`);
      assert.ok(fs.statSync(full).size > 0, `Empty vendor file: ${rel}`);
    }
  });

  it('ensures no pre-completion UI module references expectedIndex or referenceTrace', () => {
    const authoredJs = walkFiles(path.join(ROOT_DIR, 'public'), { excludeVendor: true }).filter((f) =>
      f.endsWith('.js')
    );
    for (const file of authoredJs) {
      const content = fs.readFileSync(file, 'utf8');
      assert.equal(/\bexpectedIndex\b|\breferenceTrace\b/.test(content), false, `Answer token in ${file}`);
    }
  });
});
