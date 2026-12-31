/* ==========================================================================
   CLIMATLAS v2 : three full-bleed scroll instruments.
   Scene 1  seasonal cycles of global 2 m temperature, decade by decade, then 2026
   Scene 2  annual mean GSAT anomalies, 1880 onward
   Scene 3  RAPID AMOC at 26.5N with record-mean reference
   No dependencies. Data: /observatory/data/snapshot.json (same origin).
   ========================================================================== */
(async function () {
  'use strict';

  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MONO = '10px "IBM Plex Mono", monospace';
  const MONO12 = '12px "IBM Plex Mono", monospace';
  const C = {
    data: '#6FC6BC', grid: '#1F3E4A', text: '#8FABB4', accent: '#D08A3C',
    faint: '#6E8B94', ref: '#4A6B76', refText: '#7E99A1'
  };

  /* ---------------- data ---------------- */
  let snap = null;
  try {
    const r = await fetch('/observatory/data/snapshot.json', { cache: 'no-cache' });
    if (r.ok) snap = await r.json();
  } catch (e) { /* handled below */ }

  const series = (snap && Array.isArray(snap.series)) ? snap.series : [];
  const byId = id => series.find(s => s.id === id);

  const stampText = snap && snap.generated
    ? 'Snapshot published ' + String(snap.generated).slice(0, 10)
    : 'Snapshot could not be loaded';
  const stampEl = document.getElementById('stamp');
  const stampFoot = document.getElementById('stamp-foot');
  if (stampEl) stampEl.textContent = stampText;
  if (stampFoot) stampFoot.textContent = stampText.toUpperCase();

  function hideScenes() {
    ['seasons', 'gsat', 'overturning'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    });
  }
  if (!series.length) {
    document.getElementById('empty-state').hidden = false;
    hideScenes(); buildRail(); spy();
    return;
  }

  /* ---------------- helpers ---------------- */
  const CUM = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const MLETTER = 'JFMAMJJASOND';

  function parse(S) {
    return S.points
      .map(p => ({ t: Date.parse(p[0]), v: +p[1] }))
      .filter(p => Number.isFinite(p.t) && Number.isFinite(p.v))
      .sort((a, b) => a.t - b.t);
  }

  function fmt(v) {
    const a = Math.abs(v);
    return a >= 100 ? v.toFixed(0) : a >= 10 ? v.toFixed(1) : v.toFixed(2);
  }

  function lerpColor(a, b, t) {
    const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16));
    const pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
    return 'rgb(' + pa.map((x, i) => Math.round(x + (pb[i] - x) * t)).join(',') + ')';
  }

  function surface(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    const c = canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    return { c, w, h };
  }

  function yGrid(c, w, h, pads, v0, v1, unit) {
    c.font = MONO; c.strokeStyle = C.grid; c.lineWidth = 1;
    c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillStyle = C.text;
    for (let i = 0; i <= 2; i++) {
      const v = v0 + (v1 - v0) * i / 2;
      const y = pads.t + (1 - i / 2) * (h - pads.t - pads.b);
      c.beginPath(); c.moveTo(pads.l, y); c.lineTo(w - pads.r, y); c.stroke();
      c.fillText(fmt(v) + (unit ? ' ' + unit : ''), pads.l - 8, y);
    }
  }

  function srcLine(el, S, extra) {
    if (!el || !S) return;
    el.innerHTML = 'Source: ' + (S.source_url
      ? '<a href="' + S.source_url + '" target="_blank" rel="noopener">' + esc(S.source || 'record') + '</a>'
      : esc(S.source || '')) + (extra ? ' &middot; ' + extra : '');
  }
  function esc(x) { return String(x).replace(/[<>&"]/g, m => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[m])); }

  /* ---------------- scenes ---------------- */
  const scenes = [];

  /* ---- Scene 1: seasonal cycles, every year coloured by decade, then 2026 ---- */
  (function seasonsScene() {
    const S = byId('era5_pulse_global_t2m_c');
    const sc = document.getElementById('seasons-scene');
    if (!sc) return;
    if (!S || !S.points.length) { document.getElementById('seasons').style.display = 'none'; return; }

    const canvas = document.getElementById('seasons-canvas');
    const readout = document.getElementById('seasons-readout');
    const caption = document.getElementById('seasons-caption');
    const CAP0 = caption.textContent;
    srcLine(document.getElementById('seasons-src'), S);

    // One curve per year, grouped as in the observatory's published seasonal figure.
    const years = new Map();
    for (const p of parse(S)) {
      const d = new Date(p.t);
      const mo = d.getUTCMonth(), day = d.getUTCDate();
      if (mo === 1 && day === 29) continue;        // calendar-day convention
      const y = d.getUTCFullYear();
      let a2 = years.get(y);
      if (!a2) { a2 = new Float64Array(365).fill(NaN); years.set(y, a2); }
      a2[CUM[mo] + day - 1] = p.v;
    }
    function yrs(from, to) {
      const out = [];
      for (let y = from; y <= to; y++) if (years.has(y)) out.push(y);
      return out;
    }
    const GROUPS = [];
    for (let d0 = 1940; d0 <= 2010; d0 += 10)
      GROUPS.push({ label: d0 + 's', years: yrs(d0, d0 + 9) });
    GROUPS.push({ label: '2020\u201325', years: yrs(2020, 2025) });
    // Colour ramp matching the published figure's legend
    const GC = ['#A58BE0', '#8B7BE8', '#4D8FE6', '#49C2E8', '#2EC4A9',
                '#66CC5C', '#C4D44E', '#EDC63F', '#F0953C'];
    const RED = '#EF5E55', MEANC = '#9FD4CC';

    // 1991-2020 calendar-day mean, the dashed reference
    const msum = new Float64Array(365), mcnt = new Float64Array(365);
    for (let y = 1991; y <= 2020; y++) {
      const a2 = years.get(y); if (!a2) continue;
      for (let i = 0; i < 365; i++) if (Number.isFinite(a2[i])) { msum[i] += a2[i]; mcnt[i]++; }
    }
    const meanCurve = Array.from(msum, (v, i) => mcnt[i] ? v / mcnt[i] : NaN);
    const y2026 = years.get(2026) || new Float64Array(365).fill(NaN);

    let v0 = Infinity, v1 = -Infinity;
    for (const a2 of years.values())
      for (const v of a2) if (Number.isFinite(v)) { if (v < v0) v0 = v; if (v > v1) v1 = v; }
    const pad = (v1 - v0) * 0.06; v0 -= pad; v1 += pad;
    const STEPS = GROUPS.length + 1;             // 9 groups, then 2026

    function trace(c, X, Y, arr, upTo, color, width, alpha) {
      c.globalAlpha = alpha; c.strokeStyle = color; c.lineWidth = width; c.lineJoin = 'round';
      c.beginPath(); let open = false, lx = 0, lv = NaN;
      for (let i = 0; i < upTo; i++) {
        const v = arr[i];
        if (!Number.isFinite(v)) { open = false; continue; }
        const x = X(i), yy = Y(v);
        if (!open) { c.moveTo(x, yy); open = true; } else c.lineTo(x, yy);
        lx = x; lv = v;
      }
      c.stroke(); c.globalAlpha = 1;
      return { lx, lv };
    }

    function render(prog) {
      const { c, w, h } = surface(canvas);
      const pads = { l: 64, r: 26, t: 26, b: 34 };
      const X = i => pads.l + i / 364 * (w - pads.l - pads.r);
      const Y = v => pads.t + (1 - (v - v0) / (v1 - v0)) * (h - pads.t - pads.b);
      yGrid(c, w, h, pads, v0, v1, '');
      c.font = MONO12; c.fillStyle = C.faint; c.textAlign = 'center'; c.textBaseline = 'top';
      for (let m = 0; m < 12; m++) {
        const centre = (CUM[m] + (m === 11 ? 365 : CUM[m + 1])) / 2;
        c.fillText(MLETTER[m], X(centre), h - pads.b + 8);
      }

      const s2 = prog * STEPS;
      const done = Math.min(STEPS, Math.floor(s2));
      const frac = Math.min(1, s2 - Math.floor(s2));

      for (let g = 0; g < Math.min(done, GROUPS.length); g++)
        for (const y of GROUPS[g].years)
          trace(c, X, Y, years.get(y), 365, GC[g], 1, 0.5);

      let label, cap = CAP0, tint;
      if (done < GROUPS.length) {                // this decade populating, year by year
        const G = GROUPS[done], nY = G.years.length;
        const pos = frac * nY, full = Math.floor(pos), f2 = pos - full;
        for (let k = 0; k < Math.min(full, nY); k++)
          trace(c, X, Y, years.get(G.years[k]), 365, GC[done], 1, 0.5);
        const ay = years.get(G.years[Math.min(full, nY - 1)]);
        if (ay) {
          const upTo = Math.max(2, Math.round((full < nY ? f2 : 1) * 365));
          const tip = trace(c, X, Y, ay, upTo, GC[done], 1.7, 0.95);
          if (Number.isFinite(tip.lv)) {
            c.fillStyle = C.accent; c.beginPath(); c.arc(tip.lx, Y(tip.lv), 3, 0, 7); c.fill();
          }
        }
        label = G.label; tint = GC[done];
      } else {                                   // 2026, one year, in red
        const upTo = done >= STEPS ? 365 : Math.max(2, Math.round(frac * 365));
        const tip = trace(c, X, Y, y2026, upTo, RED, 2.6, 1);
        if (Number.isFinite(tip.lv)) {
          c.fillStyle = RED; c.beginPath(); c.arc(tip.lx, Y(tip.lv), 3.8, 0, 7); c.fill();
        }
        label = '2026'; tint = RED;
        cap = 'Then 2026: not an average, one single year, drawn day by day.';
      }

      // the 1991-2020 mean rides on top as the dashed reference
      c.save(); c.setLineDash([6, 5]);
      trace(c, X, Y, meanCurve, 365, MEANC, 1.5, 0.9);
      c.restore();

      if (readout.textContent !== label) readout.textContent = label;
      if (readout.style.color !== tint) readout.style.color = tint;
      if (caption.textContent !== cap) caption.textContent = cap;
    }
    scenes.push({ sc, render, last: -1 });
  })();

  /* ---- Scene 2: annual GSAT anomalies, 1880 onward ---- */
  (function gsatScene() {
    const S = byId('gistemp_monthly_c');
    const sc = document.getElementById('gsat-scene');
    if (!sc) return;
    if (!S || !S.points.length) { document.getElementById('gsat').style.display = 'none'; return; }

    const canvas = document.getElementById('gsat-canvas');
    const readout = document.getElementById('gsat-readout');
    srcLine(document.getElementById('gsat-src'), S);

    const byYear = new Map();
    for (const p of parse(S)) {
      const y = new Date(p.t).getUTCFullYear();
      const b = byYear.get(y) || { s: 0, n: 0 };
      b.s += p.v; b.n++; byYear.set(y, b);
    }
    const years = [...byYear.entries()].map(([y, b]) => ({ y, v: b.s / b.n, n: b.n }))
      .sort((a, b) => a.y - b.y);
    const N = years.length;
    let v0 = Infinity, v1 = -Infinity;
    for (const q of years) { if (q.v < v0) v0 = q.v; if (q.v > v1) v1 = q.v; }
    const pad = (v1 - v0) * 0.1; v0 -= pad; v1 += pad;
    const Y0 = years[0].y, Y1 = years[N - 1].y;

    function render(prog) {
      const { c, w, h } = surface(canvas);
      const pads = { l: 64, r: 26, t: 26, b: 34 };
      const X = y => pads.l + (y - Y0) / (Y1 - Y0) * (w - pads.l - pads.r);
      const Y = v => pads.t + (1 - (v - v0) / (v1 - v0)) * (h - pads.t - pads.b);
      yGrid(c, w, h, pads, v0, v1, '\u00B0C');
      c.font = MONO; c.fillStyle = C.faint; c.textAlign = 'center'; c.textBaseline = 'top';
      for (let y = 1880; y <= Y1; y += 20) c.fillText(String(y), X(y), h - pads.b + 8);

      if (v0 < 0 && v1 > 0) {                // the 1951-1980 zero line
        const yz = Y(0);
        c.save(); c.setLineDash([4, 5]); c.strokeStyle = C.ref; c.lineWidth = 1;
        c.beginPath(); c.moveTo(pads.l, yz); c.lineTo(w - pads.r, yz); c.stroke(); c.restore();
        c.font = MONO; c.fillStyle = C.refText; c.textAlign = 'right'; c.textBaseline = 'bottom';
        c.fillText('1951\u20131980 baseline', w - pads.r - 6, yz - 4);
      }

      const idx = Math.max(1, Math.min(N, Math.round(prog * N)));
      c.strokeStyle = C.data; c.lineWidth = 1.8; c.lineJoin = 'round';
      c.beginPath();
      for (let i = 0; i < idx; i++) {
        const x = X(years[i].y), y = Y(years[i].v);
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.stroke();
      const tip = years[idx - 1];
      c.fillStyle = C.accent; c.beginPath(); c.arc(X(tip.y), Y(tip.v), 3.6, 0, 7); c.fill();

      const sign = tip.v > 0 ? '+' : '';
      const label = tip.y + ' \u00B7 ' + sign + fmt(tip.v) + ' \u00B0C' + (tip.n < 12 ? '*' : '');
      if (readout.textContent !== label) readout.textContent = label;
    }
    scenes.push({ sc, render, last: -1 });
  })();

  /* ---- Scene 3: RAPID with record-mean reference and beats ---- */
  (function rapidScene() {
    const S = byId('rapid_amoc_sv');
    const sc = document.getElementById('rapid-scene');
    if (!sc) return;
    if (!S || !S.points.length) { document.getElementById('overturning').style.display = 'none'; return; }

    const canvas = document.getElementById('rapid-canvas');
    const readout = document.getElementById('rapid-readout');
    srcLine(document.getElementById('rapid-src'), S,
      'released record to ' + String(S.points[S.points.length - 1][0]).slice(0, 7));

    const pts = parse(S);
    const dts = [];
    for (let i = 1; i < pts.length; i++) dts.push(pts[i].t - pts[i - 1].t);
    dts.sort((a, b) => a - b);
    const gap = (dts[Math.floor(dts.length / 2)] || 0) * 2.5;
    const mean = pts.reduce((a, q) => a + q.v, 0) / pts.length;
    let v0 = Infinity, v1 = -Infinity;
    for (const q of pts) { if (q.v < v0) v0 = q.v; if (q.v > v1) v1 = q.v; }
    const pad = (v1 - v0) * 0.08; v0 -= pad; v1 += pad;
    const t0 = pts[0].t, t1 = pts[pts.length - 1].t;
    const beats = [...sc.querySelectorAll('.beat')].map(b => ({
      el: b, from: +b.dataset.from, to: +b.dataset.to
    }));

    function render(prog) {
      const { c, w, h } = surface(canvas);
      const pads = { l: 64, r: 26, t: 26, b: 34 };
      const X = t => pads.l + (t - t0) / (t1 - t0) * (w - pads.l - pads.r);
      const Y = v => pads.t + (1 - (v - v0) / (v1 - v0)) * (h - pads.t - pads.b);
      yGrid(c, w, h, pads, v0, v1, '');
      c.font = MONO; c.fillStyle = C.faint; c.textAlign = 'center'; c.textBaseline = 'top';
      const yr0 = new Date(t0).getUTCFullYear(), yr1 = new Date(t1).getUTCFullYear();
      for (let y = yr0 + 1; y <= yr1; y += 3) c.fillText(String(y), X(Date.UTC(y, 0, 1)), h - pads.b + 8);

      const ym = Y(mean);
      c.save(); c.setLineDash([4, 5]); c.strokeStyle = C.ref; c.lineWidth = 1;
      c.beginPath(); c.moveTo(pads.l, ym); c.lineTo(w - pads.r, ym); c.stroke(); c.restore();
      c.font = MONO; c.fillStyle = C.refText; c.textAlign = 'right'; c.textBaseline = 'bottom';
      c.fillText('record mean ' + fmt(mean) + (S.unit ? ' ' + S.unit : ''), w - pads.r - 6, ym - 4);

      const n = Math.max(1, Math.round(prog * pts.length));
      c.lineWidth = 1.7; c.strokeStyle = C.data; c.lineJoin = 'round';
      c.beginPath(); let open = false;
      for (let i = 0; i < n; i++) {
        const q = pts[i];
        const broke = i > 0 && gap && (q.t - pts[i - 1].t) > gap;
        if (!open || broke) { c.moveTo(X(q.t), Y(q.v)); open = true; }
        else c.lineTo(X(q.t), Y(q.v));
      }
      c.stroke();
      const tip = pts[n - 1];
      c.fillStyle = C.accent; c.beginPath(); c.arc(X(tip.t), Y(tip.v), 3.6, 0, 7); c.fill();

      const label = fmt(tip.v) + ' Sv \u00B7 ' + new Date(tip.t).toISOString().slice(0, 7);
      if (readout.textContent !== label) readout.textContent = label;
      for (const b of beats) b.el.classList.toggle('on', RM || (prog >= b.from && prog < b.to));
    }
    scenes.push({ sc, render, last: -1 });
  })();

  /* ---------------- engine ---------------- */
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
        if (Math.abs(prog - s.last) < 0.0015) continue;
        s.last = prog; s.render(prog);
      }
      spy();
    });
  }

  if (RM) {
    scenes.forEach(s => { s.last = 1; s.render(1); });
    window.addEventListener('scroll', () => spy(), { passive: true });
  } else {
    scenes.forEach(s => { s.last = 0.02; s.render(0.02); });
    window.addEventListener('scroll', onScroll, { passive: true });
  }
  window.addEventListener('resize', () => {
    scenes.forEach(s => s.render(s.last));
  }, { passive: true });

  /* ---------------- act rail / scrollspy ---------------- */
  function buildRail() {
    const ol = document.getElementById('act-dots');
    if (!ol) return;
    ol.innerHTML = '';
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
  onScroll(); spy();
})();
