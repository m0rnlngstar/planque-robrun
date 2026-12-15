/* Clés, coffres et Mini Drill — carte de Looty Bay */
(function () {
  const { store, esc, money } = App;
  const { DISTRICTS, MINI_DRILL, MAPS } = DATA;

  // Zones du schéma (indicatif, pas à l'échelle)
  const ZONES = {
    hills: { x: 300, y: 20, w: 380, h: 150 },
    sunny: { x: 20, y: 120, w: 260, h: 400 },
    down: { x: 300, y: 190, w: 280, h: 330 },
    palm: { x: 600, y: 190, w: 180, h: 200 },
  };
  const KEY_TYPES = ['Room Key', 'Safe Key', 'Keycard', 'ID Card'];
  const keyMatch = (b, k) => b.keys.some(x => x.startsWith(k));
  const allB = () => DISTRICTS.flatMap(d => d.buildings.map(b => ({ ...b, d })));
  const IC = window.ICONS || { keys: {} };
  const keyIcon = k => App.gameImg(IC.keys[Object.keys(IC.keys).find(t => k.startsWith(t))], 'ico-xs');
  const keyChip = k => `<span class="chip kchip">${keyIcon(k)}${esc(k)}</span>`;
  const VIEWS = [['sat', 'Satellite'], ['flat', 'Plan'], ['world', 'Monde'], ['schema', 'Schéma']];

  App.tool({
    id: 'keys', path: '/cles', icon: '🗝️', title: 'Clés & coffres',
    desc: 'La carte de Looty Bay : quelle clé ouvre quoi, où sont les gros coffres et combien de Mini Drill emporter.',
    meta: () => `${allB().reduce((a, b) => a + b.drills, 0)} gros coffres recensés`,
    keywords: 'cle keycard id card coffre safe mini drill carte map looty bay quartier batiment',
    search: () => allB().map(b => ({ title: b.name, sub: `${b.d.name} · ${b.keys.join(', ') || 'sans clé'}${b.drills ? ` · ${b.drills} coffre(s)` : ''}`, href: '#/cles?b=' + b.id, kind: 'Lieu', icon: '🗝️' })),
    render(el, params) {
      const st = store.get('keys', { sel: [] });
      st.key = 'all'; st.district = 'all';
      if (!VIEWS.some(v => v[0] === st.view)) st.view = 'sat';
      let focus = null;
      if (params.b) { focus = params.b; if (!st.sel.includes(params.b)) st.sel.push(params.b); }
      const save = () => store.set('keys', st);

      el.innerHTML = `
        <div class="crumbs"><a href="#/">Accueil</a> › <a href="#/outils">Outils</a> › Clés & coffres</div>
        <div class="page-head"><div>
          <h1>Clés, coffres & Mini Drill</h1>
          <p>Sélectionnez les bâtiments de votre prochain casse sur la carte de Looty Bay : le total de Mini Drill à emporter s'affiche. Un Mini Drill = un gros coffre. Il s'achète ${money(MINI_DRILL.price)} au ${MINI_DRILL.shop} après une recherche Shipments à ${money(MINI_DRILL.research)}.</p>
        </div></div>
        <div class="card flat row" style="margin-bottom:14px">
          <span class="small muted">Quartier</span>
          <div class="seg" id="kDist"><button data-dist="all">Tous</button>${DISTRICTS.map(d => `<button data-dist="${d.id}">${d.name}</button>`).join('')}</div>
          <span class="small muted">Clé</span>
          <div class="seg" id="kKey"><button data-key="all">Toutes</button>${KEY_TYPES.map(k => `<button data-key="${k}" class="kbtn">${keyIcon(k)}${k}</button>`).join('')}</div>
        </div>
        <div class="split">
          <div class="stack">
            <div class="card">
              <div class="card-title map-head"><h3>Carte de Looty Bay</h3>
                <div class="row">
                  <div class="seg" id="kView">${VIEWS.map(([v, l]) => `<button data-view="${v}">${l}</button>`).join('')}</div>
                  <div class="seg" id="kZoom"><button data-zoom="in" aria-label="Zoomer">+</button><button data-zoom="out" aria-label="Dézoomer">−</button><button data-zoom="reset" aria-label="Vue d'ensemble" title="Vue d'ensemble">⟲</button></div>
                </div>
              </div>
              <div id="kMapBox"></div>
              <div class="small faint" id="kMapNote" style="margin-top:8px"></div>
            </div>
            <div class="grid cols-2" id="kList"></div>
          </div>
          <aside class="stack sticky">
            <div class="card">
              <span class="stat"><span class="label">Mini Drill à emporter</span></span>
              <div class="row" id="kSummary" style="gap:12px;flex-wrap:nowrap">${App.gameImg(IC.miniDrill, 'ico-lg', 'Mini Drill')}<div class="big" id="kDrills" style="color:var(--accent)">0</div></div>
              <div class="small muted" id="kCost"></div>
              <div id="kSel" style="margin-top:12px"></div>
              <div class="row" style="margin-top:12px"><button class="btn sm" id="kCopy">📋 Copier l'itinéraire</button><button class="btn sm danger" id="kClear">Vider</button></div>
            </div>
            <div class="card flat small">
              <table class="tbl"><thead><tr><th>Quartier</th><th class="num">Bât.</th><th class="num">Coffres</th></tr></thead>
              <tbody>${DISTRICTS.map(d => `<tr><td><span style="color:${d.color}">●</span> ${d.name}</td><td class="num">${d.buildings.length}</td><td class="num">${d.buildings.reduce((a, b) => a + b.drills, 0)}</td></tr>`).join('')}</tbody></table>
              <p class="faint" style="margin:8px 0 0">« est. » = nombre estimé, non confirmé en jeu.</p>
            </div>
          </aside>
        </div>
        <div class="mbar" id="kBar" hidden><span>${App.gameImg(IC.miniDrill, 'ico-sm')}<strong id="kBarN">0</strong> Mini Drill</span><span class="muted" id="kBarC"></span><button class="btn sm primary" id="kBarGo">Voir le casse</button></div>`;

      const $ = s => el.querySelector(s);
      const visible = (b, d) => (st.district === 'all' || st.district === d.id) && (st.key === 'all' || keyMatch(b, st.key));
      const short = n => { n = App.t(n); return n.length > 22 ? n.slice(0, 21) + '…' : n; };

      /* ---------- Visionneuse zoomable ---------- */
      const cam = { k: 1, tx: 0, ty: 0 };
      let tileZ = 0;
      const viewer = () => $('#kViewer');
      const inner = () => $('#kInner');
      const posOf = b => st.view === 'flat' ? MAPS.flat.fromSat(b.pos) : b.pos;

      function applyCam() {
        const v = viewer(); if (!v) return;
        const W = v.clientWidth, H = v.clientHeight;
        cam.k = App.clamp(cam.k, 1, 10);
        cam.tx = App.clamp(cam.tx, W - W * cam.k, 0);
        cam.ty = App.clamp(cam.ty, H - H * cam.k, 0);
        const i = inner();
        i.style.transform = `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.k})`;
        i.style.setProperty('--k', cam.k);
        v.classList.toggle('labels', cam.k >= 2.2);
        if (st.view === 'flat') loadTiles();
      }
      function zoomAt(f, cx, cy) {
        const nk = App.clamp(cam.k * f, 1, 10);
        cam.tx = cx - (cx - cam.tx) * nk / cam.k;
        cam.ty = cy - (cy - cam.ty) * nk / cam.k;
        cam.k = nk; applyCam();
      }
      function centerOn(b, k = Math.max(cam.k, 3)) {
        const v = viewer(); if (!v || !b.pos) return;
        const [x, y] = posOf(b);
        cam.k = k;
        cam.tx = v.clientWidth / 2 - x / 100 * v.clientWidth * k;
        cam.ty = v.clientHeight / 2 - y / 100 * v.clientHeight * k;
        applyCam();
      }
      // Tuiles du plan : niveau de détail selon le zoom
      function loadTiles() {
        const z = cam.k < 1.6 ? 2 : cam.k < 3.5 ? 3 : 4;
        if (z === tileZ) return;
        tileZ = z;
        const n = 2 ** z, sz = 100 / n;
        let html = '';
        for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
          const src = MAPS.flat.tiles.replace('{z}', z).replace('{x}', x).replace('{y}', y);
          html += `<img src="${src}" alt="" draggable="false" loading="lazy" style="left:${x * sz}%;top:${y * sz}%;width:${sz + 0.08}%;height:${sz + 0.08}%">`;
        }
        $('#kTiles').innerHTML = html;
      }

      function pinsHtml() {
        return allB().filter(b => b.pos).map(b => {
          const [x, y] = posOf(b);
          const sel = st.sel.includes(b.id), vis = visible(b, b.d);
          return `<button class="map-pin ${sel ? 'on' : ''} ${vis ? '' : 'dim'}" data-pin="${b.id}" style="left:${x}%;top:${y}%;--pc:${b.d.color}" title="${esc(App.t('{0} ({1}) — {2} — {3} gros coffre(s)', App.t(b.name), App.t(b.d.name), b.keys.join(', ') || App.t('sans clé'), b.drills))}">${b.drills || '•'}<span class="lbl">${esc(short(b.name))}</span></button>`;
        }).join('');
      }

      function renderViewer() {
        const m = MAPS[st.view];
        tileZ = 0;
        $('#kMapBox').innerHTML = `<div class="mapview" id="kViewer" style="aspect-ratio:${m.ratio};width:min(100%, calc(72vh * ${m.ratio}));margin:0 auto">
          <div class="mapinner" id="kInner">
            ${st.view === 'sat' ? `<img class="mapimg" src="${m.src}" alt="Carte satellite de Looty Bay" draggable="false">` : '<div id="kTiles" class="maptiles"></div>'}
            <div id="kPins">${pinsHtml()}</div>
          </div>
          <div class="map-err" hidden>Carte indisponible pour le moment (hébergée par ${m.credit}). <button class="btn sm" data-view="schema">Voir le schéma</button></div>
        </div>`;
        $('#kMapNote').innerHTML = `${matchMedia('(pointer: coarse)').matches ? 'Pincez pour zoomer, double-touchez pour agrandir, glissez pour vous déplacer, touchez un point pour l\'ajouter au casse.' : 'Molette ou boutons +/− pour zoomer, glisser pour se déplacer, clic sur un point pour l\'ajouter au casse.'} Fond de carte : jeu ROB RUN © Kefir, image hébergée par ${m.credit} ; emplacements relevés d'après robrundb.com.`;
        const img = $('#kInner .mapimg');
        img?.addEventListener('error', () => { $('#kViewer .map-err').hidden = false; });
        $('#kTiles')?.addEventListener('error', () => { $('#kViewer .map-err').hidden = false; }, true);
        bindViewer();
        requestAnimationFrame(() => { applyCam(); if (focus) { const b = allB().find(x => x.id === focus); if (b) centerOn(b); focus = null; } });
      }

      function bindViewer() {
        const v = viewer();
        const pts = new Map();          // doigts / souris posés
        let gest = null, moved = false, lastTap = 0;
        const local = e => { const r = v.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
        const startGesture = () => {
          const p = [...pts.values()];
          if (p.length === 1) gest = { mode: 'pan', x: p[0][0], y: p[0][1], tx: cam.tx, ty: cam.ty };
          else if (p.length >= 2) {
            const [a, b] = p;
            gest = { mode: 'pinch', d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, mx: (a[0] + b[0]) / 2, my: (a[1] + b[1]) / 2, k: cam.k, tx: cam.tx, ty: cam.ty };
          } else gest = null;
        };

        v.addEventListener('wheel', e => {
          e.preventDefault();
          const [x, y] = local(e);
          zoomAt(e.deltaY < 0 ? 1.25 : 0.8, x, y);
        }, { passive: false });
        v.addEventListener('dblclick', e => {
          if (e.target.closest('[data-pin]')) return;
          const [x, y] = local(e);
          zoomAt(2, x, y);
        });
        v.addEventListener('pointerdown', e => {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          pts.set(e.pointerId, local(e));
          if (pts.size === 1) moved = false;
          startGesture();
        });
        function onMove(e) {
          if (!pts.has(e.pointerId) || !gest) return;
          pts.set(e.pointerId, local(e));
          const p = [...pts.values()];
          if (gest.mode === 'pan' && p.length === 1) {
            const dx = p[0][0] - gest.x, dy = p[0][1] - gest.y;
            if (!moved && Math.hypot(dx, dy) > (e.pointerType === 'mouse' ? 4 : 10)) { moved = true; v.classList.add('dragging'); }
            if (moved) { cam.tx = gest.tx + dx; cam.ty = gest.ty + dy; applyCam(); }
          } else if (gest.mode === 'pinch' && p.length >= 2) {
            moved = true;
            const [a, b] = p;
            const d = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
            const nk = App.clamp(gest.k * d / gest.d, 1, 10);
            // le point de la carte sous les doigts reste sous les doigts
            cam.tx = mx - (gest.mx - gest.tx) * nk / gest.k;
            cam.ty = my - (gest.my - gest.ty) * nk / gest.k;
            cam.k = nk; applyCam();
          }
        }
        function onUp(e) {
          if (!pts.has(e.pointerId)) return;
          const wasMoved = moved;
          pts.delete(e.pointerId);
          // Double-tap au doigt = zoom (le navigateur mobile n'envoie pas toujours dblclick)
          if (e.pointerType !== 'mouse' && !wasMoved && pts.size === 0 && e.type === 'pointerup' && !e.target.closest('[data-pin]')) {
            const now = Date.now();
            if (now - lastTap < 320) { const [x, y] = local(e); zoomAt(2, x, y); lastTap = 0; } else lastTap = now;
          }
          startGesture();
          if (!pts.size) setTimeout(() => v.classList.remove('dragging'), 0);
        }
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
        v.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
        App.onLeave(() => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); });
      }

      /* ---------- Autres vues ---------- */
      function renderWorld() {
        $('#kMapBox').innerHTML = `<div class="map-real" id="kWorld"><img src="${DATA.MEDIA.shot('worldmap', '1920x1080')}" alt="Carte du monde de ROB RUN" draggable="false">
          <button class="map-pin on" data-view="sat" style="left:89.5%;top:63%;--pc:var(--accent)" title="Ouvrir la carte de Looty Bay">★<span class="lbl" style="display:block">Looty Bay · ${allB().length} bâtiments</span></button></div>`;
        $('#kMapNote').innerHTML = 'Carte officielle du monde (© Kefir, page Steam). Les casses se passent à <strong>Looty Bay</strong>, la ville à droite ; les zones hexagonales sont les districts où l\'on construit sa base.';
      }

      function renderSchema() {
        let svg = `<defs><pattern id="sea" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><line x1="0" y1="0" x2="0" y2="14" stroke="var(--line)" stroke-width="2"/></pattern></defs>
          <rect x="0" y="0" width="800" height="540" fill="url(#sea)" opacity=".5"/>`;
        DISTRICTS.forEach(d => {
          const z = ZONES[d.id];
          const on = st.district === d.id, dim = st.district !== 'all' && !on;
          svg += `<g class="zone ${dim ? 'dim' : ''} ${on ? 'on' : ''}" data-zone="${d.id}">
            <rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="18" fill="${d.color}" fill-opacity=".09" stroke="${d.color}" stroke-opacity=".7" stroke-width="${on ? 3 : 1.5}"/>
            <text x="${z.x + 14}" y="${z.y + 24}" style="fill:${d.color}">${d.name}</text></g>`;
          const cols = Math.max(2, Math.floor(z.w / 90));
          d.buildings.forEach((b, i) => {
            const cx = z.x + 30 + (i % cols) * ((z.w - 50) / cols) + 10;
            const cy = z.y + 58 + Math.floor(i / cols) * 56;
            const sel = st.sel.includes(b.id), vis = visible(b, d);
            svg += `<g data-pin="${b.id}" style="opacity:${vis ? 1 : .2}">
              <circle class="pin" cx="${cx}" cy="${cy}" r="${sel ? 13 : 10}" fill="${sel ? 'var(--accent)' : b.drills ? '#fff' : 'var(--card)'}" stroke="${d.color}" stroke-width="2"/>
              ${b.drills ? `<text x="${cx}" y="${cy + 4}" text-anchor="middle" style="font:700 11px var(--mono);fill:#111">${b.drills}</text>` : ''}
              <text class="pin-label" x="${cx}" y="${cy + 24}" text-anchor="middle">${esc((n => n.length > 14 ? n.slice(0, 13) + '…' : n)(App.t(b.name)))}</text>
              <title>${esc(b.name)} — ${b.drills} gros coffre(s)</title></g>`;
          });
        });
        $('#kMapBox').innerHTML = `<svg class="map" id="kMap" viewBox="0 0 800 540" role="img" aria-label="Schéma des quartiers">${svg}</svg>`;
        $('#kMapNote').textContent = 'Schéma indicatif, pas à l\'échelle. Cliquez une zone pour filtrer, un point pour sélectionner.';
      }

      function renderMap() {
        el.querySelectorAll('#kView button').forEach(b => b.classList.toggle('on', b.dataset.view === st.view));
        $('#kZoom').hidden = !MAPS[st.view];
        if (MAPS[st.view]) return renderViewer();
        if (st.view === 'world') return renderWorld();
        renderSchema();
      }

      /* Mise à jour des points sans recharger la carte (garde le zoom) */
      function refreshMap() {
        if (MAPS[st.view] && $('#kPins')) $('#kPins').innerHTML = pinsHtml();
        else renderMap();
      }

      function renderList() {
        $('#kList').innerHTML = DISTRICTS.filter(d => st.district === 'all' || st.district === d.id).map(d => {
          const bs = d.buildings.filter(b => visible(b, d));
          if (!bs.length) return '';
          return `<div class="card"><h3 style="color:${d.color}">${d.name}</h3>${bs.map(b => `
            <div class="bld ${st.sel.includes(b.id) ? 'on' : ''}" data-bld="${b.id}" tabindex="0">
              <span class="dot" style="background:${d.color}"></span>
              <span>${esc(b.name)}${b.note ? `<br><span class="small faint">${esc(b.note)}</span>` : ''}
                <span class="keys">${b.keys.length ? b.keys.map(keyChip).join('') : '<span class="chip">sans clé</span>'}</span></span>
              <span class="row" style="gap:6px;flex-wrap:nowrap">
                <span class="mono" title="Gros coffres (Mini Drill)">${b.drills ? `🔩 ${b.drills}${b.est ? ' <span class="faint small">est.</span>' : ''}` : '<span class="faint">—</span>'}</span>
                ${b.pos ? `<button class="locate" data-locate="${b.id}" title="Voir sur la carte" aria-label="Voir ${esc(b.name)} sur la carte">📍</button>` : ''}
              </span>
            </div>`).join('')}</div>`;
        }).join('') || '<div class="empty">Aucun lieu pour ce filtre.</div>';
      }

      function renderSel() {
        const bs = allB().filter(b => st.sel.includes(b.id));
        const drills = bs.reduce((a, b) => a + b.drills, 0);
        $('#kDrills').textContent = drills;
        $('#kBar').hidden = !bs.length;
        $('#kBarN').textContent = drills;
        $('#kBarC').textContent = `${bs.length} lieu${bs.length > 1 ? 'x' : ''} · ${money(drills * MINI_DRILL.price)}`;
        $('#kCost').textContent = drills ? `≈ ${money(drills * MINI_DRILL.price)} au Black Market` : 'Sélectionnez des bâtiments.';
        const keys = [...new Set(bs.flatMap(b => b.keys))];
        $('#kSel').innerHTML = bs.length ? `<div class="small muted" style="margin-bottom:6px">Clés à prévoir : ${keys.map(keyChip).join(' ') || '—'}</div>` +
          bs.map(b => `<div class="row small" style="justify-content:space-between;padding:4px 0;border-bottom:1px solid var(--line)"><span><span style="color:${b.d.color}">●</span> ${esc(b.name)}</span><span class="mono">${b.drills}</span></div>`).join('') : '';
      }

      function syncFilters() {
        el.querySelectorAll('#kDist button').forEach(b => b.classList.toggle('on', b.dataset.dist === st.district));
        el.querySelectorAll('#kKey button').forEach(b => b.classList.toggle('on', b.dataset.key === st.key));
      }
      function refresh() { syncFilters(); refreshMap(); renderList(); renderSel(); }

      const toggle = id => { st.sel = st.sel.includes(id) ? st.sel.filter(x => x !== id) : [...st.sel, id]; save(); refresh(); };

      el.addEventListener('click', e => {
        const t = e.target.closest('[data-view],[data-zoom],[data-locate],[data-dist],[data-key],[data-bld],[data-pin],[data-zone]');
        if (!t) return;
        if (t.dataset.view) { st.view = t.dataset.view; save(); cam.k = 1; cam.tx = cam.ty = 0; return renderMap(); }
        if (t.dataset.zoom) {
          const v = viewer(); if (!v) return;
          if (t.dataset.zoom === 'reset') { cam.k = 1; return applyCam(); }
          return zoomAt(t.dataset.zoom === 'in' ? 1.6 : 1 / 1.6, v.clientWidth / 2, v.clientHeight / 2);
        }
        if (t.dataset.locate) {
          e.stopPropagation();
          const b = allB().find(x => x.id === t.dataset.locate);
          if (!MAPS[st.view]) { st.view = 'sat'; save(); focus = b.id; renderMap(); }
          else centerOn(b);
          $('#kMapBox').scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
        if (t.dataset.bld) return toggle(t.dataset.bld);
        if (t.dataset.pin) return toggle(t.dataset.pin);
        if (t.dataset.dist) {
          st.district = t.dataset.dist;
          // Sur la carte, cadrer le quartier choisi
          const bs = allB().filter(b => b.d.id === st.district && b.pos);
          if (MAPS[st.view] && bs.length) {
            const xs = bs.map(b => posOf(b)[0]), ys = bs.map(b => posOf(b)[1]);
            const v = viewer(), span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 8) + 10;
            const k = App.clamp(100 / span, 1, 6), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
            cam.k = k; cam.tx = v.clientWidth / 2 - cx / 100 * v.clientWidth * k; cam.ty = v.clientHeight / 2 - cy / 100 * v.clientHeight * k; applyCam();
          } else if (MAPS[st.view] && st.district === 'all') { cam.k = 1; applyCam(); }
        }
        else if (t.dataset.key) st.key = t.dataset.key;
        else if (t.dataset.zone) st.district = st.district === t.dataset.zone ? 'all' : t.dataset.zone;
        save(); refresh();
      });
      el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.bld) toggle(e.target.dataset.bld); });
      $('#kBarGo').addEventListener('click', () => $('#kSummary').scrollIntoView({ behavior: 'smooth', block: 'center' }));
      $('#kClear').addEventListener('click', () => { st.sel = []; save(); refresh(); });
      $('#kCopy').addEventListener('click', () => {
        const bs = allB().filter(b => st.sel.includes(b.id));
        if (!bs.length) return App.toast('Aucun bâtiment sélectionné');
        const txt = App.t('Casse ROB RUN — {0} Mini Drill', bs.reduce((a, b) => a + b.drills, 0)) + '\n' + bs.map(b => App.t('• {0} ({1}) : {2}, {3} coffre(s)', App.t(b.name), App.t(b.d.name), b.keys.join(', ') || App.t('sans clé'), b.drills)).join('\n');
        navigator.clipboard?.writeText(txt).then(() => App.toast('Itinéraire copié'));
      });
      const onResize = () => applyCam();
      window.addEventListener('resize', onResize);
      App.onLeave(() => window.removeEventListener('resize', onResize));

      syncFilters(); renderMap(); renderList(); renderSel();
    },
  });
})();
