// node side-action/test/engine.test.js  — every game against hand-worked answers, then random rounds that must add to zero.
const E = require('../engine.js'), R = require('../rules.js'), A = require('assert');
let n = 0; const eq = (a, b, m) => { A.deepStrictEqual(a, b, m); n++; };
const names = ['A', 'B', 'C', 'D'];
// holes: {hole:[scores]}, x: {hole:{...}}
const mk = (N, g, H, o = {}) => ({ nines: '18', players: names.slice(0, N).map((name, i) => ({ name, ch: (o.ch || [0, 0, 0, 0])[i], adj: 0 })), games: [{ net: false, unit: '$', stake: 1, ...g }], holes: Object.fromEntries(Object.entries(H).map(([h, s]) => [h, { s, x: (o.x || {})[h] || {}, ts: (o.ts || {})[h] }])), ...(o.r || {}) });
const m = (...a) => { const r = mk(...a); return E.play(r, r.games[0]).m; };
const c = E.COURSES.crow;
// Handicaps: worked by hand from index x slope / 113 + rating - 69
eq(E.courseHcp(14.3, 'Red', c), 13); eq(E.courseHcp(14.7, 'Blue', c), 17); eq(E.courseHcp(12.1, 'Red', c), 11); eq(E.courseHcp(18.4, 'White', c), 19); eq(E.courseHcp(9.8, 'Blue', c), 11);
eq(E.courseHcp(14.3, 'Red', c, true), 7); eq(E.courseHcp(-2, 'Red', c), -4);
eq([E.dots(20, 2, 18), E.dots(20, 3, 18), E.dots(-2, 18, 18), E.dots(-2, 16, 18), E.dots(0, 1, 18)], [2, 1, -1, 0, 0]);
{ const r = mk(4, { k: 'skins', net: true }, {}, { ch: [13, 11, 19, 11] }); eq(E.given(r), [2, 0, 8, 0]); eq(E.strokesOn(r, 9), [0, 0, 1, 0]); eq(E.strokesOn(r, 2), [1, 0, 1, 0]); eq(E.pickup(r, 18, 0), 7); eq(E.pickup(r, 16, 0), 5); }
{ const r = mk(2, { k: 'match', net: true }, {}, { ch: [7, 9], r: { nines: 'back' } }); eq([10, 11, 12, 13, 14, 15, 16, 17, 18].map(h => E.strokesOn(r, h)[1]), [0, 0, 0, 1, 0, 0, 0, 0, 1]); }
// The whole sample round from the approved pictures (numbers from the separate calculator used there)
const S = [[5,6,4,4,5,4,5,3,5,5,4,3,6,5,5,3,5,5],[4,6,5,3,5,3,5,4,5,4,5,4,6,4,4,4,5,5],[6,6,5,4,5,4,5,4,5,6,5,3,6,5,6,4,5,6],[4,5,5,3,4,4,5,3,4,5,4,3,5,5,4,3,4,5]];
{ const H = {}; for (let h = 1; h <= 18; h++) H[h] = S.map(p => p[h - 1]);
  const r = mk(4, {}, H, { ch: [13, 11, 19, 11], x: { 7: { snake: [0] } } }); r.games = [{ k: 'nassau', net: true, unit: '$', stake: 5, teams: true, sides: 1 }, { k: 'skins', net: true, unit: '$', stake: 2 }, { k: 'snake', unit: '$', stake: 2 }];
  const t = E.totals(r); eq(t.$, [7, 21, -49, 21]); eq(E.settle(t.$).map(x => [x.f, x.t, x.a]), [[2, 1, 21], [2, 3, 21], [2, 0, 7]]);
  const e = JSON.parse(JSON.stringify(r)); for (let h = 9; h <= 18; h++) delete e.holes[h]; eq(E.totals(e).$, [-26, 2, -18, 42]); }
