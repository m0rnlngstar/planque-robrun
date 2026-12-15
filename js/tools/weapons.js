/* Armes : laquelle choisir selon le budget, la cible et la distance */
(function () {
  const { store, esc, money } = App;
  const W = window.WEAPONS || [];
  const icon = w => App.gameImg(window.ICONS?.icon(w.ico), 'w-ico', '');
  const CLS = { ar: "Fusil d'assaut", smg: 'Mitraillette', sg: 'Fusil à pompe', pi: 'Pistolet' };
  const RAR = { unc: 'Peu commun', epic: 'Épique', leg: 'Légendaire', exo: 'Exotique' };
  const ARMOR = ['Aucune', 'Légère', 'Moyenne', 'Assaut', 'Lourde', 'Bastion'];
  const DIST = [[0, 'Collé (≤ 10 m)'], [25, '25 m'], [40, '40 m'], [60, '60 m et +']];
  const BUDGETS = [10000, 50000, 150000, 500000, 1000000, 3000000];
  const name = w => `${w.fam} Mk${w.mk}`;
  const short = n => n >= 1e6 ? (n / 1e6).toLocaleString(App.locale, { maximumFractionDigits: 1 }) + ' M$' : n >= 1000 ? Math.round(n / 1000) + ' k$' : n + ' $';
  const num = (n, d = 2) => n == null ? '—' : n.toLocaleString(App.locale, { maximumFractionDigits: d });

  App.tool({
    id: 'weapons', path: '/armes', icon: '🔫', title: 'Armes : laquelle choisir ?',
    desc: 'Comparez les 46 armes selon votre budget, l’armure en face et la distance, et voyez si un Mk supérieur vaut le coup.',
    meta: () => `${W.length} armes comparées`,
    keywords: 'arme armes fusil pistolet pompe mitraillette smg comparatif comparer budget dps ttk mk amelioration',
    search: () => W.map(w => ({ title: name(w), sub: `${CLS[w.cls]} · ${w.dps} DPS${w.buy ? ` · ${money(w.buy)}` : ' · butin'}`, href: '#/armes?w=' + w.id, kind: 'Arme', icon: '🔫' })),
    render(el, params) {
      const st = Object.assign({ budget: 150000, armor: 2, aim: 'body', dist: 0, cls: 'all', lvl: 3, jail: '', unlocked: {}, cmp: [], allMk: false }, store.get('weapons', {}));
      if (params.w && !st.cmp.includes(params.w)) st.cmp = [params.w, ...st.cmp].slice(0, 3);
      const save = () => store.set('weapons', st);

      el.innerHTML = `
        <div class="crumbs"><a href="#/">Accueil</a> › <a href="#/outils">Outils</a> › Armes</div>
        <div class="page-head"><div>
          <h1>Armes : laquelle choisir ?</h1>
          <p>Indiquez votre budget, l'armure de vos adversaires et la distance de combat : le classement se fait sur le temps pour abattre une cible à 100 PV. Le prix compte l'achat de l'arme et la recherche Shipments qu'il vous reste à faire.</p>
        </div></div>
        <div class="card w-ctrl">
          <div class="w-field"><span class="w-lbl">Budget</span>
            <div class="w-budget">
              <input type="number" id="wBudget" min="0" step="1000" inputmode="numeric" value="${st.budget || ''}" placeholder="Illimité" aria-label="Budget en dollars">
              <div class="w-chips">${BUDGETS.map(b => `<button class="chip" data-budget="${b}">${short(b)}</button>`).join('')}<button class="chip" data-budget="0">Illimité</button></div>
            </div>
          </div>
          <div class="w-field"><span class="w-lbl">Armure en face</span><div class="seg scroll" id="wArmor">${ARMOR.map((a, i) => `<button data-armor="${i}">${a}</button>`).join('')}</div></div>
          <div class="w-field"><span class="w-lbl">Distance</span><div class="seg scroll" id="wDist">${DIST.map(([d, l]) => `<button data-dist="${d}">${l}</button>`).join('')}</div></div>
          <div class="w-field"><span class="w-lbl">Type</span><div class="seg scroll" id="wCls"><button data-cls="all">Toutes</button>${Object.entries(CLS).map(([k, l]) => `<button data-cls="${k}">${l}</button>`).join('')}</div></div>
          <div class="w-field"><span class="w-lbl">Je vise</span><div class="seg" id="wAim"><button data-aim="body">Le corps</button><button data-aim="head">La tête</button></div></div>
          <details class="w-more"><summary class="small muted">Mes conditions (quartier, prison) et options</summary>
            <div class="row" style="margin-top:10px">
              <label class="field"><span>Niveau de mon quartier</span><select id="wLvl">${[1, 2, 3].map(l => `<option value="${l}" ${st.lvl == l ? 'selected' : ''}>Niveau ${l}${l === 3 ? ' ou plus' : ''}</option>`).join('')}</select></label>
              <label class="field"><span>Années de prison cumulées</span><input type="number" id="wJail" min="0" inputmode="numeric" placeholder="Ignorer" value="${st.jail}"></label>
              <label class="switch"><input type="checkbox" id="wAllMk" ${st.allMk ? 'checked' : ''}> Afficher toutes les versions Mk</label>
            </div>
          </details>
        </div>
        <div id="wPodium" class="w-podium"></div>
        <div class="card" id="wCmp" style="margin-top:20px"></div>
        <div class="split" style="margin-top:20px">
          <div class="stack">
            <div class="card-title" style="margin:0"><h2 style="margin:0">Classement dans votre budget</h2><span class="small muted" id="wCount"></span></div>
            <div id="wList" class="stack"></div>
            <details class="card" id="wOutBox"><summary><strong>Hors budget ou inaccessibles</strong> <span class="muted small" id="wOutN"></span></summary><div id="wOut" class="stack" style="margin-top:12px"></div></details>
            <details class="card"><summary><strong>Armes de butin uniquement</strong> <span class="muted small">(ne s'achètent pas)</span></summary><div id="wLoot" class="stack" style="margin-top:12px"></div></details>
          </div>
          <aside class="stack sticky">
            <div class="card flat small">
              <h3>Comment lire</h3>
              <p class="muted" style="margin:0 0 6px">Le <strong>temps pour abattre</strong> part du premier tir et inclut les rechargements, à portée pleine. Au-delà de sa portée pleine, une arme perd des dégâts : elle est écartée si la distance choisie la dépasse.</p>
              <p class="muted" style="margin:0">Les Mk d'une même arme font les mêmes dégâts ; un Mk supérieur agrandit surtout le chargeur et la portée, et accélère la visée.</p>
            </div>
          </aside>
        </div>
        <p class="small faint">Statistiques relevées sur robrundb.com (données du jeu, décembre 2026) ; icônes © Kefir. Elles peuvent changer à chaque mise à jour.</p>`;

      const $ = s => el.querySelector(s);

      /* ---------- Calculs ---------- */
      const ttk = w => { const t = w.ttk[st.armor]; return st.aim === 'head' ? t[3] : t[2]; };
      const shots = w => { const t = w.ttk[st.armor]; return st.aim === 'head' ? t[1] : t[0]; };
      // Recherche restante : coût du parcours moins ce qui est déjà débloqué dans la même famille
      const research = w => {
        if (st.unlocked[w.id]) return 0;
        const done = W.filter(x => x.fam === w.fam && x.mk < w.mk && st.unlocked[x.id]).sort((a, b) => b.mk - a.mk)[0];
        return Math.max(0, (w.route || 0) - (done?.route || 0));
      };
      const cost = w => w.buy == null ? null : w.buy + research(w);
      const blockers = w => {
        const r = [];
        if (w.lvl && w.lvl > st.lvl) r.push(`quartier niveau ${w.lvl}`);
        if (w.jail && st.jail !== '' && +st.jail < w.jail) r.push(`${w.jail} ans de prison`);
        return r;
      };
      const fits = w => (st.cls === 'all' || w.cls === st.cls) && w.rng >= st.dist;
      const better = (a, b) => ttk(a) - ttk(b) || cost(a) - cost(b) || b.mag - a.mag;

      function compute() {
        const pool = W.filter(w => w.buy != null && fits(w));
        const ok = [], out = [];
        pool.forEach(w => {
          const why = blockers(w);
          if (!why.length && (!st.budget || cost(w) <= st.budget)) ok.push(w); else out.push({ w, why });
        });
        ok.sort(better);
        // Par défaut, une seule version par arme : la plus intéressante (meilleur temps, puis chargeur, puis prix)
        const pickFam = list => {
          if (st.allMk) return list;
          const seen = new Map();
          list.forEach(w => { const c = seen.get(w.fam); if (!c || ttk(w) < ttk(c) || (ttk(w) === ttk(c) && (w.mag > c.mag || (w.mag === c.mag && cost(w) < cost(c))))) seen.set(w.fam, w); });
          return list.filter(w => seen.get(w.fam) === w);
        };
        return { ok: pickFam(ok), okAll: ok, out: out.sort((a, b) => cost(a.w) - cost(b.w)) };
      }

      /* ---------- Rendu ---------- */
      const ttkBar = (w, max) => `<div class="w-bar"><i style="width:${Math.max(6, 100 - ttk(w) / max * 100)}%"></i><span>${num(ttk(w))} s · ${shots(w)} tir${shots(w) > 1 ? 's' : ''}</span></div>`;
      const req = w => [w.lvl ? `quartier niv. ${w.lvl}` : '', w.jail ? `${w.jail} ans de prison` : ''].filter(Boolean).join(' · ');
      const costLine = w => {
        const r = research(w);
        return `<strong class="mono">${money(cost(w))}</strong> <span class="faint small">${r ? `achat ${short(w.buy)} + recherche ${short(r)}` : st.unlocked[w.id] ? 'achat seul (débloquée)' : 'achat seul'}</span>`;
      };
      const nextMk = w => {
        const n = W.find(x => x.fam === w.fam && x.mk === w.mk + 1);
        if (!n) return '';
        const gains = [];
        if (n.mag !== w.mag) gains.push(App.t('chargeur {0} → {1}', w.mag, n.mag));
        if (n.rng !== w.rng) gains.push(App.t('portée {0} → {1} m', w.rng, n.rng));
        if (n.ads && w.ads && n.ads !== w.ads) gains.push(App.t('visée {0} → {1} s', num(w.ads), num(n.ads)));
        if (n.rel !== w.rel) gains.push(App.t('rechargement {0} → {1} s', num(w.rel), num(n.rel)));
        if (!gains.length) return '';
        const extra = cost(n) - cost(w);
        return `<div class="w-up"><span>⬆ Mk${n.mk} : ${gains.join(', ')}</span><span class="mono">+${money(extra)}${n.lvl > w.lvl ? ` · niv. ${n.lvl}` : ''}</span></div>`;
      };
      function card(w, max, opts = {}) {
        const cmp = st.cmp.includes(w.id);
        return `<article class="w-card ${'r-' + w.r} ${opts.dim ? 'dim' : ''}" id="w-${w.id}">
          <div class="w-head">${icon(w)}
            <div class="w-title"><h3>${esc(name(w))}</h3><div class="small"><span class="w-rar">${RAR[w.r]}</span> · ${CLS[w.cls]}</div></div>
            <div class="w-cost">${w.buy == null ? '<span class="muted small">Butin uniquement</span>' : costLine(w)}</div>
          </div>
          ${max ? ttkBar(w, max) : ''}
          <div class="w-stats">
            <span><b>${w.dps}</b> DPS</span><span><b>${w.pel ? `${w.dmg}×${w.pel}` : w.dmg}</b> dégâts</span><span><b>${w.rpm}</b> cps/min</span>
            <span><b>${w.mag}</b> balles</span><span><b>${num(w.rel)} s</b> recharge</span><span><b>${w.rng} m</b> portée</span>
          </div>
          ${opts.why ? `<div class="small" style="color:var(--danger)">Bloquée : ${opts.why}</div>` : req(w) ? `<div class="small faint">Prérequis : ${req(w)}</div>` : ''}
          ${w.buy != null ? nextMk(w) : ''}
          <div class="w-actions">
            ${w.buy != null ? `<button class="btn sm ${st.unlocked[w.id] ? 'ok' : 'ghost'}" data-unlock="${w.id}" aria-pressed="${!!st.unlocked[w.id]}">${st.unlocked[w.id] ? '✓ Débloquée' : 'Déjà débloquée ?'}</button>` : ''}
            <button class="btn sm ${cmp ? 'primary' : ''}" data-cmp="${w.id}" aria-pressed="${cmp}">${cmp ? '✓ Comparée' : '⚖ Comparer'}</button>
          </div>
        </article>`;
      }

      function renderPodium(res) {
        const best = res.okAll[0];
        if (!best) { $('#wPodium').innerHTML = `<div class="card empty">Aucune arme ne correspond${st.budget ? ` avec ${money(st.budget)}` : ''}. Augmentez le budget ou élargissez les filtres.</div>`; return; }
        const value = [...res.okAll].filter(w => ttk(w) <= ttk(best) * 1.2).sort((a, b) => cost(a) - cost(b))[0];
        const beyond = W.filter(w => w.buy != null && fits(w) && !blockers(w).length && ttk(w) < ttk(best) * 0.9 && cost(w) > (st.budget || Infinity))
          .sort((a, b) => cost(a) - cost(b))[0];
        const tile = (tag, w, txt) => `<a class="card w-pick" href="#w-${w.id}" data-goto="${w.id}"><span class="w-tag">${tag}</span>
          <div class="w-head">${icon(w)}<div class="w-title"><h3>${esc(name(w))}</h3><div class="small muted">${CLS[w.cls]}</div></div></div>
          <div class="w-pick-num"><b class="mono">${num(ttk(w))} s</b><span class="muted small">pour abattre · ${shots(w)} tirs</span></div>
          <div class="small">${txt}</div></a>`;
        $('#wPodium').innerHTML = tile('🏆 La plus efficace', best, `${money(cost(best))} · ${best.dps} DPS`) +
          (value && value !== best ? tile('💰 Meilleur rapport qualité-prix', value, `${money(cost(value))}, soit ${money(cost(best) - cost(value))} de moins, pour ${Math.round((ttk(value) / ttk(best) - 1) * 100)} % de temps en plus`) : '') +
          (beyond ? tile('⬆ Avec un peu plus', beyond, `+${money(cost(beyond) - (st.budget || 0))} au-delà du budget : abat ${Math.round((1 - ttk(beyond) / ttk(best)) * 100)} % plus vite`) : '');
      }

      function renderCmp() {
        const ws = st.cmp.map(id => W.find(w => w.id === id)).filter(Boolean);
        if (!ws.length) { $('#wCmp').innerHTML = '<h3>Comparateur</h3><p class="small muted" style="margin:0">Touchez « ⚖ Comparer » sur 2 ou 3 armes pour les voir côte à côte.</p>'; return; }
        const rows = [
          ['Temps pour abattre', w => ttk(w), v => num(v) + ' s', 'min'],
          ['Tirs nécessaires', w => shots(w), v => v, 'min'],
          ['DPS', w => w.dps, v => v, 'max'],
          ['Chargeur', w => w.mag, v => v, 'max'],
          ['Rechargement', w => w.rel, v => num(v) + ' s', 'min'],
          ['Portée pleine', w => w.rng, v => v + ' m', 'max'],
          ['Visée', w => w.ads, v => v == null ? '—' : num(v) + ' s', 'min'],
          ['Coût', w => cost(w), v => v == null ? 'butin' : short(v), 'min'],
        ];
        $('#wCmp').innerHTML = `<div class="card-title"><h3>Comparateur</h3><button class="btn sm ghost" data-cmpclear>Vider</button></div>
          <div class="tbl-wrap"><table class="tbl w-cmp"><thead><tr><th></th>${ws.map(w => `<th>${icon(w)}<div>${esc(name(w))}</div><button class="w-x" data-cmp="${w.id}" aria-label="Retirer ${esc(name(w))}">✕</button></th>`).join('')}</tr></thead><tbody>
          ${rows.map(([l, f, fmt, dir]) => {
            const vals = ws.map(f), v2 = vals.filter(v => v != null);
            const best = v2.length > 1 ? (dir === 'min' ? Math.min(...v2) : Math.max(...v2)) : null;
            return `<tr><td class="muted">${l}</td>${vals.map(v => `<td class="mono ${v === best ? 'best' : ''}">${fmt(v)}</td>`).join('')}</tr>`;
          }).join('')}
          </tbody></table></div>
          <p class="small faint" style="margin:8px 0 0">Armure : ${ARMOR[st.armor].toLowerCase()} · visée ${st.aim === 'head' ? 'tête' : 'corps'}. En vert : le meilleur.</p>`;
      }

      function render() {
        el.querySelectorAll('#wArmor button').forEach(b => b.classList.toggle('on', +b.dataset.armor === st.armor));
        el.querySelectorAll('#wDist button').forEach(b => b.classList.toggle('on', +b.dataset.dist === st.dist));
        el.querySelectorAll('#wCls button').forEach(b => b.classList.toggle('on', b.dataset.cls === st.cls));
        el.querySelectorAll('#wAim button').forEach(b => b.classList.toggle('on', b.dataset.aim === st.aim));
        el.querySelectorAll('[data-budget]').forEach(b => b.classList.toggle('on', +b.dataset.budget === (st.budget || 0)));
        const res = compute();
        const max = Math.max(...W.filter(fits).map(ttk), 1);
        renderPodium(res);
        $('#wCount').textContent = `${res.ok.length} arme${res.ok.length > 1 ? 's' : ''}`;
        $('#wList').innerHTML = res.ok.map(w => card(w, max)).join('') || '<div class="empty card">Rien dans ce budget.</div>';
        $('#wOutN').textContent = `(${res.out.length})`;
        $('#wOut').innerHTML = res.out.map(({ w, why }) => card(w, max, { dim: true, why: why.join(', ') })).join('') || '<div class="muted small">Aucune.</div>';
        $('#wLoot').innerHTML = W.filter(w => w.buy == null && fits(w)).map(w => card(w, max)).join('') || '<div class="muted small">Aucune pour ces filtres.</div>';
        renderCmp();
      }

      el.addEventListener('click', e => {
        const t = e.target.closest('[data-budget],[data-armor],[data-dist],[data-cls],[data-aim],[data-unlock],[data-cmp],[data-cmpclear],[data-goto]');
        if (!t) return;
        if (t.dataset.goto) { e.preventDefault(); const c = $('#w-' + t.dataset.goto); c?.scrollIntoView({ behavior: 'smooth', block: 'center' }); c?.classList.add('flash'); setTimeout(() => c?.classList.remove('flash'), 1200); return; }
        if (t.dataset.budget != null) { st.budget = +t.dataset.budget; $('#wBudget').value = st.budget || ''; }
        else if (t.dataset.armor != null) st.armor = +t.dataset.armor;
        else if (t.dataset.dist != null) st.dist = +t.dataset.dist;
        else if (t.dataset.cls) st.cls = t.dataset.cls;
        else if (t.dataset.aim) st.aim = t.dataset.aim;
        else if (t.dataset.unlock) { const id = t.dataset.unlock; if (st.unlocked[id]) delete st.unlocked[id]; else st.unlocked[id] = true; }
        else if (t.dataset.cmp) {
          const id = t.dataset.cmp;
          if (st.cmp.includes(id)) st.cmp = st.cmp.filter(x => x !== id);
          else { st.cmp = [...st.cmp, id].slice(-3); if (matchMedia('(max-width: 960px)').matches) App.toast(`${name(W.find(w => w.id === id))} ajoutée au comparateur (${st.cmp.length}/3)`); }
        }
        else if (t.hasAttribute('data-cmpclear')) st.cmp = [];
        save(); render();
      });
      $('#wBudget').addEventListener('input', e => { st.budget = Math.max(0, +e.target.value || 0); save(); render(); });
      $('#wLvl').addEventListener('change', e => { st.lvl = +e.target.value; save(); render(); });
      $('#wJail').addEventListener('input', e => { st.jail = e.target.value === '' ? '' : Math.max(0, +e.target.value); save(); render(); });
      $('#wAllMk').addEventListener('change', e => { st.allMk = e.target.checked; save(); render(); });

      render();
      if (params.w) requestAnimationFrame(() => $('#wCmp').scrollIntoView({ block: 'center' }));
    },
  });
})();
