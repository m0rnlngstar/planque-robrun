/* Minuteur de culture (plusieurs tables) */
(function () {
  const IC = window.ICONS?.grow || {};
  const modImg = (id, cls = 'ico-sm') => App.gameImg(IC[id], cls);
  const { store, esc, fmtDuration, fmtDate, fmtTime } = App;
  const { GROW } = DATA;

  const dur = mods => GROW.baseMin * 60000 * (1 - mods.reduce((a, id) => a + (GROW.mods.find(m => m.id === id)?.bonus || 0), 0));
  /* La plante repousse toute seule après chaque récolte : l'avancement total compte les cycles (3,4 = 3 récoltes + 40 %) */
  const total = (t, now = Date.now()) => t.anchor == null ? 0 : t.p0 + (now - t.anchor) / dur(t.mods);
  const harvests = (t, now) => Math.floor(total(t, now));
  const prog = (t, now) => { const x = total(t, now); return x - Math.floor(x); };
  const remaining = (t, now = Date.now()) => (1 - prog(t, now)) * dur(t.mods);
  const newTable = i => ({ id: Math.random().toString(36).slice(2, 8), name: 'Table ' + i, mods: [], plants: [], anchor: null, p0: 0, nh: 0 });

  /* Rendement : 6 plantes par table (les modules ne prennent pas d'emplacement), ~3 sachets chacune (4,5 à côté d'un réservoir) */
  const ST = Object.fromEntries(GROW.strains.map((s, i) => [s.key, { ...s, img: (IC.harvest || [])[i] }]));
  const plantsOf = t => (t.plants || []).slice(0, GROW.slots);
  const yieldOf = (t, reservoir) => {
    const per = reservoir ? GROW.bags.reservoir : GROW.bags.avg;
    const ps = plantsOf(t).filter(Boolean);
    const bags = ps.length * per, cash = ps.reduce((a, k) => a + ST[k].price * per, 0);
    const perHour = 3600000 / dur(t.mods);
    return { plants: ps.length, bags, cash, bagsH: bags * perHour, cashH: cash * perHour };
  };
  const num = (n, d = 1) => n.toLocaleString(App.locale, { maximumFractionDigits: d });
  const fmtH = ms => {
    const m = Math.max(1, Math.round(ms / 60000));
    if (m < 60) return m + ' min';
    const h = Math.floor(m / 60), r = m % 60;
    return h >= 48 ? `${num(h / 24)} jours` : `${h} h${r ? ' ' + String(r).padStart(2, '0') : ''}`;
  };
  const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;

  /* Rentabilité : ce qu'on a acheté, remboursé par les sachets revendus */
  const roiOpts = s => ({ room: true, research: true, bushes: false, ...(s.roi || {}) });
  const modsCost = (mods, research) => mods.reduce((a, id) => { const m = GROW.mods.find(x => x.id === id); return a + (m ? m.buy + (research ? m.research : 0) : 0); }, 0);
  function investment(s) {
    const o = roiOpts(s), C = GROW.costs, lines = [];
    // research : payée une seule fois, quel que soit le nombre d'exemplaires
    const add = (label, qty, unit, research = 0) => {
      if (!qty) return;
      const r = o.research ? research : 0;
      lines.push({ label, qty, buy: qty * unit, research: r, total: qty * unit + r });
    };
    if (o.room) add('Salle de culture', Math.ceil(s.tables.length / GROW.maxTables), C.room.buy, C.room.research);
    add('Table de culture', s.tables.length, C.table.buy, C.table.research);
    GROW.mods.forEach(m => add(m.name, s.tables.filter(t => t.mods.includes(m.id)).length, m.buy, m.research));
    if (o.bushes) GROW.strains.forEach(st => add(`Plante ${App.t(st.color).toLowerCase()}`, s.tables.reduce((a, t) => a + plantsOf(t).filter(k => k === st.key).length, 0), st.bush));
    return { lines, total: lines.reduce((a, l) => a + l.total, 0) };
  }
  /* Nombre de récoltes pour rembourser `cost` avec un gain de `perHarvest` par récolte */
  const harvestsFor = (cost, perHarvest) => cost <= 0 ? 0 : Math.ceil(cost / perHarvest - 1e-9);

  const get = () => {
    const s = store.get('grow', null);
    if (s && s.tables?.length) return s;
    const init = { tables: [newTable(1)] };
    store.set('grow', init);
    return init;
  };
  const put = s => store.set('grow', s);

  /* Exposé pour le dock et l'accueil */
  App.growTimers = () => get().tables.filter(t => t.anchor != null).map(t => ({ t, rem: remaining(t), p: prog(t) }));

  /* Notification à maturité (même hors de la page) */
  App.everyGlobal(() => {
    const s = get();
    let changed = false;
    s.tables.forEach(t => {
      if (t.anchor == null) return;
      const h = harvests(t);
      if (h > (t.nh || 0)) {
        t.nh = h; changed = true;
        App.notify('🌿 Récolte prête', `${t.name} : récolte n°${h}, la suivante repousse déjà.`);
      }
    });
    if (changed) put(s);
  });

  App.tool({
    id: 'grow', path: '/culture', icon: '🌿', title: 'Minuteur de culture',
    desc: 'Suivez plusieurs tables de culture en parallèle, avec modules et alerte à la récolte.',
    meta: () => { const a = App.growTimers(); return a.length ? `${a.length} table(s) en cours` : 'Base 60 min · 30 min tout équipé'; },
    keywords: 'cannabis culture plante timer minuteur recolte ventilateur pompe uv',
    render(el) {
      el.innerHTML = `
        <div class="crumbs"><a href="#/">Accueil</a> › <a href="#/outils">Outils</a> › Culture</div>
        <div class="page-head"><div>
          <h1>Minuteur de culture</h1>
          <p>Une plante pousse en 60 min sans module. Chaque module retire un pourcentage du temps de base : ventilateur −12 %, pompe à eau −14 %, lampe UV −24 %. Tout équipé : 60 × (1 − 0,50) = 30 min. Changer de module en cours de pousse recalcule le reste au nouveau rythme. Après chaque récolte, la plante repousse toute seule.</p>
        </div>
          <div class="row"><button class="btn" id="gNotif">🔔 Activer les notifications</button><button class="btn primary" id="gAdd">+ Ajouter une table</button></div>
        </div>
        <div class="card yield-sum" id="gSum"></div>
        <div class="grid cols-2" id="gTables"></div>
        <div class="card roi" id="gRoi"></div>
        <div class="split" style="margin-top:20px">
          <div class="card">
            <h3>Temps de pousse selon les modules</h3>
            <div class="tbl-wrap"><table class="tbl grow-tbl" id="gTbl"><thead><tr>${GROW.mods.map(m => `<th class="mcol" title="${m.name}">${modImg(m.id, 'ico')}<span>${m.name}</span></th>`).join('')}<th class="num">Réduction</th><th class="num">Durée</th><th class="num" title="Table de 6 plantes de la couleur choisie">Rendement</th><th class="num amort" title="Récoltes nécessaires pour que le gain de vitesse rembourse l'achat des modules">Amorti<span class="d-only"> en</span></th></tr></thead><tbody></tbody></table></div>
            <div class="row small" style="margin-top:8px"><span class="muted">Rendement d'une table de 6 plantes</span><div class="seg" id="gStrain">${GROW.strains.map(s => `<button data-strain="${s.key}"><i class="sw ${'r-' + s.key}"></i>${s.color}s</button>`).join('')}</div></div>
            <p class="small faint" style="margin:8px 0 0">Données communautaires : base de 60 min mesurée, 30 min tout équipé calculé depuis les données du jeu. Les modules ne prennent pas d'emplacement : plus il y en a, plus la table rapporte.<span class="roi-only"> « Amorti » : nombre de récoltes nécessaires pour que le gain de vitesse rembourse l'achat des modules.</span></p>
          </div>
          <aside class="stack">
            <div class="card grow-info">
              ${modImg('table', 'grow-hero')}
              <h3>La table de culture</h3>
              <ul class="small muted facts">
                <li><strong>6</strong> plantes par table ; les modules ne prennent pas de place</li>
                <li>Pas besoin de replanter : la plante repousse après chaque récolte</li>
                <li><strong>2 à 4</strong> sachets par plante et par récolte (3 en moyenne)</li>
                <li>Base à côté d'un <strong>Réservoir</strong> (Rivertown, zone niveau 2 ; Highlands, niveau 3) : 50 % de chances d'une récolte supplémentaire, soit <strong>+50 %</strong> de sachets en moyenne</li>
              </ul>
            </div>
            <div class="card">
              <h3>Ce que vous récoltez</h3>
              <div class="harvest">${(IC.harvest || []).map((src, i) => `<figure class="${['r-unc', 'r-epic', 'r-leg'][i]}">${App.gameImg(src, 'ico-lg')}<figcaption style="color:var(--rc)">${GROW.strains[i].color} · ${GROW.strains[i].label}<br><span class="mono">${App.money(GROW.strains[i].price)}</span></figcaption></figure>`).join('')}</div>
              <p class="small faint" style="margin:8px 0 0">La couleur de la plante donne la rareté du sachet. Prix de revente de base : ${GROW.strains.map(x => `${App.t(x.color).toLowerCase()} ${App.money(x.price)}`).join(' · ')}.</p>
            </div>
          </aside>
        </div>
        <p class="small faint">${window.ICONS?.credit || ''}</p>`;

      const $ = s => el.querySelector(s);

      // Tableau des combinaisons
      const combos = [];
      for (let m = 0; m < 8; m++) combos.push(GROW.mods.filter((_, i) => m & (1 << i)).map(x => x.id));
      combos.sort((a, b) => dur(b) - dur(a));
      function renderCombos() {
        const s = get(), k = s.strain || 'unc';
        el.querySelectorAll('#gStrain button').forEach(b => b.classList.toggle('on', b.dataset.strain === k));
        const rows = combos.map(c => ({ c, y: yieldOf({ mods: c, plants: Array(GROW.slots).fill(k) }, s.reservoir) }));
        const best = Math.max(...rows.map(r => r.y.cashH));
        const base = rows.find(r => !r.c.length).y, research = roiOpts(s).research;
        const payback = ({ c, y }) => {
          if (!c.length) return '<span class="faint">—</span>';
          const cost = modsCost(c, research), n = harvestsFor(cost, (y.cashH - base.cashH) * dur(c) / 3600000);
          return `<span title="${App.money(cost)} de modules${research ? ' (recherche comprise)' : ''} remboursés en ${fmtH(n * dur(c))}">${n}<span class="d-only"> réc.</span></span>`;
        };
        $('#gTbl tbody').innerHTML = rows.map(({ c, y }) => `<tr data-combo="${c.join(',')}" class="${y.cashH === best ? 'best' : ''}">${GROW.mods.map(m => `<td class="mcol">${c.includes(m.id) ? modImg(m.id, 'ico-sm') : '<span class="faint">—</span>'}</td>`).join('')}<td class="num mono">${c.length ? `−${Math.round((1 - dur(c) / 3600000) * 100)} %` : "—"}</td><td class="num mono">${fmtDuration(dur(c)).replace(/^00:/, '')}</td><td class="num mono">${App.money(y.cashH)}/h</td><td class="num mono amort">${payback({ c, y })}</td></tr>`).join('');
      }

      function card(t) {
        const p = prog(t), rem = remaining(t), running = t.anchor != null, h = harvests(t);
        const C = 2 * Math.PI * 64, brush = t.brush || 'unc';
        return `<div class="card planter" data-id="${t.id}" data-h="${h}">
          <div class="card-title">
            <input type="text" value="${esc(t.name)}" data-rename aria-label="Nom de la table" class="pl-name">
            <button class="btn sm ghost" data-del title="Supprimer la table" aria-label="Supprimer la table">✕</button>
          </div>
          <div class="pl-top">
            <div class="ring-wrap">${modImg('table', 'ring-img')}<svg class="ring" viewBox="0 0 150 150">
              <circle class="bg" cx="75" cy="75" r="64"/>
              <circle class="fg" cx="75" cy="75" r="64" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p)}"/>
              <text x="75" y="76" data-rem>${running ? fmtDuration(rem).replace(/^00:/, '') : '—'}</text>
              <text class="sub" x="75" y="96">${running ? Math.floor(p * 100) + ' %' : 'à l\'arrêt'}</text>
            </svg></div>
            <div class="pl-info">
              <div class="small muted">Un cycle : <strong class="mono">${fmtDuration(dur(t.mods)).replace(/^00:/, '')}</strong></div>
              ${running ? `<div class="small muted">Prochaine récolte à <strong data-next>${fmtTime(Date.now() + rem)}</strong></div><div class="small" data-count>${countLine(t, h)}</div>` : '<div class="small faint">À l\'arrêt</div>'}
              <div class="yield small" data-yield>${yieldLine(t)}</div>
            </div>
          </div>
          <div class="pl-label">Modules</div>
          <div class="mods">${GROW.mods.map(m => `<button class="mod ${t.mods.includes(m.id) ? 'on' : ''}" data-mod="${m.id}" aria-pressed="${t.mods.includes(m.id)}">${modImg(m.id, 'ico-sm')}<span>${m.name}</span><b>−${Math.round(m.bonus * 100)} %</b></button>`).join('')}</div>
          <div class="pl-label">Plantes <span class="faint">· choisissez une couleur puis touchez les emplacements</span></div>
          <div class="brush">${GROW.strains.map(st => `<button class="${'r-' + st.key} ${brush === st.key ? 'on' : ''}" data-brush="${st.key}"><i class="sw"></i>${st.color}</button>`).join('')}</div>
          <div class="plants">${plantSlots(t)}</div>
          <div class="row pl-fill"><button class="btn sm" data-fillp="${brush}">Tout en ${App.t(ST[brush].color).toLowerCase()}</button><button class="btn sm ghost" data-fillp="">Vider</button></div>
          <div class="pl-actions">
            ${running ? `<button class="btn ghost" data-harvest>⏹ Arrêter</button><button class="btn ghost" data-plant title="Remettre le compteur à zéro, cycle en cours compris">↺ Recommencer</button>`
              : `<button class="btn primary" data-plant>🌱 Planté maintenant</button>`}
          </div>
          <div class="small faint">La plante repousse toute seule après chaque récolte : pas besoin de replanter.</div>
          <details><summary class="small muted">Plante déjà en cours ? Régler l'avancement du cycle</summary>
            <input type="range" min="0" max="99" value="${Math.floor(p * 100)}" data-sync aria-label="Avancement du cycle en %">
            <div class="small faint">Faites glisser jusqu'au pourcentage affiché en jeu, puis relâchez.</div>
          </details>
        </div>`;
      }

      function plantSlots(t) {
        const ps = t.plants || [];
        let h = '';
        for (let i = 0; i < GROW.slots; i++) {
          const k = ps[i] || '', s = ST[k];
          h += `<button class="pslot ${k ? 'r-' + k + ' on' : ''}" data-pslot="${i}" aria-label="Emplacement ${i + 1} : ${s ? `plante ${App.t(s.color).toLowerCase()}` : 'vide'}" title="${s ? `Plante ${App.t(s.color).toLowerCase()} (${s.label}) · sachet ${App.money(s.price)}` : 'Emplacement vide'}">${s ? App.gameImg(s.img, 'ico-sm') : '+'}</button>`;
        }
        return h;
      }
      function countLine(t, h) {
        if (!h) return '<span class="muted">Première récolte en cours de pousse.</span>';
        const y = yieldOf(t, get().reservoir);
        return `<strong>${h}</strong> récolte${h > 1 ? 's' : ''} depuis le démarrage${y.plants ? ` <span class="muted">· ≈ ${num(h * y.bags, 0)} sachets (${App.money(h * y.cash)})</span>` : ''}`;
      }
      function yieldLine(t) {
        const y = yieldOf(t, get().reservoir);
        if (!y.plants) return '<span class="faint">Ajoutez des plantes pour estimer le rendement.</span>';
        const cost = GROW.costs.table.buy + modsCost(t.mods, false), n = harvestsFor(cost, y.cash);
        return `<strong>${y.plants}</strong> plante${y.plants > 1 ? 's' : ''} · ≈ ${num(y.bags)} sachets par récolte (${App.money(y.cash)})<br>
          Rendement : <strong class="mono" style="color:var(--ok)">${App.money(y.cashH)}/h</strong> <span class="muted">· ${num(y.bagsH)} sachets/h</span><span class="roi-only"><br>
          <span class="muted" title="Prix d'achat de la table et de ses modules, hors recherche et salle">Table${t.mods.length ? ' + modules' : ''} (${App.money(cost)}) rentabilisée en <strong>${plural(n, 'récolte')}</strong></span></span>`;
      }
      function renderSum() {
        const s = get();
        const ys = s.tables.map(t => yieldOf(t, s.reservoir));
        const tot = ys.reduce((a, y) => ({ cashH: a.cashH + y.cashH, bagsH: a.bagsH + y.bagsH, plants: a.plants + y.plants }), { cashH: 0, bagsH: 0, plants: 0 });
        $('#gSum').innerHTML = `
          <div class="yield-grid">
            <div><span class="stat"><span class="label">Rendement estimé</span></span><div class="big" style="color:var(--ok)">${App.money(tot.cashH)}<span class="unit">/h</span></div></div>
            <div><span class="stat"><span class="label">Sachets</span></span><div class="big">${num(tot.bagsH)}<span class="unit">/h</span></div></div>
            <div><span class="stat"><span class="label">Plantes</span></span><div class="big">${tot.plants}<span class="unit"> sur ${s.tables.length} table${s.tables.length > 1 ? 's' : ''}</span></div></div>
            <div><span class="stat"><span class="label">Sur 24 h</span></span><div class="big">${App.money(tot.cashH * 24)}</div></div>
          </div>
          <button type="button" class="res-toggle ${s.reservoir ? 'on' : ''}" id="gRes" aria-pressed="${!!s.reservoir}">
            <span class="res-ico" aria-hidden="true">💧</span>
            <span class="res-txt"><strong>Réservoir à côté de ma base</strong><span>Zone niveau 2 ou 3 · 50 % de chances d'une récolte en plus</span></span>
            <span class="res-badge">${s.reservoir ? 'Activé · +50 %' : '+50 %'}</span>
            <span class="res-sw" aria-hidden="true"></span>
          </button>
          <p class="small faint res-note">Estimation : ~${num(s.reservoir ? GROW.bags.reservoir : GROW.bags.avg)} sachets par plante et par récolte${s.reservoir ? ` (${GROW.bags.avg} sans réservoir)` : ` (${num(GROW.bags.reservoir)} avec réservoir)`}, au prix de revente de base (${GROW.strains.map(x => `${App.t(x.color).toLowerCase()} ${App.money(x.price)}`).join(', ')}), sans interruption entre deux récoltes.</p>
        </div>`;
      }

      function renderRoi() {
        const s = get(), o = roiOpts(s), inv = investment(s);
        el.classList.toggle('roi-on', !!s.showRoi);
        if (!s.showRoi) {
          $('#gRoi').innerHTML = `<button type="button" class="roi-head" data-roi-toggle aria-expanded="false">
            <span class="res-ico" aria-hidden="true">📊</span>
            <span class="res-txt"><strong>Rentabilité</strong><span>Au bout de combien de récoltes la salle, les tables et les modules sont remboursés</span></span>
            <span class="roi-more">Afficher</span></button>`;
          return;
        }
        const ys = s.tables.map(t => yieldOf(t, s.reservoir));
        const cashH = ys.reduce((a, y) => a + y.cashH, 0);
        const running = s.tables.some(t => t.anchor != null);
        const earned = s.tables.reduce((a, t, i) => a + harvests(t) * ys[i].cash, 0);
        const chip = (k, label) => `<button type="button" class="opt ${o[k] ? 'on' : ''}" data-roi="${k}" aria-pressed="${o[k]}">${label}</button>`;
        let body;
        if (!cashH) body = '<p class="muted" style="margin:0">Ajoutez des plantes sur vos tables pour voir au bout de combien de récoltes l\'achat est remboursé.</p>';
        else if (!inv.total) body = '<p class="muted" style="margin:0">Rien à rembourser avec ces options : tout est déjà payé.</p>';
        else {
          const T = inv.total / cashH * 3600000;
          const ns = s.tables.filter((t, i) => ys[i].plants).map(t => Math.max(1, Math.ceil(T / dur(t.mods) - 1e-9)));
          const lo = Math.min(...ns), hi = Math.max(...ns);
          const pct = Math.min(100, earned / inv.total * 100);
          body = `<div class="yield-grid">
              <div><span class="stat"><span class="label">Investissement</span></span><div class="big">${App.money(inv.total)}</div></div>
              <div><span class="stat"><span class="label">Rentabilisé en</span></span><div class="big" style="color:var(--ok)">${lo === hi ? lo : `${lo}–${hi}`}<span class="unit"> récolte${hi > 1 ? 's' : ''}</span></div></div>
              <div><span class="stat"><span class="label">Soit environ</span></span><div class="big">${fmtH(T)}</div></div>
              <div><span class="stat"><span class="label">Bénéfice sur 24 h</span></span><div class="big" style="color:${cashH * 24 >= inv.total ? 'var(--ok)' : 'var(--danger)'}">${App.money(cashH * 24 - inv.total)}</div></div>
            </div>
            ${lo !== hi ? '<p class="small faint" style="margin:6px 0 0">Le nombre de récoltes dépend de la table : celles avec plus de modules récoltent plus souvent.</p>' : ''}
            ${running ? `<div class="roi-prog"><div class="row small" style="justify-content:space-between"><span class="muted">Depuis le démarrage des minuteurs</span><strong class="mono">${App.money(Math.min(earned, inv.total))} / ${App.money(inv.total)} · ${Math.floor(pct)} %</strong></div><div class="progress"><i style="width:${pct}%"></i></div></div>` : ''}
            <table class="tbl roi-tbl"><tbody>${inv.lines.map(l => `<tr><td>${l.label}${l.qty > 1 ? ` <span class="muted">× ${l.qty}</span>` : ''}</td><td class="num mono">${App.money(l.buy)}${l.research ? `<span class="faint"> + ${App.money(l.research)} recherche</span>` : ''}</td></tr>`).join('')}</tbody></table>`;
        }
        $('#gRoi').innerHTML = `
          <div class="card-title"><div><h3>Rentabilité</h3><span class="small faint">${plural(s.tables.length, 'table')}, modules et plantes comme configurés ci-dessus</span></div><button type="button" class="btn sm ghost" data-roi-toggle aria-expanded="true">Masquer</button></div>
          <div class="roi-opts">${chip('room', 'Salle de culture à acheter')}${chip('research', 'Compter la recherche')}${chip('bushes', 'Plantes achetées au Smuggler')}</div>
          ${body}
          <p class="small faint" style="margin:10px 0 0">Prix des guides communautaires : salle ${App.money(GROW.costs.room.buy)} (+ ${App.money(GROW.costs.room.research)} de recherche, ${GROW.maxTables} tables max), table ${App.money(GROW.costs.table.buy)} (+ ${App.money(GROW.costs.table.research)}), ${GROW.mods.map(m => `${App.t(m.name).toLowerCase()} ${App.money(m.buy)} (+ ${App.money(m.research)})`).join(', ')}. La recherche n'est payée qu'une fois. Revente au prix de base des sachets${s.reservoir ? ', avec le bonus réservoir' : ''}.</p>`;
      }

      function render() {
        const s = get();
        renderSum(); renderCombos(); renderRoi();
        $('#gTables').innerHTML = s.tables.map(card).join('');
        const hl = s.tables[0]?.mods.slice().sort().join(',');
        el.querySelectorAll('#gTbl tr[data-combo]').forEach(tr => tr.classList.toggle('hl', tr.dataset.combo.split(',').filter(Boolean).sort().join(',') === hl));
      }

      function update(id, fn) {
        const s = get();
        const t = s.tables.find(x => x.id === id);
        if (t) fn(t, s);
        put(s); render();
      }

      el.addEventListener('click', e => {
        const c = e.target.closest('[data-id]');
        const sb = e.target.closest('[data-strain]');
        if (e.target.closest('[data-roi-toggle]')) { const s = get(); s.showRoi = !s.showRoi; put(s); return render(); }
        const ro = e.target.closest('[data-roi]');
        if (ro) { const s = get(); const o = roiOpts(s); o[ro.dataset.roi] = !o[ro.dataset.roi]; s.roi = o; put(s); return render(); }
        if (e.target.closest('#gRes')) { const s = get(); s.reservoir = !s.reservoir; put(s); render(); App.toast(s.reservoir ? 'Réservoir activé : +50 % de sachets' : 'Réservoir désactivé'); return; }
        if (sb) { const s = get(); s.strain = sb.dataset.strain; put(s); return renderCombos(); }
        const t = e.target.closest('[data-mod],[data-plant],[data-harvest],[data-del],[data-pslot],[data-fillp],[data-brush]');
        if (!c || !t) return;
        const id = c.dataset.id;
        if (t.dataset.brush) update(id, x => { x.brush = t.dataset.brush; });
        // Pinceau : l'emplacement prend la couleur choisie ; le retoucher le vide
        else if (t.dataset.pslot) update(id, x => { x.plants = x.plants || []; const i = +t.dataset.pslot, b = x.brush || 'unc'; x.plants[i] = x.plants[i] === b ? '' : b; });
        else if (t.dataset.fillp != null) update(id, x => { x.plants = Array(GROW.slots).fill(t.dataset.fillp); });
        else if (t.dataset.mod) update(id, x => {
          if (x.anchor != null) { x.p0 = total(x); x.anchor = Date.now(); }
          x.mods = x.mods.includes(t.dataset.mod) ? x.mods.filter(m => m !== t.dataset.mod) : [...x.mods, t.dataset.mod];
        });
        else if (t.hasAttribute('data-plant')) update(id, x => { x.anchor = Date.now(); x.p0 = 0; x.nh = 0; App.toast(`${x.name} : première récolte à ${fmtTime(Date.now() + dur(x.mods))}, puis toutes les ${fmtDuration(dur(x.mods)).replace(/^00:/, '')}`); });
        else if (t.hasAttribute('data-harvest')) update(id, x => { x.anchor = null; x.p0 = 0; x.nh = 0; });
        else if (t.hasAttribute('data-del')) {
          const s = get();
          if (s.tables.length === 1) return App.toast('Gardez au moins une table');
          s.tables = s.tables.filter(x => x.id !== id); put(s); render();
        }
      });
      el.addEventListener('change', e => {
        const c = e.target.closest('[data-id]');
        if (!c) return;
        if (e.target.hasAttribute('data-sync')) update(c.dataset.id, x => { const h = harvests(x); x.p0 = h + +e.target.value / 100; x.anchor = Date.now(); x.nh = h; });
        if (e.target.hasAttribute('data-rename')) update(c.dataset.id, x => { x.name = e.target.value.trim() || x.name; });
      });
      $('#gAdd').addEventListener('click', () => { const s = get(); s.tables.push(newTable(s.tables.length + 1)); put(s); render(); });
      $('#gNotif').addEventListener('click', async () => {
        if (!('Notification' in window)) return App.toast('Notifications non prises en charge');
        const r = await Notification.requestPermission();
        App.toast(r === 'granted' ? 'Notifications activées' : 'Notifications refusées');
      });

      render();
      // Mise à jour légère chaque seconde (sans reconstruire les boutons)
      App.every(() => {
        const s = get();
        s.tables.forEach(t => {
          const c = el.querySelector(`[data-id="${t.id}"]`);
          if (!c || t.anchor == null) return;
          const p = prog(t), C = 2 * Math.PI * 64, h = harvests(t);
          if (String(h) !== c.dataset.h) { c.dataset.h = h; renderRoi(); c.querySelector('[data-count]').innerHTML = countLine(t, h); c.querySelector('[data-next]').textContent = fmtTime(Date.now() + remaining(t)); }
          c.querySelector('[data-rem]').textContent = fmtDuration(remaining(t)).replace(/^00:/, '');
          c.querySelector('.ring .sub').textContent = Math.floor(p * 100) + ' %';
          c.querySelector('.fg').setAttribute('stroke-dashoffset', C * (1 - p));
        });
      });
    },
  });
})();
