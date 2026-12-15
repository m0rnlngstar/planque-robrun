// Tests automatiques du site dans un navigateur headless (Edge ou Chrome).
//   node scripts/test.mjs            → lance les tests
//   node scripts/test.mjs --show     → navigateur visible (pour regarder)
// Captures d'écran dans test-output/. Variable BROWSER = chemin d'un autre navigateur Chromium.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startServer, ROOT } from './serve.mjs';
import { buildImages } from './images.mjs';

await buildImages({ quiet: true });

const SHOW = process.argv.includes('--show');
const OUT = join(ROOT, 'test-output');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const C = { ok: s => `\x1b[32m${s}\x1b[0m`, ko: s => `\x1b[31m${s}\x1b[0m`, dim: s => `\x1b[2m${s}\x1b[0m`, b: s => `\x1b[1m${s}\x1b[0m` };

/* ---------- Navigateur ---------- */
function findBrowser() {
  const cands = [
    process.env.BROWSER,
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge',
  ].filter(Boolean);
  return cands.find(p => existsSync(p));
}

const exe = findBrowser();
if (!exe) { console.error(C.ko('Aucun navigateur Chrome/Edge trouvé. Définissez BROWSER=chemin\\vers\\chrome.exe')); process.exit(2); }

const server = await startServer(0);
const BASE = `http://127.0.0.1:${server.address().port}/`;
const profile = mkdtempSync(join(tmpdir(), 'planque-test-'));
const DBG = 9300 + Math.floor(Math.random() * 500);
const browser = spawn(exe, [
  ...(SHOW ? [] : ['--headless=new']), '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--lang=fr-FR',
  `--remote-debugging-port=${DBG}`, `--user-data-dir=${profile}`, '--window-size=1400,1000', 'about:blank',
], { stdio: 'ignore' });

