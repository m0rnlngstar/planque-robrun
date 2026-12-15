/* Table de collection : checklist des 34 sets */
(function () {
  const { store, esc, money, itemImg } = App;
  const { COLLECTION, REWARDS } = DATA;

  const getState = () => store.get('collection', {});
  const count = (st, set, i) => st[set.id + ':' + i] || 0;
  const setDone = (st, set) => set.items.every((it, i) => count(st, set, i) >= it.q);
  const setHave = (st, set) => set.items.reduce((a, it, i) => a + Math.min(count(st, set, i), it.q), 0);
  const setNeed = set => set.items.reduce((a, it) => a + it.q, 0);
  const TOTAL_ITEMS = COLLECTION.reduce((a, s) => a + setNeed(s), 0);

  function summary(st = getState()) {
    let done = 0, have = 0, reward = 0;
    COLLECTION.forEach(s => {
      have += setHave(st, s);
      if (setDone(st, s)) { done++; reward += REWARDS[s.cat].value; }
    });
    return { done, have, reward, sets: COLLECTION.length, items: TOTAL_ITEMS };
  }

  App.tool({
    id: 'collection', path: '/collection', icon: '🗃️', title: 'Table de collection',
    desc: 'Cochez vos objets dans les 34 sets et suivez les récompenses à encaisser.',
    meta: () => { const s = summary(); return `${s.done}/${s.sets} sets · ${money(s.reward)}`; },
    keywords: 'collection set objets checklist caisse',
    search: () => COLLECTION.flatMap(s => s.items.map(it => ({
      title: it.n, sub: `${s.name} · ${REWARDS[s.cat].label}`, href: '#/collection?q=' + encodeURIComponent(it.n), kind: 'Objet', icon: '🗃️',
    }))),
    render(el, params) {
      const ui = store.get('collection:ui', { cat: 'all', hide: false, grid: true });
      let q = params.q || '';

      el.innerHTML = `
        <div class="crumbs"><a href="#/">Accueil</a> › <a href="#/outils">Outils</a> › Table de collection</div>
        <div class="page-head">
          <div>
            <h1>Table de collection</h1>
            <p>Cochez les objets déposés sur la table. Les objets à quantité (×10) se règlent avec − / +. Un objet présent dans deux sets (ex. <em>Deity Statue</em>) compte séparément pour chacun.</p>
          </div>
        </div>
        <div class="grid cols-4" id="colStats"></div>
        <div class="split" style="margin-top:20px">
          <div>
            <div class="card flat" style="margin-bottom:14px">
              <div class="row">
                <div class="seg" id="colCat">
                  ${[['all', 'Tous'], ...Object.entries(REWARDS).map(([k, v]) => [k, v.label])].map(([k, l]) => `<button data-cat="${k}" class="${ui.cat === k ? 'on' : ''}">${l}</button>`).join('')}
                </div>
                <input type="search" id="colSearch" placeholder="Rechercher un objet…" value="${esc(q)}" style="flex:1;min-width:180px">
                <label class="switch"><input type="checkbox" id="colHide" ${ui.hide ? 'checked' : ''}> Masquer les sets finis</label>
                <div class="seg" id="colMode"><button data-mode="grid" class="${ui.grid ? 'on' : ''}" title="Grille d'images">▦ Images</button><button data-mode="list" class="${ui.grid ? '' : 'on'}" title="Liste">☰ Liste</button></div>
              </div>
            </div>
            <div class="sets ${ui.grid ? 'tiles' : ''}" id="colSets"></div>
            <p class="small faint" style="margin-top:10px">${window.ICONS?.credit || ''}</p>
          </div>
          <aside class="stack sticky">
            <div class="card">
              <h3>🎯 À chercher en priorité</h3>
              <p class="small muted">Sets triés par nombre d'objets manquants : finissez d'abord ceux à qui il ne manque presque rien.</p>
              <div class="next-list" id="colNext"></div>
            </div>
            <div class="card">
              <h3>Récompenses</h3>
              <table class="tbl small">
                <thead><tr><th>Type</th><th class="num">Sets</th><th class="num">Caisse</th></tr></thead>
                <tbody>${Object.entries(REWARDS).map(([k, r]) => `<tr><td>${r.label}${r.unlock ? ' <span class="faint">*</span>' : ''}</td><td class="num">${COLLECTION.filter(s => s.cat === k).length}</td><td class="num mono">${money(r.value)}</td></tr>`).join('')}</tbody>
              </table>
              <p class="small faint" style="margin:8px 0 0">* nécessite le déblocage via Shipments.</p>
            </div>
            <div class="row">
              <button class="btn sm" id="colShare">📋 Copier ma liste manquante</button>
              <button class="btn sm danger" id="colReset">Tout décocher</button>
            </div>
          </aside>
        </div>`;

      const $ = s => el.querySelector(s);

      function renderStats(st) {
        const s = summary(st);
        const potential = COLLECTION.reduce((a, x) => a + REWARDS[x.cat].value, 0);
        $('#colStats').innerHTML = `
          <div class="card stat"><span class="label">Sets complétés</span><span class="value">${s.done}<span class="faint"> / ${s.sets}</span></span><div class="progress"><i style="width:${s.done / s.sets * 100}%"></i></div></div>
          <div class="card stat"><span class="label">Objets collectés</span><span class="value">${s.have}<span class="faint"> / ${s.items}</span></span><div class="progress"><i style="width:${s.have / s.items * 100}%"></i></div></div>
          <div class="card stat"><span class="label">Récompenses obtenues</span><span class="value" style="color:var(--accent)">${money(s.reward)}</span><span class="sub">sur ${money(potential)} possibles</span></div>
          <div class="card stat"><span class="label">Encore à gagner</span><span class="value">${money(potential - s.reward)}</span><span class="sub">${s.sets - s.done} set(s) restant(s)</span></div>`;
      }

      function renderSets(st) {
        const qq = q.trim().toLowerCase();
        const list = COLLECTION.filter(s =>
          (ui.cat === 'all' || s.cat === ui.cat) &&
          !(ui.hide && setDone(st, s)) &&
          (!qq || s.name.toLowerCase().includes(qq) || s.items.some(it => it.n.toLowerCase().includes(qq))));
        if (!list.length) { $('#colSets').innerHTML = `<div class="empty" style="grid-column:1/-1">Aucun set ne correspond.</div>`; return; }
        $('#colSets').innerHTML = list.map(s => {
          const done = setDone(st, s), have = setHave(st, s), need = setNeed(s), r = REWARDS[s.cat];
          return `<article class="card set ${done ? 'done' : ''}" id="set-${s.id}">
            <div class="set-head">
              <h3><span class="id">${s.id}</span>${esc(s.name)}</h3>
              <span class="chip ${done ? 'ok' : ''}">${done ? '✓ Complet' : `${have} / ${need}`}</span>
            </div>
            <div class="items">${s.items.map((it, i) => {
              const c = count(st, s, i), got = c >= it.q, hit = qq && it.n.toLowerCase().includes(qq);
              if (it.q === 1) return `<div class="item ${got ? 'got' : ''} ${hit ? 'hit' : ''}" data-toggle="${s.id}:${i}" title="${esc(it.n)}" role="checkbox" aria-checked="${got}" tabindex="0"><span class="box">${got ? '✓' : ''}</span>${itemImg(it.n)}<span class="name">${esc(it.n)}</span></div>`;
              return `<div class="item qty ${got ? 'got' : ''} ${hit ? 'hit' : ''}" title="${esc(it.n)} ×${it.q}" style="cursor:default"><span class="box">${got ? '✓' : ''}</span>${itemImg(it.n)}<span class="name">${esc(it.n)}</span>
                <span class="counter"><button data-dec="${s.id}:${i}" aria-label="Retirer">−</button><span class="num">${c}/${it.q}</span><button data-inc="${s.id}:${i}" data-max="${it.q}" aria-label="Ajouter">+</button></span></div>`;
            }).join('')}</div>
            <div class="set-foot"><span>${r.crate}</span><span class="mono">${money(r.value)}</span></div>
            <div class="progress" style="margin-top:8px"><i style="width:${have / need * 100}%"></i></div>
          </article>`;
        }).join('');
      }

      function renderNext(st) {
        const todo = COLLECTION.filter(s => !setDone(st, s))
          .map(s => ({ s, missing: setNeed(s) - setHave(st, s) }))
          .sort((a, b) => a.missing - b.missing || REWARDS[b.s.cat].value - REWARDS[a.s.cat].value)
          .slice(0, 12);
        $('#colNext').innerHTML = todo.length ? todo.map(({ s, missing }) => {
          const miss = s.items.filter((it, i) => count(st, s, i) < it.q).map(it => it.n);
          return `<button data-goto="${s.id}"><span><strong>${esc(s.name)}</strong><br><span class="small muted">${esc(miss.slice(0, 3).join(', '))}</span></span><span class="chip ${missing === 1 ? 'accent' : ''}">−${missing}</span></button>`;
        }).join('') : '<p class="muted">🎉 Toute la collection est complète !</p>';
      }

      function renderAll() { const st = getState(); renderStats(st); renderSets(st); renderNext(st); }

      function setCount(key, val) {
        const st = getState();
        const [sid, i] = key.split(':');
        const set = COLLECTION.find(x => x.id === sid);
        const wasDone = setDone(st, set);
        if (val <= 0) delete st[key]; else st[key] = val;
        store.set('collection', st);
        if (!wasDone && setDone(st, set)) App.toast(`Set « ${set.name} » complété : ${money(REWARDS[set.cat].value)} !`, 'ok');
        renderAll();
      }

      el.addEventListener('click', e => {
        const t = e.target.closest('[data-toggle],[data-inc],[data-dec],[data-cat],[data-goto],[data-mode]');
        if (!t) return;
        const st = getState();
        if (t.dataset.toggle) setCount(t.dataset.toggle, st[t.dataset.toggle] ? 0 : 1);
        else if (t.dataset.inc) setCount(t.dataset.inc, Math.min(+t.dataset.max, (st[t.dataset.inc] || 0) + 1));
        else if (t.dataset.dec) setCount(t.dataset.dec, (st[t.dataset.dec] || 0) - 1);
        else if (t.dataset.mode) {
          ui.grid = t.dataset.mode === 'grid'; store.set('collection:ui', ui);
          el.querySelectorAll('#colMode button').forEach(b => b.classList.toggle('on', b === t));
          $('#colSets').classList.toggle('tiles', ui.grid);
        }
        else if (t.dataset.cat) {
          ui.cat = t.dataset.cat; store.set('collection:ui', ui);
          el.querySelectorAll('#colCat button').forEach(b => b.classList.toggle('on', b === t));
          renderAll();
        } else if (t.dataset.goto) {
          ui.cat = 'all'; ui.hide = false; q = ''; $('#colSearch').value = ''; $('#colHide').checked = false;
          el.querySelectorAll('#colCat button').forEach(b => b.classList.toggle('on', b.dataset.cat === 'all'));
          renderAll();
          const card = el.querySelector('#set-' + t.dataset.goto);
          card?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          card?.animate([{ boxShadow: '0 0 0 3px var(--accent)' }, { boxShadow: '0 0 0 0 transparent' }], { duration: 1400 });
        }
      });
      el.addEventListener('keydown', e => {
        if ((e.key === ' ' || e.key === 'Enter') && e.target.dataset.toggle) { e.preventDefault(); e.target.click(); }
      });
      $('#colSearch').addEventListener('input', e => { q = e.target.value; renderSets(getState()); });
      $('#colHide').addEventListener('change', e => { ui.hide = e.target.checked; store.set('collection:ui', ui); renderSets(getState()); });
      $('#colReset').addEventListener('click', () => {
        if (!confirm(App.t('Décocher tous les objets de la collection ?'))) return;
        store.set('collection', {}); renderAll(); App.toast('Collection remise à zéro');
      });
      $('#colShare').addEventListener('click', () => {
        const st = getState();
        const lines = COLLECTION.filter(s => !setDone(st, s)).map(s =>
          `${s.id} ${App.t(s.name)} : ` + s.items.filter((it, i) => count(st, s, i) < it.q).map((it, i) => it.q > 1 ? `${it.n} (${count(st, s, s.items.indexOf(it))}/${it.q})` : it.n).join(', '));
        navigator.clipboard?.writeText(App.t('Objets manquants — table de collection ROB RUN') + '\n' + lines.join('\n'))
          .then(() => App.toast('Liste copiée dans le presse-papiers'), () => App.toast('Copie impossible'));
      });

      renderAll();
      if (q) setTimeout(() => el.querySelector('.item.hit')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
    },
  });

  App.collectionSummary = summary;
})();
