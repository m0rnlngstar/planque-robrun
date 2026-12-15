/* Joueurs connectés (Steam) : relevé toutes les 10 min + graphique */
(function () {
  const { store, fmtDate, fmtTime, tz, tzOffset } = App;
  const STEP = 10 * 60000;
  const status = { state: 'idle', last: null, error: null };
  let hist = [];

  /* Historique alimenté par la GitHub Action (data/players.json) */
  async function poll() {
    status.state = 'loading';
    try {
      const r = await fetch('data/players.json?t=' + Math.floor(Date.now() / 60000), { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      if (!Array.isArray(j)) throw new Error('format invalide');
      hist = j.filter(p => p && typeof p.count === 'number').sort((a, b) => a.ts - b.ts);
      const last = hist[hist.length - 1] || null;
      Object.assign(status, { state: last ? 'ok' : 'empty', last, error: null });
    } catch (e) {
      Object.assign(status, { state: 'offline', error: e.message });
    }
    App.emit('players', status);
  }
  App.playersStatus = () => status;
  App.pollPlayers = poll;
  setTimeout(() => poll(), 400);
  setInterval(() => poll(), STEP);

  /* Chutes de plus de 30 % par rapport au max de l'heure précédente */
  function drops(pts) {
    const out = [];
    pts.forEach((p, i) => {
      const prev = pts.slice(0, i).filter(q => q.ts >= p.ts - 3600000);
      if (!prev.length) return;
      const max = Math.max(...prev.map(q => q.count));
      if (max > 20 && p.count < max * 0.7) out.push({ ...p, max, pct: Math.round((1 - p.count / max) * 100) });
    });
    // garder un marqueur par épisode
    return out.filter((d, i) => !i || d.ts - out[i - 1].ts > 3600000);
  }

  App.tool({
    id: 'players', path: '/joueurs', icon: '📈', title: 'Joueurs connectés',
    desc: 'Nombre de joueurs en ligne sur Steam (EU + US-Est), relevé toutes les 10 minutes.',
    meta: () => status.last ? `${status.last.count.toLocaleString(App.locale)} en ligne` : 'Steam · toutes les 10 min',
    keywords: 'joueurs connectes steam population graphique ccu',
    render(el) {
      let range = store.get('players:range', 1);
      el.innerHTML = `
        <div class="crumbs"><a href="#/">Accueil</a> › <a href="#/outils">Outils</a> › Joueurs connectés</div>
        <div class="page-head"><div>
          <h1>Joueurs connectés</h1>
          <p>Total Steam (EU + US-Est confondus) via l'API publique de Steam, relevé automatiquement toutes les 10 minutes (les relevés peuvent avoir quelques minutes de retard). Pas de détail par région ni par serveur.</p>
        </div>
          <div class="seg" id="pRange">${[[1, '24 h'], [7, '7 jours'], [30, '30 jours']].map(([v, l]) => `<button data-r="${v}">${l}</button>`).join('')}</div>
        </div>
        <div class="grid cols-4" id="pStats"></div>
        <div class="card" style="margin-top:16px">
          <div class="chart-wrap"><canvas id="pChart"></canvas><div class="chart-tip" id="pTip" hidden></div></div>
          <div class="row small muted" style="margin-top:10px;gap:16px">
            <span>▒ nuit (0 h – 6 h, ${App.tzLabel()})</span><span style="color:var(--danger)">▮ chute &gt; 30 % sur 1 h</span><span>╱╱ données manquantes</span>
          </div>
        </div>
        <div id="pNote" style="margin-top:14px"></div>`;
      const $ = s => el.querySelector(s);
      const canvas = $('#pChart'), tip = $('#pTip');
      let geo = null;

      function data() { return hist.filter(p => p.ts >= Date.now() - range * 86400000); }

      function stats() {
        const pts = data();
        const cur = status.last?.count;
        const max = pts.length ? pts.reduce((a, p) => p.count > a.count ? p : a) : null;
        const min = pts.length ? pts.reduce((a, p) => p.count < a.count ? p : a) : null;
        const avg = pts.length ? Math.round(pts.reduce((a, p) => a + p.count, 0) / pts.length) : null;
        const f = v => v == null ? '—' : v.toLocaleString(App.locale);
        $('#pStats').innerHTML = `
          <div class="card stat"><span class="label">En ligne maintenant</span><span class="value" style="color:var(--accent)">${f(cur)}</span><span class="sub">${status.last ? 'relevé ' + fmtTime(status.last.ts) : status.state === 'loading' ? 'chargement…' : 'indisponible'}</span></div>
          <div class="card stat"><span class="label">Pic sur la période</span><span class="value">${f(max?.count)}</span><span class="sub">${max ? fmtDate(max.ts) : ''}</span></div>
          <div class="card stat"><span class="label">Creux</span><span class="value">${f(min?.count)}</span><span class="sub">${min ? fmtDate(min.ts) : ''}</span></div>
          <div class="card stat"><span class="label">Moyenne</span><span class="value">${f(avg)}</span><span class="sub">${pts.length} relevé(s)</span></div>`;
        $('#pNote').innerHTML = status.state === 'offline'
          ? `<div class="note warn"><strong>Historique indisponible.</strong> Le fichier <code>data/players.json</code> n'a pas pu être chargé. En ouverture locale (fichier double-cliqué), le navigateur bloque sa lecture : servez le site via GitHub Pages ou un petit serveur local.</div>`
          : status.state === 'empty'
          ? `<div class="note">Aucun relevé pour l'instant : la GitHub Action <code>Relevé joueurs Steam</code> remplit l'historique toutes les 10 minutes une fois le dépôt en ligne.</div>`
          : `<div class="note small">Historique sur 31 jours, partagé par tous les visiteurs. Les trous correspondent aux moments où Steam n'a rien renvoyé ou où GitHub a sauté un relevé.</div>`;
      }

      function draw() {
        const css = getComputedStyle(document.documentElement);
        const C = k => css.getPropertyValue(k).trim();
        const dpr = window.devicePixelRatio || 1;
        const W = canvas.clientWidth, H = canvas.clientHeight;
        canvas.width = W * dpr; canvas.height = H * dpr;
        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        const pad = { l: 52, r: 14, t: 14, b: 28 };
        const t1 = Date.now(), t0 = t1 - range * 86400000;
        const pts = data();
        const maxV = Math.max(10, ...pts.map(p => p.count)) * 1.12;
        const X = t => pad.l + (t - t0) / (t1 - t0) * (W - pad.l - pad.r);
        const Y = v => H - pad.b - v / maxV * (H - pad.t - pad.b);
        geo = { X, Y, pts, pad, W, H };

        // nuits
        ctx.fillStyle = C('--card-2');
        const z = tz();
        for (let t = Math.floor((t0 - 86400000) / 3600000) * 3600000; t < t1; t += 3600000) {
          const local = new Date(t + tzOffset(z, t));
          if (local.getUTCHours() < 6) {
            const a = Math.max(X(t), pad.l), b = Math.min(X(t + 3600000), W - pad.r);
            if (b > a) ctx.fillRect(a, pad.t, b - a, H - pad.t - pad.b);
          }
        }
        // grille Y
        ctx.strokeStyle = C('--line'); ctx.fillStyle = C('--faint'); ctx.font = '11px JetBrains Mono, monospace'; ctx.lineWidth = 1;
        const step = Math.pow(10, Math.floor(Math.log10(maxV / 4)));
        const nice = [1, 2, 5, 10].map(m => m * step).find(s => maxV / s <= 6) || step * 10;
        ctx.textAlign = 'right';
        for (let v = 0; v <= maxV; v += nice) {
          ctx.beginPath(); ctx.moveTo(pad.l, Y(v) + .5); ctx.lineTo(W - pad.r, Y(v) + .5); ctx.stroke();
          ctx.fillText(v >= 1000 ? (v / 1000).toLocaleString(App.locale) + ' k' : v, pad.l - 8, Y(v) + 4);
        }
        // axe X
        ctx.textAlign = 'center';
        const ticks = range === 1 ? 8 : range === 7 ? 7 : 10;
        for (let i = 0; i <= ticks; i++) {
          const t = t0 + (t1 - t0) * i / ticks;
          const lbl = range === 1 ? fmtTime(t) : new Intl.DateTimeFormat(App.locale, { timeZone: z, day: 'numeric', month: 'short' }).format(t);
          ctx.fillText(lbl, X(t), H - 8);
        }
        if (!pts.length) {
          ctx.fillStyle = C('--muted'); ctx.font = '14px Inter, sans-serif';
          ctx.fillText(App.t('Pas encore de relevé sur cette période'), W / 2, H / 2);
          return;
        }
        // trous
        ctx.save();
        ctx.strokeStyle = C('--line-2');
        for (let i = 1; i < pts.length; i++) {
          if (pts[i].ts - pts[i - 1].ts > STEP * 2.5) {
            const a = X(pts[i - 1].ts), b = X(pts[i].ts);
            ctx.beginPath(); ctx.rect(a, pad.t, b - a, H - pad.t - pad.b); ctx.clip();
            for (let x = a - H; x < b; x += 8) { ctx.beginPath(); ctx.moveTo(x, H - pad.b); ctx.lineTo(x + H, pad.t - H + H); ctx.stroke(); }
            ctx.restore(); ctx.save(); ctx.strokeStyle = C('--line-2');
          }
        }
        ctx.restore();
        // chutes
        drops(pts).forEach((d, i) => {
          ctx.fillStyle = 'rgba(255,90,82,.18)';
          ctx.fillRect(X(d.ts) - 3, pad.t, 6, H - pad.t - pad.b);
          ctx.fillStyle = C('--danger'); ctx.font = '700 11px JetBrains Mono'; ctx.fillText(String(i + 1), X(d.ts), pad.t + 11);
        });
        // aire + ligne
        const acc = C('--accent');
        const segs = [];
        let cur = [];
        pts.forEach((p, i) => {
          if (i && p.ts - pts[i - 1].ts > STEP * 2.5) { segs.push(cur); cur = []; }
          cur.push(p);
        });
        segs.push(cur);
        segs.forEach(seg => {
          const grad = ctx.createLinearGradient(0, pad.t, 0, H - pad.b);
          grad.addColorStop(0, acc + '55'); grad.addColorStop(1, acc + '00');
          ctx.beginPath();
          seg.forEach((p, i) => i ? ctx.lineTo(X(p.ts), Y(p.count)) : ctx.moveTo(X(p.ts), Y(p.count)));
          ctx.lineTo(X(seg[seg.length - 1].ts), Y(0)); ctx.lineTo(X(seg[0].ts), Y(0)); ctx.closePath();
          ctx.fillStyle = grad; ctx.fill();
          ctx.beginPath();
          seg.forEach((p, i) => i ? ctx.lineTo(X(p.ts), Y(p.count)) : ctx.moveTo(X(p.ts), Y(p.count)));
          ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
          if (seg.length === 1) { ctx.beginPath(); ctx.arc(X(seg[0].ts), Y(seg[0].count), 3, 0, 7); ctx.fillStyle = acc; ctx.fill(); }
        });
      }

      canvas.addEventListener('mousemove', e => {
        if (!geo || !geo.pts.length) return;
        const r = canvas.getBoundingClientRect(), x = e.clientX - r.left;
        let best = geo.pts[0];
        geo.pts.forEach(p => { if (Math.abs(geo.X(p.ts) - x) < Math.abs(geo.X(best.ts) - x)) best = p; });
        tip.hidden = false;
        tip.style.left = geo.X(best.ts) + 'px'; tip.style.top = geo.Y(best.count) + 'px';
        tip.innerHTML = `<strong class="mono">${best.count.toLocaleString(App.locale)}</strong> joueurs<br><span class="muted">${fmtDate(best.ts)}</span>`;
      });
      canvas.addEventListener('mouseleave', () => { tip.hidden = true; });

      function render() {
        el.querySelectorAll('#pRange button').forEach(b => b.classList.toggle('on', +b.dataset.r === range));
        stats(); draw();
      }
      el.addEventListener('click', e => {
        const b = e.target.closest('[data-r]');
        if (b) { range = +b.dataset.r; store.set('players:range', range); render(); }
      });
      const off = App.on('players', render);
      const onResize = () => draw();
      window.addEventListener('resize', onResize);
      App.onLeave(() => { off(); window.removeEventListener('resize', onResize); });
      render();
      if (Date.now() - (status.last?.ts || 0) > STEP) poll();
    },
  });
})();