// Stroke play: 3 way, tied winners split; three bets
eq(m(3, { k: 'stroke' }, { 1: [4, 4, 5] }), [0.5, 0.5, -1]); eq(m(2, { k: 'stroke', three: true }, { 1: [4, 5], 10: [5, 4], 11: [5, 4] }), [-1, 1]);
eq(m(2, { k: 'stroke', net: true }, { 1: [5, 5], 2: [6, 6] }, { ch: [1, 0] }), [1, -1]);
// Match, everyone v everyone
eq(m(3, { k: 'match', stake: 5 }, { 1: [4, 5, 5], 2: [5, 5, 6] }), [10, 0, -10]); eq(m(2, { k: 'match' }, { 1: [4, 5], 2: [6, 5] }), [0, 0]);
// Nassau: win front and total, lose back = +1. Auto press: B 2 down after 2, press from 3 won by B
eq(m(2, { k: 'nassau', stake: 5 }, { 1: [4, 5], 2: [4, 5], 10: [5, 4] }), [5, -5]);
eq(m(2, { k: 'nassau', press: 'auto' }, { 1: [4, 5], 2: [4, 5], 3: [5, 4] }), [1, -1]); // front +1, total +1, press -1
eq(m(2, { k: 'nassau', press: 'auto' }, { 1: [4, 5], 2: [4, 5], 3: [4, 5], 4: [4, 5] }), [3, -3]); // front, total and the press from 3; the press from 5 has not started
eq(m(2, { k: 'nassau', press: 'hand' }, { 1: [4, 5], 2: [5, 4], 3: [5, 4] }, { x: { 2: { press: { t: 1 } } } }), [-3, 3]);
// Skins: 1 and 2 tied, 3 won = three skins; carry off; unwon at the end
eq(m(3, { k: 'skins', stake: 2 }, { 1: [4, 4, 5], 2: [4, 4, 4], 3: [3, 4, 4], 4: [4, 4, 4] }), [12, -6, -6]); eq(m(2, { k: 'skins', carry: false }, { 1: [4, 4], 2: [3, 4] }), [1, -1]);
// Stableford: par 4s. bogey 1, par 2, birdie 3 ; modified
eq(m(2, { k: 'stableford', point: true }, { 1: [3, 5], 3: [4, 7] }), [4, -4]); eq(m(2, { k: 'stableford', point: true, mod: true }, { 1: [3, 5], 3: [4, 7] }), [6, -6]);
// Quota: 18 pars = 36 points. A off 0 is level, B off 13 makes 26 = +3
{ const H = {}; for (let h = 1; h <= 18; h++) H[h] = [c.par[h - 1], c.par[h - 1] + (h <= 10 ? 1 : h <= 18 ? 0 : 0)]; const r = mk(2, { k: 'quota', net: true }, H, { ch: [0, 13] }), P = E.play(r, r.games[0]); eq(P.m, [-1, 1]); eq(P.lines[1], ['B · target 23', '26 points (+3)']); }
// Bingo Bango Bongo with and without the sweep
eq(m(3, { k: 'bbb' }, { 1: [4, 4, 4] }, { x: { 1: { bbb: [0, 0, 1] } } }), [3, 0, -3]); eq(m(2, { k: 'bbb', sweep: true }, { 1: [4, 4] }, { x: { 1: { bbb: [0, 0, 0] } } }), [6, -6]);
// Rabbit: caught by A, loosed by B on 2, caught by B on 3, held after 9. Second nine loose.
{ const H = { 1: [3, 4, 4], 2: [4, 3, 4], 3: [4, 3, 4] }; for (let h = 4; h <= 9; h++) H[h] = [4, 4, 4]; eq(m(3, { k: 'rabbit' }, H), [-1, 2, -1]); eq(m(3, { k: 'rabbit' }, { 1: [3, 4, 4], 2: [4, 3, 4] }), [0, 0, 0]); eq(m(3, { k: 'rabbit', steal: true }, { 1: [3, 4, 4], 2: [4, 3, 4] }), [-1, 2, -1]);
  const L = {}; for (let h = 1; h <= 9; h++) L[h] = [4, 4, 4]; L[10] = [3, 4, 4]; eq(m(3, { k: 'rabbit' }, L), [4, -2, -2]); }
