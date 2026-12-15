/* Démarrage : routeur, navigation, thème, palette, dock, raccourcis */
(function () {
  const { store, esc, fmtDuration } = App;
  const view = document.getElementById('view');
  const nav = document.getElementById('mainnav');

  /* ---------- Thème ---------- */
  /* ---------- Langue ---------- */
  const langSel = document.getElementById('langSel');
  langSel.innerHTML = Object.entries(App.LANGS).map(([k, l]) => `<option value="${k}" ${App.lang === k ? 'selected' : ''} title="${l.name}">${k.toUpperCase()}</option>`).join('');
  langSel.addEventListener('change', () => App.setLang(langSel.value));

  App.setTheme = t => { document.documentElement.dataset.theme = t; store.set('theme', t); App.emit('theme', t); };
  const toggleTheme = () => App.setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  document.getElementById('themeBtn').addEventListener('click', toggleTheme);

  /* ---------- Navigation ---------- */
  const NAV = [['/', 'Accueil'], ...App.tools.map(t => [t.path, shortName(t)]), ['/parametres', 'Paramètres']];
  function shortName(t) {
    return { collection: 'Collection', decoder: 'Décodeurs', shipments: 'Shipments', weapons: 'Armes', keys: 'Clés', grow: 'Culture', players: 'Joueurs', wipe: 'Wipe' }[t.id] || t.title;
  }
  nav.innerHTML = NAV.map(([p, l]) => `<a href="#${p}" data-path="${p}">${l}</a>`).join('');
  const menuBtn = document.getElementById('menuBtn');
  menuBtn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open);
  });

  /* ---------- Routeur (hash) ---------- */
  function parse() {
    const h = location.hash.replace(/^#/, '') || '/';
    const [path, qs] = h.split('?');
    return { path: path || '/', params: Object.fromEntries(new URLSearchParams(qs || '')) };
  }
  function route() {
    const { path, params } = parse();
    const page = App.pages[path];
    App._leave();
    nav.classList.remove('open');
    nav.querySelectorAll('a').forEach(a => a.classList.toggle('active', a.dataset.path === path));
    const box = document.createElement('div');
    view.replaceChildren(box);
    view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter');
    if (!page) {
      box.innerHTML = `<div class="empty" style="margin-top:40px"><h2>Page introuvable</h2><p>Cette adresse n'existe pas.</p><a class="btn primary" href="#/">Retour à l'accueil</a></div>`;
      document.title = 'Introuvable — Planque';
      return;
    }
    document.title = (path === '/' ? 'Planque — Outils ROB RUN en français' : `${page.title} — Planque · ROB RUN`);
    try { page.render(box, params); } catch (e) { console.error(e); box.innerHTML = `<div class="empty">Une erreur est survenue : ${esc(e.message)}</div>`; }
    // Bannière illustrée (capture officielle) en tête des outils
    const shotKey = DATA.MEDIA.tools[page.id];
    const head = box.querySelector('.page-head');
    if (shotKey && head) {
      head.classList.add('has-banner');
      head.style.setProperty('--banner', `url("${DATA.MEDIA.shot(shotKey, '1920x1080')}")`);
      head.insertAdjacentHTML('beforeend', `<span class="credit">${esc(DATA.MEDIA.credit)}</span>`);
    }
    if (!params.q && !params.t && !params.b) window.scrollTo({ top: 0 });
    App.emit('route', path);
  }
  window.addEventListener('hashchange', route);
  App.go = h => { location.hash = h; };

  /* ---------- Palette de commandes ---------- */
  const pal = document.getElementById('palette'), pin = document.getElementById('paletteInput'), plist = document.getElementById('paletteList');
  let entries = [], shown = [], sel = 0;
  function buildEntries() {
    const base = [
      { title: 'Accueil', sub: 'Comptes à rebours et progression', href: '#/', kind: 'Page', icon: '🏠' },
      ...App.tools.map(t => ({ title: t.title, sub: t.desc, href: '#' + t.path, kind: 'Outil', icon: t.icon, kw: t.keywords })),
      { title: 'Paramètres & sauvegarde', sub: 'Fuseau, thème, export / import', href: '#/parametres', kind: 'Page', icon: '⚙️' },
      { title: 'Basculer le thème clair / sombre', sub: 'Raccourci : T', action: toggleTheme, kind: 'Action', icon: '🌓' },
    ];
    const extra = App.tools.flatMap(t => t.search ? t.search() : []);
    // Titres traduits ; le texte français reste cherchable
    entries = [...base, ...extra].map(e => App.lang === 'fr' ? e : { ...e, title: App.t(e.title), sub: App.t(e.sub || ''), kw: `${e.kw || ''} ${e.title} ${e.sub || ''}` });
  }
  const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  function filter() {
    const q = norm(pin.value.trim());
    if (!q) shown = entries.filter(e => e.kind !== 'Objet' && e.kind !== 'Shipments' && e.kind !== 'Lieu' && e.kind !== 'Bâtiment');
    else {
      const words = q.split(/\s+/);
      shown = entries.map(e => {
        const hay = norm(e.title + ' ' + e.sub + ' ' + (e.kw || ''));
        if (!words.every(w => hay.includes(w))) return null;
        const t = norm(e.title);
        return { e, score: (t.startsWith(q) ? 0 : t.includes(q) ? 1 : 2) + (e.kind === 'Outil' ? -0.5 : 0) };
      }).filter(Boolean).sort((a, b) => a.score - b.score).map(x => x.e).slice(0, 40);
    }
    sel = 0; renderList();
  }
  function renderList() {
    plist.innerHTML = shown.length ? shown.map((e, i) => `<li role="option" data-i="${i}" class="${i === sel ? 'sel' : ''}" aria-selected="${i === sel}">
      <span class="pi">${e.icon || '•'}</span><span class="pt">${esc(e.title)}<small>${esc(e.sub || '')}</small></span><span class="pk">${e.kind}</span></li>`).join('')
      : '<li style="cursor:default"><span class="pt muted">Aucun résultat</span></li>';
    plist.querySelector('.sel')?.scrollIntoView({ block: 'nearest' });
  }
  function choose(i) {
    const e = shown[i]; if (!e) return;
    App.closePalette();
    if (e.action) e.action();
    else if (location.hash === e.href) route(); else location.hash = e.href;
  }
  App.openPalette = () => { buildEntries(); pal.hidden = false; pin.value = ''; filter(); pin.focus(); };
  App.closePalette = () => { pal.hidden = true; };
  document.getElementById('openPalette').addEventListener('click', App.openPalette);
  pin.addEventListener('input', filter);
  pin.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(shown.length - 1, sel + 1); renderList(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); renderList(); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(sel); }
  });
  plist.addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) choose(+li.dataset.i); });
  plist.addEventListener('mousemove', e => { const li = e.target.closest('[data-i]'); if (li && +li.dataset.i !== sel) { sel = +li.dataset.i; renderList(); } });
  pal.addEventListener('click', e => { if (e.target === pal) App.closePalette(); });

  /* ---------- Visionneuse d'images ---------- */
  const lb = document.createElement('div');
  lb.className = 'lightbox'; lb.hidden = true;
  lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Image agrandie');
  lb.innerHTML = `<figure><img alt=""><figcaption></figcaption></figure>
    <button class="lb-btn lb-prev" aria-label="Précédente">‹</button><button class="lb-btn lb-next" aria-label="Suivante">›</button>
    <button class="lb-btn lb-close" aria-label="Fermer">×</button>`;
  document.body.appendChild(lb);
  let lbList = [], lbIdx = 0;
  const lbShow = () => {
    const [src, cap] = lbList[lbIdx];
    lb.querySelector('img').src = src;
    lb.querySelector('img').alt = cap;
    lb.querySelector('figcaption').textContent = `${cap} — ${lbIdx + 1} / ${lbList.length}`;
    lb.querySelectorAll('.lb-prev,.lb-next').forEach(b => b.hidden = lbList.length < 2);
  };
  App.lightbox = (list, i = 0) => { lbList = list; lbIdx = i; lbShow(); lb.hidden = false; lb.querySelector('.lb-close').focus(); };
  const lbMove = d => { lbIdx = (lbIdx + d + lbList.length) % lbList.length; lbShow(); };
  lb.addEventListener('click', e => {
    if (e.target.closest('.lb-prev')) lbMove(-1);
    else if (e.target.closest('.lb-next')) lbMove(1);
    else if (e.target.closest('.lb-close') || e.target === lb) lb.hidden = true;
  });
  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') lb.hidden = true;
    else if (e.key === 'ArrowLeft') lbMove(-1);
    else if (e.key === 'ArrowRight') lbMove(1);
    e.stopImmediatePropagation();
  }, true);

  /* ---------- Raccourcis ---------- */
  let gPending = 0;
  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.hidden ? App.openPalette() : App.closePalette(); return; }
    if (e.key === 'Escape' && !pal.hidden) { App.closePalette(); return; }
    if (typing || e.ctrlKey || e.metaKey || e.altKey || !pal.hidden) return;
    if (e.key === '/') { e.preventDefault(); App.openPalette(); }
    else if (e.key.toLowerCase() === 't') toggleTheme();
    else if (e.key.toLowerCase() === 'g') gPending = Date.now();
    else if (e.key.toLowerCase() === 'h' && Date.now() - gPending < 1000) location.hash = '#/';
    else if (/^[1-9]$/.test(e.key) && App.tools[+e.key - 1]) location.hash = '#' + App.tools[+e.key - 1].path;
  });

  /* ---------- Dock (minuteurs flottants) ---------- */
  const dock = document.getElementById('dock');
  const dismissed = new Set();
  function renderDock() {
    if (!store.get('dock', true)) { dock.innerHTML = ''; return; }
    const { path } = parse();
    const items = [];
    if (path !== '/culture') App.growTimers().forEach(g => items.push({
      id: 'g' + g.t.id, href: '#/culture', ico: '🌿', label: g.t.name, ready: false,
      t: fmtDuration(g.rem).replace(/^00:/, ''),
    }));
    if (path !== '/wipe' && path !== '/') {
      const w = App.wipeServers()[0];
      if (w && w.rem > 0 && w.rem < 86400000) items.push({ id: 'w' + w.id, href: '#/wipe', ico: '⏳', label: 'Wipe ' + w.name, t: fmtDuration(w.rem) });
    }
    dock.innerHTML = items.filter(i => !dismissed.has(i.id)).map(i => `<a class="dock-item ${i.ready ? 'ready' : ''}" href="${i.href}">
      <span class="ico">${i.ico}</span><span><span class="small muted">${esc(i.label)}</span><br><span class="t">${i.t}</span></span>
      <button class="dock-close" data-dismiss="${i.id}" aria-label="Masquer">×</button></a>`).join('');
  }
  dock.addEventListener('click', e => {
    const b = e.target.closest('[data-dismiss]');
    if (b) { e.preventDefault(); dismissed.add(b.dataset.dismiss); renderDock(); }
  });
  App.everyGlobal(renderDock);
  App.on('route', renderDock);

  /* Mise à jour des méta des cartes d'outils */
  App.everyGlobal(() => document.querySelectorAll('[data-meta]').forEach(m => {
    const t = App.tools.find(x => x.id === m.dataset.meta);
    if (t?.meta) { const v = t.meta(); if (m.innerHTML !== v) m.innerHTML = v; }
  }));

  /* Sync entre onglets */
  window.addEventListener('storage', e => { if (e.key && e.key.startsWith('robrunfr:') && e.key !== 'robrunfr:players:range') route(); });

  route();
})();
