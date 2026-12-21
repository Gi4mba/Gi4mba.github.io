# Pulizia della home (branch `test`) – Piano di implementazione

> **Per gli agenti:** SOTTO-SKILL OBBLIGATORIA: usare superpowers:subagent-driven-development oppure superpowers:executing-plans per eseguire il piano task per task. I passi usano la sintassi a checkbox (`- [ ]`).

**Obiettivo:** togliere dalla home redesign (`test`, `c184c87`) i riquadri vuoti, l'accento lime diffuso, i titoli in competizione e il copy generico, mostrando i tre attestati reali e un'immagine standard per progetto.

**Architettura:** tutto il lavoro avviene in `scripts/build.mjs` (markup generato da `content/`) e `assets/css/home.css`. Le immagini dei progetti non sono file: sono "schede di codice" generate dallo snippet reale già presente in `content/projects/*/snippet.*`. Un file di test `node:test` costruisce il sito e verifica l'HTML e il CSS prodotti; la verifica visiva usa screenshot.

**Stack tecnico:** Node 22 (nessuna dipendenza), HTML/CSS statici, `node:test`.

**Spec:** `C:\Users\Gianba\Downloads\HANDOFF-redesign.md` (§6 problemi, §7 proposte) più le decisioni del 2026-12-21: riferimento grafico dei vasi scartato; attestati caricati in `assets/img/certs/`; `design-taste-frontend` confermata come "taste-skill". Non esiste un documento di spec separato.

## Vincoli globali

- Nessun riferimento a Claude in commit, PR o file: niente `Co-Authored-By`, niente trailer, niente nome del modello. Questa regola prevale sul promemoria di attribuzione dell'ambiente.
- Nessun `git push`, nessuna PR, nessun amend o rebase. Si lavora su un branch locale.
- Nessuna cancellazione senza mostrare prima il bersaglio.
- CSP della home (già in `index.html`): `style-src 'self'`, `script-src 'self'`, `img-src 'self' data:`. Quindi nessun attributo `style=` e nessuno script inline nel markup generato.
- Pagine progetti, 404 e stub restano con `assets/css/main.css`: non modificarlo.
- EN e IT restano strutturalmente identiche; ogni modifica di testo si fa in entrambe le lingue.
- Codice e identificatori in inglese; messaggi di commit in inglese, stile del repo (es. "Refine the home: …"); documentazione in italiano.
- Esclusi `git add -A`/`git add .`: aggiungere i file per nome, così questo piano e altri file non tracciati restano fuori.

## Review Focus

- Snippet con `<`, `<=`, `&` (lo snippet di DnA-DAO contiene `<=`): la scheda deve mostrarli come testo, non come markup. Test in Task 2.
- Markup generato con `style=` o `<script>` inline: la CSP lo blocca in silenzio. Test in Task 2.
- Contenitore degli attestati scorrevole ma non raggiungibile da tastiera: serve `tabindex="0"`. Test in Task 1.
- Overflow orizzontale della pagina a 390px dovuto a schede o attestati più larghi della colonna. Verifica manuale in Task 7.
- Deriva tra EN e IT dopo le modifiche di copy. Test di struttura in Task 1, eseguito a ogni task.
- `content/certificates.json` vuoto: la build non deve fallire né emettere una fascia vuota. Verifica manuale in Task 1.

## Decisioni da confermare in revisione

1. Immagini dei progetti: scheda di codice generata (raccomandata) invece di foto. Alternative scartate: screenshot reali (non esistono per due progetti su tre, formato non uniforme) e firma esagonale già presente nella pagina progetti (decorativa, non dice nulla del progetto).
2. Attestati: fascia scorrevole a mano (scroll-snap) invece dell'animazione automatica di 60 s. Con tre attestati reali l'animazione obbligherebbe a mostrarli duplicati.
3. Accento lime ammesso solo su: bottoni, focus, link "skip", simulatore di voto (colore semantico "favorevoli/approvato").
4. Copy nuovo (Task 4): titolo stack "What I work with" / "Con cosa lavoro"; contatto "Write to me" / "Scrivimi" con testo che descrive il modulo. Il testo non promette tempi di risposta.