// Hammer: $2 hole, one accepted = 4; hammered back = 8; declined = value before; tie carries
eq(m(2, { k: 'hammer', stake: 2 }, { 1: [3, 4] }, { x: { 1: { hammer: [{ by: 0, ok: true }] } } }), [4, -4]); eq(m(2, { k: 'hammer', stake: 2 }, { 1: [3, 4] }, { x: { 1: { hammer: [{ by: 0, ok: true }, { by: 1, ok: true }] } } }), [8, -8]);
eq(m(2, { k: 'hammer', stake: 2 }, { 1: [5, 4] }, { x: { 1: { hammer: [{ by: 0, ok: false }] } } }), [2, -2]); eq(m(2, { k: 'hammer' }, { 1: [4, 4], 2: [4, 5] }), [2, -2]); eq(m(2, { k: 'hammer' }, { 1: [] }, { x: { 1: { hammer: [{ by: 0, ok: false }] } } }), [1, -1]); eq(m(2, { k: 'hammer', tiepay: false }, { 1: [4, 4], 2: [4, 5] }), [1, -1]);
eq(m(4, { k: 'hammer' }, { 1: [3, 6, 4, 4] }), [1, 1, -1, -1]);
// Nines and Split Sixes, with ties
const d3 = p => p.map(a => p.reduce((s, b) => s + a - b, 0));
for (const [v, a, b] of [[[4, 5, 6], [5, 3, 1], [4, 2, 0]], [[4, 4, 5], [4, 4, 1], [3, 3, 0]], [[4, 5, 5], [5, 2, 2], [4, 1, 1]], [[4, 4, 4], [3, 3, 3], [2, 2, 2]]]) { eq(m(3, { k: 'nines' }, { 1: v }), d3(a)); eq(m(3, { k: 'split6' }, { 1: v }), d3(b)); }
eq(m(3, { k: 'nines', sweep: true }, { 1: [4, 6, 6] }), d3([9, 0, 0]));
// Three-player Wolf: pair wins 1 each; alone wins 2 (Wolf alone, or the player left out)
eq(m(3, { k: 'wolf3' }, { 1: [4, 6, 5] }, { x: { 1: { wolf: 1 } } }), d3([1, 1, 0])); eq(m(3, { k: 'wolf3' }, { 1: [5, 6, 4] }, { x: { 1: { wolf: 1 } } }), d3([0, 0, 2])); eq(m(3, { k: 'wolf3' }, { 1: [4, 5, 5] }, { x: { 1: { wolf: 'lone' } } }), d3([2, 0, 0]));
// Two against one, whole round and rotating
eq(m(3, { k: 'two1', solo: 0, stake: 5 }, { 1: [4, 5, 5] }), [10, -5, -5]); eq(m(3, { k: 'two1', solo: 0, stake: 5 }, { 1: [5, 4, 6] }), [-10, 5, 5]); eq(m(3, { k: 'two1', solo: 0, rot: true }, { 1: [4, 5, 5], 7: [5, 3, 5] }), [1, 1, -2]);
// Banker: A banks hole 1. B bets 3 and doubles, banker doubles back: 12. C bets 2: 4 with the double back. A beats B, loses to C
eq(m(3, { k: 'banker', stake: 1, max: 5 }, { 1: [4, 5, 3] }, { x: { 1: { banker: { bets: [0, 3, 2], dbl: [false, true, false], back: true } } } }), [8, -12, 4]);
eq(m(3, { k: 'banker', stake: 1, max: 5, triple: true }, { 4: [3, 4, 3] }, { x: { 4: { banker: { bets: [0, 2, 1], dbl: [false, true, true] } } } }), [6, -6, 0]);
{ const r = mk(3, { k: 'banker', stake: 1, max: 5, next: 'low' }, { 1: [4, 5, 3], 2: [5, 5, 5] }); const P = E.play(r, r.games[0]); eq([P.role[1], P.role[2], P.role[3]], [0, 2, 2]); }
// Defender
eq(m(3, { k: 'defender' }, { 1: [3, 4, 4] }), d3([3, -1, -1])); eq(m(3, { k: 'defender' }, { 1: [4, 4, 5] }), d3([1.5, -.5, -.5])); eq(m(4, { k: 'defender' }, { 1: [5, 4, 5, 6] }), d3([-3, 1, 1, 1]));
// Wolf: pair 2 each, lone win 3, lone loss 1 each, blind doubles, tie nothing; last place is Wolf on 17
eq(m(4, { k: 'wolf' }, { 1: [5, 4, 5, 5] }, { x: { 1: { wolf: 1 } } }), d3([2, 2, 0, 0])); eq(m(4, { k: 'wolf' }, { 1: [3, 4, 5, 5] }, { x: { 1: { wolf: 'lone' } } }), d3([3, 0, 0, 0])); eq(m(4, { k: 'wolf' }, { 1: [5, 4, 5, 5] }, { x: { 1: { wolf: 'blind' } } }), d3([0, 2, 2, 2])); eq(m(4, { k: 'wolf' }, { 1: [4, 4, 5, 5] }, { x: { 1: { wolf: 'lone' } } }), [0, 0, 0, 0]);
{ const r = mk(4, { k: 'wolf' }, { 1: [5, 4, 5, 5] }, { x: { 1: { wolf: 1 } } }), P = E.play(r, r.games[0]); eq([1, 2, 3, 4, 5, 16, 17, 18].map(h => P.role[h]), [0, 1, 2, 3, 0, 3, 2, 2]); const q = mk(4, { k: 'wolf' }, { 1: [4, 4, 4, 4] }); eq(E.play(q, q.games[0]).need, [[1, "the Wolf's choice"]]); }
// Team games: A,B v C,D
eq(m(4, { k: 'bestball', ver: 'match', stake: 5 }, { 1: [4, 6, 5, 5] }), [5, 5, -5, -5]); eq(m(4, { k: 'bestball', ver: 'stroke' }, { 1: [4, 6, 5, 5], 2: [8, 8, 5, 5] }), [-1, -1, 1, 1]);
eq(m(4, { k: 'highlow' }, { 1: [4, 6, 5, 5] }), [0, 0, 0, 0]); eq(m(4, { k: 'highlow' }, { 1: [4, 5, 5, 6] }), [2, 2, -2, -2]); eq(m(4, { k: 'lowtotal' }, { 1: [4, 6, 5, 5] }), [1, 1, -1, -1]);
eq(m(4, { k: 'vegas' }, { 1: [4, 5, 6, 5] }), [11, 11, -11, -11]); eq(E.vegasNum([5, 10]), 105); eq(m(4, { k: 'vegas', flip: true }, { 1: [3, 5, 6, 5] }), [30, 30, -30, -30]); eq(m(4, { k: 'vegas', flip: true, cap: 20 }, { 1: [3, 5, 6, 5] }), [20, 20, -20, -20]);
// Sixes: AB v CD, then AC v BD, then AD v BC
eq(m(4, { k: 'sixes' }, { 1: [3, 4, 4, 4], 7: [3, 4, 4, 4], 13: [3, 4, 4, 4] }), [3, -1, -1, -1]);
// Acey Deucey: rules-book example, ties, carry
eq(m(4, { k: 'acey', stake: 2, stake2: 1 }, { 1: [3, 4, 4, 5] }), [7, -1, -1, -5]); eq(m(4, { k: 'acey', stake: 2, stake2: 1 }, { 1: [3, 3, 4, 5] }), [1, 1, 1, -3]); eq(m(4, { k: 'acey', stake: 2, stake2: 1, carry: true }, { 1: [3, 3, 5, 5], 2: [4, 5, 5, 6] }), [14, -2, -2, -10]);
// Umbrella: sweep on 10 = 100; split hole; flat
eq(m(4, { k: 'umbrella' }, { 10: [3, 4, 5, 5] }, { x: { 10: { gir: [true, true, false, false] } } }), [100, 100, -100, -100]); eq(m(4, { k: 'umbrella' }, { 3: [4, 6, 5, 5] }, { x: { 3: { gir: [true, false, false, true] } } }), [3, 3, -3, -3]); eq(m(4, { k: 'umbrella', flat: true }, { 10: [3, 4, 5, 5] }, { x: { 10: { gir: [true, true] } } }), [10, 10, -10, -10]);
// One-ball formats. Team hcp: scramble 10/20 = 3.5+3 = 6.5 -> 7, 14/16 = 4.9+2.4 = 7.3 -> 7; alternate shot 15 v 15; Chapman 6+8=14 v 8.4+6.4=14.8 -> 15
for (const [k, t] of [['scramble', [7, 7]], ['altshot', [15, 15]], ['chapman', [14, 15]]]) { const r = mk(4, { k, net: true }, {}, { ch: [10, 20, 14, 16] }); eq(E.teamStrokes(r).t, t, k); }
eq(m(4, { k: 'chapman', net: true }, { 2: [] }, { ch: [10, 20, 14, 16], ts: { 2: [5, 5] } }), [-1, -1, 1, 1]); eq(m(4, { k: 'scramble', ver: 'nassau' }, { 1: [] }, { ts: { 1: [3, 4] } }), [2, 2, -2, -2]);
// Shamble 85%: 10,20,14,16 -> 9,17,12,14 -> off low 0,8,3,5. Hole 9 (rank 3): B, C, D get one
eq(m(4, { k: 'shamble', net: true }, { 9: [4, 6, 5, 6] }, { ch: [10, 20, 14, 16] }), [0, 0, 0, 0]);
// Side bets
eq(m(3, { k: 'greenie' }, { 4: [3, 4, 4] }, { x: { 4: { greenie: 0 } } }), [2, -1, -1]); eq(m(3, { k: 'greenie' }, { 4: [4, 4, 4] }, { x: { 4: { greenie: 0 } } }), [0, 0, 0]); eq(m(3, { k: 'ctp' }, { 4: [4, 4, 4] }, { x: { 4: { ctp: 0 } } }), [2, -1, -1]); eq(m(3, { k: 'ctp' }, { 4: [4, 4, 4] }, { x: { 4: { ctp: -1 } } }), [0, 0, 0]);
eq(m(2, { k: 'sandy' }, { 1: [4, 5] }, { x: { 1: { sandy: [true, true] } } }), [1, -1]); eq(m(2, { k: 'barkie' }, { 1: [4, 5] }, { x: { 1: { barkie: [true, true] } } }), [1, -1]); eq(m(2, { k: 'chip' }, { 1: [4, 6] }, { x: { 1: { chip: [false, true] } } }), [-1, 1]);
eq(m(2, { k: 'birdie' }, { 1: [3, 4], 2: [5, 3] }), [-1, 1]); eq(m(2, { k: 'ld', holes: [1] }, { 1: [4, 4], 2: [5, 5] }, { x: { 1: { ld: 1 }, 2: { ld: 0 } } }), [-1, 1]); eq(m(3, { k: 'snake', stake: 2 }, { 1: [4, 4, 4], 2: [5, 5, 5] }, { x: { 1: { snake: [0] }, 2: { snake: [1, 2] } } }), [2, 2, -4]);
// Every game has rules and every rule has a game
eq(new Set([...R.flatMap(s => s.g).map(g => g.k), ...R.side.map(x => x[0])]), new Set(Object.keys(E.G)));
eq([2, 3, 4].map(k => Object.keys(E.G).filter(x => !E.G[x].S && E.fits(x, k, '18')).length), [9, 14, 23]);
// Random rounds: money adds to zero, nothing breaks, full or part rounds, any start, plus handicaps
let s = 7; const rnd = k => (s = (s * 1103515245 + 12345) % 2147483648) % k, pick = a => a[rnd(a.length)], bo = () => rnd(2) === 1;
for (let q = 0; q < 6000; q++) {
  const N = 2 + rnd(3), nines = pick(['18', '18', 'front', 'back']), cut = nines !== '18' && bo(), ks = Object.keys(E.G).filter(k => E.fits(k, N, cut ? '18' : nines)), k = pick(ks);
  const g = { k, net: bo(), unit: pick(['$', 'pt']), stake: 1 + rnd(5), stake2: 1, sides: rnd(3), teams: bo(), press: pick(['off', 'hand', 'auto']), ver: pick(['match', nines === '18' || cut ? 'nassau' : 'match', 'stroke']), three: bo(), carry: bo(), mod: bo(), point: bo(), sweep: bo(), steal: bo(), rot: bo(), solo: rnd(3), flip: bo(), cap: pick([0, 20]), flat: bo(), max: 6, next: pick(['order', 'low']), triple: bo(), holes: [2, 13], last: bo() };
  if (k === 'two1' && g.ver === 'stroke') g.ver = 'match';
  const r = { nines, cut, start: pick([1, 10]), players: names.slice(0, N).map(name => ({ name, ch: rnd(40) - 4, adj: rnd(3) - 1 })), games: [g], holes: {} }, o = E.order(r), upto = rnd(o.length + 1), P = () => rnd(N);
  o.forEach((h, i) => { if (i >= upto || rnd(15) === 0) return; r.holes[h] = { s: names.slice(0, N).map(() => 2 + rnd(7)), ts: [3 + rnd(3), 3 + rnd(3)], x: { bbb: [P(), P(), -1], wolf: pick([(i + 1) % N, 'lone', 'blind']), hammer: bo() ? [{ by: rnd(2), ok: bo() }] : [], press: { t: rnd(2) }, banker: { bets: [2, 3, 4, 5], dbl: [bo(), bo(), bo(), bo()], back: bo() }, gir: [bo(), bo(), bo(), bo()], greenie: P(), ctp: P(), ld: P(), sandy: [bo(), bo()], barkie: [bo()], chip: [bo()], snake: bo() ? [P()] : [] } }; });
  const t = E.totals(r), v = t[g.unit]; A(v.every(Number.isFinite), k); A(Math.abs(v.reduce((a, b) => a + b, 0)) < 0.03, k + ' ' + v); A(Math.abs(t.$.reduce((a, b) => a + b, 0)) < 1e-6);
  const pay = E.settle(t.$), b = [...t.$]; pay.forEach(x => { b[x.f] += x.a; b[x.t] -= x.a; }); A(b.every(x => Math.abs(x) < 0.005)); A(pay.length < N); A(t.games[0].lines.every(l => l.every(z => !/undefined|NaN/.test(z))), k + JSON.stringify(t.games[0].lines));
}
// Started as 18, finished as 9: finished bets stand, the rest are called off.
{ const cut = (N, g, H, o = {}) => m(N, g, H, { ...o, r: { nines: 'front', cut: true, ...(o.r || {}) } }), nine = f => Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map(h => [h, f(h)]));
  const a = nine(h => h <= 3 ? [4, 5] : [5, 5]); // player 1 is 3 up after three holes
  eq(m(2, { k: 'nassau', stake: 5 }, a), [10, -10]); eq(cut(2, { k: 'nassau', stake: 5 }, a), [5, -5]);
  eq(cut(2, { k: 'nassau', stake: 5, press: 'auto' }, a), [10, -10]); // the press from 3 was won too
  eq(cut(2, { k: 'nassau', stake: 5, press: 'hand' }, { ...a, 9: [6, 5] }, { x: { 9: { press: { t: 1 } } } }), [0, 0]);
  eq(cut(2, { k: 'stroke', three: true, stake: 5 }, a), [5, -5]);
  eq(cut(4, { k: 'sixes', stake: 5 }, nine(h => h <= 6 ? [4, 5, 5, 5] : [5, 5, 5, 4])), m(4, { k: 'sixes', stake: 5 }, Object.fromEntries([1, 2, 3, 4, 5, 6].map(h => [h, [4, 5, 5, 5]]))));
  eq(cut(3, { k: 'two1', rot: true }, nine(h => h <= 6 ? [4, 5, 5] : [5, 4, 5])), [2, -1, -1]);
  const w = { k: 'wolf', last: true }, W = nine(() => [4, 5, 5, 5]), X = { x: nine(() => ({ wolf: 'lone' })) }; eq(cut(4, w, W, X), m(4, w, W, X)); // hole 9 keeps the Wolf it was played with
}
console.log(n + ' worked answers and 6000 random rounds pass');
