// Builds the site, then checks the generated home pages and home.css.
//   npm test
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(p, 'utf8');
let en, it, css;

before(() => {
  execFileSync('node', ['scripts/build.mjs'], { stdio: 'pipe' });
  en = read('_site/index.html');
  it = read('_site/it/index.html');
  css = read('assets/css/home.css');
});

// ---- helpers ----------------------------------------------------------------
// tag + class of every opening tag inside <main>: the page's shape, without its text
const skeleton = (html) => {
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  return [...main.matchAll(/<([a-z0-9]+)((?:\s+class="[^"]*")?)/g)].map((m) => m[1] + m[2]);
};
// visible text of a fragment: no tags, entities decoded
const textOf = (fragment) => fragment
  .replace(/<[^>]*>/g, '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const certsBlock = (html) => html.match(/<div class="certs"[\s\S]*?<\/ul>\s*<\/div>/)?.[0] ?? '';

// ---- structure --------------------------------------------------------------
test('EN and IT have the same structure inside <main>', () => {
  assert.deepEqual(skeleton(en), skeleton(it));
});

// ---- certificates -----------------------------------------------------------
test('certificates: no placeholders, only real ones, newest first', () => {
  for (const html of [en, it]) {
    assert.doesNotMatch(html, /cert--soon/);
    assert.deepEqual(
      [...html.matchAll(/<img src="\/assets\/img\/certs\/([^"]+)"/g)].map((m) => m[1]),
      ['javascript-learnn.png', 'web3-learnn.png', 'cybersecurity-learnn.png'],
    );
  }
});

test('certificates: alt in the page language, size declared, no hidden duplicate', () => {
  assert.match(en, /alt="Learnn certificate: JavaScript course, final test passed on 30 August 2026\."/);
  assert.match(it, /alt="Attestato Learnn del corso di JavaScript: test finale superato il 30 agosto 2026\."/);
  assert.match(certsBlock(en), /<img [^>]*width="1718" height="1546"/);
  assert.doesNotMatch(certsBlock(en), /aria-hidden/);
});

test('certificates: the band scrolls from the keyboard', () => {
  assert.match(certsBlock(en), /^<div class="certs"[^>]*\btabindex="0"/);
});
