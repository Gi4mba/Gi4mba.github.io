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
    '.path-now .path-when',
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

// ---- path -------------------------------------------------------------------
const pathItems = (html) => [...(html.match(/<ol class="path">[\s\S]*?<\/ol>/)?.[0] ?? '').matchAll(/<li( class="[^"]*")?>([\s\S]*?)<\/li>/g)]
  .map((m) => ({ cls: m[1] ?? '', when: textOf(m[2].match(/<span class="path-when">([\s\S]*?)<\/span>(?=<span)/)?.[1] ?? ''), what: textOf(m[2].match(/<span class="path-what">([\s\S]*?)<\/span>/)?.[1] ?? '') }));

test('path: work, courses and certificates with their dates, newest first', () => {
  assert.deepEqual(pathItems(en).map((i) => i.when), ['May 2025 – Present', 'Aug 2026', 'Aug 2026', '2024–2026', 'Dec 2024']);
  assert.deepEqual(pathItems(it).map((i) => i.when), ['Mag 2025 – Presente', 'Ago 2026', 'Ago 2026', '2024–2026', 'Dic 2024']);
  assert.equal(pathItems(en)[0].what, 'IT Systems & Web Developer · Maiora SpA SB');
  assert.equal(pathItems(it)[0].what, 'IT Systems & Web Developer · Maiora SpA SB');
  assert.match(pathItems(en)[1].what, /^JavaScript course, final exam passed · Learnn$/);
  assert.match(pathItems(it)[2].what, /^Corso di Web 3\.0, test finale superato · Learnn$/);
});

test('path: only what is still going on is marked as current', () => {
  for (const html of [en, it]) {
    assert.deepEqual(pathItems(html).map((i) => i.cls), [' class="path-now"', '', '', '', '']);
  }
});

// ---- certificates on a pale shelf ------------------------------------------
test('certificates: sit on a pale band, no outline around the images', () => {
  for (const html of [en, it]) assert.match(html, /<div class="certs-band">\s*<div class="certs"/);
  assert.doesNotMatch(css, /\.cert img[^}]*box-shadow/);
});

// ---- code cards that fill their frame --------------------------------------
test('card: header with file and language, line numbers, ten lines at most', () => {
  const dao = cards(en)[0];
  assert.match(dao, /<p class="card-file">src\/GovernanceDAO\.sol<\/p>/);
  assert.match(dao, /<span class="card-lang">Solidity<\/span>/);
  assert.match(dao, /<pre class="card-ln">249\n250\n/);
  const bio = cards(en)[2];
  assert.match(bio, /<span class="card-lang">TypeScript<\/span>/);
  assert.equal(bio.match(/<pre class="card-code"><code>([\s\S]*?)<\/code>/)[1].split('\n').length, 10);
  assert.doesNotMatch(css, /\.card-file[^}]*monospace/);
});

// ---- stack ------------------------------------------------------------------
test('stack: three rows, each with its name, its line and its tools', () => {
  for (const html of [en, it]) {
    const rows = html.match(/<div class="stack-row">[\s\S]*?<\/ul>/g) ?? [];
    assert.equal(rows.length, 3);
    for (const r of rows) assert.match(r, /<h3>[^<]+<\/h3>\s*<p>[^<]+<\/p>\s*<ul>(<li>[^<]+<\/li>)+<\/ul>/);
    assert.doesNotMatch(html, /stack-grid|stack-col/);
  }
});

// ---- contrast ---------------------------------------------------------------
test('contrast: surfaces are told apart and text stays well above 4.5:1', () => {
  const tok = (name) => {
    const hex = css.match(new RegExp(`--${name}:\\s*#([0-9a-f]{6})`, 'i'))?.[1];
    assert.ok(hex, `--${name} missing`);
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  };
  const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const ratio = (a, b) => { const [x, y] = [lum(tok(a)), lum(tok(b))]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  for (const surface of ['ground', 'raise', 'field', 'paper']) {
    const inks = surface === 'paper' ? ['paper-ink'] : ['ink', 'soft', 'muted'];
    for (const ink of inks) assert.ok(ratio(ink, surface) >= 7, `${ink} on ${surface}: ${ratio(ink, surface).toFixed(2)}`);
  }
  assert.ok(ratio('raise', 'ground') >= 1.3, `raise/ground ${ratio('raise', 'ground').toFixed(2)}`);
  assert.ok(ratio('field', 'ground') >= 1.3, `field/ground ${ratio('field', 'ground').toFixed(2)}`);
  assert.ok(ratio('paper', 'ground') >= 12, `paper/ground ${ratio('paper', 'ground').toFixed(2)}`);
});

test('rhythm: major vertical steps use one token, sections one gap', () => {
  assert.match(css, /--block:\s*clamp\(/);
  const rule = (sel) => {
    const m = css.match(new RegExp('(?:^|\\n)' + sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{([^}]*)\\}'));
    assert.ok(m, `missing rule ${sel}`);
    return m[1];
  };
  assert.match(rule('.dao'), /padding-block:\s*var\(--block\)/);
  assert.match(rule('.sim'), /margin-top:\s*var\(--block\)/);
  assert.match(rule('.facts'), /margin-top:\s*var\(--block\)/);
  assert.match(rule('.certs-band'), /margin-top:\s*var\(--block\)/);
  assert.match(rule('.contact'), /padding-block:\s*var\(--block\)/);
  assert.match(rule('.foot'), /margin-top:\s*var\(--gap\)/);
});

test('hero: the portrait takes at least five of twelve columns', () => {
  const m = css.match(/\.hero-pic\s*\{[^}]*grid-column:\s*(\d+)\s*\/\s*span\s*(\d+)/);
  assert.ok(m, 'hero-pic grid-column not found');
  assert.ok(Number(m[2]) >= 5, `hero-pic spans ${m[2]}`);
  assert.match(css, /\.hero-pic img\s*\{[^}]*aspect-ratio:\s*4\s*\/\s*5/);
});