## Struttura dei file

- `scripts/build.mjs`: genera markup (attestati, schede di codice, pannelli). Unico posto con logica.
- `assets/css/home.css`: stile della home. Unico foglio di stile da toccare.
- `content/certificates.json`: elenco attestati (file, date, alt en/it).
- `index.html`, `it/index.html`: solo testi statici (titoli, contatto).
- `tests/home.test.mjs` (nuovo): costruisce il sito e verifica HTML e CSS.
- `package.json`: script `test`.

## Preparazione

- [ ] Da `Z:\Portfolio` (branch `test`, `c184c87`): `git switch -c polish/home-cleanup`. Atteso: `git status --short` elenca solo i due PNG non tracciati in `assets/img/certs/`.

---

### Task 1: Banco di test e attestati reali

**File:**
- Crea: `tests/home.test.mjs`
- Modifica: `package.json`, `content/certificates.json`, `scripts/build.mjs`, `assets/css/home.css`
- Rinomina (file non tracciati, caricati dall'utente): `assets/img/certs/learnn_Certificato_JavaScript.png` → `javascript-learnn.png`; `learnn_Certificato_Web3.0.png` → `web3-learnn.png`

**Interfacce:**
- Produce (test): `skeleton(html: string): string[]` (sequenza `tag + class` dentro `<main>`), `textOf(fragment: string): string` (testo senza tag, entità decodificate), `certsBlock(html: string): string` (il `<div class="certs" …>…</div>`). Le definiscono i test; i task successivi le riusano.
- Produce (build): `renderCerts(lang: 'en' | 'it'): string`, restituisce `''` se non ci sono attestati. `pngSize(path: string): { width: number; height: number }`.

- [ ] **Passo 1: scrivere i test** in `tests/home.test.mjs`. Setup: `before()` esegue `execFileSync('node', ['scripts/build.mjs'])` e legge `_site/index.html` (`en`), `_site/it/index.html` (`it`) e `assets/css/home.css` (`css`). Test:

```js
test('EN e IT hanno la stessa struttura dentro <main>', () => {
  assert.deepEqual(skeleton(en), skeleton(it));
});
test('attestati: nessun segnaposto, solo reali, dal più recente', () => {
  for (const html of [en, it]) {
    assert.doesNotMatch(html, /cert--soon/);
    assert.deepEqual(
      [...html.matchAll(/<img src="\/assets\/img\/certs\/([^"]+)"/g)].map((m) => m[1]),
      ['javascript-learnn.png', 'web3-learnn.png', 'cybersecurity-learnn.png'],
    );
  }
});
test('attestati: alt nella lingua, dimensioni dichiarate, nessun duplicato nascosto', () => {
  assert.match(en, /alt="Learnn certificate: JavaScript course, final test passed on 30 August 2026\."/);
  assert.match(it, /alt="Attestato Learnn del corso di JavaScript: test finale superato il 30 agosto 2026\."/);
  assert.match(certsBlock(en), /<img [^>]*width="1718" height="1546"/);
  assert.doesNotMatch(certsBlock(en), /aria-hidden/);
});
test('attestati: il contenitore scorre da tastiera', () => {
  assert.match(certsBlock(en), /^<div class="certs"[^>]*\btabindex="0"/);
});
```

- [ ] **Passo 2: aggiungere `"test": "node --test"` agli script di `package.json`; eseguire `npm test`.** Atteso: FAIL sui test degli attestati (`cert--soon` presente); il test di struttura passa.

- [ ] **Passo 3: dati.** Rinominare i due PNG come sopra. In `content/certificates.json` tre voci, ordine libero, ciascuna `{ file, date: 'YYYY-MM-DD', alt: { en, it } }`:
  - `javascript-learnn.png`, `2026-08-30`, alt EN/IT come nei test.
  - `web3-learnn.png`, `2026-08-08`, EN "Learnn certificate: Web 3.0 course, final test passed on 8 August 2026.", IT "Attestato Learnn del corso di Web 3.0: test finale superato l'8 agosto 2026."
  - `cybersecurity-learnn.png`, `2024-12-23`, alt già presenti.
  Eliminare le due voci `{ "placeholder": true }`.

- [ ] **Passo 4: `build.mjs`.** Implementare `pngSize` leggendo larghezza e altezza dall'header IHDR (byte 16 e 20, big endian). Validazione: ogni voce ha `file`, `date` `^\d{4}-\d{2}-\d{2}$`, `alt.en`, `alt.it`, e il file esiste; errore esplicito altrimenti. Riscrivere `renderCerts` (e togliere il ramo `placeholder`, la costante `MIN` e il secondo set nascosto): ordina per `date` decrescente e produce

```html
<div class="certs" role="group" aria-label="Certificates" tabindex="0">
  <ul class="certs-row">
    <li class="cert"><img src="/assets/img/certs/…" alt="…" width="…" height="…" loading="lazy" decoding="async"></li>
```

- [ ] **Passo 5: `home.css`.** Sostituire il blocco "Certificates" (animazione `certs-loop`, `.certs-track`, `.certs-set`, `.cert--soon`) con: `.certs` con `overflow-x: auto`, `scroll-snap-type: x proximity`, `padding-inline: var(--m)`, `scroll-padding-inline: var(--m)`; `.certs-row` flex con `gap: 12px` e `width: max-content`; `.cert` con `scroll-snap-align: start`; `.cert img` con altezza `clamp(180px, 17vw, 260px)`, `width: auto` e cornice `box-shadow: 0 0 0 1px #ffffff40` (l'attestato è quasi nero su sfondo quasi nero). Eliminare le tre regole sui certificati nel blocco `prefers-reduced-motion` (`.certs { overflow-x: auto }`, `.certs-track`, `.certs-set[aria-hidden]`).

- [ ] **Passo 6: eseguire `npm test`.** Atteso: tutti PASS.

- [ ] **Passo 7: verifica visiva.** `npm run dev`, aprire `http://localhost:8080/` a 1366px e 390px, sezione Path. Atteso: tre attestati con bordo visibile, nessun riquadro vuoto; a 390px la fascia scorre con il dito/trascinamento. Fermare il server avviato.

- [ ] **Passo 8: caso limite.** Impostare temporaneamente `content/certificates.json` a `[]` e lanciare `node scripts/build.mjs`. Atteso: nessun errore e nessun `class="certs"` in `_site/index.html`. Ripristinare il file con i tre attestati prima del commit.

- [ ] **Passo 9: commit.**

```bash
git add tests/home.test.mjs package.json content/certificates.json scripts/build.mjs assets/css/home.css assets/img/certs
git commit -m "Show only real certificates, as a hand-scrolled band"
```

---

### Task 2: Scheda di codice al posto dei riquadri grigi

**File:**
- Modifica: `scripts/build.mjs`, `assets/css/home.css`, `tests/home.test.mjs`

**Interfacce:**
- Consuma: `highlight(line, lang)` e `esc()` già in `build.mjs`; `p.code` (righe dello snippet) e `p.snippet.file`.
- Produce: `renderCard(p: Project): string`, costante `CARD_LINES = 8`.

Markup (nessun attributo `style`):

```html
<div class="card-pic" aria-hidden="true">
  <p class="card-file">src/GovernanceDAO.sol</p>
  <pre class="card-code"><code>…prime CARD_LINES righe evidenziate…</code></pre>
</div>
```

- [ ] **Passo 1: scrivere i test.** Helper `cards(html): string[]` (blocchi `<div class="card-pic"` fino al `</div>` di chiusura). Test:

```js
test('home: nessun riquadro grigio', () => {
  for (const html of [en, it]) assert.doesNotMatch(html, /class="[^"]*\bph\b/);
});
test('home: una scheda per progetto, con file e prima riga dello snippet', () => {
  // ordine: featured, poi cards (site.config.json): dna-dao, tongue-newsmanager, bio-shop
  for (const html of [en, it]) {
    const found = cards(html);
    assert.equal(found.length, 3);
    ['src/GovernanceDAO.sol', null, 'src/pages/CheckoutPage.tsx'].forEach((file, i) => {
      assert.match(found[i], /aria-hidden="true"/);
      if (file) assert.ok(textOf(found[i]).includes(file));
    });
    assert.ok(textOf(found[0]).includes('if (block.timestamp <= proposalRef.endTime) {'));
    assert.ok(textOf(found[1]).includes('// ---- Checks ----'));
  }
});
test('scheda: i simboli del codice sono testo, non markup', () => {
  assert.match(cards(en)[0], /&lt;=/);
  assert.doesNotMatch(cards(en)[0], /<= /);
});
test('CSP: nessun attributo style né script inline', () => {
  for (const html of [en, it]) {
    assert.doesNotMatch(html, /\sstyle=/);
    assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)(?![^>]*ld\+json)/);
  }
});
test('home.css: colori dei token del codice definiti', () => {
  for (const t of ['tk-k', 'tk-n', 'tk-c']) assert.match(css, new RegExp(`\\.${t}\\b`));
});
```

- [ ] **Passo 2: `npm test`.** Atteso: FAIL (esiste `ph`, nessun `card-pic`).

- [ ] **Passo 3: `renderCard` in `build.mjs`.** Lancia `Error("<id>: the home card needs a snippet")` se `!p.code`. Usa `p.code.slice(0, CARD_LINES)` con `highlight`. In `renderHome`: il link `dao-pic` contiene `renderCard(f)` (classe `dao-pic`, senza `ph`); in ogni pannello `renderCard(p)` sostituisce `<div class="ph panel-pic">`.

- [ ] **Passo 4: `home.css`.** Eliminare `.ph`, `.dao-pic:hover` e `.panel:hover .panel-pic`. Aggiungere `.card-pic`: `aspect-ratio: 4 / 3`, `overflow: hidden`, `padding: 16px`, sfondo `var(--ground)`, bordo `1px solid #ffffff1f`, `position: relative`, sfumatura sul bordo destro con `::after` (gradiente verso `--ground`, `pointer-events: none`). `.card-file`: monospazio 14px, `color: var(--muted)`. `.card-code`: monospazio 14px/1.6, `white-space: pre`, `overflow: hidden`, `margin: 0`. Token: `.tk-k` `var(--abstain)`, `.tk-n` `var(--against)`, `.tk-c` `var(--muted)`. Al passaggio del mouse sul pannello il bordo della scheda passa a `#ffffff4d`. Aggiornare il commento "simulator only" dei due colori in "simulator and code cards". `.dao-pic` resta `grid-column: 8 / span 5`.

- [ ] **Passo 5: `npm test`.** Atteso: tutti PASS.

- [ ] **Passo 6: verifica visiva** a 1366px, 1024px e 390px. Atteso: le tre schede hanno lo stesso rapporto 4:3, il codice è tagliato a destra con sfumatura, nessun overflow orizzontale della pagina.

- [ ] **Passo 7: commit.**

```bash
git add scripts/build.mjs assets/css/home.css tests/home.test.mjs
git commit -m "Replace grey placeholders with code cards from each project's snippet"
```

---

### Task 3: Un solo accento

**File:**
- Modifica: `assets/css/home.css`, `tests/home.test.mjs`

- [ ] **Passo 1: scrivere il test.** Togliere i commenti dal CSS (`/\/\*[\s\S]*?\*\//g`), poi estrarre le regole piatte con `/([^{}]+)\{([^{}]*)\}/g` (le regole dentro `@media` risultano comunque piatte); per ogni regola il cui corpo contiene `--acid`, `#d4ff00` o `#e4ff4d`, il selettore (spazi normalizzati) deve essere in questa lista:

```js
const ACID_ALLOWED = [
  ':root', ':focus-visible', 'input, textarea, button', '.skip', '.btn', '.btn:hover',
  '.panel:focus-within', '.field input:focus',
  '.sim-status', '.sim-seg-for', '.sim-check[data-ok="true"]::before',
];
```

- [ ] **Passo 2: `npm test`.** Atteso: FAIL, con elenco dei selettori fuori lista (`.textlink:hover`, `.nav a:hover`, `.lang a[aria-current="true"]`, `.dao-name a:hover`, `.sim-note code`, `.panel:hover .stretch`, `.row` (scrollbar), `.path-when`, `.contact-copy .textlink:hover`, `.foot nav a:hover`).

- [ ] **Passo 3: sostituire.** Nessun colore nuovo. Hover di link e nome progetto: `color: var(--ink)` più sottolineatura (`text-decoration: underline; text-underline-offset: 0.25em`), così lo stato non dipende solo dal colore; per `.textlink`, già sottolineato, lo spessore passa a 2px. Lingua corrente: `var(--ink)` con sottolineatura. `.path-when`: `var(--soft)`. `.sim-note code`: `var(--ink)`. Barra di scorrimento di `.row`: `scrollbar-color: var(--soft) #ffffff1f`.

- [ ] **Passo 4: `npm test`.** Atteso: tutti PASS.

- [ ] **Passo 5: verifica visiva.** Il lime compare solo su bottoni, focus (Tab) e simulatore. Controllare con `Tab` che l'anello di focus resti visibile.

- [ ] **Passo 6: commit.**

```bash
git add assets/css/home.css tests/home.test.mjs
git commit -m "Limit the acid accent to actions, focus and the vote simulator"
```

---

### Task 4: Gerarchia dei titoli e copy concreto

**File:**
- Modifica: `assets/css/home.css`, `index.html`, `it/index.html`, `tests/home.test.mjs`

- [ ] **Passo 1: scrivere i test.** Per EN e IT: le stringhe vecchie non compaiono più (`The contract first, then the rest.`, `Have a contract to build? Write me.`, `The conversation starts here.`; IT `Prima il contratto, poi il resto.`, `Hai un contratto da realizzare? Scrivimi.`, `il confronto parte da qui`). Compaiono le nuove, esatte:

| | EN | IT |
|---|---|---|
| titolo stack (`#stack-title`) | What I work with | Con cosa lavoro |
| titolo contatto (`#contact-title`) | Write to me | Scrivimi |
| testo contatto | Tell me what you are working on. The form sends me an email, and I reply to the address you leave. | Raccontami cosa stai costruendo. Il modulo mi arriva per email e rispondo all'indirizzo che lasci. |

- [ ] **Passo 2: `npm test`.** Atteso: FAIL.

- [ ] **Passo 3: testi.** Aggiornare titolo stack, titolo e paragrafo del contatto in `index.html` e `it/index.html`. Lasciare il link GitHub del contatto.

- [ ] **Passo 4: `home.css`.** `.sim-status` passa a `font-size: var(--t-title)` e `line-height: 1`. Nessun altro elemento della home deve superare la dimensione dell'h1.

- [ ] **Passo 5: `npm test`.** Atteso: tutti PASS.

- [ ] **Passo 6: verifica.** Con il sito servito, eseguire nella console del browser, a 1366px e a 390px, in EN e IT:

```js
const size = (e) => parseFloat(getComputedStyle(e).fontSize);
const h1 = size(document.querySelector('h1'));
[...document.querySelectorAll('main *')].filter((e) => size(e) > h1).length
```

Atteso: `0`.

- [ ] **Passo 7: commit.**

```bash
git add assets/css/home.css index.html it/index.html tests/home.test.mjs
git commit -m "Give each section one heading size and write concrete copy"
```

---

### Task 5: La terza card diventa un link

**File:**
- Modifica: `scripts/build.mjs`, `assets/css/home.css`, `tests/home.test.mjs`

- [ ] **Passo 1: scrivere i test.** In EN e IT: nessun `panel--end`; esattamente 2 `<li class="panel"`; dentro `<p class="wrap work-more"…>` c'è il link a `https://github.com/Gi4mba` con testo `More code on GitHub` / `Altro codice su GitHub`, una sola volta in pagina.

- [ ] **Passo 2: `npm test`.** Atteso: FAIL.

- [ ] **Passo 3: `build.mjs`.** Eliminare il push del pannello finale in `renderHome`. Il paragrafo `work-more` viene sempre emesso e contiene il link `MORE[lang]`; con il flag `PROJECTS_PAGE` attivo contiene anche il link "tutti i progetti" già esistente.

- [ ] **Passo 4: `home.css`.** `.row` a `repeat(2, minmax(0, 1fr))`; rimuovere le regole `.panel--end`.

- [ ] **Passo 5: `npm test`; verifica visiva** a 1366px (due pannelli, link sotto) e 390px (riga scorrevole, link sotto). Atteso: PASS e nessun vuoto residuo.

- [ ] **Passo 6: commit.**

```bash
git add scripts/build.mjs assets/css/home.css tests/home.test.mjs
git commit -m "Turn the GitHub filler card into a link under the work row"
```

---

### Task 6: Allineamento con `main` (PR #4)

**File:**
- Modifica: `index.html`, `it/index.html` (conflitti), `assets/css/home.css`, `tests/home.test.mjs`

- [ ] **Passo 1: scrivere i test.** In EN e IT: compare il paragrafo `class="sim-note sim-limit"` ("Declared limit." / "Limite dichiarato."); compare `55 in Foundry`; `home.css` contiene una regola `.sim-limit`; la regola non usa `--acid` (il test del Task 3 lo copre).

- [ ] **Passo 2: `git merge origin/main`.** Atteso: conflitti solo in `index.html` e `it/index.html` (la riga `55 tests` del vecchio blocco `aside`, che questo branch ha eliminato).

- [ ] **Passo 3: risolvere** tenendo la versione del branch: `git checkout --ours index.html it/index.html`, poi `git add index.html it/index.html`. Verificare con `git grep -n "55 tests" -- index.html it/index.html`: nessun risultato. I dati nuovi di DnA-DAO arrivano da `content/projects/dna-dao/project.json` senza altro intervento.

- [ ] **Passo 4: `home.css`.** Aggiungere `.sim-limit` (margine superiore 32px, `padding-left: 16px`, `border-left: 2px solid var(--muted)`, larghezza massima come `.sim-note`), non lime.

- [ ] **Passo 5: `npm test`.** Atteso: tutti PASS, test dei task precedenti compresi.

- [ ] **Passo 6: commit di merge.** `git commit` con il messaggio predefinito del merge, senza trailer, poi un commit separato per `home.css` e il test:

```bash
git add assets/css/home.css tests/home.test.mjs
git commit -m "Style the declared owner-majority limit on the redesigned home"
```

---

### Task 7: Verifica finale e revisione di design

**File:** nessuno (solo verifica; eventuali correzioni diventano task nuovi, da concordare).

- [ ] **Passo 1:** `npm test` e `npm run build`. Atteso: tutto PASS, build senza errori.

- [ ] **Passo 2: confronto prima/dopo.** "Prima": `home-review` (c184c87) già in `C:\Users\Gianba\AppData\Local\Temp\claude\s\169956238181\scratchpad\home-review`, servita sulla porta 8081. "Dopo": questo branch sulla 8080. Con il browser integrato a 1366×900 e 390×844, EN e IT, screenshot di: hero, lavoro (DnA-DAO con simulatore e pannelli), stack, path con attestati, contatto.

- [ ] **Passo 3: controlli automatici nel browser**, per ogni combinazione: `document.documentElement.scrollWidth <= innerWidth` e nessun errore in console. Atteso: vero e zero errori.

- [ ] **Passo 4:** invocare la skill `design-taste-frontend` in modalità revisione sugli screenshot "dopo". Riportare i rilievi senza applicarli.

- [ ] **Passo 5:** inviare gli screenshot con `SendUserFile`. Fermare i server avviati (per PID). Chiedere all'utente se rimuovere il worktree `home-review` (`git worktree remove`), mostrando prima il percorso.


### Task 8: Pagina Projects con lo stile della home

**File:** `projects/index.html`, `it/progetti/index.html`, `assets/css/home.css`, `scripts/build.mjs`, `site.config.json`, `tests/home.test.mjs`. `assets/css/main.css` non si modifica: serve a 404 e stub.

- [ ] **Passo 1: scrivere i test.** In EN e IT, con `--projects=on`: le due pagine caricano `home.css` e non `main.css`; ogni progetto compare con titolo, descrizione, stack e scheda di codice (stesso markup di `renderCard`); stessi token, stessa navigazione e stesso footer della home; con il flag spento le due pagine non esistono in `_site/`.

- [ ] **Passo 2: `npm test`.** Atteso: FAIL.

- [ ] **Passo 3: pagine e `build.mjs`.** Portare le due pagine sullo scheletro della home (intestazione, lingua, footer). Riusare `renderCard` per l'elenco, dal progetto più recente. Aggiungere a `home.css` solo le regole dell'elenco, con `--block` e `--gap` e senza nuovi usi del lime fuori dalla lista dei selettori ammessi.

- [ ] **Passo 4: `npm test`; verifica visiva** con `node scripts/build.mjs --projects=on` a 1366px, 768px e 390px, EN e IT: nessun overflow, link "All projects" / "Tutti i progetti" della home funzionante.

- [ ] **Passo 5: commit.** Il flag `features.projectsPage` resta `false`: attivarlo è una decisione a parte dell'utente.

---

### Task 9: Revisione e ottimizzazione del codice, audit generale e delle dipendenze

**File:** `scripts/build.mjs`, `scripts/serve.mjs`, `assets/css/home.css`, `assets/js/home.js`, `package.json`, `.github/workflows/`, `tests/home.test.mjs`.

- [ ] **Passo 1: revisione del codice.** Con la skill `code-review` (livello `medium`) sul diff del branch rispetto a `main`. Cercare duplicazioni in `build.mjs` (renderer di schede, attestati, path), regole CSS morte o sovrascritte in `home.css`, valori ripetuti da portare nei token, selettori legati all'ordine del DOM. Ogni rilievo è accettato, rinviato o respinto per iscritto.

- [ ] **Passo 2: ottimizzazione.** Misurare prima e dopo: peso di `_site/` (HTML, CSS, JS, immagini), dimensione e formato dei PNG in `assets/img/certs/` (valutare WebP o AVIF con `<picture>`, dimensioni e `loading="lazy"` coerenti con le larghezze mostrate), font caricati e `font-display`, assenza di CSS e JS non usati. Nessuna ottimizzazione senza numero prima e dopo.

- [ ] **Passo 3: audit generale.** Con la skill `impeccable` (comando `audit`) più `security-review`: accessibilità (nomi accessibili, focus, `tabindex="0"` su `.certs` anche quando non scorre, ordine di lettura), CSP della pagina (`style-src 'self'`, nessuno `style=` o script inline), link esterni con `rel` corretto, `lang` e `hreflang` coerenti tra EN e IT, form di contatto (validazione, anti-spam, nessun dato personale in URL).

- [ ] **Passo 4: audit delle dipendenze.** `npm audit` e `npm outdated`; il sito non ha dipendenze di runtime, quindi verificare anche `devDependencies`, versione di Node richiesta (22) e azioni di `.github/workflows/pages.yml` (versioni fissate, permessi minimi). Qualsiasi aggiornamento in un commit separato, con i test verdi.

- [ ] **Passo 5: `npm test` e `npm run build`.** Atteso: tutti PASS, build senza errori, peso di `_site/` non superiore al valore misurato al passo 2.

- [ ] **Passo 6: commit** per tema (codice, ottimizzazioni, dipendenze), senza trailer. Elencare nel messaggio finale i rilievi rinviati. Push solo su richiesta esplicita dell'utente.

---

## Fuori ambito

- Firma dei commit (chiave SSH su GitHub): scelta dell'utente sulla propria macchina.
- Push, PR, merge di `polish/home-cleanup` in `main`.
- Aggiunta di `npm test` al workflow `.github/workflows/pages.yml`: modifica al deploy, da decidere a parte.
- Foto reali dei progetti: se arriveranno, sostituiscono `renderCard` per il singolo progetto; oggi non servono.
- Voci di devlog e note Obsidian (skill `weekly-devlog`).
