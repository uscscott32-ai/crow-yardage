/* Chasing 9.9: trends on the Progress tab. Arrows, small lines and the history sheet.
 *
 * Golf: the last n rounds against the n before them, weighted the way the card is (newest 5 count double).
 * An arrow is colored only when the change is bigger than round-to-round luck: the 80% range, treating
 * each round as one sample, has to leave out zero. Otherwise it is grey, "too close to call".
 * Body, speed and lifts: single readings, so each has a fixed size that counts as real.
 */
(function (root) {
  'use strict';
  const AREAS = ['Total', 'Tee', 'Approach', 'Short game', 'Putting'];
  const RECENT = 5, WEIGHT = 2, Z80 = 1.2816;
  const round2 = v => Math.round(v * 100) / 100;

  // ---------- Golf numbers ----------
  function perRound(slim) {
    const E = root.CrowEngine, area = {};
    E.CATS.forEach(c => { area[c.id] = c.area; });
    return slim.rounds.map(r => {
      const o = { date: r.date, holes: r.holes.length };
      AREAS.forEach(a => { o[a] = 0; });
      E.shotsOf(r).forEach(s => { o[area[s.cat]] += s.sg; o.Total += s.sg; });
      return o;
    });
  }
  // Weighted average per 18 holes and its standard error, newest round first.
  function average(rows, a) {
    const w = rows.map((r, i) => (i < RECENT ? WEIGHT : 1) * r.holes);
    const sum = w.reduce((x, y) => x + y, 0);
    const per18 = rows.map(r => r[a] / r.holes * 18);
    const mean = per18.reduce((x, v, i) => x + v * w[i], 0) / sum;
    const k = rows.length;
    const varc = k > 1 ? per18.reduce((x, v, i) => x + Math.pow(w[i] / sum * (v - mean), 2), 0) * k / (k - 1) : Infinity;
    return { mean, varc };
  }
  // { area: { hist: [{date, v}] oldest first, now, before, change, real } }; change is null until 2n rounds are saved.
  function golf(slim, n) {
    const per = perRound(slim), out = {};
    AREAS.forEach(a => {
      const hist = [];
      for (let i = Math.max(0, per.length - n); i >= 0; i--) hist.push({ date: per[i].date, v: round2(average(per.slice(i, i + n), a).mean) });
      const t = { hist, now: hist[hist.length - 1].v, before: null, change: null, real: false };
      if (per.length >= 2 * n) {
        const x = average(per.slice(0, n), a), y = average(per.slice(n, 2 * n), a);
        t.before = round2(y.mean); t.change = round2(t.now - t.before);
        t.real = Math.abs(x.mean - y.mean) > Z80 * Math.sqrt(x.varc + y.varc);
      }
      out[a] = t;
    });
    return out;
  }

  // ---------- Single readings ----------
  // Compares the latest with the newest reading at least 3 weeks older, or the oldest there is.
  function reading(pts, real, good) {
    const l = pts[pts.length - 1];
    if (pts.length < 2) return null;
    const cut = +new Date(l.date) - 21 * 864e5;
    const b = [...pts].reverse().find(p => +new Date(p.date) <= cut) || pts[0];
    const change = round2(l.v - b.v);
    return { change, since: b.date, real: Math.abs(change) >= real, good };
  }

  // ---------- Drawing ----------
  const num = v => String(Math.abs(round2(v)));
  // good: 1 when up is better, -1 when down is better.
  function arrow(change, real, good, txt) {
    if (change == null) return '';
    const cls = !change || !real ? 'tr0' : change * good > 0 ? 'pos' : 'neg';
    const word = !change ? 'no change' : (change > 0 ? 'up ' : 'down ') + (txt || num(change)) + (real ? '' : ', too close to call');
    return `<span class="tra ${cls}" aria-label="${word}">${!change ? 'no change' : (change > 0 ? '▲ ' : '▼ ') + (txt || num(change))}</span>`;
  }
  const golfArrow = t => t.change == null ? '' : arrow(t.change, t.real, 1, Math.abs(t.change).toFixed(2));
  // Every small line uses at least a 1.5-stroke range, so a flat area looks flat.
  function spark(hist) {
    const W = 96, H = 28, v = hist.map(p => p.v);
    if (v.length < 2) return '<span></span>';
    const lo = Math.min(...v), hi = Math.max(...v), span = Math.max(hi - lo, 1.5), mid = (hi + lo) / 2;
    const p = v.map((y, i) => [3 + i * (W - 8) / (v.length - 1), H / 2 - (y - mid) / span * (H - 8)]);
    const e = p[p.length - 1];
    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${W}px" aria-hidden="true"><polyline points="${p.map(q => q.map(x => x.toFixed(1)).join()).join(' ')}" fill="none" stroke="var(--mute)" stroke-width="2" stroke-linejoin="round"/><circle cx="${e[0]}" cy="${e[1]}" r="3.5" fill="var(--y)"/></svg>`;
  }

  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = s => MON[+s.slice(5, 7) - 1] + ' ' + +s.slice(8, 10);
  function step(span) {
    const raw = span / 4, p = Math.pow(10, Math.floor(Math.log10(raw)));
    return [1, 2, 5, 10].map(m => m * p).find(s => s >= raw);
  }
  // opt: zero = draw the 10-handicap line, byDate = space points by calendar, f = number format
  function chart(pts, opt) {
    const W = 326, H = 218, L = 38, R = 14, T = 24, Bt = 28, n = pts.length - 1, v = pts.map(p => p.v);
    let lo = Math.min(...v), hi = Math.max(...v);
    if (opt.zero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
    if (hi - lo < opt.min) { const m = (hi + lo) / 2; lo = m - opt.min / 2; hi = m + opt.min / 2; }
    const s = step(hi - lo); lo -= s * 0.4; hi += s * 0.2;
    const t0 = +new Date(pts[0].date), t1 = +new Date(pts[n].date);
    const X = i => L + 8 + (W - L - R - 8) * (n === 0 ? 0.5 : opt.byDate && t1 > t0 ? (+new Date(pts[i].date) - t0) / (t1 - t0) : i / n);
    const Y = y => T + (hi - y) / (hi - lo) * (H - T - Bt);
    const ticks = []; for (let k = Math.ceil(lo / s); k * s <= hi; k++) ticks.push(round2(k * s));
    const end = i => i === n && n ? 'end' : i === 0 && n ? 'start' : 'middle';
    const ends = n ? [0, n] : [0];
    return { X, svg: `<svg class="trc" viewBox="0 0 ${W} ${H}" role="img" aria-label="${pts.length} points, ${opt.f(v[0])} on ${day(pts[0].date)} to ${opt.f(v[n])} on ${day(pts[n].date)}">` +
      ticks.map(k => `<line x1="${L}" x2="${W - 4}" y1="${Y(k)}" y2="${Y(k)}" stroke="${opt.zero && k === 0 ? '#8E8E93' : 'var(--line)'}"/><text x="${L - 6}" y="${Y(k) + 4}" text-anchor="end">${k}</text>`).join('') +
      (opt.zero ? `<text x="${W - 4}" y="${Y(0) - 6}" text-anchor="end">10-handicap</text>` : '') +
      `<polyline points="${pts.map((p, i) => X(i).toFixed(1) + ',' + Y(p.v).toFixed(1)).join(' ')}" fill="none" stroke="var(--y)" stroke-width="2" stroke-linejoin="round"/>` +
      `<line class="trx" y1="${T}" y2="${H - Bt}" x1="0" x2="0" stroke="#8E8E93" visibility="hidden"/>` +
      pts.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.v)}" r="${i === n ? 6 : pts.length > 25 ? 3 : 4}" fill="var(--y)" stroke="var(--card)" stroke-width="2"/>`).join('') +
      ends.map(i => `<text x="${X(i)}" y="${H - 8}" text-anchor="${end(i)}">${day(pts[i].date)}</text>`).join('') + '</svg>' };
  }

  // ---------- The sheet ----------
  // spec: { title, tabs: [{ name, pts, unit, zero, byDate, min, f, head, note, rows }], on }
  let dlg = null;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function open(spec) {
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.id = 'trd'; document.body.appendChild(dlg);
      dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    }
    let on = Math.max(0, spec.tabs.findIndex(t => t.name === spec.on));
    const draw = () => {
      const t = spec.tabs[on], c = chart(t.pts, t), l = t.pts[t.pts.length - 1];
      const hint = t.pts.length > 1 ? 'Tap a dot for its date.' : 'The line starts with the next entry.';
      dlg.innerHTML = `<div class="trh"><b>${esc(spec.title)}</b><button class="lnk" data-x="1">Done</button></div>` +
        (spec.tabs.length > 1 ? `<div class="trs">${spec.tabs.map((x, i) => `<button data-i="${i}" class="${i === on ? 'on' : ''}" aria-pressed="${i === on}">${esc(x.name)}</button>`).join('')}</div>` : '') +
        `<div class="trv">${t.f(l.v)}${t.unit ? ' ' + esc(t.unit) : ''} ${t.head || ''}</div><div class="trp" aria-live="polite">${hint}</div>${c.svg}` +
        `<div class="sub" style="font-size:13px;margin:4px 0 10px">${esc(t.note)}</div>` +
        t.rows.map(r => `<div class="trr"><span>${esc(r[0])}</span><b>${esc(r[1])}</b></div>`).join('');
      const svg = dlg.querySelector('svg.trc'), line = svg.querySelector('.trx'), dots = svg.querySelectorAll('circle');
      const pick = e => {
        const b = svg.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 326;
        let k = 0; t.pts.forEach((p, i) => { if (Math.abs(c.X(i) - x) < Math.abs(c.X(k) - x)) k = i; });
        line.setAttribute('x1', c.X(k)); line.setAttribute('x2', c.X(k)); line.setAttribute('visibility', 'visible');
        dots.forEach((d, i) => d.setAttribute('fill', i === k ? '#fff' : 'var(--y)'));
        dlg.querySelector('.trp').innerHTML = `<b>${t.f(t.pts[k].v)}${t.unit ? ' ' + esc(t.unit) : ''}</b> · ${day(t.pts[k].date)}`;
      };
      svg.addEventListener('pointerdown', pick);
      svg.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) pick(e); });
      dlg.querySelector('[data-x]').addEventListener('click', () => dlg.close());
      dlg.querySelectorAll('[data-i]').forEach(b => b.addEventListener('click', () => { on = +b.dataset.i; draw(); }));
    };
    draw();
    if (!dlg.open) dlg.showModal();
    if (document.activeElement) document.activeElement.blur();
  }

  function openGolf(trend, on, n) {
    const f = v => (v > 0 ? '+' : '') + v.toFixed(2);
    open({ title: 'Strokes gained', on, tabs: AREAS.map(a => {
      const t = trend[a];
      const rows = t.change == null ? [[`Last ${n} rounds`, f(t.now)]] : [[`Last ${n} rounds`, f(t.now)], [`The ${n} before`, f(t.before)]];
      const word = t.change == null || !t.change ? '' : !t.real ? 'too close to call' : t.change > 0 ? 'better' : 'worse';
      return { name: a, pts: t.hist, zero: true, min: 1.5, f, rows,
        head: `${golfArrow(t)} <span class="tra ${!t.real ? 'tr0' : t.change > 0 ? 'pos' : 'neg'}">${word}</span>`,
        note: `Per 18 holes. Each dot is your average over the ${n} rounds up to that date.` };
    }) });
  }

  root.Trends = { AREAS, golf, reading, arrow, golfArrow, spark, open, openGolf, day };
})(typeof window !== 'undefined' ? window : globalThis);
