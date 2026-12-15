/* Wipe : compte à rebours par serveur + horaires d'ouverture */
(function () {
  const { store, esc, fmtDuration, fmtDate, nextDaily } = App;
  const { SERVERS, GAME } = DATA;
  const WEEK = GAME.wipeDays * 86400000;

  const getServers = () => store.get('wipe:servers', []);
  App.wipeServers = () => getServers().map(s => ({ ...s, wipe: s.openTs + WEEK, rem: s.openTs + WEEK - Date.now() }));
  App.nextOpenings = () => ({
    eu: nextDaily(SERVERS.eu.tz, SERVERS.eu.hour),
    us: nextDaily(SERVERS.us.tz, SERVERS.us.hour),
  });

  function parseLifetime(str) {
    const re = /(\d+(?:[.,]\d+)?)\s*(d|j|h|m)/gi;
    let ms = 0, m, found = false;
    while ((m = re.exec(str))) {
      found = true;
      const v = parseFloat(m[1].replace(',', '.'));
      ms += v * { d: 86400000, j: 86400000, h: 3600000, m: 60000 }[m[2].toLowerCase()];
    }
    return found ? ms : null;
  }

  App.tool({
    id: 'wipe', path: '/wipe', icon: '⏳', title: 'Compte à rebours du wipe',
    desc: 'Entrez le LIFETIME de votre serveur : on calcule l’heure exacte de son wipe.',
    meta: () => { const s = App.wipeServers()[0]; return s ? `${esc(s.name)} : ${fmtDuration(s.rem, { short: true })}` : 'Wipe tous les 7 jours'; },
    keywords: 'wipe serveur reset lifetime saison eu us first timers veterans',
    render(el) {
      el.innerHTML = `
        <div class="crumbs"><a href="#/">Accueil</a> › <a href="#/outils">Outils</a> › Wipe</div>
        <div class="page-head"><div>
          <h1>Compte à rebours du wipe</h1>
          <p>Chaque serveur est remis à zéro 7 jours après son ouverture. Recopiez la durée <strong>LIFETIME</strong> affichée en jeu (ex. <span class="mono">2d 3h 10m</span>) : ouverture = maintenant − LIFETIME, wipe = ouverture + 7 jours. Heures affichées en ${App.tzLabel()}.</p>
        </div></div>
        <div class="split">
          <div class="stack">
            <div id="wList" class="stack"></div>
            <div class="card">
              <h3>Ajouter un serveur</h3>
              <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px">
                <label class="field">Nom / ID du serveur<input type="text" id="wName" placeholder="ex. EU-0 2111, San Springs"></label>
                <label class="field">Région<select id="wRegion"><option value="eu">EU</option><option value="us">US-Est</option></select></label>
                <label class="field">Type<select id="wType">${SERVERS.types.map(t => `<option value="${t.id}">${t.label}</option>`).join('')}</select></label>
              </div>
              <div class="seg" id="wMode" style="margin:14px 0 10px"><button data-mode="life" class="on">Depuis le LIFETIME</button><button data-mode="date">Depuis la date d'ouverture</button></div>
              <div id="wLife"><label class="field">LIFETIME affiché en jeu<input type="text" id="wLifetime" placeholder="ex. 2d 3h 10m" class="mono"></label><div class="small faint" id="wPreview" style="margin-top:6px"></div></div>
              <div id="wDate" hidden><label class="field">Ouverture du serveur (heure de votre appareil)<input type="datetime-local" id="wOpen"></label></div>
              <button class="btn primary" id="wAdd" style="margin-top:12px">Enregistrer</button>
              <p class="small faint" style="margin:10px 0 0">Le wipe à 7 jours pile n'est pas confirmé officiellement. Avec un LIFETIME en minutes, l'erreur est d'environ 1 minute ; avec des jours seuls, jusqu'à 1 jour.</p>
            </div>
          </div>
          <aside class="stack sticky">
            <div class="card">
              <h3>Ouverture des nouveaux serveurs</h3>
              <div id="wOpenings"></div>
              <p class="small faint" style="margin:10px 0 0">EU : tous les jours à 17 h UTC. US-Est : tous les jours à 20 h (heure de New York). En période d'affluence, des serveurs supplémentaires ouvrent environ toutes les heures.</p>
            </div>
            <div class="card">
              <h3>Fin de saison</h3>
              <div class="big" id="wSeason" style="font-size:28px"></div>
              <div class="small muted">${fmtDate(GAME.seasonEnd, { year: 'numeric' })}</div>
            </div>
            <div class="card flat small">
              <h3>Types de serveurs</h3>
              ${SERVERS.types.map(t => `<p style="margin:0 0 8px"><strong>${t.label}</strong> — <span class="muted">${t.desc}</span></p>`).join('')}
            </div>
          </aside>
        </div>`;

      const $ = s => el.querySelector(s);
      let mode = 'life';

      function renderList() {
        const list = App.wipeServers();
        $('#wList').innerHTML = list.length ? list.map((s, i) => {
          const p = Math.min(1, Math.max(0, 1 - s.rem / WEEK));
          const type = SERVERS.types.find(t => t.id === s.type)?.label || '';
          return `<div class="card countdown" data-sid="${s.id}">
            <div class="card-title"><div><h3>${i === 0 ? '⭐ ' : ''}${esc(s.name)}</h3><div class="row small" style="gap:6px"><span class="chip">${SERVERS[s.region]?.label || ''}</span>${type ? `<span class="chip">${type}</span>` : ''}</div></div>
              <div class="row">${i ? `<button class="btn sm ghost" data-main="${s.id}" title="Mettre en avant">☆</button>` : ''}<button class="btn sm ghost" data-rm="${s.id}" title="Supprimer">✕</button></div></div>
            <div class="big" data-cd>${s.rem > 0 ? fmtDuration(s.rem) : 'Wipé'}</div>
            <div class="small muted">Wipe le <strong>${fmtDate(s.wipe)}</strong> · ouvert le ${fmtDate(s.openTs)}</div>
            <div class="bar" style="width:${p * 100}%;${s.rem < 86400000 ? 'background:var(--danger)' : ''}"></div>
          </div>`;
        }).join('') : `<div class="empty">Aucun serveur enregistré. Ajoutez le vôtre ci-dessous pour suivre son wipe (affiché aussi sur l'accueil et dans le coin de l'écran).</div>`;
      }

      function tick() {
        App.wipeServers().forEach(s => {
          const c = el.querySelector(`[data-sid="${s.id}"] [data-cd]`);
          if (c) c.textContent = s.rem > 0 ? fmtDuration(s.rem) : 'Wipé';
        });
        const o = App.nextOpenings();
        $('#wOpenings').innerHTML = [['eu', 'EU'], ['us', 'US-Est']].map(([k, l]) => `
          <div class="row" style="justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line)">
            <span><strong>${l}</strong><br><span class="small muted">${fmtDate(o[k])}</span></span>
            <span class="mono" style="font-size:18px">${fmtDuration(o[k] - Date.now())}</span></div>`).join('');
        $('#wSeason').textContent = fmtDuration(GAME.seasonEnd - Date.now());
        const ms = parseLifetime($('#wLifetime').value);
        $('#wPreview').textContent = ms ? `→ ouvert le ${fmtDate(Date.now() - ms)}, wipe le ${fmtDate(Date.now() - ms + WEEK)}` : '';
      }

      el.addEventListener('click', e => {
        const t = e.target.closest('[data-mode],[data-rm],[data-main]');
        if (!t) return;
        if (t.dataset.mode) {
          mode = t.dataset.mode;
          el.querySelectorAll('#wMode button').forEach(b => b.classList.toggle('on', b === t));
          $('#wLife').hidden = mode !== 'life'; $('#wDate').hidden = mode !== 'date';
        } else if (t.dataset.rm) { store.set('wipe:servers', getServers().filter(s => s.id !== t.dataset.rm)); renderList(); }
        else if (t.dataset.main) {
          const list = getServers(); const i = list.findIndex(s => s.id === t.dataset.main);
          list.unshift(...list.splice(i, 1)); store.set('wipe:servers', list); renderList();
        }
      });
      $('#wLifetime').addEventListener('input', tick);
      $('#wAdd').addEventListener('click', () => {
        let openTs;
        if (mode === 'life') {
          const ms = parseLifetime($('#wLifetime').value);
          if (ms == null) return App.toast('Format attendu : 2d 3h 10m');
          if (ms > WEEK) return App.toast('Un LIFETIME dépasse rarement 7 jours : vérifiez la saisie');
          openTs = Date.now() - ms;
        } else {
          openTs = new Date($('#wOpen').value).getTime();
          if (!openTs) return App.toast('Choisissez une date d\'ouverture');
        }
        const region = $('#wRegion').value;
        const name = $('#wName').value.trim() || `${SERVERS[region].label} ${new Date(openTs).toLocaleDateString(App.locale)}`;
        const list = getServers();
        list.push({ id: Math.random().toString(36).slice(2, 8), name, region, type: $('#wType').value, openTs });
        store.set('wipe:servers', list);
        $('#wLifetime').value = ''; $('#wName').value = '';
        renderList(); tick();
        App.toast('Serveur enregistré');
      });

      renderList();
      App.every(tick);
    },
  });
})();
