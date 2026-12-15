/* Langues : le site est écrit en français ; les autres langues sont des dictionnaires
   (js/i18n/<langue>.js) « texte français → traduction », appliqués à la page affichée.
   Dans une clé, {0}, {1}… remplacent une partie variable (nombre, nom…), reprise telle quelle
   (ou traduite si elle figure elle-même dans le dictionnaire). */
(function () {
  const LANGS = {
    fr: { name: 'Français', locale: 'fr-FR', day: 'j' },
    en: { name: 'English', locale: 'en-US', day: 'd' },
    es: { name: 'Español', locale: 'es-ES', day: 'd' },
    de: { name: 'Deutsch', locale: 'de-DE', day: 'T' },
  };
  const detect = () => {
    for (const l of navigator.languages || [navigator.language || '']) {
      const k = String(l).slice(0, 2).toLowerCase();
      if (LANGS[k]) return k;
    }
    return 'en';
  };
  let lang = App.store.get('lang', null);
  if (!LANGS[lang]) lang = detect();

  const dict = {};
  let exact = null, patterns = null;
  const cache = new Map();
  window.I18N_ADD = (l, d) => {
    if (l !== lang) return;
    Object.assign(dict, d);
    exact = null; cache.clear();
    if (App.translateDom) App.translateDom(document.documentElement);
  };
  // Charge le dictionnaire avant les scripts suivants (ordre conservé)
  if (lang !== 'fr') document.write(`<script src="js/i18n/${lang}.js"><\/script>`);

  document.documentElement.lang = lang;
  Object.assign(App, {
    LANGS, lang, locale: LANGS[lang].locale, dayUnit: LANGS[lang].day,
    setLang(l) { if (!LANGS[l] || l === lang) return; App.store.set('lang', l); location.reload(); },
  });

  /* ---------- Recherche d'une traduction ---------- */
  function compile() {
    exact = new Map(); patterns = [];
    for (const [k, v] of Object.entries(dict)) {
      const key = k.replace(/\s+/g, ' ').trim();
      if (!/\{\d+\}/.test(key)) { exact.set(key, v); continue; }
      const parts = key.split(/\{(\d+)\}/);
      const order = [];
      let src = '^';
      parts.forEach((p, i) => {
        if (i % 2) { order.push(+p); src += '([\\s\\S]*?)'; }
        else src += p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      });
      const lit = parts.filter((_, i) => !(i % 2)).join('');
      if (lit.replace(/[^\p{L}]/gu, '').length < 2) continue;
      patterns.push({ re: new RegExp(src + '$', 'u'), order, out: v, weight: lit.length });
    }
    patterns.sort((a, b) => b.weight - a.weight);
  }
  function lookup(s, depth = 0) {
    if (exact.has(s)) return exact.get(s);
    if (depth > 1) return null;
    for (const p of patterns) {
      const m = p.re.exec(s);
      if (!m) continue;
      const vals = [];
      p.order.forEach((n, i) => { vals[n] = m[i + 1]; });
      return p.out.replace(/\{(\d+)\}/g, (_, n) => {
        const v = vals[+n] ?? '';
        const t = v.trim() ? lookup(v.trim(), depth + 1) : null;
        return t == null ? v : v.replace(v.trim(), t);
      });
    }
    // « › Décodeurs », « · Fusil à pompe » : symbole en tête
    const pre = /^([^\p{L}\d(«“"]+)(\p{L}[\s\S]*)$/u.exec(s);
    if (pre) { const t = lookup(pre[2], depth + 1); if (t != null) return pre[1] + t; }
    // « Alcools · Basique », « Wipe — EU » : chaque morceau traduit séparément
    for (const sep of [' · ', ' — ', ' › ', ' / ']) {
      if (!s.includes(sep)) continue;
      let hit = false;
      const out = s.split(sep).map(p => { const t = p.trim() ? lookup(p.trim(), depth + 1) : null; if (t != null) hit = true; return t ?? p; });
      if (hit) return out.join(sep);
    }
    return null;
  }
  /* Texte traduit, ou null s'il n'y a rien à traduire */
  function tr(s) {
    if (lang === 'fr' || !s || !/\p{L}/u.test(s)) return null;
    if (cache.has(s)) return cache.get(s);
    if (!exact) compile();
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
    const out = lookup(m[2].replace(/\s+/g, ' '));
    const res = out == null ? null : m[1] + out + m[3];
    if (cache.size > 4000) cache.clear();
    cache.set(s, res);
    return res;
  }
  /* App.t('texte {0}', a) : traduit un texte destiné à autre chose que la page (presse-papiers, dialogue, canvas…) */
  App.t = (s, ...args) => {
    let out = tr(String(s)) ?? String(s);
    if (args.length) out = out.replace(/\{(\d+)\}/g, (x, n) => (args[n] ?? x));
    return out;
  };

  if (lang === 'fr') return;

  /* ---------- Traduction de la page affichée ---------- */
  const ATTRS = ['title', 'placeholder', 'aria-label', 'alt'];
  const SKIP = /^(SCRIPT|STYLE|TEXTAREA|CODE)$/;
  const skipped = el => !el || SKIP.test(el.nodeName) || el.isContentEditable || (el.closest && el.closest('[data-noi18n]'));
  function text(node) {
    if (skipped(node.parentElement)) return;
    const t = tr(node.data);
    if (t != null && t !== node.data) node.data = t;
  }
  function attrs(el) {
    if (skipped(el)) return;
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (v) { const t = tr(v); if (t != null && t !== v) el.setAttribute(a, t); }
    }
  }
  function walk(root) {
    if (root.nodeType === 3) return text(root);
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (skipped(root)) return; attrs(root); }
    const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) n.nodeType === 3 ? text(n) : attrs(n);
  }
  App.translateDom = walk;
  walk(document.documentElement);
  new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'childList') m.addedNodes.forEach(walk);
      else if (m.type === 'characterData') text(m.target);
      else if (m.type === 'attributes') attrs(m.target);
    }
  }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
})();
