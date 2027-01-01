// Side Action scoring engine. Pure functions, no screen code: the app and test/engine.test.js both use it.
// A round: { nines:'18'|'front'|'back', start, players:[{name,ch,adj}], games:[{k,net,unit,stake,...}], holes:{[hole]:{s:[],pk:[],ts:[],x:{}}} }
(function (root) {
  'use strict';
  const COURSES = {
    crow: {
      name: 'Crow Canyon CC', par: [4, 5, 4, 3, 4, 3, 4, 3, 4, 4, 4, 3, 5, 4, 4, 3, 4, 4],
      si: [9, 1, 5, 17, 13, 7, 11, 15, 3, 10, 14, 16, 4, 6, 12, 18, 8, 2],
      tees: { Black: [70.0, 129], Blue: [69.3, 127], White: [68.0, 124], Red: [67.3, 120], Gold: [65.7, 115] }
    }
  };
  const PART = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
  const sum = a => a.reduce((x, y) => x + y, 0), zeros = n => Array(n).fill(0), sg = Math.sign;
  const course = r => COURSES[r.course || 'crow'];

  // ---- Handicaps ----
  // Half rounds go up, also for plus handicaps (−0.5 becomes 0).
  const rnd = x => Math.floor(x + 0.5 + 1e-9) + 0;
  function courseHcp(idx, tee, c, nine) {
    const [cr, sl] = c.tees[tee], par = sum(c.par), v = idx * sl / 113 + cr - par;
    return rnd(nine ? v / 2 : v);
  }
  // Strokes on one hole. rank = 1 is the hardest of the N holes played. Plus players give strokes back on the easiest holes.
  function dots(n, rank, N) {
    if (n >= 0) return Math.floor(n / N) + (rank <= n % N ? 1 : 0);
    const m = -n; return 0 - Math.floor(m / N) - (rank > N - m % N ? 1 : 0);
  }
  const order = r => {
    if (r.nines === 'front') return [1, 2, 3, 4, 5, 6, 7, 8, 9];
    if (r.nines === 'back') return [10, 11, 12, 13, 14, 15, 16, 17, 18];
    const s = r.start || 1; return Array.from({ length: 18 }, (_, i) => (s - 1 + i) % 18 + 1);
  };
  const ranks = r => {
    const c = course(r), o = order(r), by = [...o].sort((a, b) => c.si[a - 1] - c.si[b - 1]), m = {};
    by.forEach((h, i) => { m[h] = i + 1; }); return m;
  };
  const low = r => Math.min(...r.players.map(p => p.ch));
  const given = r => { const l = low(r); return r.players.map(p => p.ch - l + (p.adj || 0)); };
  const full = r => r.players.map(p => p.ch + (p.adj || 0));

  // ---- Which games exist ----
  // n: group sizes. f: full handicap. T: needs two teams. B: one ball per team. N18: needs 18 holes.
  const G = {
    stroke: { n: [2, 3, 4], f: 1 }, match: { n: [2, 3, 4] }, nassau: { n: [2, 3, 4], N18: 1 }, skins: { n: [2, 3, 4] },
    stableford: { n: [2, 3, 4], f: 1 }, quota: { n: [2, 3, 4], f: 1 }, bbb: { n: [2, 3, 4], noNet: 1 }, rabbit: { n: [2, 3, 4] }, hammer: { n: [2, 4], T: 1 },
    nines: { n: [3] }, split6: { n: [3] }, wolf3: { n: [3] }, two1: { n: [3] }, banker: { n: [3, 4] }, defender: { n: [3, 4] },
    wolf: { n: [4] }, bestball: { n: [4], T: 1, V: 1 }, highlow: { n: [4], T: 1 }, lowtotal: { n: [4], T: 1 }, vegas: { n: [4], T: 1 },
    sixes: { n: [4], N18: 1 }, acey: { n: [4] }, umbrella: { n: [4], T: 1 },
    scramble: { n: [4], T: 1, V: 1, B: 1 }, shamble: { n: [4], T: 1, V: 1 }, altshot: { n: [4], T: 1, V: 1, B: 1 }, chapman: { n: [4], T: 1, V: 1, B: 1 },
    greenie: { n: [2, 3, 4], S: 1 }, ctp: { n: [2, 3, 4], S: 1 }, sandy: { n: [2, 3, 4], S: 1 }, barkie: { n: [2, 3, 4], S: 1 }, chip: { n: [2, 3, 4], S: 1 },
    birdie: { n: [2, 3, 4], S: 1, own: 1 }, ld: { n: [2, 3, 4], S: 1 }, snake: { n: [2, 3, 4], S: 1, own: 1 }
  };
  const fits = (k, n, nines) => G[k].n.includes(n) && !(G[k].N18 && nines !== '18');
  const oneBall = r => r.games.find(g => G[g.k].B);
  // Two sides of a game: teams of two, or the two players.
  const sidesOf = (r, g) => r.players.length === 2 ? [[0], [1]] : PART[g.sides || 0];

  // ---- Reading a hole ----
  function ctx(r) {
    const c = course(r), o = order(r), N = o.length, rk = ranks(r), gv = given(r), fl = full(r), ob = oneBall(r), n = r.players.length;
    const H = h => r.holes[h] || {};
    const own = h => { const s = H(h).s || []; return Array.from({ length: n }, (_, i) => s[i]).every(v => v > 0); };
    const team = h => { const s = H(h).ts || []; return s[0] > 0 && s[1] > 0; };
    const done = h => ob ? team(h) : own(h);
    const played = o.map((h, i) => ({ h, i })).filter(x => done(x.h));
    // cut: started as 18 and finished as 9. Bets that were over by then stand, the rest are called off.
    return { cut: !!r.cut && N === 9, r, c, o, N, rk, gv, fl, n, H, played, ob, par: h => c.par[h - 1], g: (h, p) => H(h).s[p] };
  }
  const nets = (C, g, h, list) => { // scores used by this game on hole h
    const st = list || (G[g.k].f ? C.fl : C.gv);
    return Array.from({ length: C.n }, (_, p) => C.g(h, p) - (g.net ? dots(st[p], C.rk[h], C.N) : 0));
  };
  const strokesOn = (r, h, useFull) => { const C = ctx(r); return (useFull ? C.fl : C.gv).map(x => dots(x, C.rk[h], C.N)); };
  // Picked up: double bogey plus the strokes the player gets on that hole from the full handicap.
  const pickup = (r, h, p) => { const C = ctx(r); return Math.max(1, C.par(h) + 2 + dots(C.fl[p], C.rk[h], C.N)); };

  // ---- Money helpers (all add to zero) ----
  const byDiff = pts => pts.map(p => sum(pts.map(q => p - q)));
  const winnerTakes = v => { // highest wins; tied winners split
    const m = Math.max(...v), w = v.filter(x => x === m).length, L = v.length - w;
    return v.map(x => L === 0 ? 0 : x === m ? L / w : -1);
  };
  const teamPay = (sides, n, d) => { const o = zeros(n); sides[0].forEach(p => o[p] += d); sides[1].forEach(p => o[p] -= d); return o; };
  const addTo = (a, b, k = 1) => b.forEach((v, i) => { a[i] += v * k; });

  // ---- A contest between two sides: diffs = [{i,h,d}] with d>0 when side 0 wins the hole by score ----
  function bets(C, g, D, ver) {
    const N = C.N, out = [], seg = (a, b, n) => ({ n, a, b, up: 0, thru: 0 });
    const front = C.o[0] < 10, F = front ? 'Front 9' : 'Back 9', B = front ? 'Back 9' : 'Front 9';
    if (ver === 'nassau' && N === 18) out.push(seg(0, 8, F), seg(9, 17, B), seg(0, 17, 'Total'));
    else if (ver === 'nassau' && C.cut) out.push(seg(0, 8, F));
    else out.push(seg(0, N - 1, ver === 'stroke' ? 'Total' : 'Match'));
    const at = {}; D.forEach(x => { at[x.i] = x.d; });
    const run = s => { s.up = 0; s.thru = 0; for (let i = s.a; i <= s.b; i++) if (i in at) { s.up += ver === 'stroke' ? at[i] : sg(at[i]); s.thru++; } };
    out.forEach(run);
    if (ver === 'nassau' && (N === 18 || C.cut) && g.press === 'auto') {
      for (const base of out.slice(0, N / 9)) {
        let cur = base;
        while (cur) {
          let u = 0, next = null;
          for (let i = cur.a; i < cur.b; i++) if (i in at) { u += sg(at[i]); if (Math.abs(u) >= 2) { next = seg(i + 1, cur.b, 'Press from ' + C.o[i + 1]); break; } }
          if (next) { run(next); out.push(next); }
          cur = next;
        }
      }
    }
    return { out, at, seg, run };
  }
  function handPresses(C, B, id) { // presses recorded before a hole: x.press = { [contest id]: count }
    C.o.forEach((h, i) => {
      const k = ((C.H(h).x || {}).press || {})[id] || 0;
      for (let j = 0; j < k; j++) { const s = B.seg(i, i < 9 ? 8 : 17, 'Press from ' + h); B.run(s); B.out.push(s); }
    });
  }
  const nm = (C, side) => side.map(p => C.r.players[p].name).join(' and ');
  const upTxt = (C, s, sides, ver) => {
    if (!s.thru) return 'Not started';
    if (!s.up) return ver === 'stroke' ? 'Tied' : 'All square';
    const w = nm(C, sides[s.up > 0 ? 0 : 1]), u = Math.abs(s.up), left = s.b - s.a + 1 - s.thru;
    if (ver === 'stroke') return `${w} by ${u}`;
    return left > 0 && u > left ? `${w} won ${u}&${left}` : `${w} ${u} up`;
  };
  function contest(C, g, sides, D, ver, id, mny, lines, pay) {
    const B = bets(C, g, D, ver);
    if (ver === 'nassau' && (C.N === 18 || C.cut) && g.press === 'hand') handPresses(C, B, id);
    B.out.forEach(s => {
      addTo(mny, pay ? pay(sg(s.up)) : teamPay(sides, C.n, sg(s.up)));
      lines.push([(id === 't' || !id ? '' : nm(C, sides[0]) + ' v ' + nm(C, sides[1]) + ' · ') + s.n, upTxt(C, s, sides, ver)]);
    });
  }
  const bb = (v, side) => Math.min(...side.map(p => v[p]));

  // ---- Who has the special role on a hole (Wolf, Defender) ----
  function role(C, i, pts, lastPlace) {
    const n = C.n, reg = Math.floor((C.cut ? 18 : C.N) / n) * n;
    if (i < reg || !lastPlace) return i % n;
    const m = Math.min(...pts); return pts.indexOf(m);
  }
  const rankPts = (v, T) => { // lowest score is best; ties share the average
    const s = [...v].sort((a, b) => a - b);
    return v.map(x => { const at = s.map((y, i) => y === x ? T[i] : null).filter(y => y !== null); return sum(at) / at.length; });
  };
  const ptsLines = (C, pts, unit = 'points') => C.r.players.map((p, i) => [p.name, `${+pts[i].toFixed(2)} ${pts[i] === 1 ? unit.replace(/s$/, '') : unit}`]);
  const need = (R, h, t) => R.need.push([h, t]);
  const STAB = [0, 1, 2, 3, 4, 5], MOD = [-3, -1, 0, 2, 5, 8], QUO = [0, 1, 2, 4, 8, 16];
  const table = (T, over) => T[Math.max(0, Math.min(5, 2 - over))]; // over par: 2+ -> 0, 1 -> 1, 0 -> 2, -1 -> 3 ...

  const PLAY = {
    stroke(C, g, R) {
      const segs = g.three && C.N === 18 ? [[0, 8, C.o[0] < 10 ? 'Front 9' : 'Back 9'], [9, 17, C.o[0] < 10 ? 'Back 9' : 'Front 9'], [0, 17, 'Total']] : [[0, C.N - 1, 'Total']];
      segs.forEach(([a, b, t]) => {
        const v = zeros(C.n), P = C.played.filter(x => x.i >= a && x.i <= b); let par = 0;
        P.forEach(x => { addTo(v, nets(C, g, x.h)); par += C.par(x.h); });
        if (!P.length) { R.lines.push([t, 'Not started']); return; }
        addTo(R.m, winnerTakes(v.map(x => -x)));
        const f = x => x - par === 0 ? 'E' : (x > par ? '+' : '−') + Math.abs(x - par);
        if (segs.length > 1) R.lines.push([t, (() => { const m = Math.min(...v), w = v.map((x, i) => x === m ? C.r.players[i].name : 0).filter(Boolean); return `${w.join(', ')} ${m} (${f(m)})`; })()]);
        else C.r.players.forEach((p, i) => R.lines.push([p.name, `${v[i]} (${f(v[i])})`]));
      });
    },
    match(C, g, R) { PLAY._pairs(C, g, R, 'match'); },
    nassau(C, g, R) { PLAY._pairs(C, g, R, 'nassau'); },
    _pairs(C, g, R, ver) {
      if (C.n === 4 && g.teams) { PLAY._team(C, g, R, ver); return; }
      for (let a = 0; a < C.n; a++) for (let b = a + 1; b < C.n; b++) {
        const D = C.played.map(x => { const v = nets(C, g, x.h); return { i: x.i, d: v[b] - v[a] }; });
        contest(C, g, [[a], [b]], D, ver, C.n === 2 ? 't' : a + '-' + b, R.m, R.lines);
      }
    },
    _team(C, g, R, ver, list) {
      const S = sidesOf(C.r, g);
      const D = C.played.map(x => { const v = nets(C, g, x.h, list); return { i: x.i, d: bb(v, S[1]) - bb(v, S[0]) }; });
      contest(C, g, S, D, ver, 't', R.m, R.lines);
    },
    bestball(C, g, R) { const v = g.ver || 'match'; PLAY._team(C, g, R, v, v === 'stroke' ? C.fl : C.gv); },
    shamble(C, g, R) {
      const v = g.ver || 'match', a = C.fl.map(x => rnd(x * 0.85)), m = v === 'stroke' ? 0 : Math.min(...a);
      PLAY._team(C, g, R, v, a.map(x => x - m));
    },
    _ball(C, g, R, wl, wh) {
      const S = sidesOf(C.r, g), v = g.ver || 'match', t = teamHcp(C, S, wl, wh), m = v === 'stroke' ? 0 : Math.min(...t);
      const D = C.played.map(x => { const s = C.H(x.h).ts.map((y, k) => y - (g.net ? dots(t[k] - m, C.rk[x.h], C.N) : 0)); return { i: x.i, d: s[1] - s[0] }; });
      contest(C, g, S, D, v, 't', R.m, R.lines);
    },
    scramble(C, g, R) { PLAY._ball(C, g, R, 0.35, 0.15); },
    altshot(C, g, R) { PLAY._ball(C, g, R, 0.5, 0.5); },
    chapman(C, g, R) { PLAY._ball(C, g, R, 0.6, 0.4); },
    skins(C, g, R) {
      const k = zeros(C.n), won = C.r.players.map(() => []); let pot = 0;
      C.played.forEach(x => {
        const v = nets(C, g, x.h), m = Math.min(...v); pot++;
        if (v.filter(y => y === m).length === 1) { const p = v.indexOf(m); k[p] += pot; won[p].push(x.h); pot = 0; } else if (g.carry === false) pot = 0;
      });
      addTo(R.m, byDiff(k)); R.pot = pot;
      C.r.players.forEach((p, i) => { if (k[i]) R.lines.push([p.name + ' · hole' + (won[i].length > 1 ? 's ' : ' ') + won[i].join(', '), k[i] + (k[i] === 1 ? ' skin' : ' skins')]); });
      if (pot) R.lines.push(['Carrying', pot + (pot === 1 ? ' skin' : ' skins')]);
      if (!R.lines.length) R.lines.push(['No skins yet', '']);
    },
    stableford(C, g, R) {
      const p = zeros(C.n);
      C.played.forEach(x => nets(C, g, x.h).forEach((v, i) => { p[i] += table(g.mod ? MOD : STAB, v - C.par(x.h)); }));
      if (C.played.length) addTo(R.m, g.point ? byDiff(p) : winnerTakes(p));
      R.lines.push(...ptsLines(C, p));
    },
    quota(C, g, R) {
      const p = zeros(C.n), base = (g.base || 36) * C.N / 18, T = C.fl.map(x => base - (g.net ? x : 0)), k = C.played.length;
      C.played.forEach(x => C.r.players.forEach((_, i) => { p[i] += table(QUO, C.g(x.h, i) - C.par(x.h)); }));
      const v = p.map((x, i) => +(x - T[i] * k / C.N).toFixed(6)); // before the end: compared with the pace needed so far
      if (k) addTo(R.m, winnerTakes(v));
      C.r.players.forEach((q, i) => R.lines.push([`${q.name} · target ${T[i]}`, `${p[i]} points${k ? ` (${v[i] >= 0 ? '+' : '−'}${+Math.abs(v[i]).toFixed(1)}${k < C.N ? ' on pace' : ''})` : ''}`]));
    },
    bbb(C, g, R) {
      const p = zeros(C.n);
      C.played.forEach(x => {
        const b = (C.H(x.h).x || {}).bbb || [];
        if (![0, 1, 2].every(i => b[i] !== undefined && b[i] !== null)) need(R, x.h, 'Bingo Bango Bongo');
        const got = b.filter(y => y >= 0 && y !== null && y !== undefined), dbl = g.sweep && got.length === 3 && got.every(y => y === got[0]) ? 2 : 1;
        got.forEach(y => { p[y] += dbl; });
      });
      addTo(R.m, byDiff(p)); R.lines.push(...ptsLines(C, p));
    },
    rabbit(C, g, R) {
      let val = 1;
      const segs = C.N === 18 ? [[0, 8], [9, 17]] : [[0, 8]];
      segs.forEach(([a, b], z) => {
        let own = null, P = C.played.filter(x => x.i >= a && x.i <= b);
        P.forEach(x => {
          const v = nets(C, g, x.h), m = Math.min(...v);
          if (v.filter(y => y === m).length > 1) return;
          const w = v.indexOf(m);
          if (own === null || g.steal) own = w; else if (own !== w) own = null;
        });
        const t = z === 0 ? (C.N === 18 ? 'First nine' : 'Nine') : 'Second nine';
        if (!P.length) { R.lines.push([t, 'Not started']); return; }
        const over = P.length === 9;
        if (own !== null) { addTo(R.m, C.r.players.map((_, i) => i === own ? C.n - 1 : -1), val); val = 1; } else if (z === 0 && over) val = 2;
        R.lines.push([t, own === null ? (over ? (z === 0 && C.N === 18 ? 'Loose, adds to the second nine' : 'Loose, nobody pays') : 'Loose') : `${C.r.players[own].name} ${over ? 'held' : 'has'} it`]);
      });
    },
    hammer(C, g, R) {
      const S = sidesOf(C.r, g); let carry = 0, hold = null, tot = 0;
      R.hold = {};
      C.o.forEach(h => {
        const x = (C.H(h).x || {}).hammer || []; let val = 1 + carry, win = 0, dead = false;
        R.hold[h] = hold;
        x.forEach(t => { hold = 1 - t.by; if (t.ok) val *= 2; else { dead = true; win = t.by === 0 ? 1 : -1; } });
        R.hold[h + 'n'] = hold; R.hold[h + 'v'] = val; R.hold[h + 'd'] = dead;
        if (!dead && !C.played.some(y => y.h === h)) return; // a hole given up counts without scores
        if (!dead) { const v = nets(C, g, h); win = sg(bb(v, S[1]) - bb(v, S[0])); }
        if (win) { tot += win * val; carry = 0; } else carry = g.tiepay === false ? 0 : val;
      });
      addTo(R.m, teamPay(S, C.n, tot));
      R.lines.push(['Ahead', tot ? `${nm(C, S[tot > 0 ? 0 : 1])} by ${Math.abs(tot)} × stake` : 'All square']);
      if (carry) R.lines.push(['Added to the next hole', `${carry} × stake`]);
    },
    nines(C, g, R) {
      const p = zeros(3);
      C.played.forEach(x => {
        const v = nets(C, g, x.h), s = [...v].sort((a, b) => a - b);
        addTo(p, g.sweep && s[1] - s[0] >= 2 ? v.map(y => y === s[0] ? 9 : 0) : rankPts(v, [5, 3, 1]));
      });
      addTo(R.m, byDiff(p)); R.lines.push(...ptsLines(C, p));
    },
    split6(C, g, R) { const p = zeros(3); C.played.forEach(x => addTo(p, rankPts(nets(C, g, x.h), [4, 2, 0]))); addTo(R.m, byDiff(p)); R.lines.push(...ptsLines(C, p)); },
    wolf3(C, g, R) { PLAY.wolf(C, g, R); },
    wolf(C, g, R) {
      const n = C.n, p = zeros(n), last = n === 4 && g.last !== false; R.role = {};
      C.o.forEach((h, i) => {
        const w = role(C, i, p, last); R.role[h] = w;
        if (!C.played.some(y => y.h === h)) return;
        const c = (C.H(h).x || {}).wolf;
        if (c === undefined || c === null || c === w) { need(R, h, 'the Wolf\'s choice'); return; }
        const alone = c === 'lone' || c === 'blind', A = alone ? [w] : [w, c], B = C.r.players.map((_, k) => k).filter(k => !A.includes(k));
        const v = nets(C, g, h), d = sg(bb(v, B) - bb(v, A)); if (!d) return;
        const W = d > 0 ? A : B, k = c === 'blind' ? 2 : 1;
        const val = n === 3 ? (W.length === 1 ? 2 : 1) : alone ? (d > 0 ? 3 : 1) * k : 2;
        W.forEach(q => { p[q] += val; });
      });
      addTo(R.m, byDiff(p)); R.lines.push(...ptsLines(C, p));
    },
    two1(C, g, R) {
      const first = g.solo || 0, pay = s => d => [0, 1, 2].map(p => p === s ? 2 * d : -d);
      const D = s => C.played.map(x => { const v = nets(C, g, x.h), o = [0, 1, 2].filter(p => p !== s); return { i: x.i, d: bb(v, o) - v[s] }; });
      if (g.rot) {
        const L = (C.cut ? 18 : C.N) / 3;
        [0, 1, 2].forEach(z => {
          const s = (first + z) % 3, a = z * L, b = a + L - 1; let up = 0, thru = 0; if (b >= C.N) return;
          D(s).filter(x => x.i >= a && x.i <= b).forEach(x => { up += sg(x.d); thru++; });
          addTo(R.m, pay(s)(sg(up)));
          const o = [0, 1, 2].filter(p => p !== s);
          R.lines.push([`${C.r.players[s].name} alone · holes ${C.o[a]}–${C.o[b]}`, upTxt(C, { a, b, up, thru }, [[s], o])]);
        });
      } else contest(C, g, [[first], [0, 1, 2].filter(p => p !== first)], D(first), g.ver === 'nassau' && (C.N === 18 || C.cut) ? 'nassau' : 'match', 't', R.m, R.lines, pay(first));
    },
    banker(C, g, R) { // amounts are real money, so the stake is not applied again
      R.direct = true; R.role = {}; let bk = 0;
      const tot = zeros(C.n), lo = g.stake, hi = Math.max(g.stake, g.max || g.stake);
      C.o.forEach((h, i) => {
        if (g.next !== 'low') bk = i % C.n;
        R.role[h] = bk;
        if (!C.played.some(y => y.h === h)) return;
        const x = (C.H(h).x || {}).banker || {}, v = nets(C, g, h), f = g.triple && C.par(h) === 3 ? 3 : 2;
        C.r.players.forEach((_, p) => {
          if (p === bk) return;
          const b = Math.min(hi, Math.max(lo, (x.bets || [])[p] || lo)) * ((x.dbl || [])[p] ? f : 1) * (x.back ? f : 1), d = sg(v[p] - v[bk]);
          tot[bk] += d * b; tot[p] -= d * b;
        });
        const m = Math.min(...v); if (g.next === 'low' && v[bk] !== m) bk = v.indexOf(m);
      });
      addTo(R.m, tot); R.lines.push(['Banker on the next hole', C.r.players[R.role[(C.o.find(h => !C.played.some(y => y.h === h)) || C.o[C.N - 1])]].name]);
    },
    defender(C, g, R) {
      const n = C.n, p = zeros(n); R.role = {};
      C.o.forEach((h, i) => {
        const w = role(C, i, p, n === 4 && g.last !== false); R.role[h] = w;
        if (!C.played.some(y => y.h === h)) return;
        const v = nets(C, g, h), o = v.filter((_, k) => k !== w), d = sg(Math.min(...o) - v[w]);
        p.forEach((_, k) => { p[k] += k === w ? (d > 0 ? 3 : d < 0 ? -3 : 1.5) : (d > 0 ? -1 : d < 0 ? 1 : -0.5); });
      });
      addTo(R.m, byDiff(p)); R.lines.push(...ptsLines(C, p));
    },
    _tp(C, g, R, f) { // team points, settled by the difference
      const S = sidesOf(C.r, g), t = [0, 0];
      C.played.forEach(x => { const a = f(nets(C, g, x.h), S, x.h); t[0] += a[0]; t[1] += a[1]; });
      addTo(R.m, teamPay(S, C.n, t[0] - t[1])); S.forEach((s, i) => R.lines.push([nm(C, s), t[i] + (t[i] === 1 ? ' point' : ' points')]));
    },
    highlow(C, g, R) {
      PLAY._tp(C, g, R, (v, S) => {
        const L = S.map(s => bb(v, s)), H = S.map(s => Math.max(...s.map(p => v[p])));
        return [(L[0] < L[1]) + (H[0] < H[1]), (L[1] < L[0]) + (H[1] < H[0])];
      });
    },
    lowtotal(C, g, R) {
      PLAY._tp(C, g, R, (v, S) => {
        const L = S.map(s => bb(v, s)), H = S.map(s => sum(s.map(p => v[p])));
        return [(L[0] < L[1]) + (H[0] < H[1]), (L[1] < L[0]) + (H[1] < H[0])];
      });
    },
    vegas(C, g, R) {
      PLAY._tp(C, g, R, (v, S, h) => {
        const pr = C.par(h), b = S.map(s => s.some(p => v[p] < pr));
        const num = S.map((s, i) => vegasNum(s.map(p => v[p]), g.flip && b[1 - i] && !b[i]));
        let d = num[1] - num[0]; if (g.cap) d = Math.max(-g.cap, Math.min(g.cap, d));
        return d > 0 ? [d, 0] : [0, -d];
      });
    },
    sixes(C, g, R) {
      const f = g.sides || 0;
      [0, 1, 2].forEach(z => {
        const S = PART[(f + z) % 3], a = z * 6, b = a + 5; let up = 0, thru = 0; if (b >= C.N) return;
        C.played.filter(x => x.i >= a && x.i <= b).forEach(x => { const v = nets(C, g, x.h); up += sg(bb(v, S[1]) - bb(v, S[0])); thru++; });
        addTo(R.m, teamPay(S, 4, sg(up)));
        R.lines.push([`Holes ${C.o[a]}–${C.o[b]}`, thru ? upTxt(C, { a, b, up, thru }, S) : `${nm(C, S[0])} v ${nm(C, S[1])}`]);
      });
    },
    acey(C, g, R) {
      R.direct = true; let ca = 0, cd = 0; const A = zeros(C.n), D = zeros(C.n);
      C.played.forEach(x => {
        const v = nets(C, g, x.h), lo = Math.min(...v), hi = Math.max(...v); ca++; cd++;
        if (v.filter(y => y === lo).length === 1) { const w = v.indexOf(lo); A[w] += ca; v.forEach((_, p) => { R.m[p] += g.stake * ca * (p === w ? C.n - 1 : -1); }); ca = 0; } else if (!g.carry) ca = 0;
        if (v.filter(y => y === hi).length === 1) { const w = v.indexOf(hi); D[w] += cd; v.forEach((_, p) => { R.m[p] -= g.stake2 * cd * (p === w ? C.n - 1 : -1); }); cd = 0; } else if (!g.carry) cd = 0;
      });
      C.r.players.forEach((p, i) => R.lines.push([p.name, `${A[i]} ace${A[i] === 1 ? '' : 's'}, ${D[i]} deuce${D[i] === 1 ? '' : 's'}`]));
    },
    umbrella(C, g, R) {
      PLAY._tp(C, g, R, (v, S, h) => {
        const gir = (C.H(h).x || {}).gir || [], w = g.flat ? 1 : h, L = S.map(s => bb(v, s)), T = S.map(s => sum(s.map(p => v[p])));
        return [0, 1].map(i => {
          const k = (L[i] < L[1 - i]) + (T[i] < T[1 - i]) + S[i].filter(p => gir[p]).length + (S[i].some(p => C.g(h, p) < C.par(h)) ? 1 : 0);
          return k * w * (k === 5 ? 2 : 1);
        });
      });
    },
    // ---- Side bets ----
    _count(C, g, R, f) {
      const k = zeros(C.n); C.played.forEach(x => f(x.h, (C.H(x.h).x || {})).forEach(([p, v]) => { k[p] += v; }));
      addTo(R.m, byDiff(k));
      C.r.players.forEach((p, i) => { if (k[i]) R.lines.push([p.name, String(k[i])]); });
      if (!R.lines.length) R.lines.push(['None yet', '']);
    },
    _one(C, g, R, key, par, ok) { PLAY._count(C, g, R, (h, x) => { if (!ok(h)) return []; const p = x[key]; if (p === undefined || p === null) need(R, h, 'who won it'); return p >= 0 && p !== null && (!par || parOk(C, h, p)) ? [[p, 1]] : []; }); },
    _flag(C, g, R, key, par) { PLAY._count(C, g, R, (h, x) => (x[key] || []).map((on, p) => on && (!par || parOk(C, h, p)) ? [p, 1] : null).filter(Boolean)); },
    greenie(C, g, R) { PLAY._one(C, g, R, 'greenie', true, h => C.par(h) === 3); },
    ctp(C, g, R) { PLAY._one(C, g, R, 'ctp', false, h => C.par(h) === 3); },
    ld(C, g, R) { PLAY._one(C, g, R, 'ld', false, h => (g.holes || []).includes(h)); },
    sandy(C, g, R) { PLAY._flag(C, g, R, 'sandy', true); },
    barkie(C, g, R) { PLAY._flag(C, g, R, 'barkie', true); },
    chip(C, g, R) { PLAY._flag(C, g, R, 'chip', false); },
    birdie(C, g, R) { PLAY._count(C, g, R, h => C.r.players.map((_, p) => { const d = C.par(h) - C.g(h, p); return [p, d >= 2 ? 2 : d === 1 ? 1 : 0]; })); },
    snake(C, g, R) {
      let own = null, at = 0; C.played.forEach(x => { const s = (C.H(x.h).x || {}).snake || []; if (s.length) { own = s[s.length - 1]; at = x.h; } });
      if (own !== null) { addTo(R.m, C.r.players.map((_, i) => i === own ? 1 - C.n : 1)); R.lines.push([`${C.r.players[own].name} has it`, `Three-putt on ${at}`]); } else R.lines.push(['Nobody has it', '']);
    }
  };
  function parOk(C, h, p) {
    if (C.ob) { const S = sidesOf(C.r, C.ob); return C.H(h).ts[S[0].includes(p) ? 0 : 1] <= C.par(h); }
    return C.g(h, p) <= C.par(h);
  }
  function vegasNum(v, flip) {
    const [a, b] = v.map(x => Math.max(0, x)).sort((x, y) => x - y), big = flip || b >= 10;
    return +(big ? '' + b + a : '' + a + b);
  }
  function teamHcp(C, S, wl, wh) { return S.map(s => { const [a, b] = s.map(p => C.fl[p]).sort((x, y) => x - y); return rnd(a * wl + b * wh); }); }

  // Result of one game so far: money (zero-sum, per player), text lines, holes with a missing answer.
  function play(r, g) {
    const C = ctx(r), R = { m: zeros(C.n), lines: [], need: [], k: g.k };
    PLAY[g.k](C, g, R);
    if (!R.direct) R.m = R.m.map(x => x * g.stake);
    R.m = R.m.map(x => Math.round(x * 1e6) / 1e6 + 0);
    return R;
  }
  function totals(r) {
    const n = r.players.length, out = { $: zeros(n), pt: zeros(n), games: [] };
    r.games.forEach(g => { const R = play(r, g); out.games.push(R); addTo(out[g.unit || '$'], R.m); });
    out.$ = cents(out.$); out.pt = out.pt.map(x => Math.round(x * 100) / 100 + 0);
    return out;
  }
  // Whole cents that still add to zero.
  function cents(v) {
    const c = v.map(x => Math.round(x * 100)); let e = sum(c);
    while (e) { const i = c.indexOf(e > 0 ? Math.max(...c) : Math.min(...c)); c[i] -= sg(e); e -= sg(e); }
    return c.map(x => x / 100 + 0);
  }
  // Fewest simple payments: biggest loser pays biggest winner first.
  function settle(bal) {
    const b = bal.map(x => Math.round(x * 100)), out = [];
    for (;;) {
      const hi = b.indexOf(Math.max(...b)), lo = b.indexOf(Math.min(...b)); if (b[hi] <= 0 || b[lo] >= 0) break;
      const a = Math.min(b[hi], -b[lo]); b[hi] -= a; b[lo] += a; out.push({ f: lo, t: hi, a: a / 100 });
    }
    return out;
  }
  const playedHoles = r => ctx(r).played.map(x => x.h);
  const teamStrokes = r => { const g = oneBall(r); if (!g) return null; const C = ctx(r), S = sidesOf(r, g), w = { scramble: [0.35, 0.15], altshot: [0.5, 0.5], chapman: [0.6, 0.4] }[g.k], t = teamHcp(C, S, w[0], w[1]), m = g.ver === 'stroke' ? 0 : Math.min(...t); return { S, t, on: h => t.map(x => g.net ? dots(x - m, C.rk[h], C.N) : 0) }; };

  const API = { COURSES, PART, G, courseHcp, dots, order, ranks, given, full, fits, oneBall, sidesOf, strokesOn, pickup, play, totals, settle, playedHoles, teamStrokes, vegasNum, course };
  if (typeof module !== 'undefined') module.exports = API; else root.ENGINE = API;
})(this);
