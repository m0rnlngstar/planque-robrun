/* Shipments : arbre de recherche et coût d'un objectif */
(function () {
  const { store, esc, money } = App;
  const { SHIPMENTS, RARITY, SHIPMENTS_TOTAL_COST } = DATA;

  const allNodes = () => Object.entries(SHIPMENTS).flatMap(([cat, c]) => c.nodes.map(n => ({ ...n, cat })));

  function ordered(nodes) {
    const out = [];
    const walk = (parent, depth) => nodes.filter(n => n.parent === parent).forEach(n => { out.push({ n, depth }); walk(n.id, depth + 1); });
    walk(null, 0);
    return out;
  }
  function pathTo(nodes, id) {
    const p = [];
    let cur = nodes.find(n => n.id === id);
    while (cur) { p.unshift(cur); cur = nodes.find(n => n.id === cur.parent); }
    return p;
  }

  App.tool({
    id: 'shipments', path: '/shipments', icon: '📦', title: 'Shipments : coûts de recherche',
    desc: 'Choisissez un objectif dans l’arbre et obtenez l’ordre de recherche, le coût total et la peine requise.',
    meta: () => { const d = store.get('shipments', {}).done || {}; return `${Object.keys(d).length} recherche(s) cochée(s)`; },
    keywords: 'shipments recherche arbre black market vehicule voiture debloquer',
    search: () => allNodes().map(n => ({ title: n.name, sub: `${SHIPMENTS[n.cat].label} · recherche ${money(n.cost)}`, href: `#/shipments?cat=${n.cat}&t=${n.id}`, kind: 'Shipments', icon: '📦' })),
    render(el, params) {
      const st = store.get('shipments', { cat: 'vehicles', target: null, done: {}, cash: 0 });
      if (params.cat && SHIPMENTS[params.cat]) st.cat = params.cat;
      if (params.t) st.target = params.t;
      const save = () => store.set('shipments', st);

      el.innerHTML = `
        <div class="crumbs"><a href="#/">Accueil</a> › <a href="#/outils">Outils</a> › Shipments</div>
        <div class="page-head"><div>
          <h1>Shipments : arbre de recherche</h1>
          <p>Chaque objet se recherche une seule fois pour être débloqué au Black Market, puis s'achète à l'unité. Cliquez un objet pour en faire votre objectif : le chemin s'allume et le coût s'additionne. Cochez « Fait » ce que vous avez déjà recherché. Tout est effacé au wipe.</p>
        </div></div>
        <div class="card flat" style="margin-bottom:14px"><div class="seg" id="shCat">${Object.entries(SHIPMENTS).map(([k, c]) => `<button data-cat="${k}">${c.label} <span class="faint">${c.total}</span></button>`).join('')}</div></div>
        <div class="split">
          <div class="card"><div id="shTree"></div></div>
          <aside class="stack sticky">
            <div class="card" id="shSum"></div>
            <div class="card">
              <label class="field">Argent disponible ($)<input type="number" min="0" step="10000" id="shCash" value="${st.cash || ''}" placeholder="ex. 500000"></label>
              <div id="shAfford" class="small" style="margin-top:10px"></div>
            </div>
            <div class="card flat small">
              <div class="row" style="gap:6px">${Object.entries(RARITY).map(([k, r]) => `<span class="chip rar ${r.cls}">${r.label}</span>`).join('')}</div>
              <p class="muted" style="margin:10px 0 0">Tout rechercher (171 objets) coûte <strong class="mono">${money(SHIPMENTS_TOTAL_COST)}</strong>. Le chiffre romain indique le tier de boutique (I à III).</p>
            </div>
            <div class="card flat small">
              <strong>Idée de parcours</strong>
              <p class="muted" style="margin:6px 0 0">Fusibles légendaires pour protéger la base → débloquer les rangées de collection → le plus gros coffre → la meilleure voiture (Buletti Soltempra).</p>
            </div>
          </aside>
        </div>`;

      const $ = s => el.querySelector(s);

      function render() {
        el.querySelectorAll('#shCat button').forEach(b => b.classList.toggle('on', b.dataset.cat === st.cat));
        const cat = SHIPMENTS[st.cat];
        const nodes = cat.nodes;
        const path = st.target && nodes.some(n => n.id === st.target) ? pathTo(nodes, st.target) : [];
        const pathIds = new Set(path.map(n => n.id));

        if (!nodes.length) {
          $('#shTree').innerHTML = `<div class="empty">Les ${cat.total} objets de la catégorie « ${cat.label} » ne sont pas encore recensés ici.<br><span class="small">Les données arrivent au fil des vérifications en jeu.</span></div>`;
        } else {
          $('#shTree').innerHTML = (cat.complete ? '' : `<div class="note warn" style="margin-bottom:12px">Catégorie partielle : ${nodes.length} objet(s) sur ${cat.total} recensé(s).</div>`) +
            '<div class="tree">' + ordered(nodes).map(({ n, depth }) => {
              const r = RARITY[n.rarity];
              return `<div class="node ${pathIds.has(n.id) ? 'path' : ''} ${st.target === n.id ? 'target' : ''} ${st.done[n.id] ? 'done' : ''}" style="--depth:${depth};--branch:${depth ? 'block' : 'none'}" data-node="${n.id}" tabindex="0">
                <span class="tier">${'I'.repeat(n.tier)}</span>
                <span class="nmain">${App.gameImg(window.ICONS?.vehicles?.[n.id], 'nimg')}<span><span class="nname">${esc(n.name)}</span> <span class="chip rar ${r.cls}" style="font-size:10.5px;padding:1px 7px">${r.label}</span>${n.jail ? ` <span class="chip warn" title="Peine de prison cumulée requise" style="font-size:10.5px;padding:1px 7px">⛓ ${n.jail} ans</span>` : ''}${n.buy ? ` <span class="small faint">achat ${money(n.buy)}</span>` : ''}</span></span>
                <span class="ncost">${money(n.cost)}</span>
                <button class="tick ${st.done[n.id] ? 'on' : ''}" data-done="${n.id}">${st.done[n.id] ? '✓ Fait' : 'Fait ?'}</button>
              </div>`;
            }).join('') + '</div>';
        }

        // Récapitulatif
        const todo = path.filter(n => !st.done[n.id]);
        const research = todo.reduce((a, n) => a + n.cost, 0);
        const jail = Math.max(0, ...path.map(n => n.jail));
        const target = path[path.length - 1];
        const catDone = nodes.filter(n => st.done[n.id]);
        const catSpent = catDone.reduce((a, n) => a + n.cost, 0);
        const catTotal = nodes.reduce((a, n) => a + n.cost, 0);
        $('#shSum').innerHTML = target ? `
          <div class="card-title"><h3>🎯 ${esc(target.name)}</h3><button class="btn sm ghost" data-clear>✕</button></div>
          <div class="stat"><span class="label">Recherche restante</span><span class="value" style="color:var(--accent)">${money(research)}</span>
          <span class="sub">${todo.length} étape(s) sur ${path.length}${target.buy ? ` · puis ${money(target.buy)} l'unité` : ''}</span></div>
          ${jail ? `<p class="small" style="margin:10px 0 0">⛓ Peine minimale sur ce chemin : <strong>${jail} ans</strong></p>` : ''}
          <ol class="small" style="margin:12px 0 0;padding-left:20px">${path.map(n => `<li style="${st.done[n.id] ? 'opacity:.5;text-decoration:line-through' : ''}">${esc(n.name)} <span class="mono faint">${money(n.cost)}</span></li>`).join('')}</ol>`
          : `<h3>Aucun objectif</h3><p class="small muted" style="margin:0">Cliquez un objet de l'arbre pour calculer le chemin.</p>
             ${catTotal ? `<div class="stat" style="margin-top:14px"><span class="label">${esc(cat.label)} : déjà investi</span><span class="value">${money(catSpent)}</span><span class="sub">sur ${money(catTotal)} recensés</span></div><div class="progress" style="margin-top:6px"><i style="width:${catSpent / catTotal * 100}%"></i></div>` : ''}`;

        // Budget
        const cash = +st.cash || 0;
        if (!target) $('#shAfford').innerHTML = '<span class="muted">Choisissez un objectif pour voir jusqu\'où va votre budget.</span>';
        else if (!cash) $('#shAfford').innerHTML = '<span class="muted">Indiquez votre argent pour voir combien d\'étapes vous pouvez payer.</span>';
        else {
          let left = cash, k = 0;
          for (const n of todo) { if (n.cost > left) break; left -= n.cost; k++; }
          $('#shAfford').innerHTML = k === todo.length
            ? `<span class="chip ok">✓ Budget suffisant</span> <span class="muted">Il vous restera <strong class="mono">${money(left)}</strong>${target.buy ? (left >= target.buy ? ' — de quoi acheter l\'objet.' : ` — il manquera ${money(target.buy - left)} pour l'acheter.`) : '.'}</span>`
            : `<strong>${k} / ${todo.length}</strong> étape(s) finançable(s). Prochaine : ${esc(todo[k].name)}, il manque <strong class="mono">${money(todo[k].cost - left)}</strong>. Total manquant : <strong class="mono">${money(research - cash)}</strong>.`;
        }
      }

      el.addEventListener('click', e => {
        const t = e.target.closest('[data-cat],[data-done],[data-node],[data-clear]');
        if (!t) return;
        if (t.dataset.cat) { st.cat = t.dataset.cat; }
        else if (t.dataset.done) { const id = t.dataset.done; if (st.done[id]) delete st.done[id]; else st.done[id] = true; }
        else if (t.dataset.node) { st.target = st.target === t.dataset.node ? null : t.dataset.node; }
        else if (t.hasAttribute('data-clear')) st.target = null;
        save(); render();
      });
      el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.node) e.target.click(); });
      $('#shCash').addEventListener('input', e => { st.cash = Math.max(0, +e.target.value || 0); save(); render(); });
      render();
    },
  });
})();
