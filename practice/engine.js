/* Crow Practice: leak engine.
 * Input: the Shot Scope scraper JSON (deep-dive "enhanced" or post-round file) or the slim file made from it.
 * Output: strokes lost per 18 holes against Shot Scope's 10-handicap benchmark, by sub-category.
 * Works in the browser (window.CrowEngine) and in Node (module.exports).
 */
(function (root) {
  'use strict';
  const M_TO_YD = 1.0936133, M_TO_FT = 3.2808399;

  // Sub-categories. Order is display order.
  const CATS = [
    { id: 'T1', area: 'Tee', name: 'Tee trouble', note: 'Tee shot into a penalty, or a punch-out needed next' },
    { id: 'T2', area: 'Tee', name: 'Tee shots in play', note: 'Par 4 and par 5 tee shots that stay in play' },
    { id: 'A1', area: 'Approach', name: 'Approach 50-100 yds', note: 'Partial wedges from fairway or tee' },
    { id: 'A2', area: 'Approach', name: 'Approach 100-125 yds', note: 'Full wedges, 9-iron' },
    { id: 'A3', area: 'Approach', name: 'Approach 125-150 yds', note: 'Short irons' },
    { id: 'A4', area: 'Approach', name: 'Approach 150-175 yds', note: 'Mid irons' },
    { id: 'A5', area: 'Approach', name: 'Approach 175+ yds', note: 'Long irons, woods, lay-ups' },
    { id: 'A6', area: 'Approach', name: 'Approach from rough', note: 'Any approach over 50 yds from rough' },
    { id: 'A7', area: 'Approach', name: 'Fairway bunker', note: 'Approach over 50 yds from sand' },
    { id: 'S1', area: 'Short game', name: 'Short grass inside 25 yds', note: 'Chips and putts from the fringe or tight lies' },
    { id: 'S2', area: 'Short game', name: 'Rough inside 25 yds', note: 'Chips and pitches from rough' },
    { id: 'S4', area: 'Short game', name: 'Pitches 25-50 yds', note: 'The long pitch, any grass' },
    { id: 'S5', area: 'Short game', name: 'Greenside bunker', note: 'Sand inside 50 yds' },
    { id: 'P1', area: 'Putting', name: 'Putts inside 5 ft', note: '' },
    { id: 'P2', area: 'Putting', name: 'Putts 5-10 ft', note: '' },
    { id: 'P3', area: 'Putting', name: 'Putts 10-20 ft', note: '' },
    { id: 'P4', area: 'Putting', name: 'Putts 20 ft+', note: 'Lag putts and three-putts' },
  ];

  function isValidRound(r) {
    return r && r.signedOff && !r.excludeFromStats && (r.state === 'Active' || r.state === undefined);
  }

  // Parse the dashboard's hole text: rows of 6 tokens after the "SG" header.
  function parseHoleText(t) {
    if (!t || t.indexOf('\nSG\n') < 0) return null;
    const seg = t.split('\nSG\n')[1].split('\nHole ')[0];
    const toks = seg.trim().split('\n').map(s => s.trim());
    if (toks.length % 6 !== 0) return null;
    const rows = [];
    for (let i = 0; i < toks.length; i += 6) {
      const sg = parseFloat(toks[i + 5]);
      if (Number.isNaN(sg)) return null;
      rows.push({ n: +toks[i], club: toks[i + 1], lie: toks[i + 2], sg });
    }
    return rows;
  }

  // Turn the scraper file into a slim list of rounds with per-shot SG. Rounds without per-shot SG are skipped.
  function slim(file) {
    const clubs = {};
    (file.clubs || []).forEach(c => { clubs[c.id] = c.name; });
    const hb = file.hole_by_hole_ui || {};
    const out = [];
    (file.rounds_raw || []).filter(isValidRound).forEach(r => {
      const ui = hb[String(r.roundID)];
      if (!ui || !ui.holes) return;
      const holes = [];
      let ok = true;
      (r.holes || []).forEach(h => {
        const shots = (h.shots || []);
        if (!shots.length) return;
        const rows = parseHoleText(ui.holes['h' + h.holeNum]);
        const hits = shots.filter(s => s.strokeType === 'Hit').sort((a, b) => a.shotNumber - b.shotNumber);
        if (!rows || rows.length !== hits.length) { ok = false; return; }
        const pens = shots.filter(s => s.strokeType === 'Penalty').length;
        holes.push({
          n: h.holeNum, par: h.par, score: h.score, pens,
          shots: hits.map((s, i) => ({
            no: s.shotNumber, lie: s.lie, to: s.toLie, club: clubs[s.clubID] || rows[i].club,
            d: s.distanceToPin == null ? null : +(s.distanceToPin).toFixed(2), // metres
            sg: rows[i].sg, L: !!s.leftMiss, R: !!s.rightMiss,
            h: s.horizontalOffset == null ? null : +s.horizontalOffset.toFixed(1),
            v: s.verticalOffset == null ? null : +s.verticalOffset.toFixed(1),
            pen: !!(s.waterHazard || s.lostBall), pos: !!s.positional,
          })),
        });
      });
      if (!ok || !holes.length) return;
      out.push({ id: r.roundID, date: String(r.startedDate).slice(0, 10), tees: r.tees || '', course: r.courseName, holes });
    });
    out.sort((a, b) => (a.date < b.date ? 1 : -1));
    const meta = file._meta || {};
    return {
      kind: 'crow-practice-slim', v: 1, generated_at: meta.generated_at || null,
      benchmark_hcp: meta.benchmark_hcp || (file.engine && file.engine.benchmark_hcp) || null,
      rounds: out,
      trends: (file.per_round_trends || []).map(t => ({ id: t.round_id, date: t.date, holes: t.holes_played, score: t.total_score, toPar: t.score_to_par })),
    };
  }

  // Which sub-category a shot belongs to.
  function classify(shot, hole, next) {
    const lie = shot.lie;
    if (!lie || shot.d == null) return null;
    const yd = shot.d * M_TO_YD, ft = shot.d * M_TO_FT;
    if (lie === 'green') return ft < 5 ? 'P1' : ft < 10 ? 'P2' : ft < 20 ? 'P3' : 'P4';
    if (lie === 'tee' && hole.par >= 4) {
      const trouble = shot.pen || (next && next.pos) || shot.to === '0';
      return trouble ? 'T1' : 'T2';
    }
    if (yd <= 50) {
      if (lie === 'bunker') return 'S5';
      if (yd > 25) return 'S4';
      return lie === 'rough' ? 'S2' : 'S1';
    }
    if (lie === 'rough') return 'A6';
    if (lie === 'bunker') return 'A7';
    return yd <= 100 ? 'A1' : yd <= 125 ? 'A2' : yd <= 150 ? 'A3' : yd <= 175 ? 'A4' : 'A5';
  }

  function shotsOf(round) {
    const list = [];
    round.holes.forEach(h => h.shots.forEach((s, i) => {
      const cat = classify(s, h, h.shots[i + 1]);
      if (cat) list.push(Object.assign({ cat, hole: h.n, par: h.par }, s));
    }));
    return list;
  }

  // Ranking. Last `n` rounds; the newest `recent` count `recentWeight` times. Shrink = k shots.
  function rank(slimData, opts) {
    const o = Object.assign({ n: 10, recent: 5, recentWeight: 2, k: 10, boot: 400, seed: 7 }, opts || {});
    const rounds = slimData.rounds.slice(0, o.n);
    const per = rounds.map((r, i) => {
      const w = i < o.recent ? o.recentWeight : 1;
      const holes = r.holes.length;
      const by = {};
      shotsOf(r).forEach(s => { (by[s.cat] = by[s.cat] || { sg: 0, n: 0, shots: [] }); by[s.cat].sg += s.sg; by[s.cat].n++; by[s.cat].shots.push(s); });
      return { r, w, holes, by };
    });
    function compute(sample) {
      const res = {};
      const wHoles = sample.reduce((a, p) => a + p.w * p.holes, 0);
      CATS.forEach(c => {
        let wsg = 0, n = 0, wn = 0;
        sample.forEach(p => { const b = p.by[c.id]; if (b) { wsg += p.w * b.sg; n += b.n; wn += p.w * b.n; } });
        const per18 = wHoles ? wsg / wHoles * 18 : 0;
        const shrink = n / (n + o.k);
        res[c.id] = { per18, shrunk: per18 * shrink, n, per18shots: wHoles ? wn / wHoles * 18 : 0 };
      });
      return res;
    }
    const main = compute(per);
    // Bootstrap over rounds for an 80% range.
    let seed = o.seed;
    const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const draws = {}; CATS.forEach(c => { draws[c.id] = []; });
    for (let b = 0; b < o.boot && per.length > 1; b++) {
      const sample = per.map(() => per[Math.floor(rnd() * per.length)]);
      const r = compute(sample);
      CATS.forEach(c => draws[c.id].push(r[c.id].shrunk));
    }
    const q = (arr, p) => { if (!arr.length) return null; const a = arr.slice().sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(p * a.length))]; };
    const leaks = CATS.map(c => {
      const m = main[c.id];
      // Miss pattern for approach and short-game shots that missed the green.
      const shots = per.flatMap(p => (p.by[c.id] ? p.by[c.id].shots : []));
      const miss = { left: 0, right: 0, short: 0, long: 0, total: 0 };
      if (c.area === 'Approach' || c.area === 'Short game') {
        shots.filter(s => s.to && s.to !== 'green').forEach(s => {
          miss.total++;
          // Offsets are metres from the pin: negative h = left, negative v = short (checked against Shot Scope's tee-shot miss flags).
          if (s.h != null) { if (s.h < -2) miss.left++; else if (s.h > 2) miss.right++; }
          if (s.v != null) { if (s.v < -2) miss.short++; else if (s.v > 2) miss.long++; }
        });
      }
      return Object.assign({}, c, {
        per18: m.per18, cost: m.shrunk, n: m.n, shotsPer18: m.per18shots,
        lo: q(draws[c.id], 0.1), hi: q(draws[c.id], 0.9), miss,
      });
    });
    const sorted = leaks.slice().sort((a, b) => a.cost - b.cost);
    // Ties: leaks whose ranges overlap the one above are marked tied.
    sorted.forEach((l, i) => { l.rank = i + 1; l.tiedWithAbove = i > 0 && sorted[i - 1].hi != null && l.lo != null && l.lo <= sorted[i - 1].hi; });
    const areaTot = {};
    leaks.forEach(l => { areaTot[l.area] = (areaTot[l.area] || 0) + l.per18; });
    return {
      rounds: rounds.map(r => ({ id: r.id, date: r.date, holes: r.holes.length, tees: r.tees })),
      leaks: sorted, areaTotals: areaTot,
      total: leaks.reduce((a, l) => a + l.per18, 0),
      opts: o,
    };
  }

  const api = { CATS, slim, rank, classify, shotsOf, parseHoleText, M_TO_YD, M_TO_FT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CrowEngine = api;
})(typeof window !== 'undefined' ? window : this);
