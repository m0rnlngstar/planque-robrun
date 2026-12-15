/* Noyau : stockage, utilitaires, registre d'outils, horloge globale */
(function () {
  const PREFIX = 'robrunfr:';

  const store = {
    get(key, def) {
      try {
        const v = localStorage.getItem(PREFIX + key);
        return v === null ? def : JSON.parse(v);
      } catch { return def; }
    },
    set(key, val) {
      try { localStorage.setItem(PREFIX + key, JSON.stringify(val)); } catch {}
      App.emit('store:' + key, val);
    },
    remove(key) { localStorage.removeItem(PREFIX + key); },
    all() {
      const out = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(PREFIX)) out[k.slice(PREFIX.length)] = JSON.parse(localStorage.getItem(k));
      }
      return out;
    },
    clear() {
      Object.keys(store.all()).forEach(k => store.remove(k));
    },
  };

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const slug = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  /* Icône d'objet : image locale (img/items/) sinon icône du jeu (js/icons.js) */
  const itemImg = (name, cls = 'thumb') => {
    const src = window.IMAGES?.items?.[slug(name)] || window.ICONS?.item(name);
    return src ? `<img class="${cls}" src="${src}" alt="" loading="lazy" onerror="this.remove()">` : '';
  };
  const gameImg = (src, cls = 'gimg', alt = '') => src ? `<img class="${cls}" src="${src}" alt="${alt}" loading="lazy" onerror="this.style.visibility='hidden'">` : '';
  const money = n => '$' + Math.round(n).toLocaleString('en-US');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function pad(n) { return String(n).padStart(2, '0'); }

  /* Durée en ms -> "2 j 03:04:05" */
  function fmtDuration(ms, { short = false } = {}) {
    if (ms < 0) ms = 0;
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
    if (short) {
      if (d) return `${d} ${App.dayUnit || 'j'} ${h} h`;
      if (h) return `${h} h ${pad(m)}`;
      return `${m}:${pad(sec)}`;
    }
    return (d ? d + ' ' + (App.dayUnit || 'j') + ' ' : '') + `${pad(h)}:${pad(m)}:${pad(sec)}`;
  }

  /* Fuseau d'affichage choisi dans les paramètres */
  function tz() { return store.get('tz', Intl.DateTimeFormat().resolvedOptions().timeZone); }
  function tzLabel() {
    const z = tz();
    return z === 'Asia/Tokyo' ? 'JST' : z === 'UTC' ? 'UTC' : 'heure locale';
  }
  function fmtDate(ts, opts = {}) {
    return new Intl.DateTimeFormat(App.locale || 'fr-FR', {
      timeZone: tz(), weekday: 'short', day: 'numeric', month: 'short',
      hour: '2-digit', minute: '2-digit', ...opts,
    }).format(new Date(ts));
  }
  function fmtTime(ts) {
    return new Intl.DateTimeFormat(App.locale || 'fr-FR', { timeZone: tz(), hour: '2-digit', minute: '2-digit' }).format(new Date(ts));
  }

  /* Décalage (ms) d'un fuseau à un instant donné */
  function tzOffset(timeZone, ts) {
    const p = new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    }).formatToParts(new Date(ts)).reduce((a, x) => (a[x.type] = x.value, a), {});
    const asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
    return asUTC - Math.floor(ts / 1000) * 1000;
  }
  /* Prochaine occurrence de HH:MM dans un fuseau */
  function nextDaily(timeZone, hour, minute = 0, now = Date.now()) {
    for (let add = -1; add <= 2; add++) {
      const base = new Date(now + add * 86400000);
      const p = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
        .formatToParts(base).reduce((a, x) => (a[x.type] = x.value, a), {});
      const guess = Date.UTC(+p.year, +p.month - 1, +p.day, hour, minute);
      const ts = guess - tzOffset(timeZone, guess);
      if (ts > now) return ts;
    }
    return now;
  }

  /* Petit bus d'évènements + horloge */
  const listeners = {};
  const tickers = new Set();
  const viewCleanups = [];

  const App = {
    tools: [],
    pages: {},
    store, esc, slug, itemImg, gameImg, money, clamp, fmtDuration, fmtDate, fmtTime, tz, tzLabel, tzOffset, nextDaily,
    on(ev, fn) { (listeners[ev] ||= new Set()).add(fn); return () => listeners[ev].delete(fn); },
    emit(ev, data) { (listeners[ev] || []).forEach(fn => fn(data)); },
    /* tick lié à la vue courante (nettoyé au changement de page) */
    every(fn) { tickers.add(fn); viewCleanups.push(() => tickers.delete(fn)); fn(); },
    /* tick permanent */
    everyGlobal(fn) { tickers.add(fn); fn(); },
    onLeave(fn) { viewCleanups.push(fn); },
    _leave() { while (viewCleanups.length) try { viewCleanups.pop()(); } catch (e) { console.error(e); } },
    tool(def) { App.tools.push(def); App.pages[def.path] = def; },
    page(def) { App.pages[def.path] = def; },
    toast(msg, kind = '') {
      const box = document.getElementById('toasts');
      const t = document.createElement('div');
      t.className = 'toast ' + kind;
      t.textContent = msg;
      box.appendChild(t);
      setTimeout(() => t.classList.add('out'), 2600);
      setTimeout(() => t.remove(), 3000);
    },
    notify(title, body) {
      if (App.t) { title = App.t(title); body = App.t(body); }
      if ('Notification' in window && Notification.permission === 'granted') {
        try { new Notification(title, { body, icon: 'favicon.svg' }); } catch {}
      }
      App.toast(title + ' — ' + body, 'ok');
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        [0, 0.18, 0.36].forEach(t => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.frequency.value = 880; g.gain.value = 0.08;
          o.connect(g); g.connect(ctx.destination);
          o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.12);
        });
      } catch {}
    },
  };

  setInterval(() => tickers.forEach(fn => { try { fn(); } catch (e) { console.error(e); } }), 1000);

  window.App = App;
})();
