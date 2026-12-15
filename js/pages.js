/* Pages : accueil, index des outils, paramètres */
(function () {
  const { store, esc, money, fmtDuration, fmtDate } = App;
  const { GAME } = DATA;

  const favs = () => store.get('favs', []);
  function toolCard(t) {
    const on = favs().includes(t.id);
    return `<a class="card tool-card" href="#${t.path}">
      <span class="tool-ico" aria-hidden="true">${t.icon}</span>
      <span><h3>${esc(t.title)}</h3><p>${esc(t.desc)}</p><div class="meta" data-meta="${t.id}">${t.meta ? t.meta() : ''}</div></span>
      <button class="fav ${on ? 'on' : ''}" data-fav="${t.id}" aria-label="${on ? 'Retirer des favoris' : 'Ajouter aux favoris'}" title="Favori">${on ? '★' : '☆'}</button>
    </a>`;
  }
  function sortedTools() {
    const f = favs();
    return [...App.tools].sort((a, b) => (f.includes(b.id) - f.includes(a.id)));
  }
  function bindFavs(el, rerender) {
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-fav]');
      if (!b) return;
      e.preventDefault();
      const f = favs(), id = b.dataset.fav;
      store.set('favs', f.includes(id) ? f.filter(x => x !== id) : [...f, id]);
      rerender();
    });
  }

  /* ---------- Accueil ---------- */
  App.page({
    path: '/', title: 'Accueil',
    render(el) {
      el.innerHTML = `
        <section class="hero has-img" style="--hero:url('${DATA.MEDIA.shot('jewelry', '1920x1080')}')">
          <h1>Préparez vos <span>casses</span> sur ROB RUN</h1>
          <p>Outils et repères en français pour ROB RUN, le jeu de braquage free-to-play de Kefir : table de collection, décodeurs, recherches Shipments, clés et coffres, culture, wipes et joueurs connectés. Tout s'enregistre dans votre navigateur.</p>
          <div class="facts">
            <span class="chip accent">Free-to-play</span>
            <span class="chip">Accès anticipé depuis le ${new Intl.DateTimeFormat(App.locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(GAME.earlyAccess)}</span>
            <span class="chip">Windows · Steam</span>
            <span class="chip">Serveurs EU & US-Est</span>
            <span class="chip">Wipe tous les ${GAME.wipeDays} jours</span>
            <span class="chip">Pas de version française</span>
          </div>
          <div class="row" style="margin-top:20px;position:relative;z-index:1">
            <button class="btn primary" data-palette>🔎 Chercher un objet, un lieu… <kbd style="margin-left:4px">Ctrl K</kbd></button>
            <a class="btn" href="${GAME.steam}" target="_blank" rel="noopener">Page Steam ↗</a>
          </div>
          <span class="credit">${esc(DATA.MEDIA.credit)}</span>
        </section>

        <div class="grid cols-4" id="hCountdowns"></div>

        <div class="section-title"><h2>Outils</h2><span class="small muted">☆ pour épingler en tête</span></div>
        <div class="grid cols-3" id="hTools"></div>

        <div class="section-title"><h2>En images</h2><span class="small muted">Captures officielles · cliquez pour agrandir</span></div>
        <div class="gallery" id="hGallery">${DATA.MEDIA.gallery.map(([k, cap], i) => `<button data-shot="${i}" aria-label="Agrandir : ${esc(cap)}"><img src="${DATA.MEDIA.shot(k)}" alt="${esc(cap)}" loading="lazy"><span>${esc(cap)}</span></button>`).join('')}</div>

        <div class="grid cols-2" style="margin-top:30px">
          <div class="card">
            <div class="card-title"><h2>Ma progression</h2><a class="small" href="#/parametres">Sauvegarder ›</a></div>
            <div id="hProgress"></div>
          </div>
          <div class="card">
            <div class="card-title"><h2>Dernière mise à jour</h2><span class="chip">${new Intl.DateTimeFormat(App.locale, { dateStyle: 'short', timeZone: 'UTC' }).format(GAME.lastUpdate.date)}</span></div>
            <h3>${esc(GAME.lastUpdate.title)}</h3>
            <p class="muted">${esc(GAME.lastUpdate.text)}</p>
            <p class="small faint" style="margin:0">Version ${GAME.lastUpdate.version}</p>
          </div>
        </div>`;

      const $ = s => el.querySelector(s);
      const renderTools = () => { $('#hTools').innerHTML = sortedTools().map(toolCard).join(''); };
      bindFavs(el, renderTools);
      el.addEventListener('click', e => {
        if (e.target.closest('[data-palette]')) App.openPalette();
        const g = e.target.closest('[data-shot]');
        if (g) App.lightbox(DATA.MEDIA.gallery.map(([k, cap]) => [DATA.MEDIA.shot(k, '1920x1080'), cap]), +g.dataset.shot);
      });

      function countdowns() {
        const o = App.nextOpenings();
        const now = Date.now();
        const cards = [
          { label: 'Prochain serveur EU', ts: o.eu, sub: fmtDate(o.eu), span: 86400000, href: '#/wipe' },
          { label: 'Prochain serveur US-Est', ts: o.us, sub: fmtDate(o.us), span: 86400000, href: '#/wipe' },
          { label: 'Fin de saison', ts: GAME.seasonEnd, sub: fmtDate(GAME.seasonEnd), span: 0, href: '#/wipe' },
        ];
        const w = App.wipeServers()[0];
        if (w) cards.push({ label: `Wipe · ${w.name}`, ts: w.wipe, sub: fmtDate(w.wipe), span: 7 * 86400000, href: '#/wipe', hot: w.rem < 86400000 });
        else {
          const ps = App.playersStatus();
          cards.push({ label: 'Joueurs en ligne', text: ps.last ? ps.last.count.toLocaleString(App.locale) : '—', sub: ps.last ? 'Steam, toutes régions' : 'relevé indisponible', href: '#/joueurs' });
        }
        App.growTimers().forEach(g => cards.push({ label: `🌿 ${g.t.name}`, ts: now + g.rem, sub: `prochaine récolte · ${Math.floor(g.p * 100)} %`, href: '#/culture' }));
        $('#hCountdowns').innerHTML = cards.map(c => {
          const rem = c.ts ? c.ts - now : 0;
          const p = c.span ? Math.max(0, Math.min(1, 1 - rem / c.span)) : 0;
          return `<a class="card countdown" href="${c.href}" style="color:inherit;text-decoration:none">
            <span class="stat"><span class="label">${esc(c.label)}</span></span>
            <div class="big" style="font-size:clamp(18px,1.85vw,26px);white-space:nowrap;${c.hot ? 'color:var(--danger)' : c.done ? 'color:var(--ok)' : ''}">${c.text ?? (c.done ? 'Prête' : fmtDuration(rem))}</div>
            <div class="small muted">${esc(c.sub)}</div>
            ${c.span ? `<div class="bar" style="width:${p * 100}%"></div>` : ''}
          </a>`;
        }).join('');
      }

      function progress() {
        const c = App.collectionSummary();
        const sh = store.get('shipments', { done: {} });
        const shDone = Object.keys(sh.done || {}).length;
        const k = store.get('keys', { sel: [] }).sel.length;
        const row = (label, val, pct, href) => `<a href="${href}" style="display:block;color:inherit;text-decoration:none;margin-bottom:14px">
          <div class="row" style="justify-content:space-between"><span>${label}</span><span class="mono small">${val}</span></div>
          ${pct != null ? `<div class="progress" style="margin-top:5px"><i style="width:${pct}%"></i></div>` : ''}</a>`;
        $('#hProgress').innerHTML =
          row('Sets de collection', `${c.done}/${c.sets} · ${money(c.reward)}`, c.done / c.sets * 100, '#/collection') +
          row('Objets de collection', `${c.have}/${c.items}`, c.have / c.items * 100, '#/collection') +
          row('Recherches Shipments cochées', `${shDone}`, null, '#/shipments') +
          row('Bâtiments dans l’itinéraire', `${k}`, null, '#/cles');
      }

      renderTools(); progress();
      App.every(countdowns);
      const off = App.on('players', countdowns);
      App.onLeave(off);
    },
  });

  /* ---------- Index des outils ---------- */
  App.page({
    path: '/outils', title: 'Outils',
    render(el) {
      el.innerHTML = `<div class="crumbs"><a href="#/">Accueil</a> › Outils</div>
        <div class="page-head"><div><h1>Tous les outils</h1><p>Les données sont communautaires et peuvent évoluer à chaque mise à jour du jeu. Vos saisies restent sur votre appareil.</p></div></div>
        <div class="grid cols-3" id="tList"></div>
        <div class="card flat" style="margin-top:24px">
          <h3>Raccourcis clavier</h3>
          <div class="grid cols-3 small">
            <span><kbd>Ctrl</kbd> + <kbd>K</kbd> ou <kbd>/</kbd> — recherche</span>
            <span><kbd>G</kbd> puis <kbd>H</kbd> — accueil</span>
            <span><kbd>1</kbd> à <kbd>7</kbd> — ouvrir un outil</span>
            <span><kbd>T</kbd> — thème clair / sombre</span>
          </div>
        </div>`;
      const render = () => { el.querySelector('#tList').innerHTML = sortedTools().map(toolCard).join(''); };
      bindFavs(el, render);
      render();
    },
  });

  /* ---------- Paramètres ---------- */
  App.page({
    path: '/parametres', title: 'Paramètres',
    render(el) {
      const zones = [
        [Intl.DateTimeFormat().resolvedOptions().timeZone, 'Heure de mon appareil'],
        ['Europe/Paris', 'Paris'], ['UTC', 'UTC'], ['America/New_York', 'New York (US-Est)'], ['Asia/Tokyo', 'Tokyo (JST)'],
      ].filter((z, i, a) => a.findIndex(x => x[0] === z[0]) === i);
      el.innerHTML = `<div class="crumbs"><a href="#/">Accueil</a> › Paramètres</div>
        <div class="page-head"><div><h1>Paramètres & sauvegarde</h1><p>Tout est stocké localement dans ce navigateur. Exportez un fichier pour passer d'un PC à l'autre ou garder une copie avant de vider le cache.</p></div></div>
        <div class="grid cols-2">
          <div class="card stack">
            <h3>Affichage</h3>
            <label class="field">Langue / Language
              <select id="sLang" data-noi18n>${Object.entries(App.LANGS).map(([k, l]) => `<option value="${k}" ${App.lang === k ? 'selected' : ''}>${l.name}</option>`).join('')}</select></label>
            <label class="field">Fuseau horaire des heures affichées
              <select id="sTz">${zones.map(([z, l]) => `<option value="${z}" ${App.tz() === z ? 'selected' : ''}>${l} — ${z}</option>`).join('')}</select></label>
            <div class="row"><span>Thème</span><div class="seg" id="sTheme"><button data-theme="dark">Sombre</button><button data-theme="light">Clair</button></div></div>
            <label class="switch"><input type="checkbox" id="sDock" ${store.get('dock', true) ? 'checked' : ''}> Afficher les minuteurs dans le coin de l'écran</label>
            <div class="row"><button class="btn" id="sNotif">🔔 Autoriser les notifications</button><span class="small muted" id="sNotifState"></span></div>
          </div>
          <div class="card stack">
            <h3>Sauvegarde</h3>
            <p class="small muted" style="margin:0">Collection, décodeurs, Shipments, itinéraire, tables de culture, serveurs suivis et préférences.</p>
            <div class="row">
              <button class="btn primary" id="sExport">⬇ Exporter (.json)</button>
              <label class="btn">⬆ Importer<input type="file" id="sImport" accept="application/json,.json" hidden></label>
            </div>
            <button class="btn danger" id="sReset">Effacer toutes mes données</button>
            <p class="small faint" style="margin:0">Astuce : après un wipe, pensez à décocher vos recherches Shipments.</p>
          </div>
        </div>`;
      const $ = s => el.querySelector(s);
      const syncTheme = () => el.querySelectorAll('#sTheme button').forEach(b => b.classList.toggle('on', b.dataset.theme === document.documentElement.dataset.theme));
      const notifState = () => { $('#sNotifState').textContent = !('Notification' in window) ? 'non pris en charge' : { granted: 'autorisées', denied: 'bloquées par le navigateur', default: 'pas encore demandées' }[Notification.permission]; };
      syncTheme(); notifState();
      $('#sLang').addEventListener('change', e => App.setLang(e.target.value));
      $('#sTz').addEventListener('change', e => { store.set('tz', e.target.value); App.toast('Fuseau : ' + e.target.value); });
      el.querySelector('#sTheme').addEventListener('click', e => { const b = e.target.closest('[data-theme]'); if (b) { App.setTheme(b.dataset.theme); syncTheme(); } });
      $('#sDock').addEventListener('change', e => store.set('dock', e.target.checked));
      $('#sNotif').addEventListener('click', async () => { if ('Notification' in window) await Notification.requestPermission(); notifState(); });
      $('#sExport').addEventListener('click', () => {
        const blob = new Blob([JSON.stringify({ app: 'planque-robrun', v: 1, date: new Date().toISOString(), data: store.all() }, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `planque-robrun-${new Date().toISOString().slice(0, 10)}.json`;
        a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        App.toast('Sauvegarde téléchargée');
      });
      $('#sImport').addEventListener('change', async e => {
        const f = e.target.files[0]; if (!f) return;
        try {
          const j = JSON.parse(await f.text());
          if (j.app !== 'planque-robrun' || typeof j.data !== 'object') throw new Error();
          Object.entries(j.data).forEach(([k, v]) => store.set(k, v));
          App.toast('Sauvegarde importée', 'ok');
          setTimeout(() => location.reload(), 600);
        } catch { App.toast('Fichier invalide'); }
      });
      $('#sReset').addEventListener('click', () => {
        if (!confirm(App.t('Effacer toutes les données enregistrées sur ce navigateur ?'))) return;
        store.clear(); App.toast('Données effacées'); setTimeout(() => location.reload(), 600);
      });
    },
  });
})();
