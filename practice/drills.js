/* Crow Practice: drill catalog and weekly plan builder.
 * Every game comes from Scott's own program: Skills Tracker v2, Short Game System v1 (Dec 10),
 * Parker McLachlin (technique), Phil Kenyon (putting), the Titleist program (swing).
 * No new swing drills: the one-program rule holds until the Jan 9-16 reassessment.
 */
(function (root) {
  'use strict';

  // up: true when a higher score is better. targets: [level 1, level 2, level 3]. null = set from first score.
  const GAMES = [
    // Greenside bunker (S5)
    { id: 'line', name: 'Line drill', leaks: ['S5'], part: 'Build', where: 'Bunker', min: 8, balls: 15, hard: 15,
      how: 'Draw a line in the sand. 10 swings with no ball, entering just behind the line, then 5 balls on the line. Firm sand: shaft forward. Soft sand: shaft upright, face open.',
      unit: 'out first try, of 5', up: true, targets: [3, 4, 5], src: 'Short Game System, Session R' },
    { id: 'bunker8', name: 'Bunker 8', leaks: ['S5'], part: 'Play', where: 'Bunker', min: 12, balls: 8, hard: 8,
      how: 'One ball at a time, new spot every ball: 3 under the high lip, 3 normal, 2 from the back. Par-2 scale: inside 2 paces = 2, on the green = 3, off the green = 4, still in = 5.',
      unit: 'over par', up: false, targets: [10, 8, 6], src: 'Short Game System, Session R; GolfWRX bunker data (low confidence)' },
    { id: 'bunker5', name: 'Bunker five to a flag', leaks: ['S5'], part: 'Pressure', where: 'Practice bunker', min: 8, balls: 5, hard: 5,
      how: 'Five balls from the practice bunker to one flag, full routine, a different lie each ball. No putting: count the balls that finish inside 2 paces (about 6 ft) of the flag. One try per ball.',
      unit: 'inside 2 paces, of 5', up: true, targets: [null, null, null], src: 'Short Game System scale; sets its own targets from your first score' },

    // Putting 5-10 ft (P2) and 10-20 ft (P3)
    { id: 'p20', name: '20 putts, 6-10 ft', leaks: ['P2'], part: 'Play', where: 'Putting green', min: 10, balls: 20, hard: 0,
      how: 'Move after every putt: new hole, new break, 6 to 10 feet. Full routine every putt.',
      unit: 'made, of 20', up: true, targets: [12, 14, 16], src: 'Short Game System, Session S; Kenyon' },
    { id: 'gate6', name: 'G08 Gate 6 ft', leaks: ['P2', 'P1'], part: 'Build', where: 'Putting green or home', min: 6, balls: 10, hard: 0,
      how: 'Putt to a hole from 6 feet. Push two tees in the ground about 1 foot in front of the ball, on your start line, just wider than the ball. 10 putts: count the ones that roll through the gate without touching a tee (holed or not). Note the miss side.',
      unit: 'through the gate, of 10', up: true, targets: [null, null, null], src: 'Skills Tracker G08; Kenyon start line' },
    { id: 'ladder', name: 'G09 Ladder putts', leaks: ['P3', 'P4'], part: 'Play', where: 'Putting green', min: 10, balls: 9, hard: 0,
      how: '3 balls each from 10, 20 and 30 feet. Score the finish distance; on soft greens the ball should finish short of the hole, not past.',
      unit: 'finish-distance score', up: false, targets: [null, null, null], src: 'Skills Tracker G09; Kenyon' },
    { id: 'g10', name: 'G10 100-foot test', leaks: ['P2', 'P3'], part: 'Test', where: 'Quiet putting green', min: 20, balls: 20, hard: 0,
      how: 'Feet holed from 5, 10, 15 and 20 feet at five holes (20 putts, max 250). 12 minutes of calibration first.',
      unit: 'feet holed', up: true, targets: [78, 90, 100], src: 'Skills Tracker G10' },

    // Approach 125-150 (A3), 150-175 (A4), 175+ (A5)
    { id: 'cold5', name: 'Cold-start five', leaks: ['A3', 'A4'], part: 'Test', where: 'Range, every swing session', min: 5, balls: 5, hard: 0, swings: 5,
      how: 'Five 7-irons, no warm-up balls, towel 4 inches behind. A good one: carry 143-157, within 10 yds of the line, smash 1.32+, towel untouched.',
      unit: 'good shots, of 5', up: true, targets: [2, 4, 5], src: 'Titleist program checkpoint' },
    { id: 'g03', name: 'G03 Iron transfer', leaks: ['A3', 'A4', 'A5'], part: 'Play', where: 'Range with targets', min: 12, balls: 15, hard: 0, swings: 15, after: '2027-01-16',
      how: '15 balls in your leak\'s distance band, changing club and target every ball, full routine. Count balls within 15 yds of the target, and note how many finish short.',
      howFor: {
        A3: '15 balls between 125 and 150 yds. Rotate three targets: about 125 (PW), 135 (9-iron) and 145 (8-iron), a new club and target every ball, full routine. Count balls within 15 yds of the target, and note how many finish short.',
        A4: '15 balls between 150 and 175 yds. Rotate three targets: about 155 (7-iron), 165 (6-iron) and 175 (5-iron), a new club and target every ball, full routine. Count balls within 15 yds, and note how many finish short.',
        A5: '15 balls beyond 175 yds. Rotate targets at about 180 (5-iron), 190 (7-wood) and 200 (5-wood), a new club and target every ball, full routine. Count balls within 15 yds, and note how many finish short.',
      },
      unit: 'within 15 yds, of 15', up: true, targets: [null, null, null], src: 'Skills Tracker G03' },
    { id: 'crowp3', name: 'Crow par 3s', leaks: ['A4', 'A5'], part: 'Pressure', where: 'Rapsodo at home', min: 10, balls: 8, hard: 0, swings: 8, after: '2027-01-16',
      how: 'Rapsodo closest to the pin at the yardages of Crow\'s par 3s, one ball each, full routine. Score the average distance from the pin.',
      unit: 'average feet from pin', up: false, targets: [null, 92, 82], src: 'Shot Scope proximity: 10-handicap 92 ft from 150-200 yds' },

    // Wedges (A1, A2)
    { id: 'g05', name: 'G05 Wedge ladder', leaks: ['A1', 'A2'], part: 'Play', where: 'Range or Stack at home', min: 12, balls: 12, hard: 0, swings: 12,
      how: '12 balls to 4 targets between 50 and 110 yds, using the wedge matrix swing lengths. Count balls within 10 yds.',
      unit: 'within 10 yds, of 12', up: true, targets: [null, 6, 8], src: 'Skills Tracker G05; Stack Wedge Premier' },

    // Short game (S1, S2, S4)
    { id: 'tenhole', name: 'Ten-hole up and down', leaks: ['S1', 'S2'], part: 'Play', where: 'Short-game green', min: 14, balls: 10, hard: 0,
      how: 'One ball, new spot every hole, within 3 paces of the green, fringe or light rough. Chip or putt, hole out.',
      unit: 'over par', up: false, targets: [null, 7, 5], src: 'Golf Digest test: mid-handicap 7-9 over, single digit 4-6' },
    { id: 'par18', name: 'Par 18', leaks: ['S1', 'S2', 'S4'], part: 'Play', where: 'Short-game green', min: 19, balls: 9, hard: 3,
      how: '9 holes: 3 easy (putter from the fringe), 3 medium (chip from light rough, ball toss first), 3 hard (20-40 yds from rough). One ball, hole out.',
      unit: 'score', up: false, targets: [20, 18, 17], src: 'Short Game System, Session M; Practical Golf' },
    { id: 'rough8', name: 'Rough 8', leaks: ['S2', 'S4'], part: 'Play', where: 'Range rough', min: 10, balls: 8, hard: 8,
      how: 'Drop 8 balls, do not place them. 4 sitting down (58, face open, splash like a bunker shot, full finish), 4 sitting up (56, let the bounce glide). 15 to 50 yds. Par-2 scale.',
      unit: 'over par', up: false, targets: [null, null, null], src: 'Short Game System, Session R; Parker' },
    { id: 'long5', name: 'Long up-and-down five', leaks: ['S4'], part: 'Pressure', where: 'Short-game green', min: 12, balls: 5, hard: 5,
      how: 'Five balls 25 to 50 yds from rough, one at a time, hole out.',
      unit: 'up and downs, of 5', up: true, targets: [0, 1, 2], src: 'Short Game System; Shot Scope: 10-handicap 20% from 25-50 yds' },
    { id: 'ladder56', name: 'Parker charting ladder', leaks: ['S4'], part: 'Build', where: 'Short-game green', min: 10, balls: 9, hard: 0,
      how: '56 degree, 3 balls each at 20, 30 and 40 yds. Pick a landing spot first, then pace where each ball landed.',
      unit: 'within 2 paces of the spot, of 9', up: true, targets: [null, null, null], src: 'Parker McLachlin' },
    { id: 'holeout', name: 'Hole-out finisher', leaks: ['S1', 'S2', 'S4'], part: 'Pressure', where: 'Any green', min: 5, balls: 12, hard: 0,
      how: 'One simple chip, full routine every time, stay until one goes in.',
      unit: 'attempts', up: false, targets: [12, 10, 8], src: 'Short Game System' },

    // Tee (T1, T2)
    { id: 'g01', name: 'G01 Driver corridor', leaks: ['T1', 'T2'], part: 'Test', where: 'Range with radar', min: 8, balls: 10, hard: 0, swings: 10,
      how: '10 drivers, full routine, a 30-yd corridor. Count drives that finish inside it.',
      unit: 'in the corridor, of 10', up: true, targets: [5, 8, 9], src: 'Program tee gate' },
  ];

  // Course rules switched on by what the data shows. Each returns text or null.
  const RULES = [
    l => (l.area === 'Approach' && l.miss.total >= 8 && l.miss.short / l.miss.total >= 0.6)
      ? `${l.name}: ${l.miss.short} of ${l.miss.total} misses finished short. Take one more club.` : null,
    l => (l.area === 'Approach' && l.miss.total >= 12 && l.miss.left / l.miss.total >= 0.55)
      ? `${l.name}: ${l.miss.left} of ${l.miss.total} misses went left. Aim at the right half of the green.` : null,
    l => (l.id === 'S5' && l.cost < -0.5)
      ? 'Bunkers cost you the most. On approaches and chips, aim away from greenside sand, even if it means a longer putt.' : null,
    l => (l.id === 'T1' && l.cost < -0.4)
      ? 'Tee trouble is a top leak. Tee on the side of the trouble, aim away, and take the safe club on tight holes.' : null,
  ];

  // Level for a game from its log: start at 1; two scores in a row at the next level's target move up; three misses of the current target move down.
  function levelFor(game, log) {
    const scores = (log || []).filter(e => e.game === game.id).map(e => e.score);
    // Missing targets come from the first score: level 2 = 15% better, level 3 = 30% better.
    const base = scores.length ? scores[0] : null;
    const better = f => base == null ? null : +(game.up ? base * (1 + f) : base * (1 - f)).toFixed(1);
    const T = [game.targets[0] ?? base, game.targets[1] ?? better(0.15), game.targets[2] ?? better(0.30)];
    let lvl = 1;
    const meets = (s, t) => t == null ? false : (game.up ? s >= t : s <= t);
    let upRun = 0, downRun = 0;
    scores.forEach(s => {
      const next = T[lvl] ?? null, cur = T[lvl - 1] ?? null;
      if (lvl < 3 && meets(s, next)) { upRun++; downRun = 0; if (upRun >= 2) { lvl++; upRun = 0; } }
      else if (cur != null && !meets(s, cur)) { downRun++; upRun = 0; if (downRun >= 3 && lvl > 1) { lvl--; downRun = 0; } }
      else { upRun = 0; downRun = 0; }
    });
    return { level: lvl, target: T[lvl - 1], targets: T, best: scores.length ? (game.up ? Math.max(...scores) : Math.min(...scores)) : null, last: scores[scores.length - 1] ?? null, n: scores.length };
  }

  // Build this week: top 3 leaks get practice minutes in proportion to their cost; putting keeps a floor.
  function buildPlan(ranked, log, opts) {
    const o = Object.assign({ minutes: 150, today: new Date().toISOString().slice(0, 10), top: 3, floor: 0.15 }, opts || {});
    const drillable = ranked.leaks.filter(l => l.cost < -0.15 && GAMES.some(g => g.leaks.includes(l.id)));
    const top = drillable.slice(0, o.top);
    const totalCost = top.reduce((a, l) => a - l.cost, 0) || 1;
    const items = top.map(l => {
      const share = (-l.cost) / totalCost;
      const games = GAMES.filter(g => g.leaks.includes(l.id)).map(g => {
        const lock = g.after && o.today < g.after;
        return Object.assign({ locked: !!lock }, g, levelFor(g, log), { how: (g.howFor && g.howFor[l.id]) || g.how });
      });
      return { leak: l, share, minutes: Math.round(share * o.minutes * (1 - o.floor) / 5) * 5, games };
    });
    const rules = ranked.leaks.map(l => RULES.map(f => f(l)).filter(Boolean)).flat();
    // One line for "take one more club" across distance bands.
    const shortOnes = rules.filter(r => r.endsWith('Take one more club.'));
    if (shortOnes.length > 1) {
      const appr = ranked.leaks.filter(l => l.area === 'Approach');
      const sh = appr.reduce((a, l) => a + l.miss.short, 0), tot = appr.reduce((a, l) => a + l.miss.total, 0);
      const merged = `Approaches: ${sh} of ${tot} missed greens finished short, in ${shortOnes.length} distance bands. Take one more club.`;
      const keep = rules.filter(r => !r.endsWith('Take one more club.'));
      keep.splice(1, 0, merged); rules.length = 0; rules.push(...keep);
    }
    return { items, rules, puttingFloor: Math.round(o.minutes * o.floor / 5) * 5, notDrilled: ranked.leaks.filter(l => l.cost < -0.15 && !GAMES.some(g => g.leaks.includes(l.id))) };
  }

  const api = { GAMES, RULES, levelFor, buildPlan };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CrowDrills = api;
})(typeof window !== 'undefined' ? window : this);
