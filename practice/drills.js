/* Grind: drill catalog and weekly plan builder.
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


  // Tap-for-detail content and where each game fits in the week.
  // slot: green = putting/chipping green (Mon big green, Thu after PT, Sat) · sgrange = range bunker and rough area (Wed)
  //       swing = Tue/Wed swing sessions · home = Rapsodo, Stack or home putting
  const DETAIL = {
    line: { slot: 'sgrange',
      setup: 'Practice bunker, flat lie. Draw a straight line in the sand with the club, at right angles to your target. 58 degree wedge.',
      steps: ['Set up with the line in the middle of your stance.', 'Firm or wet sand: shaft leaning forward. Soft sand: shaft upright and face open.', 'Make 10 swings with no ball. The club should enter the sand just behind the line, every time.', 'Then set 5 balls on the line, one at a time, and hit each one out with the same swing. Full finish.'],
      score: 'Count the 5 balls that get out of the bunker on the first try.',
      why: 'Bunkers are your biggest leak. Most bunker disasters come from the club entering the sand in the wrong place. This grooves the entry point first.',
      faults: ['Entering behind the line: ball stays in. Shift weight a little more to your front foot.', 'Hitting the line or the ball first: ball flies the green. Keep the shaft lean, do not scoop.', 'Stopping the swing at impact: always finish full.'] },
    bunker8: { slot: 'sgrange',
      setup: 'Range bunker with the target green and flag. 58 degree. 8 balls.',
      steps: ['Ball 1-3: under the high lip. Getting out is the whole job; aim at the widest part of the green.', 'Ball 4-6: normal lie in the middle of the bunker.', 'Ball 7-8: from the back of the bunker, longer shot.', 'One ball at a time, new spot every ball, full routine every ball. Read the sand: firm = shaft forward, soft = shaft upright, face open.'],
      score: 'Each ball: inside 2 paces of the flag = 2, on the green = 3, out but off the green = 4, still in the bunker = 5. Add up and subtract 16 (par) to get over par.',
      why: 'Changing lie and distance every ball is what happens on the course. It builds the read-the-lie, pick-the-setup habit, not just one groove.',
      faults: ['Same setup for every lie: check firm or soft before each ball.', 'Aiming at the flag under the high lip: the lie decides, not the flag.'] },
    bunker5: { slot: 'sgrange',
      setup: 'Practice bunker and one flag on the target green. 5 balls.',
      steps: ['Full routine: read the lie, pick the setup, one rehearsal swing outside the bunker.', 'One ball, one try. A different lie each ball.', 'No re-hits.'],
      score: 'Count the balls that finish inside 2 paces (about 6 ft) of the flag.',
      why: 'Pressure version of the bunker work. Inside 6 feet is a makeable putt, so this is your up-and-down rate without needing to putt.',
      faults: ['Rushing the routine because it is "just practice": the routine is the point.'] },
    p20: { slot: 'green',
      setup: 'Putting green, 5 to 6 holes. 1 ball (or 2). Tees to mark 6, 8 and 10 feet.',
      steps: ['Pick a hole and a distance between 6 and 10 feet, with some break.', 'Full routine: read from below the hole, pick a start line, two practice strokes, putt.', 'Move to a new hole and a new distance after every putt. Never the same putt twice.', '20 putts.'],
      score: 'Count the putts made, out of 20.',
      why: 'Putts from 5 to 10 feet are your second-biggest leak. Changing the putt every time trains reading and speed together, the way it happens on the course.',
      faults: ['Staying on one hole: it feels better but does not transfer.', 'Skipping the read: read every putt like it counts.'] },
    gate6: { slot: 'home',
      setup: 'Any flat putt of 6 feet, or a hole on the practice green. Two tees.',
      steps: ['Pick your start line.', 'Push two tees into the ground about 1 foot in front of the ball, on that line, just wider than the ball.', 'Putt 10 balls at the hole through the gate.', 'Write down whether misses touched the left or the right tee.'],
      score: 'Count the putts that roll through without touching a tee, holed or not, out of 10.',
      why: 'Start line is the first job on short putts (Kenyon). If the ball does not start on line, nothing else matters.',
      faults: ['Watching the ball off the face: hold your head still until the ball is through the gate.', 'Most misses on one side: that is your face angle; tell the Room.'] },
    ladder: { slot: 'green',
      setup: 'Putting green, one hole. Tees at 10, 20 and 30 feet.',
      steps: ['3 balls from 10 feet, then 3 from 20, then 3 from 30.', 'Full routine on each putt.', 'After each putt, pace how far it finished from the hole.'],
      score: 'Add up the finish distances in feet (holed = 0). Lower is better. On soft greens, a putt that finishes just short beats one that runs past.',
      why: 'Lag putting stops three-putts. This trains distance control at the lengths you face most on approach.',
      faults: ['Decelerating on long putts: make a longer stroke, same rhythm.'] },
    g10: { slot: 'green',
      setup: 'A quiet putting green. Five holes. Tees at 5, 10, 15 and 20 feet from each. Calibrate for 12 minutes first.',
      steps: ['At each hole, putt once from 5, 10, 15 and 20 feet.', '20 putts in all.'],
      score: 'Add up the feet of every putt you hole (a holed 15-footer = 15). Maximum 250.',
      why: 'Your benchmark putting test, once a month. It shows whether the 5-10 ft work is paying off.',
      faults: ['Testing on a busy green: wait for a quiet one, the score is only useful when conditions match.'] },
    cold5: { slot: 'swing',
      setup: 'First thing in a swing session, no warm-up balls. 7-iron. Towel 4 inches behind the ball. Alignment stick, launch monitor squared to it.',
      steps: ['Do your Titleist body warm-up, but hit no balls.', 'Hit five 7-irons, full routine each.', 'Write down carry, direction from the line, smash factor and whether the towel was touched.'],
      score: 'A good shot: carry 143-157, within 10 yards of the line, smash 1.32 or more, towel untouched. Count the good ones out of 5.',
      why: 'On the course every first swing on a hole is cold, with no do-over. This measures that swing before warm-up balls flatter it. It is a test, not practice.',
      faults: ['Hitting "just one" warm-up ball first: it is no longer a cold test.'] },
    g03: { slot: 'swing',
      setup: 'Range with flags at known yardages, or Rapsodo. Three clubs that cover your leak band.',
      steps: ['Pick three targets inside the leak band (the app lists them).', 'Hit one ball to the first target, then switch club and target.', 'Full routine every ball. 15 balls.', 'Note where each miss finished: short, long, left or right.'],
      score: 'Count the balls within 15 yards of their target, out of 15, and how many finished short.',
      why: 'Your approach misses finish short 4 times out of 5. Changing club every ball, the way you play, shows whether the club you pick actually reaches.',
      faults: ['Hitting several in a row with one club: switch every ball.'] },
    crowp3: { slot: 'home',
      setup: 'Rapsodo at home. Set targets at the yardages of Crow\'s par 3s.',
      steps: ['One ball per hole, at that hole\'s yardage, full routine.', 'Play all of Crow\'s par 3s, then repeat.', '8 balls.'],
      score: 'Average distance from the pin in feet. Lower is better.',
      why: 'Long approaches into par 3s. This turns range work into the shots you actually face at Crow.',
      faults: [] },
    g05: { slot: 'home',
      setup: 'Range or Stack at home. 48 and 56 degree wedges. Four targets between 50 and 110 yards.',
      steps: ['Use your wedge matrix swing lengths (9, 10 and 11 o\'clock).', 'Hit 12 balls, rotating through the four targets.', 'Pick the club and swing length before each ball.'],
      score: 'Count balls within 10 yards of the target, out of 12.',
      why: 'Partial wedges are a guess until each swing length has a number. This tests those numbers.',
      faults: ['Changing speed instead of swing length: keep the rhythm the same.'] },
    tenhole: { slot: 'green',
      setup: 'Short-game green. 1 ball, putter and wedges.',
      steps: ['Drop the ball within 3 paces of the green: fringe or light rough. Use slopes for uphill and downhill.', 'Chip or putt, then hole out.', 'Move to a new spot every hole. 10 holes.'],
      score: 'Total strokes minus 20 (par 2 each). Mid-handicaps finish 7-9 over, single digits 4-6 over.',
      why: 'A published test with handicap benchmarks for the up-and-downs that decide your score.',
      faults: ['Always picking the same club: use the lie table on your card.'] },
    par18: { slot: 'green',
      setup: 'Short-game green where you can chip. 1 ball.',
      steps: ['3 easy holes: putter from the fringe.', '3 medium holes: chip from light rough. Toss a ball underhand first to see the flight and roll you need.', '3 hard holes: 20 to 40 yards from rough, 56 or 58 by the lie table.', 'One ball per hole, hole out every time.'],
      score: 'Total strokes for 9 holes. Par is 18. Your baseline is 20.',
      why: 'A full mix of short-game shots with a score, so you can see progress over weeks.',
      faults: ['Wedges chunked short from rough (your Sept pattern): let the bounce glide, shallow swing.'] },
    rough8: { slot: 'sgrange',
      setup: 'Range rough near the target green. 8 balls, 56 and 58.',
      steps: ['Drop the balls, do not place them.', '4 sitting down: 58, face open, steeper swing, splash through like a bunker shot, full finish.', '4 sitting up: 56, shallow swing, let the bounce glide.', 'Mix distances from 15 to 50 yards. Par-2 scale, one ball at a time.'],
      score: 'Inside 2 paces = 2, on the green = 3, off = 4. Add up and subtract 16 for over par.',
      why: 'Rough lies are most of your missed-green shots. Reading sitting-down from sitting-up picks the right technique.',
      faults: ['Sitting down but using the glide swing: ball comes out dead. Splash it.'] },
    long5: { slot: 'green',
      setup: 'Short-game green with rough 25 to 50 yards out. 5 balls.',
      steps: ['One ball at a time from 25 to 50 yards in the rough.', 'Full routine, then hole out.'],
      score: 'Count the up and downs, out of 5. One is about your level today; two is 10-handicap level.',
      why: 'The 25-50 yard pitch is the weakest distance for every handicap. Holing out adds pressure.',
      faults: [] },
    ladder56: { slot: 'green',
      setup: '56 degree. Targets (towels or tees) as landing spots at 20, 30 and 40 yards.',
      steps: ['Pick a landing spot first, then hit to it.', '3 balls each at 20, 30 and 40 yards.', 'Pace from the landing spot to where each ball landed.'],
      score: 'Count balls landing within 2 paces of the spot, out of 9.',
      why: 'Parker\'s charting: once you know your landing distances, every pitch is a number, not a guess.',
      faults: ['Watching where it rolled instead of where it landed.'] },
    holeout: { slot: 'green',
      setup: 'Any green, a simple chip from just off the edge.',
      steps: ['Full routine every time.', 'Keep chipping from the same spot until one goes in.'],
      score: 'Number of attempts it took. Baseline 12.',
      why: 'Ends every short-game session with focus and a reason to care about each chip.',
      faults: [] },
    g01: { slot: 'swing',
      setup: 'Range with radar. Pick two markers 30 yards apart as a corridor.',
      steps: ['10 drivers, full routine each.', 'Aim at the middle of the corridor.'],
      score: 'Count drives finishing inside the corridor, out of 10.',
      why: 'Tee trouble costs about half a stroke a round. This is the tee gate.',
      faults: ['Aiming at one edge of the corridor to play a miss: aim at the middle.'] },
  };
  GAMES.forEach(g => Object.assign(g, DETAIL[g.id] || {}));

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
    const top = o.topIds ? o.topIds.map(id => ranked.leaks.find(l => l.id === id)).filter(Boolean) : drillable.slice(0, o.top);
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


  // The fixed week from Golf Body Program v2 (Dec 14) and Short Game System v1 (Dec 10).
  // Practice blocks (slot set) get filled with games for the top leaks.
  const WEEK = [
    { day: 'Mon', fixed: ['Titleist body session 1', 'Strength A at the gym (40 min)'], blocks: [{ slot: 'green', min: 60, hardCap: 30, label: 'Short game at Crow (big green, course closed)' }] },
    { day: 'Tue', fixed: ['Titleist body session 2', 'Swing session 1: cold-start five, then the Titleist drills (40 balls)'], blocks: [{ slot: 'swing', min: 5, label: 'Scored in the swing session' }, { slot: 'home', min: 10, label: 'Home, 10 min' }] },
    { day: 'Wed', fixed: ['Titleist body session 3', 'Swing session 2 (40 balls), then Strength B (40 min)', 'Playing nine? Play instead; swing session 2 moves to Saturday at 30 balls'], blocks: [{ slot: 'sgrange', min: 45, hardCap: 30, label: 'Range bunker and rough area' }] },
    { day: 'Thu', fixed: ['Titleist body session 4 before PT', 'PT visit; nothing physical after'], blocks: [{ slot: 'green', min: 25, hardCap: 0, label: 'Putting and chipping only, after PT' }] },
    { day: 'Fri', fixed: ['Elbow warm-up, then 18 holes walked (Shot Scope on)'], blocks: [] },
    { day: 'Sat', fixed: ['Rest, compression boots. No full swings'], blocks: [{ slot: 'green', min: 25, hardCap: 15, label: 'Short game or putting' }] },
    { day: 'Sun', fixed: ['Weigh-in and waist', '18 holes walked', 'Sunday review'], blocks: [] },
  ];
  const PART_ORDER = { Build: 0, Play: 1, Test: 2, Pressure: 3 };

  // This week's days, with the PT day and round days set on the Week tab (S = { pt, rounds, over: { Fri: { fixed, blocks } } }; over wins).
  // PT day swaps with Thursday; round days get the round; default round days without one get short game (Fri) or the review (Sun).
  function weekDays(S) {
    S = Object.assign({ pt: 'Thu', rounds: ['Fri', 'Sun'], over: {} }, S || {});
    const by = d => WEEK.find(x => x.day === d), pt = S.pt;
    return WEEK.map(w => {
      const dow = w.day; let d;
      if (pt === 'none' && dow === 'Thu') d = { fixed: ['Titleist body session 4', 'No PT this week'], blocks: [{ slot: 'green', min: 25, hardCap: 15, label: 'Short game' }] };
      else if (pt !== 'Thu' && pt !== 'none' && dow === pt) d = by('Thu');
      else if (pt !== 'Thu' && pt !== 'none' && dow === 'Thu') { const b = by(pt); d = { fixed: [...b.fixed.map(f => f.replace(/ before PT$/, '')), 'Moved from ' + pt + ' (PT is on ' + pt + ' this week)'], blocks: b.blocks }; }
      else d = w;
      d = { day: dow, fixed: d.fixed.slice(), blocks: d.blocks };
      const isR = S.rounds.includes(dow), hasR = d.fixed.some(f => /holes walked|round walked/.test(f));
      if (isR && !hasR) d = { day: dow, fixed: [...(dow === 'Sun' ? ['Weigh-in and waist'] : []), ...(d.fixed.some(f => /PT visit/.test(f)) ? ['PT visit (check the round with the PT)'] : []), 'Elbow warm-up, then a round walked (Shot Scope on)', ...(dow === 'Sun' ? ['Sunday review'] : [])], blocks: [] };
      else if (!isR && hasR) d = dow === 'Fri' ? { day: dow, fixed: ['No round today'], blocks: [{ slot: 'green', min: 25, hardCap: 15, label: 'Short game or putting (or rest)' }] } : { day: dow, fixed: ['Weigh-in and waist', 'No round today', 'Sunday review'], blocks: [] };
      if (S.over[dow]) d = { day: dow, fixed: S.over[dow].fixed, blocks: S.over[dow].blocks };
      return d;
    });
  }

  function buildWeek(plan, log, today, S) {
    const pool = [];
    const t = today ? Date.parse(today) : Date.now();
    const recentTest = id => (log || []).some(e => e.game === id && t - Date.parse(e.date) < 28 * 864e5);
    plan.items.forEach((it, rank) => it.games.filter(g => !g.locked).forEach(g => pool.push(Object.assign({ rank, leakName: it.leak.name, leakId: it.leak.id }, g))));
    const used = {}; // times each game is used this week
    const days = weekDays(S).map(d => ({ day: d.day, fixed: d.fixed, blocks: d.blocks.map(b => {
      let left = b.min, hard = 0; const games = [];
      const fits = g => g.slot === b.slot && !(g.part === 'Test' && g.id !== 'cold5' && (used[g.id] || recentTest(g.id))) && g.min <= left && (b.hardCap == null || hard + (g.hard || 0) <= b.hardCap);
      // Pass 1: one game per top leak, in leak order. Pass 2: fill remaining time, least-used first.
      [0, 1, 2].forEach(r => { const g = pool.filter(x => x.rank === r && fits(x) && !games.includes(x)).sort((a, c) => (used[a.id] || 0) - (used[c.id] || 0) || PART_ORDER[a.part] - PART_ORDER[c.part])[0]; if (g) { games.push(g); left -= g.min; hard += g.hard || 0; used[g.id] = (used[g.id] || 0) + 1; } });
      let g;
      while ((g = pool.filter(x => fits(x) && !games.includes(x)).sort((a, c) => (used[a.id] || 0) - (used[c.id] || 0) || a.rank - c.rank)[0])) { games.push(g); left -= g.min; hard += g.hard || 0; used[g.id] = (used[g.id] || 0) + 1; }
      // Green sessions end with the hole-out finisher when there is time and a short-game leak is in the top 3.
      const ho = GAMES.find(x => x.id === 'holeout');
      if (b.slot === 'green' && left >= ho.min && plan.items.some(it => it.leak.area === 'Short game') && !games.some(x => x.id === 'holeout')) { games.push(Object.assign({ leakName: 'Finisher' }, ho)); left -= ho.min; }
      // Putting floor: any green block with nothing scheduled gets 20 putts.
      if (b.slot === 'green' && !games.length) { const p = GAMES.find(x => x.id === 'p20'); games.push(Object.assign({ leakName: 'Putting floor' }, p)); left -= p.min; }
      games.sort((a, c) => PART_ORDER[a.part] - PART_ORDER[c.part]);
      return Object.assign({}, b, { games, spare: left, hardShots: hard });
    }) }));
    return days;
  }

  const api = { GAMES, RULES, WEEK, levelFor, buildPlan, buildWeek };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CrowDrills = api;
})(typeof window !== 'undefined' ? window : this);
