/* ==========================================================================
   CLIMATLAS : scroll-drawn summary of the observatory's published snapshot.
   No dependencies. Data: /observatory/data/snapshot.json (same origin).
   ========================================================================== */
(async function () {
  'use strict';

  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MONO = '10px "IBM Plex Mono", monospace';
  const C = { data: '#6FC6BC', grid: '#1F3E4A', text: '#8FABB4', accent: '#D08A3C', faint: '#6E8B94' };

  /* ---------- data ---------- */
  let snap = null;
  try {
    const r = await fetch('/observatory/data/snapshot.json', { cache: 'no-cache' });
    if (r.ok) snap = await r.json();
  } catch (e) { /* handled below */ }

  const series = (snap && Array.isArray(snap.series)) ? snap.series : [];
  const byId = id => series.find(s => s.id === id);

  const stampText = snap && snap.generated
    ? 'Snapshot published ' + String(snap.generated).slice(0, 10)
    : 'No published snapshot found';
  const stamp = document.getElementById('stamp');
  const stampFoot = document.getElementById('stamp-foot');
  if (stamp) stamp.textContent = stampText;
  if (stampFoot) stampFoot.textContent = stampText.toUpperCase();

  if (!series.length) {
    document.getElementById('empty-state').hidden = false;
    document.querySelectorAll('#atmosphere, #surface, #overturning, #cryosphere')
      .forEach(el => { el.style.display = 'none'; });
    buildRail(); spy();
    return;
  }

  /* ---------- parsing ---------- */
  function prep(S) {
    const pts = S.points
      .map(p => ({ t: Date.parse(p[0]), v: +p[1] }))
      .filter(p => Number.isFinite(p.t) && Number.isFinite(p.v))
      .sort((a, b) => a.t - b.t);
    const dts = [];
    for (let i = 1; i < pts.length; i++) dts.push(pts[i].t - pts[i - 1].t);
    dts.sort((a, b) => a - b);
    const med = dts.length ? dts[Math.floor(dts.length / 2)] : 0;
    // Daily (or finer) records are decimated to calendar-month means for the
    // atlas: narrative resolution, ~30x fewer points to animate.
    if (med && med < 20 * 86400000) {
      const buckets = new Map();
      for (const q of pts) {
        const d = new Date(q.t);
        const k = d.getUTCFullYear() * 12 + d.getUTCMonth();
        const b = buckets.get(k) || { s: 0, n: 0, t: Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 15) };
        b.s += q.v; b.n++; buckets.set(k, b);
      }
      const mpts = [...buckets.values()].sort((a, b) => a.t - b.t).map(b => ({ t: b.t, v: b.s / b.n }));
      return { pts: mpts, gap: 45 * 86400000, monthly: true };
    }
    return { pts, gap: med * 2.5 };
  }

  /* ---------- drawing ---------- */
  function draw(canvas, P, S, prog) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || !P.pts.length) return;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr; canvas.height = h * dpr;
    }
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);

    const pads = { l: 44, r: 10, t: 8, b: 20 };
    const pts = P.pts;
    const t0 = pts[0].t, t1 = pts[pts.length - 1].t;
    let v0 = Infinity, v1 = -Infinity;
    for (const p of pts) { if (p.v < v0) v0 = p.v; if (p.v > v1) v1 = p.v; }
    const pad = (v1 - v0) * 0.08 || 1; v0 -= pad; v1 += pad;
    const X = t => pads.l + (t - t0) / (t1 - t0 || 1) * (w - pads.l - pads.r);
    const Y = v => pads.t + (1 - (v - v0) / (v1 - v0)) * (h - pads.t - pads.b);

    // grid + y labels
    c.font = MONO; c.fillStyle = C.text; c.strokeStyle = C.grid; c.lineWidth = 1;
    c.textAlign = 'right'; c.textBaseline = 'middle';
    for (let i = 0; i <= 2; i++) {
      const v = v0 + (v1 - v0) * i / 2, y = Y(v);
      c.beginPath(); c.moveTo(pads.l, y); c.lineTo(w - pads.r, y); c.stroke();
      c.fillText(fmt(v), pads.l - 6, y);
    }
    // x year ticks
    c.textAlign = 'center'; c.textBaseline = 'top'; c.fillStyle = C.faint;
    const yr0 = new Date(t0).getUTCFullYear(), yr1 = new Date(t1).getUTCFullYear();
    const step = Math.max(1, Math.ceil((yr1 - yr0) / Math.floor((w - pads.l) / 70)));
    for (let y = yr0 + 1; y <= yr1; y += step) {
      const t = Date.UTC(y, 0, 1);
      if (t > t0 && t < t1) c.fillText(String(y), X(t), h - pads.b + 6);
    }

    // optional reference line at the record mean (data-refline="mean")
    if (P.refMean != null) {
      const ym = Y(P.refMean);
      c.save(); c.setLineDash([4, 5]); c.strokeStyle = '#4A6B76'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(pads.l, ym); c.lineTo(w - pads.r, ym); c.stroke(); c.restore();
      c.font = MONO; c.fillStyle = '#7E99A1'; c.textAlign = 'right'; c.textBaseline = 'bottom';
      c.fillText('record mean ' + fmt(P.refMean) + (S.unit ? ' ' + S.unit : ''), w - pads.r - 6, ym - 4);
    }

    // trace up to progress
    const n = Math.max(1, Math.round(prog * pts.length));
    c.lineWidth = 1.7; c.strokeStyle = C.data; c.lineJoin = 'round';
    c.beginPath();
    let open = false;
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const broke = i > 0 && P.gap && (p.t - pts[i - 1].t) > P.gap;
      if (!open || broke) { c.moveTo(X(p.t), Y(p.v)); open = true; }
      else c.lineTo(X(p.t), Y(p.v));
    }
    c.stroke();

    // pen tip
    const tip = pts[Math.min(n, pts.length) - 1];
    c.fillStyle = prog < 0.999 ? C.accent : C.data;
    c.beginPath(); c.arc(X(tip.t), Y(tip.v), prog < 0.999 ? 3.4 : 2.6, 0, 7); c.fill();
  }

  function fmt(v) {
    const a = Math.abs(v);
    return a >= 100 ? v.toFixed(0) : a >= 10 ? v.toFixed(1) : v.toFixed(2);
  }

  /* ---------- panels ---------- */
  const panels = [];
  document.querySelectorAll('.panel[data-series]').forEach(el => {
    const S = byId(el.dataset.series);
    const h3 = el.querySelector('h3'), latest = el.querySelector('.latest'),
          src = el.querySelector('.src'), canvas = el.querySelector('canvas');
    if (!S || !S.points || !S.points.length) {
      el.classList.add('pending');
      if (h3) h3.textContent = el.dataset.series;
      if (latest) latest.textContent = '';
      if (src) src.textContent = 'Not in the current snapshot.';
      if (canvas) canvas.remove();
      return;
    }
    const P = prep(S);
    if (el.dataset.refline === 'mean' && P.pts.length) {
      P.refMean = P.pts.reduce((a, q) => a + q.v, 0) / P.pts.length;
    }
    if (h3) h3.textContent = S.title || S.id;
    const last = P.pts[P.pts.length - 1];
    if (latest) latest.textContent = fmt(last.v) + ' ' + (S.unit || '') +
      ' \u00B7 ' + new Date(last.t).toISOString().slice(0, 7);
    if (src) src.innerHTML = 'Source: ' + (S.source_url
      ? '<a href="' + S.source_url + '" target="_blank" rel="noopener">' + esc(S.source || 'record') + '</a>'
      : esc(S.source || ''));
    panels.push({ el, canvas, S, P, prog: RM ? 1 : 0, scene: !!el.closest('.scene'), done: false });
  });

  function esc(x) { return String(x).replace(/[<>&"]/g, m => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[m])); }

  const paint = p => draw(p.canvas, p.P, p.S, p.prog);

  /* ---------- entry animation (non-scene panels) ---------- */
  const ease = x => 1 - Math.pow(1 - x, 3);
  const io = new IntersectionObserver(entries => {
    for (const en of entries) {
      const p = panels.find(q => q.el === en.target);
      if (!p || p.scene || p.done || !en.isIntersecting) continue;
      p.done = true; io.unobserve(en.target);
      if (RM) { p.prog = 1; paint(p); continue; }
      const start = performance.now(), D = 1300;
      (function tick(now) {
        p.prog = ease(Math.min(1, (now - start) / D));
        paint(p);
        if (p.prog < 1) requestAnimationFrame(tick);
      })(start);
    }
  }, { threshold: 0.35 });
  panels.forEach(p => { if (!p.scene) io.observe(p.el); else { p.prog = RM ? 1 : 0.02; } });

  /* ---------- scrubbed scenes ---------- */
  const scenes = [];
  document.querySelectorAll('.scene').forEach(sc => {
    const p = panels.find(q => q.el.closest('.scene') === sc);
    if (!p) return;
    const beats = [...sc.querySelectorAll('.beat')].map(b => ({
      el: b, from: +b.dataset.from, to: +b.dataset.to
    }));
    if (RM) { p.prog = 1; paint(p); beats.forEach(b => b.el.classList.add('on')); return; }
    scenes.push({ sc, p, beats, last: -1 });
  });

  let ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const vh = window.innerHeight;
      for (const s of scenes) {
        const r = s.sc.getBoundingClientRect();
        const total = r.height - vh;
        const prog = Math.min(1, Math.max(0, -r.top / (total || 1)));
        if (Math.abs(prog - s.last) < 0.002) continue;
        s.last = prog;
        s.p.prog = Math.max(0.02, prog);
        paint(s.p);
        for (const b of s.beats) b.el.classList.toggle('on', prog >= b.from && prog < b.to);
      }
      spy();
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { panels.forEach(p => { if (p.done || p.scene || RM) paint(p); }); onScroll(); }, { passive: true });

  /* ---------- act rail / scrollspy ---------- */
  const acts = [...document.querySelectorAll('.act')].filter(a => a.offsetParent !== null || a.style.display !== 'none');
  function buildRail() {
    const ol = document.getElementById('act-dots');
    if (!ol) return;
    const list = [...document.querySelectorAll('.act')].filter(a => a.style.display !== 'none' && !a.hidden);
    list.forEach((a, i) => {
      const li = document.createElement('li');
      li.style.top = (list.length > 1 ? (i / (list.length - 1)) * 100 : 0) + '%';
      li.dataset.for = a.id;
      ol.appendChild(li);
    });
  }
  function spy() {
    const mid = window.innerHeight / 2;
    let cur = null;
    for (const a of document.querySelectorAll('.act')) {
      const r = a.getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) { cur = a.id; break; }
    }
    document.querySelectorAll('#act-dots li').forEach(li =>
      li.classList.toggle('on', li.dataset.for === cur));
  }
  buildRail();

  /* ---------- first paint ---------- */
  panels.forEach(p => { if (RM) { p.prog = 1; p.done = true; } paint(p); });
  onScroll(); spy();
})();