let ws, msgId = 0;
const pending = {}, pageErrors = [];
async function connect() {
  let list;
  for (let i = 0; i < 50; i++) {
    try { list = await (await fetch(`http://127.0.0.1:${DBG}/json`)).json(); if (list.some(t => t.type === 'page')) break; } catch {}
    await sleep(200);
  }
  const page = list?.find(t => t.type === 'page');
  if (!page) throw new Error('Impossible de se connecter au navigateur');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = ko; });
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending[m.id]) { pending[m.id](m); delete pending[m.id]; }
    if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') pageErrors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
  };
}
const send = (method, params = {}) => new Promise(ok => { const i = ++msgId; pending[i] = ok; ws.send(JSON.stringify({ id: i, method, params })); });
async function js(expr) {
  const r = await send('Runtime.evaluate', { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'erreur JS');
  return r.result?.result?.value;
}
async function go(hash, wait = 700) {
  await send('Page.navigate', { url: BASE + '#' + hash });
  await sleep(wait);
}
async function shot(name) {
  mkdirSync(OUT, { recursive: true });
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  writeFileSync(join(OUT, name + '.png'), Buffer.from(r.result.data, 'base64'));
}

/* ---------- Mini framework ---------- */
let pass = 0, fail = 0;
const failures = [];
async function test(name, fn) {
  const before = pageErrors.length;
  try {
    await fn();
    if (pageErrors.length > before) throw new Error('Erreur dans la page : ' + pageErrors.slice(before).join(' | '));
    pass++; console.log('  ' + C.ok('✓') + ' ' + name);
  } catch (e) {
    fail++; failures.push(name); console.log('  ' + C.ko('✗ ' + name) + '\n    ' + C.dim(String(e.message).split('\n')[0]));
  }
}
function expect(actual, expected, label = '') {
  const ok = expected instanceof RegExp ? expected.test(String(actual)) : actual === expected;
  if (!ok) throw new Error(`${label} attendu ${expected instanceof RegExp ? expected : JSON.stringify(expected)}, obtenu ${JSON.stringify(actual)}`);
}
const text = sel => js(`const el = document.querySelector(${JSON.stringify(sel)}); return (el?.innerText ?? el?.textContent)?.replace(/\\s+/g, ' ').trim()`);
const click = sel => js(`const el = document.querySelector(${JSON.stringify(sel)}); if (!el) throw new Error('introuvable : ${sel.replace(/'/g, '')}'); el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));`);
const type = (sel, v, ev = 'input') => js(`const el = document.querySelector(${JSON.stringify(sel)}); el.value = ${JSON.stringify(v)}; el.dispatchEvent(new Event(${JSON.stringify(ev)}, { bubbles: true }));`);

/* ---------- Tests ---------- */
try {
  await connect();
  await send('Runtime.enable');
  await send('Page.enable');
  console.log(C.b(`\nTests Planque`) + C.dim(` — ${exe.split(/[\\/]/).pop()} sur ${BASE}\n`));

  console.log(C.b('Pages'));
  const routes = [['/', /ROB RUN/], ['/outils', /Tous les outils/], ['/collection', /Table de collection/], ['/decodeur', /décodeurs/],
    ['/shipments', /Shipments/], ['/armes', /Armes/], ['/cles', /Clés/], ['/culture', /culture/], ['/joueurs', /Joueurs/], ['/wipe', /wipe/], ['/parametres', /Paramètres/]];
  for (const [r, h1] of routes) {
    await test(`#${r} s'affiche`, async () => {
      await go(r);
      expect(await text('main h1'), h1, 'Titre :');
      await shot('page' + (r === '/' ? '-accueil' : r.replace('/', '-')));
    });
  }
  await test('Page inconnue → message « introuvable »', async () => { await go('/nimporte-quoi'); expect(await text('main'), /introuvable/i); });

  console.log(C.b('\nLangues'));
  const setLang = async l => { await go('/'); await js(`localStorage.setItem('robrunfr:lang', '"${l}"')`); await send('Page.reload'); await sleep(1000); };
  await test('Anglais : accueil, menu et outils traduits', async () => {
    await setLang('en');
    expect(await js('return document.documentElement.lang'), 'en', 'lang :');
    expect(await text('main h1'), /Plan your heists/, 'Titre :');
    expect(await text('#mainnav'), /Weapons.*Settings/, 'Menu :');
    await go('/culture'); expect(await text('main h1'), 'Grow timer', 'Culture :');
    await go('/decodeur'); expect(await text('main .crumbs'), /› Decoders/, 'Fil d’Ariane :');
    await shot('langue-en');
  });
  await test('Espagnol et allemand', async () => {
    await setLang('es'); expect(await text('main h1'), /Prepara tus golpes/, 'es :');
    await setLang('de'); expect(await text('main h1'), /Plane deine Coups/, 'de :');
  });
  await test('Sélecteur de langue → retour au français', async () => {
    await js(`const s = document.getElementById('langSel'); s.value = 'fr'; s.dispatchEvent(new Event('change'));`);
    await sleep(1200);
    expect(await text('main h1'), /Préparez vos casses/);
    expect(await js('return localStorage.getItem("robrunfr:lang")'), '"fr"');
  });

  console.log(C.b('\nCollection'));
  await test('Compteurs initiaux : 0/34 sets, 0/246 objets', async () => {
    await js('localStorage.clear()'); await go('/collection');
    expect(await text('#colStats'), /0 \/ 34.*0 \/ 246/);
  });
  await test('Compléter le set B1 → 1 set, 13 objets, $50,000', async () => {
    for (let i = 0; i < 3; i++) await click(`[data-toggle="B1:${i}"]`);
    for (let i = 0; i < 12; i++) await click('[data-inc="B1:3"]'); // plafonné à 10
    const s = await text('#colStats');
    expect(s, /1 \/ 34/, 'Sets :'); expect(s, /13 \/ 246/, 'Objets :'); expect(s, /\$50,000/, 'Récompense :');
  });
  await test('Le compteur ×10 ne dépasse pas 10', async () => expect(await text('#set-B1 .counter .num'), '10/10'));
  await test('Recherche « deity » → 2 sets', async () => {
    await type('#colSearch', 'deity');
    expect(await js('return document.querySelectorAll("#colSets .set").length'), 2);
    await type('#colSearch', '');
  });
  await test('La progression survit au rechargement', async () => { await go('/collection', 900); expect(await text('#colStats'), /1 \/ 34/); });

  console.log(C.b('\nDécodeurs'));
  await test('Caravane vide = 5 pts', async () => { await go('/decodeur'); expect(await text('#decTotal'), '5'); });
  await test('Caravane tout légendaire = 50 pts, 10 légendaires, 2:00', async () => {
    await click('[data-fill="5"]');
    expect(await text('#decTotal'), '50');
    expect(await text('#decNeed'), /Légendaire.*10 décodeurs.*2:00/);
  });
  await test('Petite maison tout légendaire = 150 pts, 30 légendaires en 6:00', async () => {
    await click('[data-b="house"]'); await click('[data-fill="5"]');
    expect(await text('#decTotal'), '150');
    expect(await text('#decNeed'), /30 décodeurs.*6:00/);
  });
  await test('Stock insuffisant détecté', async () => {
    await type('[data-own="leg"]', '2');
    expect(await text('#decMix'), /insuffisant/i);
  });
  await test('Stock suffisant → combinaisons proposées', async () => {
    await type('[data-own="leg"]', '40');
    expect(await text('#decMix'), /suffisant.*Le plus rapide/);
  });

  console.log(C.b('\nShipments'));
  await test('Objectif Buletti Soltempra → $2,750,000 en 4 étapes', async () => {
    await go('/shipments'); await click('[data-node="buletti"]');
    expect(await text('#shSum'), /\$2,750,000.*4 étape/);
  });
  await test('Fukurou Tensa coché → reste $2,700,000', async () => {
    await click('[data-done="tensa"]');
    expect(await text('#shSum'), /\$2,700,000/);
  });
  await test('Budget $500,000 → 1 étape finançable sur 3', async () => {
    await type('#shCash', '500000');
    expect(await text('#shAfford'), /1 \/ 3/);
  });
  await test('Radio police → peine de 275 ans', async () => {
    await click('[data-node="radio"]');
    expect(await text('#shSum'), /275 ans/);
  });
  await test('Catégorie non recensée → message explicite', async () => {
    await click('[data-cat="weapons"]');
    expect(await text('#shTree'), /pas encore recensés/);
  });

  console.log(C.b('\nClés & coffres'));
  await test('Total recensé = 32 gros coffres', async () => {
    await js('localStorage.removeItem("robrunfr:keys")'); await go('/cles');
    expect(await js('return [...document.querySelectorAll(".tbl tbody tr td:last-child")].reduce((a, td) => a + +td.innerText, 0)'), 32);
  });
  await test('Commissariat + Station-service → 6 Mini Drill, $108,000', async () => {
    await click('[data-bld="pm-police"]'); await click('[data-pin="dt-gas"]');
    expect(await text('#kDrills'), '6');
    expect(await text('#kCost'), /\$108,000/);
  });
  await test('Filtre « Keycard » n’affiche que les bons lieux', async () => {
    await click('[data-key="Keycard"]');
    const n = await js('return document.querySelectorAll("#kList .bld").length');
    expect(n, 4, 'Nombre de lieux :');
  });

  console.log(C.b('\nCulture'));
  await test('Tableau : 3 modules = 30:00', async () => {
    await js('localStorage.removeItem("robrunfr:grow")'); await go('/culture');
    expect(await text('#gTbl tbody tr:last-child'), /30:00/);
  });
  await test('Lampe UV + planter → ~45:36 restantes', async () => {
    await click('[data-mod="uv"]'); await click('[data-plant]'); await sleep(1200);
    expect(await text('[data-rem]'), /^45:3\d$/);
  });
  await test('Ajouter les 2 autres modules en cours → ~30 min restantes', async () => {
    await click('[data-mod="fan"]'); await click('[data-mod="pump"]'); await sleep(1100);
    expect(await text('[data-rem]'), /^(29:5\d|30:00)$/);
  });
  await test('Minuteur flottant visible sur une autre page', async () => {
    await go('/collection', 1300);
    expect(await text('#dock'), /Table 1/);
  });
  await test('Avancement réglé à 99 % → récolte, notification, et la pousse repart seule', async () => {
    await go('/culture');
    await type('[data-sync]', '99', 'change');
    await sleep(19000); // 1 % de 30 min ≈ 18 s
    expect(await text('#toasts'), /Récolte prête/);
    expect(await text('[data-rem]'), /^(29:[45]\d|30:00)$/);
    expect(await text('[data-count]'), /^1 récolte/);
  });

  console.log(C.b('\nArmes'));
  await test('Armes : 1 M$, armure moyenne, au contact → TAG-12K en tête', async () => {
    await js('localStorage.removeItem("robrunfr:weapons")'); await go('/armes', 500);
    await click('[data-budget="1000000"]');
    expect(await text('#wPodium .w-pick:first-child h3'), 'TAG-12K Mk1');
    expect(await js('return [...document.querySelectorAll("#wList .w-card h3")].every(h => !/PDW90|LM 249/.test(h.textContent))'), true, 'Armes de butin exclues :');
  });
  await test('Armes : à 60 m, plus de fusil à pompe ni de mitraillette', async () => {
    await click('[data-dist="60"]');
    expect(await js('return [...document.querySelectorAll("#wList .w-card")].every(c => /Fusil d.assaut/.test(c.textContent))'), true);
  });
  await test('Armes : « déjà débloquée » → coût = achat seul', async () => {
    await click('[data-dist="0"]'); await click('[data-budget="10000"]');
    expect(await text('#wPodium .w-pick:first-child h3'), 'DP-9 Mk1');
    await click('[data-budget="0"]');
    await js('const c = document.getElementById("wAllMk"); c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true }));');
    await click('[data-unlock="kl-545-mk1"]'); await click('[data-budget="10000"]');
    expect(await js('return !!document.querySelector("#wList #w-kl-545-mk1")'), true, 'KL-545 Mk1 (6 000 $) dans un budget de 10 000 $ :');
  });
  await test('Armes : comparateur à 3 armes, meilleur temps en vert', async () => {
    await click('[data-budget="0"]');
    for (const id of ['tag-12k-mk1', 'kl-545-mk1', 'star-h-mk1']) await click(`#w-${id} [data-cmp]`);
    expect(await js('return document.querySelectorAll("#wCmp thead th").length'), 4, 'Colonnes :');
    expect(await text('#wCmp tbody tr:first-child td.best'), /0,5 s/);
    await shot('armes');
  });

  console.log(C.b('\nWipe'));
  await test('LIFETIME « 2d 3h 10m » → wipe dans ~4 j 20:50', async () => {
    await js('localStorage.removeItem("robrunfr:wipe:servers")'); await go('/wipe');
    await type('#wName', 'EU-0 2111'); await type('#wLifetime', '2d 3h 10m'); await click('#wAdd');
    expect(await text('#wList'), /EU-0 2111.*4 j 20:(49|50):\d\d/);
  });
  await test('Saisie invalide refusée', async () => {
    await type('#wLifetime', 'n’importe quoi'); await click('#wAdd');
    expect(await js('return document.querySelectorAll("#wList .countdown").length'), 1);
  });
  await test('Le wipe apparaît sur l’accueil', async () => { await go('/', 1200); expect(await text('#hCountdowns'), /EU-0 2111/); });

  console.log(C.b('\nImages'));
  await test('Les captures officielles Steam se chargent (accueil + galerie)', async () => {
    await go('/', 2500);
    const r = await js(`const imgs = [...document.querySelectorAll('#hGallery img')];
      await Promise.all(imgs.map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 8000); })));
      return { n: imgs.length, ok: imgs.filter(i => i.naturalWidth > 0).length }`);
    expect(r.n, 10, 'Images de galerie :');
    if (r.ok < r.n) throw new Error(`${r.n - r.ok} image(s) Steam non chargée(s) — connexion internet ?`);
  });
  await test('Galerie : clic → visionneuse, flèche → image suivante, Échap ferme', async () => {
    await click('[data-shot="0"]');
    expect(await js('return document.querySelector(".lightbox").hidden'), false);
    await js('document.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }))');
    expect(await text('.lightbox figcaption'), /2 \/ 10/);
    await js('document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))');
    expect(await js('return document.querySelector(".lightbox").hidden'), true);
    await shot('accueil-images');
  });
  await test('Chaque outil a sa bannière illustrée', async () => {
    for (const r of ['/collection', '/decodeur', '/shipments', '/cles', '/culture', '/joueurs', '/wipe']) {
      await go(r, 400);
      const ok = await js('const h = document.querySelector(".page-head.has-banner"); return !!h && getComputedStyle(h).backgroundImage.includes("steamstatic")');
      if (!ok) throw new Error('pas de bannière sur #' + r);
    }
  });
  await test('Collection : chaque objet a son icône du jeu, chargée', async () => {
    await go('/collection', 600);
    expect(await js('return document.querySelectorAll("#colSets .item img.thumb").length'), await js('return document.querySelectorAll("#colSets .item").length'), 'Icônes :');
    await js(`await Promise.all([...document.querySelectorAll('#set-B1 img.thumb')].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 8000); })));`);
    expect(await js('return [...document.querySelectorAll("#set-B1 img.thumb")].filter(i => i.naturalWidth > 0).length'), 4, 'Icônes chargées (set B1) :');
    await shot('collection-images');
  });
  await test('Collection : une image locale (img/items) remplace l’icône du jeu', async () => {
    await js('window.IMAGES.items["black-pirate-bottle"] = "favicon.svg"; location.hash = "#/outils"; await new Promise(r => setTimeout(r, 200)); location.hash = "#/collection"; await new Promise(r => setTimeout(r, 300));');
    expect(await js('return document.querySelector("#set-B1 img.thumb").getAttribute("src")'), 'favicon.svg');
  });
  await test('Culture : rendement — 6 vertes + lampe UV = 94 737 $/h', async () => {
    await js('localStorage.removeItem("robrunfr:grow")'); await go('/culture', 500);
    await click('.planter [data-fillp="unc"]');
    await click('.planter [data-mod="uv"]');
    expect(await js('return document.querySelectorAll(".planter .pslot.on").length'), 6, 'Plantes (les modules ne prennent pas de place) :');
    const t = await text('.planter [data-yield]');
    if (!t.includes('94,737')) throw new Error('rendement affiché : ' + t);
    expect(await js('return document.querySelector("#gTbl tr.best").dataset.combo'), 'fan,pump,uv', 'Meilleure combinaison :');
    await shot('culture-rendement');
  });
  await test('Culture : base à côté d’un réservoir = +50 % (142 105 $/h)', async () => {
    await click('#gRes');
    const t = await text('.planter [data-yield]');
    if (!t.includes('142,105')) throw new Error('rendement affiché avec réservoir : ' + t);
    await click('#gRes');
  });
  await test('Culture : rentabilité — salle + table + lampe UV = 15 récoltes', async () => {
    expect(await js('return !!document.querySelector("#gRoi .big") || getComputedStyle(document.querySelector("#gTbl th.amort")).display'), 'none', 'Rentabilité masquée par défaut :');
    await click('[data-roi-toggle]');
    const big = async () => js('return [...document.querySelectorAll("#gRoi .big")].map(e => e.textContent)');
    let b = await big();
    if (!b[0].includes('1,070,000') || !b[1].startsWith('15')) throw new Error('rentabilité affichée : ' + b.join(' | '));
    const t = await text('.planter [data-yield]');
    if (!t.includes('290,000') || !t.includes('5 récoltes')) throw new Error('rentabilité de la table : ' + t);
    await click('[data-roi="research"]');
    b = await big();
    if (!b[0].includes('390,000') || !b[1].startsWith('6')) throw new Error('sans recherche : ' + b.join(' | '));
    await click('[data-roi="research"]');
    expect(await js('return document.querySelector("#gTbl tr[data-combo=uv] .amort").textContent'), '44 réc.', 'Lampe UV amortie en :');
    await shot('culture-rentabilite');
    await click('[data-roi-toggle]');
    expect(await js('return !!document.querySelector("#gRoi .big")'), false, 'Rentabilité de nouveau masquée :');
  });
  await test('Culture : table, modules et récoltes illustrés', async () => {
    await go('/culture', 600);
    expect(await js('return document.querySelectorAll("#gTbl thead img").length'), 3, 'Icônes modules :');
    expect(await js('return document.querySelectorAll(".harvest img").length'), 3, 'Récoltes :');
    expect(await js('return !!document.querySelector(".grow-hero")'), true, 'Image de la table :');
  });
  await test('Clés : carte satellite chargée avec les 28 bâtiments', async () => {
    await js('localStorage.removeItem("robrunfr:keys")'); await go('/cles', 1200);
    await js(`const i = document.querySelector('#kInner .mapimg'); if (!i.complete) await new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 10000); });`);
    expect(await js('return document.querySelector("#kInner .mapimg").naturalWidth'), 4096, 'Largeur de la carte satellite :');
    expect(await js('return document.querySelectorAll("#kInner .map-pin").length'), 28, 'Points sur la carte :');
  });
  await test('Clés : clic sur un point → ajouté au casse', async () => {
    await click('#kInner [data-pin="pm-police"]');
    expect(await text('#kDrills'), '3');
  });
  await test('Clés : filtre quartier → la carte zoome sur le quartier', async () => {
    await click('[data-dist="down"]');
    const k = await js('return +getComputedStyle(document.getElementById("kInner")).getPropertyValue("--k")');
    if (!(k > 1.5)) throw new Error('zoom = ' + k);
    await shot('cles-satellite-downtown');
  });
  await test('Clés : molette → zoom, bouton ⟲ → vue d’ensemble', async () => {
    await click('[data-dist="all"]'); await click('[data-zoom="reset"]');
    await js(`const v = document.getElementById('kViewer'), r = v.getBoundingClientRect(); v.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true, cancelable: true }));`);
    expect(await js('return +getComputedStyle(document.getElementById("kInner")).getPropertyValue("--k")'), 1.25, 'Zoom :');
    await click('[data-zoom="reset"]');
    expect(await js('return +getComputedStyle(document.getElementById("kInner")).getPropertyValue("--k")'), 1, 'Zoom :');
  });
  await test('Clés : vue Plan (tuiles) chargée avec les points', async () => {
    await click('[data-view="flat"]');
    await js(`await new Promise(r => setTimeout(r, 2500));`);
    const r = await js('const t = [...document.querySelectorAll("#kTiles img")]; return { n: t.length, ok: t.filter(i => i.naturalWidth === 512).length, pins: document.querySelectorAll("#kInner .map-pin").length }');
    expect(r.n, 16, 'Tuiles :'); expect(r.ok, 16, 'Tuiles chargées :'); expect(r.pins, 28, 'Points :');
    await shot('cles-plan');
  });
  await test('Clés : 📍 d’un bâtiment centre la carte dessus', async () => {
    await click('[data-locate="dt-bank"]');
    const pos = await js('const p = document.querySelector("#kInner [data-pin=\\"dt-bank\\"]").getBoundingClientRect(), v = document.getElementById("kViewer").getBoundingClientRect(); return [Math.abs((p.left + p.width / 2) - (v.left + v.width / 2)), Math.abs((p.top + p.height / 2) - (v.top + v.height / 2))]');
    if (pos[0] > 30 || pos[1] > 30) throw new Error('banque à ' + pos.map(Math.round) + ' px du centre');
  });
  await test('Clés : vue « Monde » (carte officielle) et retour à Looty Bay', async () => {
    await click('[data-view="world"]');
    await js(`const i = document.querySelector('#kWorld img'); if (!i.complete) await new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 8000); });`);
    expect(await js('return document.querySelector("#kWorld img").naturalWidth'), 1920, 'Largeur :');
    await click('#kWorld .map-pin');
    expect(await js('return !!document.querySelector("#kInner .mapimg")'), true, 'Retour au satellite :');
  });

  console.log(C.b('\nInterface'));
  await test('Ctrl+K ouvre la recherche, « buletti » → Shipments', async () => {
    await js('document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true }))');
    expect(await js('return document.getElementById("palette").hidden'), false);
    await type('#paletteInput', 'buletti');
    await js('document.getElementById("paletteInput").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))');
    await sleep(700);
    expect(await js('return location.hash'), /shipments.*t=buletti/);
  });
  await test('Touche T bascule le thème', async () => {
    const before = await js('return document.documentElement.dataset.theme');
    await js('document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "t", bubbles: true }))');
    const after = await js('return document.documentElement.dataset.theme');
    if (before === after) throw new Error('thème inchangé');
    await go('/', 1000); await shot('theme-clair');
    await js('document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "t", bubbles: true }))');
  });
  await test('Favori : l’outil épinglé passe en tête', async () => {
    await go('/outils');
    await click('[data-fav="wipe"]');
    expect(await js('return document.querySelector("#tList .tool-card h3").innerText'), /wipe/);
    await click('[data-fav="wipe"]');
  });
  await test('Fichier data/players.json lisible', async () => {
    const r = await js('const r = await fetch("data/players.json"); return r.ok && Array.isArray(await r.json())');
    expect(r, true);
  });
  await test('Affichage mobile (390 px) sans débordement horizontal', async () => {
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    for (const r of ['/', '/collection', '/decodeur', '/shipments', '/armes', '/cles', '/culture', '/wipe']) {
      await go(r, 600);
      const over = await js('return document.documentElement.scrollWidth - window.innerWidth');
      if (over > 2) throw new Error(`#${r} déborde de ${over}px`);
      if (r !== '/') await shot('mobile' + r.replace('/', '-'));
    }
    await go('/', 800); await shot('mobile-accueil');
  });
  await test('Mobile : carte zoomée en pinçant à deux doigts', async () => {
    await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await js('localStorage.removeItem("robrunfr:keys")'); await go('/cles', 1200);
    await js('document.getElementById("kViewer").scrollIntoView({ block: "center" })'); await sleep(300);
    const r = await js('const r = document.getElementById("kViewer").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }');
    const touch = (type, pts) => send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    await touch('touchStart', [[r.x - 40, r.y], [r.x + 40, r.y]]);
    for (let i = 1; i <= 6; i++) { await touch('touchMove', [[r.x - 40 - i * 10, r.y], [r.x + 40 + i * 10, r.y]]); await sleep(16); }
    await touch('touchEnd', []);
    const k = await js('return +getComputedStyle(document.getElementById("kInner")).getPropertyValue("--k")');
    if (!(k > 2.2 && k < 2.8)) throw new Error('zoom après pincement = ' + k + ' (attendu ≈ 2,5)');
  });
  await test('Mobile : toucher un point → barre « Mini Drill » en bas', async () => {
    await click('[data-zoom="reset"]'); await sleep(200);
    const p = await js('const r = document.querySelector("#kInner [data-pin=\\"pm-police\\"]").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }');
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y, id: 0 }] });
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(400);
    expect(await js('return getComputedStyle(document.getElementById("kBar")).display'), 'flex', 'Barre :');
    expect(await text('#kBarN'), '3');
    await shot('mobile-cles');
  });
  await test('Mobile : culture — pinceau violet sur un emplacement', async () => {
    await js('localStorage.removeItem("robrunfr:grow")'); await go('/culture', 600);
    await click('.planter [data-brush="epic"]');
    await click('.planter [data-pslot="2"]');
    expect(await js('return document.querySelector(".planter [data-pslot=\\"2\\"]").className.includes("r-epic")'), true, 'Emplacement violet :');
    await click('.planter [data-pslot="2"]');
    expect(await js('return document.querySelector(".planter [data-pslot=\\"2\\"]").className.includes("on")'), false, 'Retouché → vide :');
    const over = await js('return document.documentElement.scrollWidth - window.innerWidth');
    if (over > 2) throw new Error('la page culture déborde de ' + over + 'px');
    await shot('mobile-culture');
    await send('Emulation.setTouchEmulationEnabled', { enabled: false });
    await send('Emulation.clearDeviceMetricsOverride');
  });
} catch (e) {
  fail++; console.log(C.ko('\nErreur fatale : ' + e.message));
} finally {
  console.log('\n' + (fail ? C.ko(`${fail} échec(s)`) : C.ok('Tout est bon')) + C.dim(` — ${pass} réussi(s). Captures : ${OUT}`));
  if (failures.length) failures.forEach(f => console.log(C.ko('  • ' + f)));
  try { ws?.close(); } catch {}
  browser.kill();
  server.close();
  await sleep(500);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
  process.exit(fail ? 1 : 0);
}
