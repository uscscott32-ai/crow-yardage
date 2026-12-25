// Grind 9.9: Today screen, strength logging and tests.
// Content comes only from Golf Body Program v2 (Dec 14, 2026) and the training log targets.
// Data: localStorage cp_body, synced to data/body.json in the private data repo (same key as the game log).
'use strict';
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
  const FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const nice = s => { const d = parse(s); return DOW[d.getDay()] + ' ' + MON[d.getMonth()] + ' ' + d.getDate(); };
  const short = s => { const d = parse(s); return MON[d.getMonth()] + ' ' + d.getDate(); };
  const weekStart = s => { const d = parse(s); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return ymd(d); };

  // ---------- The program ----------
  const ITEMS = {
    tbody: 'Titleist body session', tswing: 'Swing session (Titleist drills, cold-start five)',
    strA: 'Strength A at the gym', strB: 'Strength B at the gym', sg: 'Short-game session', round: 'Round, walked, Shot Scope on',
    ptv: 'PT visit (nothing physical after)', warm: 'Elbow warm-up (PT exercise, then 10 easy swings)',
    boots: 'Rest, compression boots', weigh: 'Weigh-in and waist', review: 'Sunday review',
    pt: 'PT exercises', mob: '8-minute mobility', shake: 'Shake by 3 pm', protein: '35 g protein at dinner', meals: 'Meals logged'
  };
  const DAILY = ['pt', 'shake', 'protein']; // Dec 19 (Scott): mobility and daily meal log cut
  const PLAN = { // Body Program v2, "The week"
    Mon: { items: ['tbody', 'strA', 'sg'], note: 'Short game at Crow (course closed). No full swings.' },
    Tue: { items: ['tbody', 'tswing'], note: '40 balls. Cold-start five with the towel first.' },
    Wed: { items: ['tbody', 'tswing', 'strB'], note: 'Swing session, then Strength B. Playing nine? Play instead; swing session 2 moves to Saturday at 30 balls.' },
    Thu: { items: ['tbody', 'ptv', 'sg'], note: 'Body session before PT. Putting and chipping only after PT.' },
    Fri: { items: ['warm', 'round'], note: '18 holes walked (Zone 2).' },
    Sat: { items: ['boots', 'sg'], note: 'Short game or putting. No full swings (unless swing session 2 moved here).' },
    Sun: { items: ['weigh', 'warm', 'round', 'review'], note: '18 holes walked (Zone 2). Score the week.' }
  };
  const EXTRA = ['tbody', 'tswing', 'strA', 'strB', 'sg', 'round', 'ptv'];
  // Weekly targets from the training log (the Sunday review counts these).
  const TARGETS = [
    { k: ['tbody'], n: 4, name: 'Titleist body' }, { k: ['strA', 'strB'], n: 2, name: 'Strength' },
    { k: ['tswing'], n: 2, name: 'Swing' }, { k: ['sg'], n: 2, name: 'Short game' }, { k: ['round'], n: 2, name: 'Rounds' },
    { k: ['pt'], n: 7, name: 'PT exercises' }, { k: ['shake'], n: 7, name: 'Shake' },
    { k: ['protein'], n: 7, name: 'Protein at dinner' }
  ];

  // ---------- Week setup: PT day and round days can change week to week ----------
  // Default week: PT Thursday, rounds Friday and Sunday. Set per week on the Week tab (saved in body.json wk).
  const WK0 = { pt: 'Thu', rounds: ['Fri', 'Sun'] };
  const WKPRESET = { '2026-12-21': { pt: 'Tue', rounds: [] } }; // Scott, Dec 20: PT Tue Dec 22 at noon; no round this week (family in town), body and swing week
  // Fixed days for special weeks (items for Today, fixed + blocks for the Week tab).
  // Week of Dec 21 (Room, Dec 20, per Body Program v2): PT Tue noon, no rounds, Christmas off.
  const SG = (min, label) => ({ slot: 'green', min, hardCap: 30, label }), SW = { slot: 'swing', min: 5, label: 'Scored in the swing session' };
  const OVR = {
    '2026-12-21': { items: ['weigh', 'tbody', 'strA', 'sg'], note: '', fixed: ['Weigh-in and waist', 'Titleist body session 1', 'Strength A at the gym (40 min)', 'Short game: Rough and Sand card (steps on the Today tab)'], blocks: [] },
    '2026-12-22': { items: ['tbody', 'ptv'], note: 'PT at noon, body session before it. Nothing physical after PT.', fixed: ['Titleist body session 2, before PT', 'PT at noon; nothing physical after'], blocks: [] },
    '2026-12-23': { items: ['tbody', 'tswing', 'strB'], note: 'Swing session is 40 balls, cold-start five first. Strength B comes after it.', fixed: ['Titleist body session 3', 'Swing session (40 balls), then Strength B (40 min)'], blocks: [SW] },
    '2026-12-24': { items: ['tbody', 'sg'], note: '', fixed: ['Titleist body session 4', 'Short game: Rough and Sand card (steps on the Today tab)'], blocks: [] },
    '2026-12-25': { items: [], note: 'Christmas. Day off.', fixed: ['Christmas. Day off'], blocks: [] },
    '2026-12-26': { items: ['tswing'], note: '40 balls, cold-start five first.', fixed: ['Swing session (40 balls)'], blocks: [SW] },
    '2026-12-27': { items: [], note: 'Rest.', fixed: ['Rest'], blocks: [] }
  };
  const ovrOn = D => { if (!OVR[D]) return false; const ws = weekStart(D), w = ((B && B.wk) || {})[ws], q = WKPRESET[ws]; return !w || (q && w.pt === q.pt && w.rounds.join() === q.rounds.join()); }; // the fixed layout holds while the week matches its preset
  const wkSet = ws => { const o = Object.assign({}, WK0, WKPRESET[ws] || {}, ((B && B.wk) || {})[ws] || {}); delete o.u; return o; };
  // The plan for one date: PT day swaps with Thursday (body session before PT, putting only after);
  // round days get the warm-up and round; default round days without a round become short game (Fri) or review (Sun).
  function planFor(D) {
    const dow = DOW[parse(D).getDay()], S = wkSet(weekStart(D));
    let p;
    if (S.pt === 'none' && dow === 'Thu') p = { items: ['tbody', 'sg'], note: 'No PT this week. Body session, then short game.' };
    else if (S.pt !== 'Thu' && S.pt !== 'none' && dow === S.pt) p = Object.assign({}, PLAN.Thu);
    else if (S.pt !== 'Thu' && S.pt !== 'none' && dow === 'Thu') { p = Object.assign({}, PLAN[S.pt]); p.note = 'Moved from ' + FULL[DOW.indexOf(S.pt)] + ' (PT is on ' + FULL[DOW.indexOf(S.pt)] + ' this week). ' + p.note; }
    else p = Object.assign({}, PLAN[dow]);
    p.items = p.items.slice();
    const isR = S.rounds.includes(dow), hasR = p.items.includes('round');
    if (isR && !hasR) {
      p.items = [...(dow === 'Sun' ? ['weigh'] : []), ...(p.items.includes('ptv') ? ['ptv'] : []), 'warm', 'round', ...(dow === 'Sun' ? ['review'] : [])];
      p.note = 'Round day. Walk it, Shot Scope on (18, or 9 if short on time).' + (p.items.includes('ptv') ? ' PT is today too: check the round with the PT.' : '');
    } else if (!isR && hasR) {
      p.items = p.items.filter(k => k !== 'round' && k !== 'warm');
      if (dow === 'Fri') { p.items.push('sg'); p.note = 'No round today. Short game or putting, or rest.'; }
      else p.note = 'No round today. Weigh-in and the week review.';
    }
    if (ovrOn(D)) p = { items: OVR[D].items.slice(), note: OVR[D].note };
    return p;
  }
  function targetsFor(ws) {
    const S = wkSet(ws);
    return TARGETS.map(t => Object.assign({}, t, { n: t.k[0] === 'round' ? S.rounds.length : t.n })).filter(t => t.n > 0);
  }

  // Strength A and B, Phase 1 (Dec 14 to Jan 16). wt: 'lb' weight, 'vest' vest lb (0 = bodyweight), 'none'. unit 'reps' or 'sec'.
  const EX = {
    lp: { name: 'Leg press', sets: 3, lo: 8, hi: 10, wt: 'lb' },
    ht: { name: 'Hip thrust (bench and bar, or the machine)', sets: 3, lo: 10, hi: 10, wt: 'lb' },
    su: { name: 'Step-up onto the bench, left leg first', sets: 2, lo: 8, hi: 8, wt: 'vest', each: 'each leg', note: 'Bodyweight, then a vest.' },
    lc: { name: 'Lying leg curl', sets: 3, lo: 10, hi: 10, wt: 'lb' },
    pp: { name: 'Pallof press, half kneeling, 2-second hold', sets: 2, lo: 10, hi: 10, wt: 'lb', each: 'each side', note: 'Light cable. PT check.' },
    sp: { name: 'Side plank on the forearm', sets: 3, lo: 30, hi: 30, wt: 'none', unit: 'sec' },
    ub: { name: 'Upper-body block, Stage 1', tick: true, note: "The PT's elbow and shoulder exercises with their numbers. No pressing, nothing overhead, no heavy gripping. The three held Titleist exercises stay held." },
    ss: { name: 'Split squat, left leg forward first', sets: 3, lo: 8, hi: 8, wt: 'vest', each: 'each leg', note: 'Bodyweight, then a weight vest.' },
    sl: { name: 'Single-leg leg press, left leg first', sets: 2, lo: 10, hi: 10, wt: 'lb', each: 'each leg' },
    be: { name: '45-degree back extension, bodyweight', sets: 2, lo: 12, hi: 12, wt: 'none', note: 'Back pain above 4: skip it. Get up slowly (vertigo).' },
    cr: { name: 'Calf raise (machine)', sets: 3, lo: 12, hi: 12, wt: 'lb' },
    db: { name: 'Dead bug, slow, low back flat', sets: 2, lo: 8, hi: 8, wt: 'none', each: 'each side' }
  };
  const HOW = {
    lp: ['Feet hip-width in the middle of the platform.', 'Lower until your knees are about 90 degrees, without your low back or hips lifting off the pad.', 'Press through the whole foot. Do not lock the knees at the top.', 'leg press proper form'],
    ht: ['Upper back on the edge of the bench, feet flat, bar (with a pad) across the hips, or use the machine.', 'Drive through the heels and squeeze the glutes until the hips are straight. Shins vertical at the top, ribs down, chin tucked.', 'Pause 1 second at the top. Do not arch the low back to get higher.', 'hip thrust proper form'],
    su: ['Bench about knee height or lower. Whole left foot on the bench.', 'Push through the left heel to stand up tall; the back foot only helps a little. Step down slowly.', 'All the left-leg reps, then the right. Vest only, nothing in the hands.', 'bench step up proper form'],
    lc: ['Lie face down, pad just above the heels, knees just off the end of the bench.', 'Keep the hips pressed into the pad. Curl up smoothly.', 'Lower over 2 to 3 seconds.', 'lying leg curl proper form'],
    pp: ['Cable at chest height. Kneel side-on to the machine on one knee, the other foot forward.', 'Hold the handle at the middle of your chest. Press it straight out, hold 2 seconds, bring it back.', 'Do not let the cable turn you toward the machine. Light weight. Ask the PT to check it once.', 'half kneeling pallof press'],
    sp: ['Lie on your side, elbow under the shoulder, feet stacked.', 'Lift the hips so the body is a straight line from head to feet. Breathe normally.', 'Stop the set when the hips start to sag. Do both sides.', 'forearm side plank proper form'],
    ss: ['Long stance, left foot forward, back heel up. Hold a rack or bench for balance if needed.', 'Lower straight down until the back knee nearly touches the floor. Torso tall, front knee over the middle of the foot.', 'Push up through the front foot. All the left-leg reps, then the right. Vest only, nothing in the hands.', 'split squat proper form'],
    sl: ['One foot in the middle of the platform, the other off. Start much lighter than your two-leg weight.', 'Lower until the knee is about 90 degrees, knee in line with the toes, hips flat on the pad.', 'Press up without locking the knee. Left leg first.', 'single leg leg press proper form'],
    be: ['Pad just below the hip crease, feet locked in, arms crossed on the chest.', 'Bend forward at the hips with a flat back, then rise until the body is a straight line. Do not arch past straight.', 'Back pain above 4: skip it. Get off the bench slowly (vertigo).', '45 degree back extension proper form'],
    cr: ['Balls of the feet on the edge of the platform.', 'Lower the heels slowly for a full stretch, then rise as high as you can.', 'Pause 1 second at the top.', 'machine calf raise proper form'],
    db: ['On your back, arms pointing at the ceiling, hips and knees bent at 90 degrees.', 'Press the low back flat into the floor. Slowly reach one arm back and the opposite leg out, breathing out.', 'Come back and switch sides. If the low back lifts, shorten the reach.', 'dead bug exercise proper form']
  };
  function showEx(id) {
    const e = EX[id], hw = HOW[id], dd = document.getElementById('dd'), body = document.getElementById('ddBody');
    if (!e || !dd) return;
    const rng = e.tick ? '' : `${e.sets} x ${e.lo === e.hi ? e.hi : e.lo + ' to ' + e.hi}${e.unit === 'sec' ? ' sec' : ''}${e.each ? ' ' + e.each : ''}`;
    body.innerHTML = `<h3>${esc(e.name)}</h3>${rng ? `<div class="sub">${esc(rng)} · from Body Program v2</div>` : ''}
      ${hw ? `<h2>How</h2><ol>${hw.slice(0, 3).map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : `<div style="margin-top:8px">${esc(e.note || '')}</div>`}
      ${e.note && hw ? `<div class="sub">${esc(e.note)}</div>` : ''}
      <div class="sub" style="margin-top:8px">Effort: ${esc(effort(D))} Pain at the elbow, shoulder or back during a set: stop that exercise.</div>
      ${hw ? `<div style="margin-top:12px"><a class="b" style="display:inline-flex;align-items:center;text-decoration:none" href="https://www.youtube.com/results?search_query=${encodeURIComponent(hw[3])}" target="_blank" rel="noopener">Watch a demo on YouTube ›</a></div>` : ''}`;
    dd.showModal(); dd.scrollTop = 0;
  }
  // Chime: Web Audio, made on a tap (iOS needs that). The phone's silent switch can mute it; vibration where supported.
  let AC = null;
  function chime(n) {
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
      for (let i = 0; i < (n || 1); i++) { const t = AC.currentTime + i * 0.35, o = AC.createOscillator(), g = AC.createGain();
        o.type = 'sine'; o.frequency.value = 880; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
        o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 0.32); } } catch (e) { }
    if (n && navigator.vibrate) navigator.vibrate(300);
  }
  // Hold timer for timed exercises: 5 s to get set (one chime), then the hold, two chimes at the end.
  let holdT = null;
  function startHold(btn, sec) {
    clearInterval(holdT); chime(0);
    const t0 = Date.now(), set = 5000, end = t0 + set + sec * 1000; let started = false;
    const id = btn.id, el = () => document.getElementById(id);
    const step = () => { const now = Date.now(), b = el(); if (!b) { clearInterval(holdT); return; }
      if (now < t0 + set) { b.textContent = 'Get set ' + Math.ceil((t0 + set - now) / 1000); return; }
      if (!started) { started = true; chime(1); }
      const left = Math.ceil((end - now) / 1000);
      if (left > 0) b.textContent = 'Hold ' + left + ' s'; else { b.textContent = 'Done. Start again'; clearInterval(holdT); chime(2); } };
    step(); holdT = setInterval(step, 200);
  }
  let restEnd = 0, restTimer = null;
  function startRest() {
    restEnd = Date.now() + 90000; clearInterval(restTimer); chime(0);
    const tickR = () => {
      const el = document.getElementById('bdRest'); const left = Math.max(0, Math.ceil((restEnd - Date.now()) / 1000));
      if (el) el.textContent = left ? `Rest ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Go: next set';
      if (!left) { clearInterval(restTimer); chime(2); }
    };
    tickR(); restTimer = setInterval(tickR, 500);
  }
  const SESS = { A: ['lp', 'ht', 'su', 'lc', 'pp', 'sp', 'ub'], B: ['ss', 'sl', 'be', 'cr', 'db', 'sp', 'ub'] };
  function exFor(id, date) { // phase and lighter-week adjustments from the program
    const e = Object.assign({}, EX[id]);
    if (date >= '2027-01-18' && (id === 'lp' || id === 'ss')) { e.lo = 6; e.hi = 8; }
    if (date >= '2027-01-11' && date <= '2027-01-17' && e.sets) { e.sets -= 1; e.lighter = true; }
    return e;
  }
  const effort = date => date <= '2026-12-27' ? 'Stop every set with 3 reps left (weeks 1 and 2).' : 'Stop every set with 2 reps left.';

  const TESTS = [
    { id: 'lp8', name: 'Leg press, weight for 8 good reps (2 left)', unit: 'lb', real: v => v * 0.10, realTxt: '+10%' },
    { id: 'ss8', name: 'Left-leg split squat, vest weight for 8 (2 left)', unit: 'lb', real: v => Math.max(v * 0.10, 5), realTxt: '+10%' },
    { id: 'jump', name: 'Wall jump, reach gap, best of 3', unit: 'in', real: () => 1, realTxt: '+1 in' },
    { id: 'spl', name: 'Side plank, left, to failure', unit: 'sec', real: () => 15, realTxt: '+15 sec' },
    { id: 'spr', name: 'Side plank, right, to failure', unit: 'sec', real: () => 15, realTxt: '+15 sec' }
  ];
  // One line a day on the Today screen. Project mottos and plain lines; no borrowed quotes.
  const QUOTES = [ // Scott's picks, Dec 19
    'Nobody remembers the session you skipped. Your handicap does.',
    'Boring reps done today beat perfect plans done someday.',
    'Every bogey you save today is a shot off the index tomorrow.',
    'The body you build today is the swing you own tomorrow.',
    'Show up. Log it. Let the numbers argue for you.',
    'Small wins, stacked daily, are how 9.9 becomes the standard.',
    'Practice the shot that costs you the most, not the one you like.',
    'Protect the machine today so it is there tomorrow.',
    'Discipline is choosing what you want most over what you want now.',
    'A 9.9 is built in the short game and finished in the gym.',
    'The ball does not care how you feel. Be ready anyway.',
    'Twenty focused minutes beat two hours of hitting balls.',
    'One more good rep than yesterday. That is the whole plan.',
    'Score it. A game without a score is just exercise.',
    'Be an athlete.',
    'Get on the green in one. Then make the next one easy.',
    'Strong legs, quiet mind, middle of the green.',
    'Win the war on double bogeys. Choose the safe shot.',
    'Tired is a feeling. Done is a fact.'
  ];
  const quote = d => { const t = parse(d); const n = Math.floor((t - new Date(t.getFullYear(), 0, 0)) / 864e5) + t.getFullYear(); return QUOTES[n % QUOTES.length]; };

  const RETESTS = [['2026-12-20', 'Baseline, week of Dec 14'], ['2027-01-16', 'Reassessment, Jan 9 to 16'], ['2027-02-13', 'About Feb 13'], ['2027-03-13', 'About Mar 13'], ['2027-04-01', 'April 1']];

  // ---------- Data ----------
  const KEY = 'cp_body';
  const HCP0 = { v: 14.3, low: 11.4, date: '2026-12-16', u: 1 }; // GHIN, Scott's screenshot Dec 16
  const empty = () => ({ kind: 'crow-body', v: 1, days: {}, lifts: [], tests: [], speed: [], body: [], speedOk: null, hcp: null });
  let B; try { B = JSON.parse(localStorage.getItem(KEY)) || empty(); } catch (e) { B = empty(); }
  const day = d => B.days[d] || (B.days[d] = { t: 0, done: {} });
  const touch = d => { day(d).t = Date.now(); };
  function merge(a, b) {
    const out = empty();
    new Set([...Object.keys(a.days || {}), ...Object.keys(b.days || {})]).forEach(k => {
      const x = (a.days || {})[k], y = (b.days || {})[k];
      out.days[k] = !x ? y : !y ? x : ((y.t || 0) > (x.t || 0) ? y : x);
    });
    out.wk = {}; new Set([...Object.keys(a.wk || {}), ...Object.keys(b.wk || {})]).forEach(k => { const x = (a.wk || {})[k], y = (b.wk || {})[k]; out.wk[k] = !x ? y : !y ? x : ((y.u || 0) > (x.u || 0) ? y : x); });
    out.speedOk = a.speedOk || b.speedOk || null;
    out.hcp = !a.hcp ? b.hcp || null : !b.hcp ? a.hcp : ((b.hcp.u || 0) > (a.hcp.u || 0) ? b.hcp : a.hcp);
    ['lifts', 'tests', 'speed', 'body'].forEach(f => {
      const m = new Map();
      [...(a[f] || []), ...(b[f] || [])].forEach(e => { const o = m.get(e.id); if (!o || (e.u || 0) > (o.u || 0)) m.set(e.id, e); });
      out[f] = [...m.values()].sort((p, q) => p.id - q.id);
    });
    return out;
  }
  const cfg = () => { const g = k => { try { return JSON.parse(localStorage.getItem('cp_' + k)); } catch (e) { return null; } }; return { repo: g('repo') || 'uscscott32-ai/crow-practice-data', tok: g('tok') || '' }; };
  const b64 = s => btoa(unescape(encodeURIComponent(s)));
  const unb64 = s => decodeURIComponent(escape(atob(s.replace(/\n/g, ''))));
  async function getFile() {
    const c = cfg();
    const r = await fetch(`https://api.github.com/repos/${c.repo}/contents/data/body.json?t=${Date.now()}`, { headers: { Authorization: 'Bearer ' + c.tok, Accept: 'application/vnd.github+json' } });
    if (r.status === 404) return { data: null, sha: undefined };
    if (!r.ok) throw new Error('GitHub ' + r.status);
    const j = await r.json();
    return { data: JSON.parse(unb64(j.content)), sha: j.sha };
  }
  let saveTimer = null, syncing = false;
  function status(t) { const el = $('bdSync'); if (el) el.textContent = t; }
  function saveLocal() { localStorage.setItem(KEY, JSON.stringify(B)); }
  function save() { saveLocal(); status('Saved on this phone...'); clearTimeout(saveTimer); saveTimer = setTimeout(push, 1500); }
  async function push() {
    if (!cfg().tok) { status('Saved on this phone (no GitHub key in Setup).'); return; }
    if (syncing) { clearTimeout(saveTimer); saveTimer = setTimeout(push, 1500); return; }
    syncing = true;
    try {
      for (let i = 0; i < 2; i++) {
        const cur = await getFile();
        if (cur.data) B = merge(B, cur.data); saveLocal();
        const r = await fetch(`https://api.github.com/repos/${cfg().repo}/contents/data/body.json`, { method: 'PUT', headers: { Authorization: 'Bearer ' + cfg().tok, Accept: 'application/vnd.github+json' }, body: JSON.stringify({ message: 'Body log', content: b64(JSON.stringify(B, null, 1)), sha: cur.sha }) });
        if (r.ok) { status('Saved.'); return; }
        if (r.status !== 409 && r.status !== 422) throw new Error('GitHub ' + r.status);
      }
      throw new Error('GitHub busy, will retry on next change');
    } catch (e) { status('Saved on this phone; GitHub save failed (' + e.message + ').'); }
    finally { syncing = false; }
  }
  async function pull() {
    if (!cfg().tok) return;
    try { const cur = await getFile(); if (cur.data) { B = merge(B, cur.data); saveLocal(); render(); if (typeof window.render === 'function') window.render(); } } catch (e) { status('Could not read body log from GitHub (' + e.message + ').'); }
  }

  ['lifts', 'tests', 'speed', 'body'].forEach(f => { if (!Array.isArray(B[f])) B[f] = []; });

  // ---------- Helpers ----------
  const today = () => ymd(new Date());
  let D = today(), VIEW = 'main', SES = 'A';
  const lastLift = (ex, before) => B.lifts.filter(l => l.ex === ex && !l.del && l.date < before).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id)[0];
  const liftOn = (ex, date) => B.lifts.filter(l => l.ex === ex && !l.del && l.date === date).sort((a, b) => b.id - a.id)[0];
  const setTxt = l => l.reps.join(', ') + (EX[l.ex].unit === 'sec' ? ' sec' : '') + (l.w ? ' @ ' + l.w + ' lb' : EX[l.ex].wt === 'vest' ? ' bodyweight' : '');
  function readyToAdd(ex, l, date) {
    const e = exFor(ex, date);
    if (!l || e.wt === 'none' || !e.sets) return false;
    return l.reps.length >= e.sets && l.reps.slice(0, e.sets).every(r => r >= e.hi);
  }
  function weekCounts(ws) {
    const c = {};
    for (let i = 0; i < 7; i++) {
      const d = B.days[addDays(ws, i)]; if (!d) continue;
      Object.keys(d.done || {}).forEach(k => { const v = d.done[k]; if (v) c[k] = (c[k] || 0) + (k === 'round' && v === 9 ? 0.5 : 1); });
    }
    return c;
  }
  function weekScore(ws) {
    const c = weekCounts(ws); let got = 0, need = 0;
    const rows = targetsFor(ws).map(t => { const n = t.k.reduce((a, k) => a + (c[k] || 0), 0); got += Math.min(n, t.n); need += t.n; return { name: t.name, n, of: t.n }; });
    return { pct: need ? Math.round(got / need * 100) : 100, rows };
  }
  function warnings(d) {
    const w = [], x = B.days[d] || {}, y = B.days[addDays(d, -1)] || {}, z = B.days[addDays(d, -2)] || {};
    ['elbow', 'shoulder'].forEach(k => {
      const a = x[k], b = y[k], c = z[k];
      if (a >= 5) w.push(k === 'elbow' ? 'Elbow at 5 or higher: no upper-body block today, no ball striking tomorrow. A 5 counts as a flare.' : 'Shoulder at 5 or higher counts as a flare: drop back one stage for two weeks and tell the PT.');
      if (a != null && b != null && c != null && a > b && b > c) w.push('Two worsening ' + k + ' mornings in a row: hold today (a flare).');
    });
    return w;
  }

  // ---------- Render ----------
  function scale(k, v, plain) {
    let h = '';
    for (let i = 0; i <= 10; i++) h += `<button class="sc${v === i ? ' on' : ''}${i >= 5 && !plain ? ' hi' : ''}" data-num="${k}" data-val="${i}">${i}</button>`;
    return `<div class="scale">${h}</div>`;
  }
  const tick = (k, label, on, sub) => `<button class="tk${on ? ' on' : ''}" data-tick="${k}"><span class="bx"></span><span>${esc(label)}${sub ? `<span class="sub" style="display:block;font-size:13px">${esc(sub)}</span>` : ''}</span></button>`;

  // Short-game session page. Until Jan 3: the Rough and Sand Session Card (Dec 20). After: the games on the Week tab.
  const sgCard = d => d < '2027-01-04' && !planFor(d).items.includes('ptv');
  let SGP = null; // counts being entered, saved with the Save button
  const SGK = [['sgLine', 'Line drill, clean entries', null], ['sgRough', 'Rough, on the green', 7], ['sgSand', 'Sand, on the green', 6]];
  function renderSG() {
    const x = day(D);
    if (!SGP) { SGP = {}; SGK.forEach(([k]) => { SGP[k] = x[k] ?? null; }); }
    let h = `<div class="dnav"><button class="b" data-view="main">‹ Today</button><div><h1 style="margin:0">Short game</h1><div class="sub">${esc(nice(D))}</div></div><span></span></div>`;
    if (!sgCard(D)) return h + `<div class="card"><div class="sub">${planFor(D).items.includes('ptv') ? 'PT day: putting and chipping only, after PT. ' : ''}Today's games for your top leaks are on the Week tab.</div><button class="b" data-gotab="plan" style="margin-top:6px">Open the Week tab</button></div>
      <div class="card">${tick('sg', 'Short-game session done', x.done.sg)}</div>`;
    h += `<div class="card"><b>Rough and Sand card, about 40 min</b><div class="sub">30 hard shots at most. Skip if the elbow is 5 or higher, never after PT, stop on sharp pain. First time: watch the three videos on the card.</div>
      <ol class="sgl">
        <li><b>Line drill, bunker.</b> Draw a line in the sand. 5 swings with no ball, the club enters on the line. Then 5 balls set 2 inches in front of a fresh line.</li>
        <li><b>Rough, 10 balls.</b> Drop each ball in thick rough 15 to 30 yards from the green, new spot every ball. 58°, face open, shaft straight up, two practice swings beside the ball, splash through, full finish.</li>
        <li><b>Sand, 10 balls.</b> One at a time, new spot every ball. 58°, face open, hands low, weight on the lead heel, sand 2 inches behind the ball, let the hands release, full finish.</li>
        <li><b>Film 5 scored swings</b> face-on at hip height (3 rough, 2 sand) and send them in project chat.</li>
      </ol><div class="sub">A ball counts only if it stops on the green.</div></div>`;
    h += `<div class="card"><b>Your counts</b> <span class="sub">(out of 10)</span>${SGK.map(([k, l, tg]) => {
      let r = ''; for (let i = 0; i <= 10; i++) r += `<button class="sc${SGP[k] === i ? ' on' : ''}" data-sgp="${k}" data-val="${i}">${i}</button>`;
      return `<label>${l}${tg ? ` <span class="sub">· target ${tg}</span>` : ''}</label><div class="scale">${r}</div>`; }).join('')}
      <button class="b y" data-sgsave="1" style="margin-top:12px;width:100%">${x.done.sg ? 'Update' : 'Save'}</button>${x.done.sg ? '<div class="pos" style="margin-top:6px;text-align:center">✓ Saved</div>' : ''}</div>`;
    return h;
  }
  function renderMain() {
    const x = day(D), p = planFor(D);
    const extras = EXTRA.filter(k => !p.items.includes(k));
    const ws = weekStart(D), sc = weekScore(ws);
    const w = warnings(D);
    const fut = D > today();
    const hc = B.hcp || HCP0;
    let h = `<div class="lt"><div><h1>${D === today() ? 'Today' : fut ? 'Coming up' : esc(DOW[parse(D).getDay()])}</h1><div class="sub">${esc(FULL[parse(D).getDay()])}, ${esc(short(D))}</div></div>
      <div class="ltr"><button class="ic" data-nav="-1" aria-label="Previous day">‹</button><button class="ic" data-nav="1" aria-label="Next day" ${D >= addDays(today(), 13) ? 'disabled' : ''}>›</button><button class="hx" data-hedit="1" aria-label="Handicap Index, tap to update"><small>Index</small>${hc.v.toFixed(1)}</button></div></div>`;
    if (D === today()) h += `<div class="qt">${esc(quote(D))}</div>`;
    if (HEDIT) h += hcpCard();
    if (D !== today()) h += `<div style="text-align:center;margin-bottom:6px"><button class="b" data-nav="0">Back to today</button></div>`;
    if (fut) {
      h += `<div class="card"><b>${esc(FULL[parse(D).getDay()])}'s plan</b>${p.note ? `<div class="sub" style="margin-bottom:4px">${esc(p.note)}</div>` : ''}<ul>${p.items.map(k => `<li>${esc(k === 'round' ? 'Round, walked, Shot Scope on (18, or 9 if short on time)' : ITEMS[k])}</li>`).join('')}</ul>
        <b>Every day</b><ul>${DAILY.map(k => `<li>${esc(ITEMS[k])}</li>`).join('')}</ul><div class="sub">You can tick these off on the day.</div></div>`;
      return h;
    }
    h += rings(sc, ws);
    h += numbersCard(x, w);
    // Something done that was not in the plan joins the list as a ticked row; the rest waits behind "+ Something else".
    const isDone = k => !!x.done[k], open = extras.filter(k => !isDone(k));
    h += `<div class="card"><div class="sub cap">${esc(FULL[parse(D).getDay()])}'s plan</div>${p.note ? `<div class="sub" style="margin-top:4px">${esc(p.note)}</div>` : ''}
      ${[...p.items, ...extras.filter(isDone)].map(k => planRow(k, x)).join('')}
      <button class="more" data-more="1" aria-expanded="${MORE}">${MORE ? '− Close' : '+ Something else'}</button>
      ${MORE ? `<div>${open.map(k => k === 'round' ? [9, 18].map(n => `<button class="chip" data-round="${n}">${n}-hole round</button>`).join('')
        : `<button class="chip" ${k === 'strA' ? 'data-ses="A"' : k === 'strB' ? 'data-ses="B"' : k === 'sg' ? 'data-sgo="1"' : `data-tick="${k}"`}>${esc(ROWNAME[k] || ITEMS[k].split(' (')[0])}</button>`).join('')}</div>` : ''}</div>`;
    h += `<div class="card"><div class="sub cap">Every day</div>${DAILY.map(k => tick(k, ITEMS[k], x.done[k])).join('')}</div>`;
    return h;
  }
  // Open or closed parts of the Today screen; all close again when the day changes.
  let NUMOPEN = false, MORE = false, WKOPEN = false;
  const foldAll = () => { NUMOPEN = MORE = WKOPEN = false; };
  const ROWNAME = { strA: 'Strength A', strB: 'Strength B', sg: 'Short game' };
  // Elbow and shoulder: the scales until both are in, then one line. Warnings always show.
  function numbersCard(x, w) {
    const both = x.elbow != null && x.shoulder != null, warn = w.map(t => `<div class="warn">${esc(t)}</div>`).join('');
    if (both && !NUMOPEN) return `<div class="card"><div class="nums"><span>Elbow <b>${x.elbow}</b> · Shoulder <b>${x.shoulder}</b></span><button class="lnk" data-numopen="1" aria-label="Change elbow and shoulder numbers">Change</button></div>${warn}</div>`;
    return `<div class="card"><div class="nums"><span class="sub cap">Morning numbers</span>${both ? '<button class="lnk" data-numopen="0">Done</button>' : ''}</div>
      <label>Elbow</label>${scale('elbow', x.elbow)}<label>Shoulder</label>${scale('shoulder', x.shoulder)}${warn}</div>`;
  }
  // Rows with a page behind them: the circle ticks, the rest of the row opens the page.
  function planRow(k, x) {
    if (k === 'round') return roundRow(x.done.round);
    if (k === 'weigh' && weighed(D)) {
      const m = B.body.filter(e => !e.del && e.date === D).sort((a, b) => (b.u || 0) - (a.u || 0))[0];
      return tick(k, ITEMS[k], true, [m.w != null ? m.w + ' lb' : '', m.waist != null ? m.waist + ' in' : ''].filter(Boolean).join(' · ') || 'Logged in Progress, Body');
    }
    if (!ROWNAME[k]) return tick(k, ITEMS[k], x.done[k]);
    let sub, go;
    if (k === 'sg') {
      go = 'data-sgo="1"';
      const c = [['sgLine', 'Line'], ['sgRough', 'Rough'], ['sgSand', 'Sand']].filter(([f]) => x[f] != null).map(([f, l]) => l + ' ' + x[f]).join(' · ');
      sub = c || (sgCard(D) ? 'Rough and Sand card, 40 min' : planFor(D).items.includes('ptv') ? 'Putting and chipping only, after PT' : 'Games for your top leaks');
    } else {
      const S = k === 'strA' ? 'A' : 'B', n = SESS[S].filter(id => liftOn(id, D)).length;
      go = `data-ses="${S}"`; sub = n ? `${n} of ${SESS[S].length} logged` : SESS[S].length + ' exercises';
    }
    const on = !!x.done[k];
    return `<div class="pr${on ? ' on' : ''}"><button class="tk${on ? ' on' : ''}" data-tick="${k}" aria-pressed="${on}" aria-label="${ROWNAME[k]} done"><span class="bx"></span></button>
      <button class="go" ${go}><span>${ROWNAME[k]}<small>${esc(sub)}</small></span><i>›</i></button></div>`;
  }
  function rings(sc, ws) {
    const c = weekCounts(weekStart(D)), g = (ks, n) => Math.min(n, ks.reduce((a, k) => a + (c[k] || 0), 0));
    const T = {}; targetsFor(weekStart(D)).forEach(t => t.k.forEach(k => { T[k] = t.n; }));
    const tg = ks => T[ks[0]] || 0, n = ks => ks.reduce((a, k) => a + (c[k] || 0), 0), g2 = ks => tg(ks) ? g(ks, tg(ks)) : 0;
    const ring = (lab, groups, col, col2) => { const of = groups.reduce((a, ks) => a + tg(ks), 0); return [lab, of ? groups.reduce((a, ks) => a + g2(ks), 0) : groups.reduce((a, ks) => a + n(ks), 0), of, col, col2]; };
    const R = [ring('Train', [['tbody'], ['strA', 'strB']], '#FFC72C', '#FFC72C'), ring('Practice', [['tswing'], ['sg']], '#D9203A', '#FF6B78'), ring('Play', [['round']], '#FFFFFF', '#FFFFFF')];
    const arc = (r, f, col) => { const C = 2 * Math.PI * r; return `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${col}" stroke-opacity=".22" stroke-width="12"/>` + (f > 0 ? `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${col}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(C * Math.min(f, 1)).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 60 60)"/>` : ''); };
    return `<div class="card"><div class="rg"><svg width="96" height="96" viewBox="0 0 120 120" role="img" aria-label="This week: ${R.map(r => `${r[0]} ${r[1]}${r[2] ? ' of ' + r[2] : ' done'}`).join(', ')}">${R.map((r, i) => arc(52 - 14 * i, r[2] ? r[1] / r[2] : 0, r[3])).join('')}</svg>
      <div class="rl"><button class="wkb" data-wk="1" aria-expanded="${WKOPEN}"><span class="sub cap">This week</span><b>${sc.pct}%<i>${WKOPEN ? '⌄' : '›'}</i></b></button>${R.map(r => `<div><span style="color:${r[4]}">${r[0]}</span><span>${!r[2] && !r[1] ? 'none planned' : (r[1] % 1 ? r[1].toFixed(1) : r[1]) + (r[2] ? ' of ' + r[2] : ' done')}</span></div>`).join('')}</div></div>
      ${WKOPEN ? `<div class="sub" style="margin-top:12px">Week of ${esc(short(ws))}: ${sc.pct}% of the targets done so far.</div>
      <div class="wk">${sc.rows.map(r => `<div class="${r.n >= r.of ? 'pos' : ''}">${esc(r.name)}</div><div class="${r.n >= r.of ? 'pos' : ''}" style="text-align:right">${r.n} of ${r.of}</div>`).join('')}</div>${morningRow(ws)}` : ''}</div>`;
  }
  let HEDIT = false;
  function hcpCard() {
    const c = B.hcp || HCP0, gap = Math.round((c.v - 9.9) * 10) / 10;
    if (HEDIT) return `<div class="card hcp"><b>Update Handicap Index</b><div class="sub">From the GHIN app.</div>
      <div class="exrow"><div><label>Index</label><input id="hcV" type="number" inputmode="decimal" step="0.1" value="${c.v}"></div><div><label>Low index</label><input id="hcL" type="number" inputmode="decimal" step="0.1" value="${c.low ?? ''}"></div></div>
      <div style="margin-top:8px;display:flex;gap:8px"><button class="b y" data-hsave="1">Save</button><button class="b" data-hedit="0">Cancel</button></div></div>`;
    return `<button class="card hcp" data-hedit="1"><div class="hl"><span class="hv">${c.v.toFixed(1)}</span><span class="ht">Handicap Index<br><b>${gap > 0 ? gap.toFixed(1) + ' to go to 9.9' : 'Under 9.9. Goal met'}</b></span></div>
      <div class="sub">Low ${c.low != null ? Number(c.low).toFixed(1) : '·'} · updated ${esc(short(c.date))} · tap to update</div></button>`;
  }
  function roundRow(v) {
    const on = !!v;
    return `<div class="tk${on ? ' on' : ''}" style="cursor:default"><span class="bx"></span><span style="flex:1">Round, walked, Shot Scope on</span>
      <span class="seg">${[9, 18].map(n => `<button class="sc${v === n || (n === 18 && v === true) ? ' on' : ''}" data-round="${n}">${n}</button>`).join('')}</span></div>`;
  }
  function morningRow(ws) {
    let r = '';
    for (let i = 0; i < 7; i++) { const d = addDays(ws, i), x = B.days[d] || {}; r += `<div><div class="sub">${DOW[parse(d).getDay()]}</div><div>${x.elbow ?? '·'}/${x.shoulder ?? '·'}</div></div>`; }
    return `<div class="sub" style="margin-top:8px">Elbow / shoulder each morning</div><div class="mr">${r}</div>`;
  }

  function renderSession() {
    const ids = SESS[SES], e0 = exFor('lp', D);
    let h = `<div class="dnav"><button class="b" data-view="main">‹ Today</button><div><h1 style="margin:0">Strength ${SES}</h1><div class="sub">${esc(nice(D))}</div></div><span></span></div>`;
    h += `<div class="card sub">Warm-up, 5 min: bike or treadmill 3 min easy, 10 glute bridges, 10 bodyweight squats. Get up slowly from the floor and the back-extension bench.<br>${esc(effort(D))} Pair exercise 1 with 5 and 2 with 4, rest about 90 seconds.${e0.lighter ? '<br><b>Lighter week: one set less on everything.</b>' : ''}<br>Progress: when every set reaches the top rep count with reps to spare, add 5 to 10 lb next time (vest: 10 lb). No dumbbells or bars in the hands, no bar on the back. Tap an exercise name for how to do it.</div>`;
    h += `<div class="restbar"><button class="b y" data-rest="1" id="bdRest">${restEnd > Date.now() ? 'Rest' : 'Start 90 s rest'}</button></div>`;
    ids.forEach((id, n) => {
      const e = exFor(id, D);
      if (e.tick) {
        const on = !!liftOn(id, D);
        h += `<div class="card"><div class="exh"><button class="exn" data-exinfo="${id}">${n + 1}. ${esc(e.name)} <span class="sub">ⓘ</span></button></div><div class="sub">${esc(e.note)}</div>${tick('lift:' + id, 'Done', on)}</div>`;
        return;
      }
      const cur = liftOn(id, D), last = lastLift(id, D), ready = readyToAdd(id, last, D);
      const w0 = cur ? cur.w : last ? last.w : '';
      const rng = e.lo === e.hi ? e.hi : e.lo + ' to ' + e.hi;
      h += `<div class="card ex" data-ex="${id}"><div class="exh"><button class="exn" data-exinfo="${id}">${n + 1}. ${esc(e.name)} <span class="sub">ⓘ</span></button><span class="sub">${e.sets} x ${rng}${e.unit === 'sec' ? ' sec' : ''}${e.each ? ' ' + e.each : ''}</span></div>
        ${e.note ? `<div class="sub">${esc(e.note)}</div>` : ''}
        <div class="last">${last ? `Last time (${esc(short(last.date))}): <b>${esc(setTxt(last))}</b>` : (e.wt === 'none' ? 'First time.' : 'First time: pick a weight you can do with reps to spare.')}${ready ? `<div class="pos">Every set hit ${e.hi}: add ${e.wt === 'vest' ? '10' : '5 to 10'} lb today.</div>` : ''}</div>
        <div class="exrow">${e.wt !== 'none' ? `<div><label>${e.wt === 'vest' ? 'Vest lb (0 = none)' : 'Weight lb'}</label><input class="w" type="number" inputmode="decimal" value="${w0 ?? ''}"></div>` : ''}
        ${Array.from({ length: e.sets }, (_, i) => `<div><label>Set ${i + 1}</label><input class="r" type="number" inputmode="numeric" value="${cur && cur.reps[i] != null ? cur.reps[i] : ''}" placeholder="${e.hi}"></div>`).join('')}</div>
        <div style="margin-top:8px;display:flex;gap:8px;align-items:center"><button class="b ${cur ? '' : 'y'}" data-save="${id}">${cur ? 'Update' : 'Save'}</button>${cur ? '<span class="pos">✓ Saved</span>' : ''}<button class="b" data-fill="${id}" ${last ? '' : 'disabled'}>Same as last</button></div>${e.unit === 'sec' ? `<button class="b y" id="hold_${id}" data-hold="${e.hi}" style="margin-top:8px;width:100%">Start ${e.hi} s timer</button>` : ''}</div>`;
    });
    return h;
  }

  const CLUBS = ['Driver', '7-iron'];
  const SPD = [['cs', 'Club speed', 'mph'], ['bs', 'Ball speed', 'mph'], ['carry', 'Carry', 'yd']];
  function renderSpeed() {
    let h = `<div class="dnav"><button class="b" data-view="main">‹ Today</button><div><h1 style="margin:0">Speed</h1><div class="sub">Club speed, ball speed and carry</div></div><span></span></div>`;
    h += B.speedOk
      ? `<div class="card"><b class="pos">Speed block cleared by the PT (${esc(short(B.speedOk))}).</b><div class="sub">Phase 2 from Jan 18: 12 minutes before Tuesday's and Wednesday's swing sessions. Speed Toad swings count toward the 50-swing day cap. No jumps on a vertigo day.</div><div style="margin-top:8px"><button class="b" id="spLock">Undo</button></div></div>`
      : `<div class="card"><b>Speed block: locked until the PT clears it.</b><div class="sub">It starts no earlier than the Build phase (Jan 18), once the PT approves. Until then, log the speed test from a swing session (driver and 7-iron, best of 5, after warming up; counts toward the 40 balls).</div><div style="margin-top:8px"><button class="b" id="spOk">The PT cleared me</button></div></div>`;
    h += speedProgram();
    CLUBS.forEach(c => {
      const all = B.speed.filter(x => x.club === c && !x.del).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id);
      if (!all.length) { h += `<div class="card"><b>${c}</b><div class="sub">Nothing logged yet.</div></div>`; return; }
      const f = all[0], l = all[all.length - 1];
      const best = k => Math.max(...all.map(x => x[k] ?? -1));
      h += `<div class="card"><b>${c}</b><table><tr><th></th><th>First</th><th>Latest</th><th>Best</th><th>Change</th></tr>` + SPD.map(([k, n, u]) => {
        const ch = f[k] != null && l[k] != null && l !== f ? l[k] - f[k] : null, bst = best(k);
        return `<tr><td>${n} <span class="sub">${u}</span></td><td>${f[k] ?? '·'}</td><td>${l !== f ? (l[k] ?? '·') : '·'}</td><td>${bst >= 0 ? bst : '·'}</td><td class="${k === 'cs' && ch >= 3 ? 'pos' : ''}">${ch == null ? '·' : (ch > 0 ? '+' : '') + Math.round(ch * 10) / 10}</td></tr>`;
      }).join('') + `</table><div class="sub" style="margin-top:4px">First ${esc(short(f.date))} · latest ${esc(short(l.date))} · ${all.length} logged. Club speed counts as real at +3 mph.</div></div>`;
    });
    h += `<div class="card"><b>Log speeds</b><div class="sub">Best of 5 for the session.</div><label for="spC">Club</label><select id="spC">${CLUBS.map(c => `<option>${c}</option>`).join('')}</select>
      <div class="exrow">${SPD.map(([k, n, u]) => `<div><label>${n} (${u})</label><input id="sp_${k}" type="number" inputmode="decimal" step="any"></div>`).join('')}</div>
      <label for="spD">Date</label><input id="spD" type="date" value="${D}">
      <div style="margin-top:10px"><button class="b y" id="spSave">Save</button></div><div class="msg" id="spMsg"></div></div>`;
    const rec = B.speed.filter(x => !x.del).sort((a, b) => b.id - a.id).slice(0, 12);
    if (rec.length) h += `<div class="card"><b>Recent</b><table><tr><th>Date</th><th>Club</th><th>Club mph</th><th>Ball mph</th><th>Carry</th><th></th></tr>${rec.map(x => `<tr><td>${esc(short(x.date))}</td><td>${esc(x.club)}</td><td>${x.cs ?? '·'}</td><td>${x.bs ?? '·'}</td><td>${x.carry ?? '·'}</td><td><button class="b" data-spdel="${x.id}" style="min-height:32px;padding:0 8px">×</button></td></tr>`).join('')}</table></div>`;
    return h;
  }

  // Speed block: Body Program v2 (Phase 2 from Jan 18, Phase 3 from Mar 1) plus Speed Toad's own rules.
  function speedProgram() {
    return `<details class="card" open><summary><b>The speed program</b><span class="sub">12 min</span></summary>
      <div class="sub" style="margin:6px 0">Tuesday and Wednesday, before the swing session, only after the PT clears it. Never more than twice a week.</div>
      <ol style="padding-left:20px;margin:6px 0">
        <li>Warm up as for the swing session.</li>
        <li><b>Squat jump</b>, 3 x 3. Land soft, full rest. No jumps on a vertigo day.</li>
        <li><b>Lateral bound</b>, land and hold on the left leg, 2 x 4 each way.</li>
        <li><b>Speed Toad</b>. Weeks 1 and 2 (from Jan 18): lightest settings, 2 rounds at about 80%. From week 3: the app's standard protocol.</li>
        <li><b>Driver balls at full speed</b> (the last step of Speed Toad's protocol, 9 to 15 balls). Only once the PT has cleared full-speed driver swings for the elbow. Log your best club speed below.</li>
      </ol>
      <div class="sub">Every Speed Toad swing and every ball counts toward the day's 40 swings, so the swing session gets shorter on these days. Skip it if the legs are heavy from the gym, the elbow is 5 or higher, or you slept badly: speed work only counts when you are fresh. From Mar 1 (Phase 3): full-effort Speed Toad twice a week.</div>
      <div class="sub" style="margin-top:6px">Sources: Golf Body Program v2 (Dec 14); Speed Toad training guidance.</div></details>`;
  }

  // ---------- Progress page (Strength, Speed, Body) ----------
  const BODYF = [['w', 'Weight', 'lb', 0.1], ['bf', 'Body fat', '%', 0.1], ['vf', 'Visceral fat', '', 1], ['waist', 'Waist', 'in', 0.25], ['mm', 'Muscle mass', 'lb', 0.1]];
  const r1 = v => Math.round(v * 10) / 10;
  const sgn = v => (v > 0 ? '+' : '') + r1(v);
  const byDate = (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id;
  // Trend specs: how big a change counts as real, and which way is better (1 up, -1 down).
  const BODYT = { w: [2.05, -1, 4], bf: [1, -1, 2], vf: [1, -1, 3], waist: [0.5, -1, 2], mm: [2, 1, 4] };
  const plain = v => String(Math.round(v * 100) / 100);
  const pointsOf = (rows, k) => rows.filter(x => x[k] != null).map(x => ({ date: x.date, v: x[k] }));
  function bodyTrend(k) { const p = pointsOf(bodyRows(), k); return p.length > 1 ? Trends.reading(p, BODYT[k][0], BODYT[k][1]) : null; }
  function firstTrend(p, isReal) { // lifts, tests and speed: latest against the first
    const ch = p.length > 1 ? Math.round((p[p.length - 1].v - p[0].v) * 100) / 100 : null;
    return ch == null ? '' : Trends.arrow(ch, Math.abs(ch) >= isReal, 1) + ` <span class="tra tr0">since ${short(p[0].date)}</span>`;
  }
  const ends = (p, u) => { const t = x => plain(x.v) + (u ? ' ' + u : ''); return p.length > 1 ? [['First, ' + short(p[0].date), t(p[0])], ['Latest, ' + short(p[p.length - 1].date), t(p[p.length - 1])]] : [['First, ' + short(p[0].date), t(p[0])]]; };
  const single = (name, p, unit, min, isReal, note) => ({ name, pts: p, unit, byDate: true, min, f: plain, head: firstTrend(p, isReal), note, rows: ends(p, unit) });
  function openTrend(key) {
    const [kind, id] = key.split(':');
    if (kind === 'body') {
      const tabs = BODYF.map(([k, n, u]) => {
        const p = pointsOf(bodyRows(), k); if (!p.length) return null;
        const t = bodyTrend(k);
        return { k, name: { bf: 'Fat', vf: 'Visceral', mm: 'Muscle' }[k] || n, pts: p, unit: u, byDate: true, min: BODYT[k][2], f: plain, rows: ends(p, u),
          head: t ? Trends.arrow(t.change, t.real, t.good) + ` <span class="tra tr0">since ${short(t.since)}</span>` : '',
          note: 'Each dot is one weigh-in.' + (t && t.change && !t.real ? ' Grey arrow: normal week-to-week swing, too close to call.' : '') };
      }).filter(Boolean);
      const cur = tabs.find(t => t.k === id);
      if (cur) Trends.open({ title: 'Body', tabs, on: cur.name });
    } else if (kind === 'speed') {
      const tabs = CLUBS.map(c => { const p = pointsOf(B.speed.filter(x => x.club === c && !x.del).sort(byDate), 'cs'); return p.length ? single(c, p, 'mph', 6, 3, 'Each dot is one entry. A change counts as real at 3 mph.') : null; }).filter(Boolean);
      if (tabs.length) Trends.open({ title: 'Club speed', tabs, on: id });
    } else if (kind === 'lift') {
      const p = pointsOf(B.lifts.filter(l => l.ex === id && !l.del).sort(byDate), 'w');
      if (p.length) Trends.open({ title: EX[id].name.split(/[,(]/)[0], tabs: [single('Weight', p, 'lb', 10, 0, 'Each dot is one session\'s weight.')] });
    } else if (kind === 'test') {
      const t = TESTS.find(x => x.id === id), p = pointsOf(B.tests.filter(x => x.test === id && !x.del).sort(byDate), 'value');
      if (p.length) Trends.open({ title: t.name.split(',')[0], tabs: [single('Result', p, t.unit, t.real(p[0].v) * 2, t.real(p[0].v), 'Each dot is one test. A change counts as real at ' + t.realTxt + '.')] });
    }
  }
  function testsTable() {
    return `<table class="prog"><tr><th>Test</th><th>First</th><th>Latest</th><th>Change</th><th>Real</th></tr>` + TESTS.map(t => {
      const all = B.tests.filter(x => x.test === t.id && !x.del).sort(byDate);
      const f = all[0], l = all[all.length - 1];
      const ch = f && l && l !== f ? l.value - f.value : null;
      const real = ch != null && ch >= t.real(f.value);
      return `<tr${f ? ` data-tr="test:${t.id}"` : ''}><td>${esc(t.name)}</td><td>${f ? f.value : '·'}</td><td>${l && l !== f ? l.value : '·'}</td><td class="${real ? 'pos' : ''}">${ch == null ? '·' : sgn(ch)}</td><td class="sub">${esc(t.realTxt)}</td></tr>`;
    }).join('') + `</table>`;
  }
  function liftsTable() {
    const rows = Object.keys(EX).filter(id => EX[id].wt === 'lb' || EX[id].wt === 'vest').map(id => {
      const all = B.lifts.filter(l => l.ex === id && !l.del && l.w != null).sort(byDate);
      if (!all.length) return '';
      const f = all[0], best = all.reduce((a, b) => (b.w > a.w ? b : a), f), l = all[all.length - 1];
      return `<tr data-tr="lift:${id}"><td>${esc(EX[id].name.split(/[,(]/)[0])}</td><td>${f.w}</td><td>${l.w}</td><td>${best.w}</td><td class="${best.w > f.w ? 'pos' : ''}">${best.w > f.w ? sgn(best.w - f.w) : '·'}</td></tr>`;
    }).join('');
    return rows ? `<table class="prog"><tr><th>Lift (lb)</th><th>First</th><th>Latest</th><th>Best</th><th>Gain</th></tr>${rows}</table>` : '<div class="sub">No weights logged yet. They fill in from Strength A and B.</div>';
  }
  function speedSum() {
    return CLUBS.map(c => {
      const all = B.speed.filter(x => x.club === c && !x.del && x.cs != null).sort(byDate);
      if (!all.length) return { c, n: 0 };
      return { c, n: all.length, first: all[0].cs, last: all[all.length - 1].cs, best: Math.max(...all.map(x => x.cs)) };
    });
  }
  const weighed = d => B.body.some(x => !x.del && x.date === d); // a weigh-in logged for that day (by Scott or the Room) ticks the item
  function bodyRows() { return B.body.filter(x => !x.del).sort(byDate); }
  function renderProgress() {
    const pg = $('pgRoot'); if (!pg) return;
    const nx = RETESTS.find(r => r[0] >= today());
    const sp = speedSum(), dr = sp[0], br = bodyRows();
    // KPI tiles
    const kS = $('kpiS'), kB = $('kpiB');
    if (kS) kS.innerHTML = dr.n ? `<div class="kl">Driver speed</div><div class="kv">${dr.best}${dr.n > 1 ? ' ' + Trends.arrow(dr.last - dr.first, Math.abs(dr.last - dr.first) >= 3, 1) : ''}</div><div class="ks">best mph · latest ${dr.last}${dr.n > 1 ? '<br>arrow: latest vs first' : ''}</div>` : `<div class="kl">Driver speed</div><div class="kv">·</div><div class="ks">log on the Speed screen</div>`;
    const lw = [...br].reverse().find(x => x.w != null), lwa = [...br].reverse().find(x => x.waist != null);
    const tw = bodyTrend('w'), ta = bodyTrend('waist'), ark = t => t ? ' ' + Trends.arrow(t.change, t.real, t.good) : '';
    const since = !tw ? '' : ta && ta.since !== tw.since ? `<br>lb since ${short(tw.since)}, waist ${short(ta.since)}` : `<br>since ${short(tw.since)}`;
    if (kB) kB.innerHTML = lw ? `<div class="kl">Weight</div><div class="kv">${lw.w}${ark(tw)}</div><div class="ks">${lwa ? 'waist ' + lwa.waist + ark(ta) : 'lb'}${since}</div>` : `<div class="kl">Weight</div><div class="kv">·</div><div class="ks">log in Body below</div>`;
    [[kS, dr.n && 'speed:Driver'], [kB, lw && 'body:w']].forEach(([el, k]) => { if (!el) return; if (k) { el.dataset.tr = k; el.setAttribute('role', 'button'); } else { delete el.dataset.tr; el.removeAttribute('role'); } });
    let h = `<details class="sec"><summary>Strength<span class="ss">Next test: ${esc(nx ? short(nx[0]) : 'monthly')}</span></summary><div class="inner">
      <div class="sub" style="margin-bottom:8px"><b style="color:var(--ink)">Workout logs</b> are what you lift each session; they set next week's weights. <b style="color:var(--ink)">Tests</b> are a fixed check every 4 weeks (next: ${esc(nx ? nx[1] : 'monthly')}) that shows whether the program is working. A change only counts once it beats "Real".</div>
      <div class="card">${liftsTable()}</div>
      <div class="card"><b>Tests</b>${testsTable()}<div class="sub" style="margin-top:6px">Mobility is the Titleist app's reassessment. Clubhead speed is in Speed.</div></div>
      <div class="card"><b>Log a test</b><label for="tsT">Test</label><select id="tsT">${TESTS.map(t => `<option value="${t.id}">${esc(t.name)} (${t.unit})</option>`).join('')}</select>
      <label for="tsV">Result</label><input id="tsV" type="number" inputmode="decimal" step="any"><label for="tsD">Date</label><input id="tsD" type="date" value="${today()}">
      <div style="margin-top:10px"><button class="b y" id="tsSave">Save</button></div><div class="msg" id="tsMsg"></div></div></div></details>`;
    h += `<details class="sec"><summary>Speed<span class="ss">${dr.n ? 'Driver best ' + dr.best : B.speedOk ? 'Cleared' : 'Locked'}</span></summary><div class="inner">
      <table class="prog"><tr><th>Club speed (mph)</th><th>First</th><th>Latest</th><th>Best</th><th>Change</th></tr>${sp.map(x => x.n ? `<tr data-tr="speed:${x.c}"><td>${x.c}</td><td>${x.first}</td><td>${x.last}</td><td>${x.best}</td><td class="${x.last - x.first >= 3 ? 'pos' : ''}">${x.n > 1 ? sgn(x.last - x.first) : '·'}</td></tr>` : `<tr><td>${x.c}</td><td colspan="4" class="sub">Nothing logged yet</td></tr>`).join('')}</table>
      <div class="sub" style="margin-top:6px">Counts as real at +3 mph. The speed block is ${B.speedOk ? 'cleared by the PT' : 'locked until the PT clears it'}.</div>
      <div style="margin-top:10px"><button class="b y" data-gospeed="1">Speed program and logging ›</button></div></div></details>`;
    h += `<details class="sec"><summary>Body<span class="ss">${lw ? esc(short(lw.date)) : 'Weekly weigh-in'}</span></summary><div class="inner">
      ${br.length ? `<table class="prog"><tr><th></th><th>First</th><th>Latest</th><th>Change</th></tr>${BODYF.map(([k, n, u]) => {
        const a = br.filter(x => x[k] != null); if (!a.length) return '';
        const f = a[0], l = a[a.length - 1];
        return `<tr data-tr="body:${k}"><td>${n}${u ? ' <span class="sub">' + u + '</span>' : ''}</td><td>${f[k]}</td><td>${l !== f ? l[k] : '·'}</td><td>${l !== f ? sgn(l[k] - f[k]) : '·'}</td></tr>`;
      }).join('')}</table>
      <div class="sub" style="margin-top:6px">${br.length} weigh-ins, ${esc(short(br[0].date))} to ${esc(short(br[br.length - 1].date))}. Weight up with the waist flat or down reads as water, not fat.</div>` : '<div class="sub">Nothing logged yet. Sunday weigh-in: the Arboleaf numbers and a tape-measure waist.</div>'}
      <div class="card"><b>Log a weigh-in</b><div class="sub">From the Arboleaf scale, Sunday morning. Leave any blank.</div>
      <div class="exrow">${BODYF.map(([k, n, u]) => `<div><label for="bd_${k}">${n}${u ? ' (' + u + ')' : ''}</label><input id="bd_${k}" type="number" inputmode="decimal" step="any"></div>`).join('')}</div>
      <label for="bdD">Date</label><input id="bdD" type="date" value="${today()}">
      <div style="margin-top:10px"><button class="b y" id="bdSave">Save</button></div><div class="msg" id="bdMsg"></div></div>
      ${br.length ? `<div class="sub" style="margin-top:8px">Recent: ${br.slice(-4).reverse().map(x => `${esc(short(x.date))}${x.src === 'room' ? ' <span class="sub">(from screenshot)</span>' : ''} <button class="b" data-bddel="${x.id}" style="min-height:28px;padding:0 8px" aria-label="Delete ${esc(short(x.date))}">×</button>`).join(' ')}</div>` : ''}</div></details>`;
    const open = [...pg.querySelectorAll('details.sec')].map(d => d.open);
    pg.innerHTML = h;
    pg.querySelectorAll('details.sec').forEach((d, i) => { if (open[i]) d.open = true; });
    $('tsSave').addEventListener('click', () => {
      const v = parseFloat($('tsV').value);
      if (Number.isNaN(v)) { $('tsMsg').textContent = 'Enter a result.'; return; }
      const now = Date.now();
      B.tests.push({ id: now, u: now, date: $('tsD').value || today(), test: $('tsT').value, value: v });
      save(); render(); $('tsMsg').textContent = 'Saved.';
    });
    $('bdSave').addEventListener('click', () => {
      const e = {}; let any = false;
      BODYF.forEach(([k]) => { const v = parseFloat($('bd_' + k).value); e[k] = Number.isNaN(v) ? null : v; if (e[k] != null) any = true; });
      if (!any) { $('bdMsg').textContent = 'Enter at least one number.'; return; }
      const now = Date.now(); Object.assign(e, { id: now, u: now, date: $('bdD').value || today() });
      B.body.push(e); save(); render(); $('bdMsg').textContent = 'Saved.';
    });
  }

  function render() {
    renderProgress();
    const root = $('bdRoot'); if (!root) return;
    root.innerHTML = VIEW === 'main' ? renderMain() : VIEW === 'ses' ? renderSession() : VIEW === 'speed' ? renderSpeed() : VIEW === 'sg' ? renderSG() : renderMain();
    const ok = $('spOk'), lk = $('spLock'), ss = $('spSave');
    if (ok) ok.addEventListener('click', () => { B.speedOk = today(); save(); render(); });
    if (lk) lk.addEventListener('click', () => { B.speedOk = null; save(); render(); });
    if (ss) ss.addEventListener('click', () => {
      const e = { club: $('spC').value }; let any = false;
      SPD.forEach(([k]) => { const v = parseFloat($('sp_' + k).value); e[k] = Number.isNaN(v) ? null : v; if (e[k] != null) any = true; });
      if (!any) { $('spMsg').textContent = 'Enter at least one number.'; return; }
      const now = Date.now(); Object.assign(e, { id: now, u: now, date: $('spD').value || D });
      B.speed.push(e); save(); render(); $('spMsg').textContent = 'Saved.';
    });
  }

  document.addEventListener('click', ev => { const t = ev.target.closest('#v-leaks [data-tr]'); if (t) openTrend(t.dataset.tr); });
  document.addEventListener('click', ev => {
    const root = $('bdRoot'), pg = $('pgRoot');
    if (!(root && root.contains(ev.target)) && !(pg && pg.contains(ev.target))) return;
    const t = ev.target.closest('button'); if (!t) return;
    const ds = t.dataset;
    if (ds.gospeed) { if (window.show) window.show('today'); VIEW = 'speed'; render(); window.scrollTo(0, 0); return; }
    if (ds.bddel) { const x = B.body.find(s => String(s.id) === ds.bddel); if (x) { x.del = true; x.u = Date.now(); save(); render(); } return; }
    if (ds.spdel) { const x = B.speed.find(s => String(s.id) === ds.spdel); if (x) { x.del = true; x.u = Date.now(); save(); render(); } return; }
    if (ds.numopen) { NUMOPEN = ds.numopen === '1'; render(); return; }
    if (ds.more) { MORE = !MORE; render(); return; }
    if (ds.wk) { WKOPEN = !WKOPEN; render(); return; }
    if (ds.nav) { foldAll(); D = +ds.nav === 0 ? today() : addDays(D, +ds.nav); render(); return; }
    if (ds.round) { const x = day(D), n = +ds.round; x.done.round = (x.done.round === n || (n === 18 && x.done.round === true)) ? false : n; touch(D); save(); render(); return; }
    if (ds.hedit) { HEDIT = ds.hedit === '1'; render(); return; }
    if (ds.hsave) {
      const v = parseFloat($('hcV').value), low = parseFloat($('hcL').value);
      if (Number.isNaN(v)) return;
      B.hcp = { v, low: Number.isNaN(low) ? null : low, date: today(), u: Date.now() }; HEDIT = false; save(); render(); return;
    }
    if (ds.exinfo) { showEx(ds.exinfo); return; }
    if (ds.rest) { startRest(); return; }
    if (ds.hold) { startHold(t, +ds.hold); return; }
    if (ds.view) { VIEW = ds.view; render(); window.scrollTo(0, 0); return; }
    if (ds.ses) { SES = ds.ses; VIEW = 'ses'; render(); window.scrollTo(0, 0); return; }
    if (ds.sgo) { SGP = null; VIEW = 'sg'; render(); window.scrollTo(0, 0); return; }
    if (ds.sgp) { SGP[ds.sgp] = SGP[ds.sgp] === +ds.val ? null : +ds.val; const y = window.scrollY; render(); window.scrollTo(0, y); return; }
    if (ds.sgsave) { const x = day(D); SGK.forEach(([k]) => { x[k] = SGP[k]; }); x.done.sg = true; touch(D); save(); SGP = null; VIEW = 'main'; render(); window.scrollTo(0, 0); return; }
    if (ds.gotab) { if (window.show) window.show(ds.gotab); window.scrollTo(0, 0); return; }
    if (ds.num) { const x = day(D), v = +ds.val; x[ds.num] = x[ds.num] === v ? null : v; touch(D); save(); render(); return; }
    if (ds.tick) {
      if (ds.tick.startsWith('lift:')) {
        const id = ds.tick.slice(5), cur = liftOn(id, D), now = Date.now();
        if (cur) { cur.del = true; cur.u = now; } else { B.lifts.push({ id: now, u: now, date: D, s: SES, ex: id, w: null, reps: [] }); markStrength(); }
        save(); render(); return;
      }
      const x = day(D); x.done[ds.tick] = !x.done[ds.tick]; touch(D); save(); render(); return;
    }
    if (ds.fill) {
      const card = t.closest('.ex'), last = lastLift(ds.fill, D); if (!last) return;
      const w = card.querySelector('.w'); if (w) w.value = last.w ?? '';
      card.querySelectorAll('.r').forEach((r, i) => { r.value = last.reps[i] ?? ''; });
      return;
    }
    if (ds.save) {
      const card = t.closest('.ex'), id = ds.save, e = exFor(id, D);
      const reps = [...card.querySelectorAll('.r')].map(r => r.value === '' ? null : parseFloat(r.value)).filter(v => v != null && !Number.isNaN(v));
      if (!reps.length) { alertIn(card, 'Enter at least one set.'); return; }
      const wEl = card.querySelector('.w'); const w = wEl && wEl.value !== '' ? parseFloat(wEl.value) : (e.wt === 'vest' ? 0 : null);
      const cur = liftOn(id, D), now = Date.now();
      if (cur) { cur.w = w; cur.reps = reps; cur.u = now; } else B.lifts.push({ id: now, u: now, date: D, s: SES, ex: id, w, reps });
      markStrength(); save(); render();
    }
  });
  function markStrength() { const x = day(D); x.done[SES === 'A' ? 'strA' : 'strB'] = true; touch(D); }
  function alertIn(card, msg) { let m = card.querySelector('.msg'); if (!m) { m = document.createElement('div'); m.className = 'msg'; card.appendChild(m); } m.textContent = msg; }

  // Back to today when the app comes back after midnight.
  let lastToday = today();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (today() !== lastToday) { lastToday = today(); D = today(); VIEW = 'main'; foldAll(); } render(); pull(); } });

  window.BodyApp = { render, pull, merge, weekScore, _data: () => B, wkSet, weekStart, addDays, short,
    sgHist: () => Object.entries(B.days || {}).map(([date, x]) => ({ date, t: x.t || 0, parts: [['Line', x.sgLine], ['Rough', x.sgRough], ['Sand', x.sgSand]].filter(([, n]) => n != null) })).filter(x => x.parts.length),
    wkFull: ws => { const o = wkSet(ws), over = {}; for (let i = 0; i < 7; i++) { const d = addDays(ws, i); if (ovrOn(d)) over[DOW[parse(d).getDay()]] = OVR[d]; } o.over = over; return o; }, today: () => today(),
    setWk: (ws, o) => { B.wk = B.wk || {}; B.wk[ws] = Object.assign(wkSet(ws), o, { u: Date.now() }); save(); render(); } };
  render(); pull();
})();
