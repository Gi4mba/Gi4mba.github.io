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

// ---- project cards ----------------------------------------------------------
const cards = (html) => html.match(/<div class="card-pic"[\s\S]*?<\/pre>\s*<\/div>/g) ?? [];

test('home: no grey placeholder boxes', () => {
  for (const html of [en, it]) assert.doesNotMatch(html, /class="[^"]*\bph\b/);
});

test('home: one code card per project, with its file and first snippet line', () => {
  // order: featured, then cards (site.config.json): dna-dao, tongue-newsmanager, bio-shop
  for (const html of [en, it]) {
    const found = cards(html);
    assert.equal(found.length, 3);
    for (const c of found) assert.match(c, /aria-hidden="true"/);
    assert.ok(textOf(found[0]).includes('src/GovernanceDAO.sol'));
    assert.ok(textOf(found[2]).includes('src/pages/CheckoutPage.tsx'));
    assert.ok(textOf(found[0]).includes('if (block.timestamp <= proposalRef.endTime) {'));
    assert.ok(textOf(found[1]).includes('// ---- Checks ----'));
  }
});

test('card: code symbols are text, not markup', () => {
  assert.match(cards(en)[0], /&lt;=/);
  assert.doesNotMatch(cards(en)[0], /<= /);
});

test('CSP: no style attribute and no inline script in the home', () => {
  for (const html of [en, it]) {
    assert.doesNotMatch(html, /\sstyle=/);
    assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)(?![^>]*ld\+json)/);
  }
});

test('home.css: colours for the code tokens are defined', () => {
  for (const t of ['tk-k', 'tk-n', 'tk-c']) assert.match(css, new RegExp(`\\.${t}\\b`));
});

// ---- one accent -------------------------------------------------------------
test('home.css: the acid accent only on actions, focus and the vote simulator', () => {
  const ACID_ALLOWED = [
    ':root', ':focus-visible', 'input, textarea, button', '.skip', '.btn', '.btn:hover',
    '.panel:focus-within', '.field input:focus, .field textarea:focus',
    '.sim-status', '.sim-seg-for', '.sim-check[data-ok="true"]::before',
  ];
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const offenders = [...flat.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, , body]) => /--acid|#d4ff00|#e4ff4d/i.test(body))
    .map(([, sel]) => sel.trim().replace(/\s+/g, ' '))
    .filter((sel) => !ACID_ALLOWED.includes(sel));
  assert.deepEqual(offenders, []);
});

// ---- headings and copy ------------------------------------------------------
test('copy: generic lines are gone, concrete ones are in, in both languages', () => {
  for (const old of ['The contract first, then the rest.', 'Have a contract to build? Write me.', 'The conversation starts here.']) {
    assert.ok(!en.includes(old), old);
  }
  for (const old of ['Prima il contratto, poi il resto.', 'Hai un contratto da realizzare? Scrivimi.', 'il confronto parte da qui']) {
    assert.ok(!it.includes(old), old);
  }
  assert.match(en, /<h2 class="sec-title" id="stack-title">What I work with<\/h2>/);
  assert.match(it, /<h2 class="sec-title" id="stack-title">Con cosa lavoro<\/h2>/);
  assert.match(en, /<h2 id="contact-title">Write to me<\/h2>/);
  assert.match(it, /<h2 id="contact-title">Scrivimi<\/h2>/);
  assert.ok(en.includes('<p>Tell me what you are working on. The form sends me an email, and I reply to the address you leave.</p>'));
  assert.ok(it.includes("<p>Raccontami cosa stai costruendo. Il modulo mi arriva per email e rispondo all'indirizzo che lasci.</p>"));
});

// ---- work row ---------------------------------------------------------------
test('work: two project panels and the GitHub link under them, no filler card', () => {
  for (const [html, label] of [[en, 'More code on GitHub'], [it, 'Altro codice su GitHub']]) {
    assert.doesNotMatch(html, /panel--end/);
    assert.equal((html.match(/<li class="panel"/g) ?? []).length, 2);
    assert.equal(html.split(label).length - 1, 1);
    const more = html.match(/<p class="wrap work-more">[\s\S]*?<\/p>/)?.[0] ?? '';
    assert.match(more, new RegExp(`<a [^>]*href="https://github.com/Gi4mba"[^>]*>${label}</a>`));
  }
});

// ---- merged from main (PR #4) -----------------------------------------------
test('main: the declared owner-majority limit and the new DnA-DAO data reach the home', () => {
  assert.match(en, /<p class="sim-note sim-limit"><strong>Declared limit\.<\/strong>/);
  assert.match(it, /<p class="sim-note sim-limit"><strong>Limite dichiarato\.<\/strong>/);
  assert.ok(en.includes('55 in Foundry'));
  assert.ok(it.includes('55 in Foundry'));
});

test('home.css styles the declared limit', () => {
  assert.match(css, /\.sim-limit\s*\{/);
});
