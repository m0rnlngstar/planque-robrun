/* Calculateur de décodeurs */
(function () {
  const { store, esc, money, fmtDuration } = App;
  const { DECODER_BUILDINGS: B, FUSES, DECODERS, DECODER_SECONDS: SEC } = DATA;
  const IC = window.ICONS || { fuse: {}, decoder: {} };

  const CYCLE = [0, 1, 3, 5];

  /* Meilleure combinaison avec le stock (l, e, u) pour atteindre `pts` */
  function bestMix(pts, own, mode) {
    let best = null;
    const maxL = Math.min(own.leg, Math.ceil(pts / 5));
    const maxE = Math.min(own.epic, Math.ceil(pts / 3));
    for (let l = 0; l <= maxL; l++) {
      for (let e = 0; e <= maxE; e++) {
        const rest = Math.max(0, pts - l * 5 - e * 3);
        if (rest > own.unc) continue;
        const u = rest;
        const n = l + e + u;
        const cost = l * 40000 + e * 13000 + u * 1000;
        const score = mode === 'fast' ? n * 1e9 + cost : cost * 1e3 + n;
        if (!best || score < best.score) best = { l, e, u, n, cost, score };
      }
    }
    return best;
  }

  App.tool({
    id: 'decoder', path: '/decodeur', icon: '🔌', title: 'Calculateur de décodeurs',
    desc: 'Points de défense d’un bâtiment selon ses fusibles, et décodeurs nécessaires pour entrer.',
    meta: () => 'Fusibles +1 / +3 / +5',
    keywords: 'decodeur fusible defense hack porte cloture',
    search: () => B.map(b => ({ title: b.name, sub: `${b.base} pts de base · ${b.slots} emplacements`, href: '#/decodeur?b=' + b.id, kind: 'Bâtiment', icon: '🔌' })),
    render(el, params) {
      const st = store.get('decoder', { b: 'trailer', slots: {}, own: { leg: 0, epic: 0, unc: 0 } });
      if (params.b && B.some(x => x.id === params.b)) st.b = params.b;
      const save = () => store.set('decoder', st);

      el.innerHTML = `
        <div class="crumbs"><a href="#/">Accueil</a> › <a href="#/outils">Outils</a> › Décodeurs</div>
        <div class="page-head"><div>
          <h1>Calculateur de décodeurs</h1>
          <p>Chaque bâtiment a des points de défense de base, augmentés par les fusibles posés dans son panneau. Chaque décodeur retire ses points ; à 0, la porte s'ouvre. Les alarmes n'ajoutent pas de points mais préviennent le propriétaire dès le début du hack.</p>
        </div></div>
        <div class="split">
          <div class="stack">
            <div class="card">
              <div class="card-title"><h3>1. Bâtiment ciblé</h3></div>
              <div class="seg" id="decB">${B.map(b => `<button data-b="${b.id}">${esc(b.name)}</button>`).join('')}</div>
              <p class="small faint" style="margin:8px 0 0">La clôture de ferme n'a pas de panneau. Coffres et chambres fortes s'ouvrent avec une clé maîtresse, pas au décodeur.</p>
            </div>
            <div class="card">
              <div class="card-title"><h3>2. Fusibles du panneau</h3>
                <div class="row">
                  <button class="btn sm" data-fill="0">Vider</button>
                  <button class="btn sm" data-fill="1">Tout peu commun</button>
                  <button class="btn sm" data-fill="3">Tout épique</button>
                  <button class="btn sm" data-fill="5">Tout légendaire</button>
                </div>
              </div>
              <p class="small muted">Cliquez un emplacement pour faire défiler : vide → peu commun (+1) → épique (+3) → légendaire (+5). Clic droit pour revenir en arrière.</p>
              <div class="slots" id="decSlots"></div>
            </div>
            <div class="card">
              <h3>3. Décodeurs nécessaires (un seul type)</h3>
              <div id="decNeed"></div>
            </div>
          </div>
          <aside class="stack sticky">
            <div class="card">
              <span class="stat"><span class="label">Points de défense</span></span>
              <div class="big" id="decTotal">0</div>
              <div class="small muted" id="decMax"></div>
              <div class="gauge" id="decGauge" style="margin-top:12px"></div>
              <div class="row small muted" style="margin-top:8px;gap:14px">
                <span><i style="display:inline-block;width:10px;height:10px;background:var(--faint);border-radius:3px"></i> base</span>
                <span><i style="display:inline-block;width:10px;height:10px;background:var(--accent);border-radius:3px"></i> fusibles</span>
                <span>▨ potentiel restant</span>
              </div>
            </div>
            <div class="card">
              <h3>Mon stock de décodeurs</h3>
              <div class="grid" style="grid-template-columns:repeat(3,1fr);gap:8px">
                ${DECODERS.map(d => `<label class="field"><span class="${'r-' + d.key}" style="color:var(--rc);display:flex;align-items:center;gap:6px">${App.gameImg(IC.decoder[d.key], 'ico-sm')}${d.label}</span><input type="number" min="0" data-own="${d.key}" value="${st.own[d.key] || 0}"></label>`).join('')}
              </div>
              <div id="decMix" style="margin-top:12px"></div>
            </div>
            <div class="note small"><strong>Économie :</strong> le receleur rachète un décodeur légendaire 40 000 $ et un peu commun 1 000 $. Au Black Market : 3 peu communs + 10 000 $ → 1 épique (≈ 13 000 $ de valeur).</div>
          </aside>
        </div>`;

      const $ = s => el.querySelector(s);
      const bld = () => B.find(x => x.id === st.b);
      const slots = () => {
        const b = bld();
        const arr = (st.slots[b.id] || []).slice(0, b.slots);
        while (arr.length < b.slots) arr.push(0);
        return arr;
      };

      function render() {
        const b = bld(), sl = slots();
        el.querySelectorAll('#decB button').forEach(x => x.classList.toggle('on', x.dataset.b === b.id));
        $('#decSlots').innerHTML = sl.map((v, i) => `<button class="slot ${v ? 'f' + v : ''}" data-slot="${i}" title="${FUSES.find(f => f.v === v).label}">${v ? `${App.gameImg(IC.fuse[v], 'slot-img')}<b>+${v}</b>` : '·'}</button>`).join('');
        const fuse = sl.reduce((a, v) => a + v, 0);
        const total = b.base + fuse, max = b.base + b.slots * 5;
        $('#decTotal').textContent = total;
        $('#decMax').textContent = `Base ${b.base} + fusibles ${fuse} · maximum ${max} (${b.slots} emplacements)`;
        $('#decGauge').innerHTML = `<i class="g-base" style="width:${b.base / max * 100}%"></i><i class="g-fuse" style="width:${fuse / max * 100}%"></i><i class="g-pot" style="flex:1"></i>`;

        $('#decNeed').innerHTML = DECODERS.map(d => {
          const n = Math.ceil(total / d.pts);
          return `<div class="dec-row ${'r-' + d.key}">
            <div style="display:flex;align-items:center;gap:10px">${App.gameImg(IC.decoder[d.key], 'ico')}<span><strong style="color:var(--rc)">${d.label}</strong> <span class="muted small">−${d.pts} pt${d.pts > 1 ? 's' : ''} chacun</span></span></div>
            <div class="mono"><strong style="font-size:18px">${n}</strong> <span class="muted">décodeur${n > 1 ? 's' : ''}</span></div>
            <div class="mono muted" title="${SEC} s par décodeur">⏱ ${fmtDuration(n * SEC * 1000, { short: true })}</div>
          </div>`;
        }).join('') + `<p class="small faint" style="margin:10px 0 0">Temps estimé : ${SEC} s × nombre de décodeurs.</p>`;

        const own = st.own;
        const power = own.leg * 5 + own.epic * 3 + own.unc;
        if (!own.leg && !own.epic && !own.unc) {
          $('#decMix').innerHTML = '<p class="small muted" style="margin:0">Indiquez votre stock pour savoir s\'il suffit et obtenir la meilleure combinaison.</p>';
        } else if (power < total) {
          $('#decMix').innerHTML = `<div class="note warn"><strong>Stock insuffisant :</strong> ${power} pts sur ${total}. Il manque ${total - power} pt(s), soit ${Math.ceil((total - power) / 5)} légendaire(s) ou ${total - power} peu commun(s).</div>`;
        } else {
          const fast = bestMix(total, own, 'fast'), cheap = bestMix(total, own, 'cheap');
          const fmt = (m, title, desc) => `<div class="mix" style="margin-top:8px"><h4>${title}</h4>
            <div class="row small">${m.l ? `<span class="chip rar r-leg">${m.l} légendaire${m.l > 1 ? 's' : ''}</span>` : ''}${m.e ? `<span class="chip rar r-epic">${m.e} épique${m.e > 1 ? 's' : ''}</span>` : ''}${m.u ? `<span class="chip rar r-unc">${m.u} peu commun${m.u > 1 ? 's' : ''}</span>` : ''}</div>
            <div class="small muted" style="margin-top:6px">${m.n} décodeurs · ⏱ ${fmtDuration(m.n * SEC * 1000, { short: true })} · valeur consommée ≈ ${money(m.cost)}</div>
            <div class="small faint">${desc}</div></div>`;
          $('#decMix').innerHTML = `<div class="chip ok">✓ Stock suffisant (${power} pts)</div>` +
            fmt(fast, '⚡ Le plus rapide', 'Le moins de décodeurs possible.') +
            (cheap.l !== fast.l || cheap.e !== fast.e || cheap.u !== fast.u ? fmt(cheap, '💰 Le moins coûteux', 'Garde vos légendaires pour la revente.') : '');
        }
      }

      function setSlot(i, dir) {
        const b = bld(), sl = slots();
        sl[i] = CYCLE[(CYCLE.indexOf(sl[i]) + dir + CYCLE.length) % CYCLE.length];
        st.slots[b.id] = sl; save(); render();
      }

      el.addEventListener('click', e => {
        const t = e.target.closest('[data-b],[data-slot],[data-fill]');
        if (!t) return;
        if (t.dataset.b) { st.b = t.dataset.b; save(); render(); }
        else if (t.dataset.slot) setSlot(+t.dataset.slot, 1);
        else if (t.dataset.fill) { st.slots[st.b] = Array(bld().slots).fill(+t.dataset.fill); save(); render(); }
      });
      el.addEventListener('contextmenu', e => {
        const t = e.target.closest('[data-slot]');
        if (t) { e.preventDefault(); setSlot(+t.dataset.slot, -1); }
      });
      el.addEventListener('input', e => {
        if (e.target.dataset.own) { st.own[e.target.dataset.own] = Math.max(0, parseInt(e.target.value, 10) || 0); save(); render(); }
      });
      render();
    },
  });
})();
