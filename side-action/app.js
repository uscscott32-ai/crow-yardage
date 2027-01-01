// Side Action screens. Scoring lives in engine.js, rules text in rules.js.
(function () {
  'use strict';
  const VER = '2027-01-01a', E = ENGINE, G = E.G, $ = id => document.getElementById(id), app = $('app');
  const ld = (k, d) => { try { const v = localStorage.getItem('sa_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const sv = (k, v) => { try { localStorage.setItem('sa_' + k, JSON.stringify(v)); } catch (e) { toast('This phone is out of storage'); } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ---- Saved data ----
  let roster = ld('roster', []), me = ld('me', null), meOk = ld('meOk', false), R = ld('round', null), hist = ld('hist', []), del = ld('del', []), cfg = ld('cfg', {});
  let V = R && R.on ? { s: 'hole' } : { s: 'home' }, back = [], tmp = {};
  const saveR = () => { if (R) R.u = Date.now(); sv('round', R); mark(); };
  const saveAll = () => { sv('roster', roster); sv('me', me); sv('meOk', meOk); sv('hist', hist); sv('del', del); sv('cfg', cfg); mark(true); };

  // ---- Game facts used by the screens ----
  const RG = {}; RULES.forEach(s => s.g.forEach(g => { RG[g.k] = g; }));
  RULES.side.forEach(([k, n, how]) => { RG[k] = { k, n, side: 1, how, p: '2, 3 or 4', score: 'Collects the stake from every other player.' }; });
  RG.snake.score = 'The holder pays the stake to every other player after the last hole.';
  const NAME = k => RG[k].n.replace(/ \((5-3-1|4-2-0|Chicago|Hollywood|Pinehurst)\)/, '');
  const TAG = { stroke: 'Lowest total', match: 'Win the most holes', nassau: 'Front, back and total', skins: 'Win a hole outright', stableford: 'Points for each score', quota: 'Beat your points target', bbb: 'First on, closest, first in', rabbit: 'Hold it after 9 and 18', hammer: 'Double the hole mid-hole', nines: '9 points on every hole', split6: '6 points on every hole', wolf3: 'Pick a partner or go alone', two1: 'One against the other two', banker: 'One plays everyone', defender: 'One defends each hole', wolf: 'Pick a partner or go alone', bestball: "Partners' better ball", highlow: 'Low ball and high ball', lowtotal: 'Best ball and team total', vegas: '4 and 5 makes 45', sixes: 'New partners every 6 holes', acey: 'Low wins, high pays', umbrella: 'Five team points a hole', scramble: 'Pick the best ball each time', shamble: 'Best drive, then your own ball', altshot: 'Share one ball', chapman: 'Swap balls after the drive', greenie: 'Closest on a par 3, with a par', ctp: 'Closest on a par 3', sandy: 'Par from a bunker', barkie: 'Par after hitting a tree', chip: 'Hole out from off the green', birdie: 'Birdies and eagles', ld: 'Longest in the fairway', snake: 'Last three-putt pays' };
  const STK = { nassau: 5, match: 5, stroke: 5, stableford: 5, quota: 5, rabbit: 5, two1: 5, bestball: 5, sixes: 5, scramble: 5, shamble: 5, altshot: 5, chapman: 5, skins: 2, hammer: 2, acey: 2, snake: 2, wolf: 1, vegas: 0.25, umbrella: 0.05, bbb: 0.5, nines: 0.5, split6: 0.5 };
  const STEPS = [0.05, 0.1, 0.25, 0.5, 1, 2, 3, 4, 5, 10, 15, 20, 25, 50, 100];
  const SLBL = { nassau: 'Stake for each bet', skins: 'Each skin', bbb: 'Each point', hammer: 'Each hole', nines: 'Each point', split6: 'Each point', wolf3: 'Each point', wolf: 'Each point', defender: 'Each point', highlow: 'Each point', lowtotal: 'Each point', vegas: 'Each point', umbrella: 'Each point', sixes: 'Each six holes', acey: 'Ace', banker: 'Smallest bet', rabbit: 'Each nine', snake: 'Paid to each player' };
  const YN = [[false, 'Off'], [true, 'On']];
  function opts(g) { // [field, label, choices] shown on a game's setup screen
    const n = R.players.length, a = [], full = R.nines === '18' || R.cut;
    const ver = [['match', 'Match'], ...(full ? [['nassau', 'Nassau']] : [])];
    if (G[g.k].V) a.push(['ver', 'Score it as', [...ver, ['stroke', 'Stroke play']]]);
    if (g.k === 'stroke' && full) a.push(['three', 'Bets', [[false, 'Total only'], [true, 'Front, back, total']]]);
    if ((g.k === 'match' || g.k === 'nassau') && n === 4) a.push(['teams', 'Sides', [[false, 'Every player'], [true, 'Two teams']]]);
    if (g.k === 'skins') a.push(['carry', 'Tied holes', [[true, 'Carry over'], [false, 'No skin']]]);
    if (g.k === 'stableford') a.push(['mod', 'Points', [[false, 'Regular'], [true, 'Modified']]], ['point', 'Pays', [[false, 'Winner takes it'], [true, 'By the point']]]);
    if (g.k === 'quota') a.push(['base', 'Target from', [[36, '36'], [39, '39']]]);
    if (g.k === 'bbb') a.push(['sweep', 'All three count double', YN]);
    if (g.k === 'rabbit') a.push(['steal', 'When another player wins a hole', [[false, 'It runs loose'], [true, 'They take it']]]);
    if (g.k === 'hammer') a.push(['tiepay', 'Tied holes', [[true, 'Add to next hole'], [false, 'Pay nothing']]], ['lim', 'Hammers per hole', [[0, 'No limit'], [1, '1'], [2, '2'], [3, '3']]]);
    if (g.k === 'nines') a.push(['sweep', 'Win by 2 takes all 9', YN]);
    if (g.k === 'two1') { a.push(['solo', g.rot ? 'Alone first' : 'Playing alone', R.players.map((p, i) => [i, p.name])], ['rot', 'Who is alone', [[false, 'Same all round'], [true, full ? 'Change every 6' : 'Change every 3']]]); if (full && !g.rot) a.push(['ver', 'Score it as', ver]); }
    if (g.k === 'banker') a.push(['next', 'Next banker', [['order', 'In order'], ['low', 'Best last score']]], ['triple', 'On par 3s', [[false, 'Double'], [true, 'Triple']]]);
    if ((g.k === 'wolf' || g.k === 'defender') && n === 4) a.push(['last', (g.k === 'wolf' ? 'Wolf' : 'Defender') + (full ? ' on the last 2 holes' : ' on the last hole'), [[true, 'Last place'], [false, 'In order']]]);
    if (g.k === 'wolf' || g.k === 'wolf3') a.push(['tee', 'The Wolf tees off', [['first', 'First'], ['last', 'Last']]]);
    if (g.k === 'vegas') a.push(['flip', 'Birdie flips their number', YN], ['cap', 'Most points on a hole', [[0, 'No cap'], [10, '10'], [20, '20'], [50, '50']]]);
    if (g.k === 'acey') a.push(['carry', 'Tied bets', [[false, 'Pay nothing'], [true, 'Carry over']]]);
    if (g.k === 'umbrella') a.push(['flat', 'Each item is worth', [[false, 'The hole number'], [true, '1 point']]]);
    if (full && (g.k === 'nassau' || g.ver === 'nassau') && !g.rot) a.push(['press', 'Presses', [['off', 'Off'], ['hand', 'By hand'], ['auto', 'At 2 down']]]);
    return a;
  }
  const DEF = { ver: 'match', three: false, teams: false, carry: true, mod: false, point: false, base: 36, sweep: false, steal: false, tiepay: true, lim: 0, solo: 0, rot: false, next: 'order', triple: false, last: true, tee: 'first', flip: false, cap: 0, flat: false, press: 'off' };
  function newGame(k) {
    const g = { k, net: !G[k].S && !G[k].noNet, unit: '$', stake: STK[k] || 1, sides: 0 };
    if (k === 'acey') { g.stake2 = 1; g.carry = false; } if (k === 'banker') g.max = 5; if (k === 'ld') g.holes = [2, 13].filter(h => E.order(R).includes(h));
    if (R.players.length === 4 && k === 'nassau') g.teams = true;
    Object.assign(g, cfg[k] || {});
    if (k === 'ld') g.holes = g.holes.filter(h => E.order(R).includes(h)); if (g.solo >= R.players.length) g.solo = 0;
    opts(g).forEach(([f, , c]) => { if (g[f] === undefined) g[f] = DEF[f]; if (!c.some(x => x[0] === g[f])) g[f] = c[0][0]; });
    if (R.nines !== '18' && !R.cut) { if (g.ver === 'nassau') g.ver = 'match'; g.press = 'off'; }
    return g;
  }
  const teamsGame = g => R.players.length === 4 && (G[g.k].T || ((g.k === 'match' || g.k === 'nassau') && g.teams) || g.k === 'sixes');
  const usd = x => '$' + (Number.isInteger(x) ? x : x.toFixed(2));
  const amt = (x, u) => { const a = Math.abs(x), s = x < 0 ? '−' : x > 0 ? '+' : ''; return `<span class="n ${x < 0 ? 'o' : x > 0 ? 'g' : ''}">${s}${u === 'pt' ? +a.toFixed(2) + ' pts' : usd(a)}</span>`; };
  const stakeTxt = (g, v = g.stake) => g.unit === 'pt' ? `${v} ${v === 1 ? 'pt' : 'pts'}` : usd(v);
  const sumTxt = g => { const a = []; if (teamsGame(g)) a.push(g.k === 'sixes' ? 'changing teams' : '2 teams'); if (g.ver && G[g.k].V) a.push({ match: 'match', nassau: 'Nassau', stroke: 'stroke play' }[g.ver]); if (!G[g.k].S && !G[g.k].noNet) a.push(g.net ? 'net' : 'gross'); a.push(stakeTxt(g) + (g.k === 'banker' ? '–' + stakeTxt(g, g.max) : g.k === 'acey' ? ' and ' + stakeTxt(g, g.stake2) : '')); if (g.k === 'skins') a.push(g.carry ? 'ties carry' : 'no carry'); if (g.press && g.press !== 'off') a.push(g.press === 'auto' ? 'auto press' : 'presses'); const s = a.join(' · '); return s[0].toUpperCase() + s.slice(1); };
  const day = t => new Date(t).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const ord = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');

  // ---- Small pieces of screen ----
  const A = (a, v) => `data-a="${a}"${v === undefined ? '' : ` data-v="${esc(v)}"`}`;
  const hd = (l, t, r = '') => `<div class="hd">${l ? `<button ${A('back')}>‹ ${l}</button>` : '<span></span>'}<b>${t}</b>${r || '<span></span>'}</div>`;
  const T = (a, b) => `<div><div class="t">${a}</div>${b ? `<div class="m">${b}</div>` : ''}</div>`;
  const L = (a, b = '', act = '') => act ? `<button class="l" ${act}>${a}<span class="r">${b}</span></button>` : `<div class="l">${a}<span class="r">${b}</span></div>`;
  const sec = (t, r = '') => `<div class="sec"><span>${t}</span>${r}</div>`;
  const ib = k => `<button class="i" ${A('rule', k)} aria-label="Rules for ${esc(NAME(k))}"><i>i</i></button>`;
  const seg = (a, f, cur, act = 'opt') => `<div class="sg">${a.map(([v, t], i) => `<button class="${v === cur ? 'on' : ''}" ${A(act, f + '|' + i)}>${esc(t)}</button>`).join('')}</div>`;
  const foot = h => `<div class="ft"><div>${h}</div></div>`;
  const go = (t, a, c = '') => `<button class="go ${c}" ${a}>${t}</button>`;
  let tt; function toast(t) { const e = $('ts'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2600); }

  // ---- Screens ----
  const S = {
    home() {
      const y = new Date().getFullYear(), st = season(y), mine = st.find(x => x.id === me), last = hist[0], owe = owed();
      let h = `<div style="margin-top:6px;display:flex;justify-content:space-between;align-items:center"><div><div class="big">Side Action</div><div class="m">${esc(E.COURSES.crow.name)}</div></div><button class="g" style="min-height:44px" ${A('nav', 'settings')}>Settings</button></div>`;
      if (R) h += go(R.on ? `Resume round · hole ${R.cur}` : 'Continue setting up', A('resume')) + `<button class="m ct" style="min-height:40px" ${A('drop')}>${tmp.drop ? '<span class="o">Tap again to throw this round away</span>' : 'Throw this round away'}</button>`;
      else h += go('Start a round', A('start'));
      h += go('Pick a random game', A('random'), 's');
      if (last) {
        const k = last.players.findIndex(p => p.id === me), hasD = last.games.some(g => g.unit !== 'pt');
        h += sec('Last round · ' + day(last.t0)) + `<div class="c">${L(T(esc(last.games.map(g => NAME(g.k)).join(', ')), esc(last.players.map(p => p.name).join(', '))), k >= 0 ? amt(hasD ? last.total.$[k] : last.total.pt[k], hasD ? '$' : 'pt') : '<span class="m">›</span>', A('open', last.id))}</div>`;
      }
      if (owe.length) h += sec('Still owed') + `<div class="c">${owe.slice(0, 3).map(o => L(T(`${esc(o.fn)} owes ${esc(o.tn)}`), `<span class="n">${usd(o.a)}</span>`)).join('')}</div>`;
      if (mine) h += sec(`Your ${y} season`) + `<div class="c">${L(T('Winnings', mine.r + (mine.r === 1 ? ' round' : ' rounds')), amt(mine.$, '$'))}${L(T('Standings'), `<span class="m">${ord(st.indexOf(mine) + 1)} of ${st.length} ›</span>`, A('nav', 'season'))}</div>`;
      h += sec('More') + `<div class="c">${mine ? '' : L(T('Season'), '<span class="m">›</span>', A('nav', 'season'))}${L(T('Rules for every game'), '<span class="m">27 games ›</span>', A('nav', 'rules'))}${L(T('Players'), `<span class="m">${roster.length} saved ›</span>`, A('nav', 'roster'))}${hist.length ? L(T('Past rounds'), `<span class="m">${hist.length} ›</span>`, A('nav', 'past')) : ''}</div>`;
      return h;
    },
    players() {
      const gv = E.given(R), lock = Object.keys(R.holes).length > 0, tees = Object.keys(E.course(R).tees), free = roster.filter(p => !R.players.some(q => q.id === p.id));
      let h = hd(lock ? 'Round' : 'Home', "Who's playing");
      if (!lock) { h += seg([['18', '18 holes'], ['front', 'Front 9'], ['back', 'Back 9']], 'nines', R.nines, 'nines'); if (R.nines === '18') h += seg([[1, 'Start on 1'], [10, 'Start on 10']], 'start', R.start, 'startOn'); }
      if (R.want) h += `<div class="b">${NAME(R.want)} · ${R.wantN} players</div>`;
      if (!lock && !meOk && roster.length) h += `<div class="c p"><div class="t">Which one is you?</div><div class="m">You will be player 1 in every new round. Not here? Add yourself below, then tap your name.</div><div class="pls" style="margin:10px 0 0">${roster.map(p => `<button class="f" ${A('me', p.id)}>${esc(p.n)}</button>`).join('')}</div></div>`;
      if (R.players.length) h += `<div class="m">Check each index. It starts with the last one used. The top player is first in games that take turns.</div>`;
      R.players.forEach((p, i) => {
        h += `<div class="c p"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px">${`<div style="min-width:0"><div class="t">${esc(p.name)}</div><div class="m">Course handicap <span id="ch${i}">${p.ch}</span></div></div>`}<span style="display:flex;gap:6px;flex:none">${lock ? '' : `${i ? `<button class="f" ${A('up', i)} aria-label="Move ${esc(p.name)} up">↑</button>` : ''}<button class="f" style="font-size:15px;color:#d5d5da" ${A('rm', i)}>Remove</button>`}</span></div>
        <div style="display:grid;grid-template-columns:76px 1fr auto;gap:8px;margin-top:10px;align-items:end"><label class="m">Index<input data-i="idx" data-v="${i}" inputmode="decimal" autocomplete="off" value="${p.idx === null ? '' : p.idx < 0 ? '+' + -p.idx : p.idx}"></label><label class="m">Tees<select data-i="tee" data-v="${i}">${tees.map(t => `<option ${t === p.tee ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <div><div class="m ct">Strokes given</div><div style="display:flex;align-items:center;gap:4px"><button class="f" ${A('adj', i + '|-1')} aria-label="One fewer">−</button><span class="n ct" id="gv${i}" style="min-width:30px">${gv[i]}</span><button class="f" ${A('adj', i + '|1')} aria-label="One more">+</button></div></div></div></div>`;
      });
      if (!lock && R.players.length < 4) {
        if (free.length) h += sec('Add a saved player') + `<div class="pls" style="margin:0">${free.map(p => `<button class="f" ${A('addp', p.id)}>+ ${esc(p.n)}</button>`).join('')}</div>`;
        h += sec(free.length || R.players.length ? 'Add a new player' : roster.length ? 'Add a player' : 'Start with yourself') + `<div class="c p" style="display:grid;grid-template-columns:1fr 84px auto;gap:8px"><input id="nn" placeholder="${roster.length ? 'Name' : 'Your name'}" maxlength="12" autocomplete="off" autocapitalize="words"><input id="ni" placeholder="Index" inputmode="decimal" autocomplete="off"><button class="f g" ${A('newp')}>Add</button></div>`;
      }
      const n = R.players.length;
      return h + foot(go(n < 2 ? 'Add at least 2 players' : lock ? 'Change the games' : 'Pick the games', A('togames') + (n < 2 ? ' disabled' : ''), lock ? 's' : '') + (lock ? go('Done', A('toHole')) : ''));
    },
    games() {
      const n = R.players.length, f = tmp.f || 'all', ks = Object.keys(G).filter(k => E.fits(k, n, R.nines)), on = k => R.games.find(g => g.k === k), ob = E.oneBall(R);
      const isT = k => G[k].T || k === 'sixes', show = k => f === 'all' ? !G[k].S : f === 'side' ? G[k].S : f === 'team' ? isT(k) : !G[k].S && !isT(k);
      const row = k => { const g = on(k), no = !g && ((ob && !G[k].S) || (ob && G[k].own) || (G[k].B && R.games.some(x => !G[x.k].S || G[x.k].own))); return `<div class="l"><button style="display:flex;gap:11px;align-items:center;flex:1;min-height:44px;${no ? 'opacity:.4' : ''}" ${A(g ? 'cfg' : 'pick', k)}><span class="k ${g ? 'on' : ''}">${g ? '✓' : ''}</span>${T(NAME(k), g ? sumTxt(g) + ' ›' : TAG[k])}</button>${ib(k)}</div>`; };
      const picked = R.games.map(g => g.k), rest = ks.filter(k => !on(k) && show(k)), fl = [['all', 'All'], ['own', 'Own ball']]; if (ks.some(isT)) fl.push(['team', 'Teams']); fl.push(['side', 'Side bets']);
      return hd('Players', 'Games') + seg(fl, 'f', f, 'filter') + `<div class="m">${ks.filter(k => !G[k].S).length} games fit ${n} players${R.nines === '18' ? '' : ' over 9 holes'}. Tap i for the rules.</div>` + go('Pick a random game', A('random', 'setup'), 's') + (picked.length ? sec('Picked') + `<div class="c">${picked.map(row).join('')}</div>` : '') + sec(f === 'side' ? 'Side bets' : 'More games') + `<div class="c">${rest.map(row).join('')}</div>` +
        (ob ? `<div class="m ct">${NAME(ob.k)} has one score per team, so games that need your own score are off.</div>` : '') + foot(go(picked.length ? (R.on ? 'Back to the round' : 'Start the round') : 'Pick a game', A('play') + (picked.length ? '' : ' disabled')));
    },
    random() {
      const n = V.n, g = V.g && RG[V.g], fromSetup = V.setup, live = R && !fromSetup, nines = fromSetup ? R.nines : V.h, ks = pool(n, nines);
      let h = hd(fromSetup ? 'Games' : 'Home', 'Random game');
      h += fromSetup ? `<div class="m ct">${n} players${R.nines === '18' ? '' : ', 9 holes'} · ${ks.length} games in the draw</div>` : sec('Players and holes') + seg([[2, '2'], [3, '3'], [4, '4']], 'n', n, 'rn') + seg([['18', '18 holes'], ['front', 'Front 9'], ['back', 'Back 9']], 'h', V.h, 'rh') + `<div class="m ct">${ks.length} games in the draw</div>`;
      h += `<div class="c p ct" style="min-height:150px;display:flex;flex-direction:column;justify-content:center;gap:4px"><div class="big" id="rg" style="font-size:30px">${g ? NAME(g.k) : 'Ready?'}</div><div class="m" id="rt">${g ? TAG[g.k] : 'Tap the button and the app picks one.'}</div></div>`;
      if (g) h += `<div class="c p" id="rd">${esc(g.how)}</div><button class="g ct" id="rl" style="min-height:44px" ${A('rule', g.k)}>Full rules</button>`;
      if (g && fromSetup && R.games.some(x => !G[x.k].S)) h += '<div class="m ct">Playing this replaces the games you picked. Side bets stay.</div>';
      if (g && live) h += '<div class="m ct">Finish or throw away the round you have open to play this one.</div>';
      return h + foot(g ? go('Pick again', A('spin'), 's') + go('Play this game', A('userand') + (live ? ' disabled' : '')) : go('Pick a game for us', A('spin')));
    },
    cfg() {
      const g = R.games.find(x => x.k === V.k); if (!g) return S.games();
      const n = R.players.length, r = RG[g.k], nm = i => esc(R.players[i].name);
      let h = hd('Games', NAME(g.k), ib(g.k)) + `<div class="c p">${esc(r.how)}</div>`;
      if (!G[g.k].S && !G[g.k].noNet) h += sec('Strokes') + seg([[true, 'Net'], [false, 'Gross']], 'net', g.net) + (g.net ? `<div class="m ct">${strokeLine(g)}</div>` : '');
      h += sec('Playing for') + seg([['$', 'Dollars'], ['pt', 'Points']], 'unit', g.unit);
      const st = (l, f) => L(T(l), `<button class="f" ${A('stk', f + '|-1')} aria-label="Lower">−</button><span class="n">${stakeTxt(g, g[f])}</span><button class="f" ${A('stk', f + '|1')} aria-label="Higher">+</button>`);
      h += `<div class="c">${st(SLBL[g.k] || 'Stake', 'stake')}${g.k === 'acey' ? st('Deuce', 'stake2') : ''}${g.k === 'banker' ? st('Largest bet', 'max') : ''}</div>`;
      opts(g).forEach(([f, l, c]) => { h += sec(l) + seg(c, f, g[f]); });
      if (teamsGame(g)) { const P = E.PART[g.sides || 0]; h += sec(g.k === 'sixes' ? 'Partners for the first six' : 'Teams') + `<div class="c">${L(T(`${nm(P[0][0])} and ${nm(P[0][1])}`), '<span class="g">Swap</span>', A('swap'))}${L(T(`${nm(P[1][0])} and ${nm(P[1][1])}`))}</div>`; }
      if (g.k === 'ld') h += sec('Holes') + `<div class="pls" style="margin:0">${E.order(R).filter(x => E.course(R).par[x - 1] > 3).map(x => `<button class="pl ${g.holes.includes(x) ? 'on' : ''}" ${A('ldh', x)}>${x}</button>`).join('')}</div>`;
      if (g.k === 'nassau' && g.press === 'off') h += `<div class="m ct">The most a player can lose is ${stakeTxt(g, 3 * g.stake * (n === 4 && g.teams ? 1 : n - 1))}.</div>`;
      return h + foot(go('Remove', A('unpick', g.k), 's') + go('Save', A('back')));
    },
    hole() {
      const h = R.cur, o = E.order(R), i = o.indexOf(h), c = E.course(R), par = c.par[h - 1], H = R.holes[h] || {}, x = H.x || {}, tot = E.totals(R), ob = E.oneBall(R), n = R.players.length;
      const res = k => tot.games[R.games.findIndex(g => g.k === k)], g = k => R.games.find(y => y.k === k), nm = p => esc(R.players[p].name), all = R.players.map((_, p) => p);
      const played = E.playedHoles(R).includes(h);
      let out = `<div class="hd">${i ? `<button ${A('hole', o[i - 1])}>‹ ${o[i - 1]}</button>` : `<button ${A('nav', 'home')}>‹ Home</button>`}<b>Hole ${h} · Par ${par}</b>${i < o.length - 1 ? `<button ${A('hole', o[i + 1])}>${o[i + 1]} ›</button>` : '<span></span>'}</div>`;
      // What is at stake on this hole
      const ban = [];
      if (g('skins') && !played) { const before = { ...R, holes: Object.fromEntries(Object.entries(R.holes).filter(([k]) => o.indexOf(+k) < i)) }, p = E.play(before, g('skins')).pot + 1; if (p > 1) ban.push(p + ' skins on this hole'); }
      if (g('ld') && g('ld').holes.includes(h)) ban.push('Long drive hole');
      if (g('defender')) ban.push(`${nm(res('defender').role[h])} defends`);
      if (ban.length) out += `<div class="b">${ban.join(' · ')}</div>`;
      // Questions before the tee shots
      ['wolf', 'wolf3'].forEach(k => {
        if (!g(k)) return; const w = res(k).role[h], v = x.wolf, set = v !== undefined && v !== null && v !== w;
        const op = (val, t, s) => L(T(t, s), `<span class="k ${v === val ? 'on' : ''}">${v === val ? '✓' : ''}</span>`, A('x', 'wolf|' + val));
        out += `<div class="b">${nm(w)} is the Wolf</div>`;
        if (set && !tmp.wolf) out += `<div class="c">${L(T(v === 'lone' ? 'Lone Wolf' : v === 'blind' ? 'Blind Wolf' : `${nm(w)} and ${nm(v)}`, 'against ' + all.filter(p => p !== w && p !== v).map(nm).join(' and ')), '<span class="g">Change</span>', A('tmp', 'wolf'))}</div>`;
        else out += `<div class="c">${all.filter(p => p !== w).map(p => op(p, 'With ' + nm(p))).join('')}${op('lone', k === 'wolf' ? 'Lone Wolf' : 'Alone', k === 'wolf' ? 'Alone against three. Win 3 points.' : 'Alone against two. Win 2 points.')}${k === 'wolf' ? op('blind', 'Blind Wolf', 'Called before anyone tees off. Points double.') : ''}</div>`;
      });
      if (g('banker')) {
        const b = g('banker'), w = res('banker').role[h], B = x.banker || {}, bet = p => Math.min(Math.max(b.stake, b.max), Math.max(b.stake, (B.bets || [])[p] || b.stake)), tw = b.triple && par === 3 ? 'Triple' : 'Double';
        out += `<div class="b">${nm(w)} is the banker</div><div class="c">${all.filter(p => p !== w).map(p => L(T(nm(p)), `<button class="pl ${(B.dbl || [])[p] ? 'on' : ''}" ${A('bk', 'dbl|' + p)}>${tw}</button><button class="f" ${A('bk', 'bet|' + p + '|-1')} aria-label="Lower">−</button><span class="n">${stakeTxt(b, bet(p))}</span><button class="f" ${A('bk', 'bet|' + p + '|1')} aria-label="Higher">+</button>`)).join('')}${L(T(nm(w), 'Against everyone'), `<button class="pl ${B.back ? 'on' : ''}" ${A('bk', 'back')}>${tw} back</button>`)}</div>`;
      }
      R.games.filter(y => y.press === 'hand' && (y.k === 'nassau' || y.ver === 'nassau') && !y.rot).forEach(y => {
        const ids = []; if (y.k === 'nassau' && !(n === 4 && y.teams) && n > 2) for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) ids.push([a + '-' + b, `${nm(a)} v ${nm(b)}`]); else ids.push(['t', 'New bet from this hole']);
        if (i === 0 || i === 9) return; // the main bets start here
        out += sec(NAME(y.k) + ' press') + `<div class="pls" style="margin:0">${ids.map(([id, t]) => `<button class="pl ${(x.press || {})[id] ? 'on' : ''}" ${A('press', id)}>${t}</button>`).join('')}</div>`;
      });
      if (g('hammer')) {
        const q = g('hammer'), Rh = res('hammer').hold, S2 = E.sidesOf(R, q), side = s => S2[s].map(nm).join(' and '), hold = Rh[h + 'n'], list = x.hammer || [], dead = Rh[h + 'd'], can = s => !dead && (hold === null || hold === undefined || hold === s) && (!q.lim || list.length < q.lim);
        out += sec('Hammer') + `<div class="c">${L(T(dead ? 'Hole given up' : 'This hole is worth', dead ? `${side(1 - list[list.length - 1].by)} gave it up` : hold === null || hold === undefined ? 'Either side can throw the hammer' : `${side(hold)} can throw next`), `<span class="n">${stakeTxt(q, q.stake * Rh[h + 'v'])}</span>`)}</div>`;
        if (tmp.ham !== undefined && tmp.ham !== null) out += `<div class="c p"><div class="t" style="margin-bottom:9px">${side(tmp.ham)} threw it. ${side(1 - tmp.ham)}:</div><div style="display:flex;gap:8px"><button class="f" style="flex:1" ${A('hamAns', 'yes')}>Accept</button><button class="f" style="flex:1" ${A('hamAns', 'no')}>Give up the hole</button></div></div>`;
        else out += `<div class="pls" style="margin:0">${[0, 1].filter(can).map(s => `<button class="pl" ${A('ham', s)}>${side(s)} throws it</button>`).join('')}${list.length ? `<button class="pl" ${A('hamUndo')}>Undo last hammer</button>` : ''}</div>`;
      }
      // Scores
      const padOf = (v, act, id) => { const a = Math.max(1, par - 1), k = act + id, more = tmp.more === k, r = more ? Array.from({ length: 12 }, (_, z) => z + 1) : [a, a + 1, a + 2, a + 3, a + 4]; return `<div class="pad">${r.map(z => `<button class="${z === v ? 'on' : ''}" ${A(act, id + '|' + z)}>${z}</button>`).join('')}${more ? (act === 'sc' ? `<button class="x w" ${A('pick up', id)}>Picked up</button>` : '') + `<button class="x w" ${A('more', '')}>Less</button>` : `<button class="x ${v && (v < a || v > a + 4) ? 'on' : ''}" ${A('more', k)}>${v && (v < a || v > a + 4) ? v : 'More'}</button>`}</div>`; };
      const lowUse = R.games.some(y => y.net && !G[y.k].f && !G[y.k].B && !(y.ver === 'stroke')), fullUse = R.games.some(y => y.net && y.k !== 'quota' && (G[y.k].f || (y.ver === 'stroke' && y.k === 'bestball')));
      const s1 = E.strokesOn(R, h, false), s2 = E.strokesOn(R, h, true), dt = v => (v > 0 ? '<span class="d"></span>'.repeat(v) : '<span class="d h"></span>'.repeat(-v));
      const flags = p => [['snake', '3-putt'], ['umbrella', 'On in regulation', 'gir'], ['sandy', 'Sandy'], ['barkie', 'Barkie'], ['chip', 'Chip-in']].filter(z => g(z[0])).map(([k, t, f]) => `<button class="pl ${(k === 'snake' ? (x.snake || []).includes(p) : (x[f || k] || [])[p]) ? 'on' : ''}" ${A('flag', (f || k) + '|' + p)}>${t}</button>`).join('');
      if (ob) {
        const t = E.teamStrokes(R), sg = t.on(h);
        t.S.forEach((s, k) => { out += `<div class="c p"><div class="t">${s.map(nm).join(' and ')}${dt(sg[k])}</div>${padOf((H.ts || [])[k], 'ts', k)}</div>`; });
        const fl = all.map(p => [p, flags(p)]).filter(z => z[1]); if (fl.length) out += `<div class="c">${fl.map(([p, f]) => L(T(nm(p)), f)).join('')}</div>`;
      } else R.players.forEach((p, k) => {
        const a = lowUse ? s1[k] : fullUse ? s2[k] : 0, note = lowUse && fullUse && s2[k] !== s1[k] ? `<span class="m"> ${s2[k]} with full strokes</span>` : '';
        out += `<div class="c p" id="p${k}"><div><span class="t">${esc(p.name)}</span>${dt(a)}${note}${(H.pk || [])[k] ? '<span class="m"> picked up</span>' : ''}</div>${padOf((H.s || [])[k], 'sc', k)}<div class="pls">${flags(k)}</div></div>`;
      });
      if (lowUse || fullUse || ob) out += `<div class="m ct">${c.si[h - 1] === 1 ? 'The' : ord(c.si[h - 1])} hardest hole · a yellow dot is a stroke</div>`;
      // Questions after the hole
      const who = (key, t, v, act) => sec(t) + `<div class="pls" style="margin:0">${all.map(p => `<button class="pl ${v === p ? 'on' : ''}" ${A(act || 'x', key + '|' + p)}>${nm(p)}</button>`).join('')}<button class="pl ${v === -1 ? 'on' : ''}" ${A(act || 'x', key + '|-1')}>Nobody</button></div>`;
      if (g('bbb')) ['Bingo: first on the green', 'Bango: closest once all are on', 'Bongo: first in the hole'].forEach((t, z) => { out += who(z, t, (x.bbb || [])[z], 'bbb'); });
      if (par === 3 && g('greenie')) out += who('greenie', 'Greenie: closest on, and made par', x.greenie);
      if (par === 3 && g('ctp')) out += who('ctp', 'Closest to the pin', x.ctp);
      if (g('ld') && g('ld').holes.includes(h)) out += who('ld', 'Long drive in the fairway', x.ld);
      return out + foot(go('Standings', A('nav', 'stand'), 's') + go(i === o.length - 1 ? 'Finish' : 'Next hole', A('next')));
    },
    stand() {
      const t = E.totals(R), k = E.playedHoles(R).length;
      return hd('Hole ' + R.cur, k ? `After ${k} ${k === 1 ? 'hole' : 'holes'}` : 'Standings', `<button ${A('nav', 'players')}>Edit</button>`) + board(R, t, 'If it ended now') + details(R, t) + sec('Scores · tap a hole to fix it') + card(R, true) + foot(go('End round', A('finish'), 's') + go('Back to scoring', A('toHole')));
    },
    final() { // before saving
      const t = E.totals(R), d = E.settle(t.$), k = E.playedHoles(R).length, miss = E.order(R).length - k, nd = t.games.map(g => g.need.length ? `${NAME(g.k)}: ${g.need[0][1]} is missing on ${g.need.map(z => z[0]).join(', ')}` : '').filter(Boolean);
      let h = hd('Round', 'Final', `<button ${A('share')}>Share</button>`);
      h += nineCard();
      if (miss) h += `<div class="c p o">${miss} ${miss === 1 ? 'hole has' : 'holes have'} no full score and ${miss === 1 ? 'is' : 'are'} not counted.</div>`;
      nd.forEach(z => { h += `<div class="c p o">${esc(z)}</div>`; });
      h += board(R, t, '') + (d.length ? sec('Who owes whom') + `<div class="c">${d.map(z => L(T(`${esc(R.players[z.f].name)} pays ${esc(R.players[z.t].name)}`), `<span class="n">${usd(z.a)}</span>`)).join('')}</div>` : '') + details(R, t) + sec('Scores') + card(R, true);
      return h + foot(d.length ? go('Carry it over', A('save', 'carry'), 's') + go('All settled', A('save', 'paid')) : go('Save the round', A('save', 'paid')));
    },
    round() { // a saved round
      const r = hist.find(q => q.id === V.id); if (!r) return S.home(); const t = E.totals(r), nmId = id => esc((r.players.find(p => p.id === id) || {}).name || '?');
      return hd('Back', day(r.t0), `<button ${A('share', r.id)}>Share</button>`) + board(r, t, '') + (r.debts.length ? sec('Who owes whom · tap when paid') + `<div class="c">${r.debts.map((d, i) => L(T(`${nmId(d.f)} pays ${nmId(d.t)}`), `<span class="n">${usd(d.a)}</span><button class="pl ${d.paid ? 'on' : ''}" ${A('paid', r.id + '|' + i)}>Paid</button>`)).join('')}</div>` : '') + details(r, t) + sec('Scores') + card(r) +
        `<div style="display:flex;gap:10px">${go('Fix this round', A('reopen', r.id) + (R ? ' disabled' : ''), 's')}${go(tmp.del ? 'Tap again to delete' : 'Delete', A('delr', r.id), 's')}</div>`;
    },
    past() { return hd('Home', 'Past rounds') + `<div class="c">${hist.map(r => { const k = r.players.findIndex(p => p.id === me), d = r.games.some(g => g.unit !== 'pt'); return L(T(day(r.t0) + ', ' + new Date(r.t0).getFullYear(), esc(r.games.map(g => NAME(g.k)).join(', '))), k >= 0 ? amt(d ? r.total.$[k] : r.total.pt[k], d ? '$' : 'pt') : '', A('open', r.id)); }).join('')}</div>`; },
    season() {
      const now = new Date().getFullYear(), yrs = [...new Set([now, ...hist.map(r => new Date(r.t0).getFullYear())])].sort((a, b) => b - a), y = tmp.y || now, u = tmp.u || '$', st = season(y, u), o = owed(), nr = hist.filter(r => new Date(r.t0).getFullYear() === y).length;
      return hd('Home', 'Season') + (yrs.length > 1 ? seg(yrs.slice(0, 4).map(v => [v, String(v)]), 'y', y, 'tset') : '') + seg([['$', 'Dollars'], ['pt', 'Points']], 'u', u, 'tset') + sec(`${y} · ${nr} ${nr === 1 ? 'round' : 'rounds'}`) + `<div class="c">${st.length ? st.map(p => L(T(esc(p.n), `${p.r} ${p.r === 1 ? 'round' : 'rounds'} · ${p.w} ${p.w === 1 ? 'win' : 'wins'}`), amt(p[u], u))).join('') : '<div class="l m">No rounds yet this year.</div>'}</div>` +
        (o.length ? sec('Still owed · tap when paid') + `<div class="c">${o.map(z => L(T(`${esc(z.fn)} owes ${esc(z.tn)}`), `<span class="n">${usd(z.a)}</span><button class="pl" ${A('payall', z.f + '|' + z.t)}>Paid</button>`)).join('')}</div>` : '') + `<div class="m ct">A win is the most money won in a round, or the most points when no money was played. Totals restart January 1. Past years are kept, and unpaid balances carry over.</div>`;
    },
    rules() { return hd('Back', 'Rules') + RULES.map(s => sec(s.sec) + `<div class="c">${s.g.map(g => L(T(g.n, TAG[g.k]), '<span class="m">›</span>', A('rule', g.k))).join('')}</div>`).join('') + sec('Side bets for any game') + `<div class="c">${RULES.side.map(z => L(T(z[1], TAG[z[0]]), '<span class="m">›</span>', A('rule', z[0]))).join('')}</div>` + sec('For every game') + `<div class="c p"><h4>Course handicap</h4>Index × slope ÷ 113, plus course rating minus par, rounded. Half of it for 9 holes.</div><div class="c p"><h4>Picking up</h4>Tap More, then Picked up. It counts as double bogey plus any strokes you get on that hole.</div><div class="c p"><h4>Points games</h4>At the end, each pair of players settles the difference in their points.</div>`; },
    rule() {
      const g = RG[V.k], sp = RULES.find(s => s.g.includes(g)), on = R && R.games.find(x => x.k === V.k), LONG = { 'Off the low player': 'The low handicap plays at zero. The others get the difference, on the hardest holes.', Full: 'Everyone uses their full course handicap.', 'Not used': 'Strokes are not used.' };
      const b = [['How it works', g.how], ['Scoring', g.score], ['Ties', g.ties], ['Strokes when net', g.st && (LONG[g.st] || g.st + '.')], ['Example', g.eg], ['You can change', g.opt && g.opt + '.']].filter(z => z[1]);
      if (g.side && ['greenie', 'sandy', 'barkie'].includes(g.k)) b.push(['In the app', 'Tap who earned it. The app only counts it if the score is par or better.']);
      return hd('Back', g.n) + `<div class="m">${g.p} players${sp && sp.note ? '. ' + sp.note : ''}</div>` + b.map(([a, t]) => `<div class="c p"><h4>${a}</h4>${esc(t)}</div>`).join('') + (on ? sec("Today's settings") + `<div class="c p">${sumTxt(on)}${on.net ? '<br><span class="m">' + strokeLine(on) + '</span>' : ''}</div>` : '');
    },
    roster() { return hd('Home', 'Players') + (roster.length ? `<div class="m">Tap the player who is you. You start every round as player 1, and the front page shows your season.</div><div class="c">${roster.map(p => `<div class="l"><button style="display:flex;gap:11px;align-items:center;flex:1;min-height:44px" ${A('me', p.id)}><span class="k ${p.id === me ? 'on' : ''}">${p.id === me ? '✓' : ''}</span>${T(esc(p.n), `Index ${p.i < 0 ? '+' + -p.i : p.i} · ${p.t}`)}</button><span class="r"><button class="f" style="font-size:15px;color:#d5d5da" ${A('delp', p.id)}>${tmp.dp === p.id ? '<span class="o">Sure?</span>' : 'Remove'}</button></span></div>`).join('')}</div>` : '<div class="c p">Players are saved the first time you add them to a round.</div>'); },
    settings() {
      return hd('Home', 'Settings') + sec('Backup') + `<div class="c p"><div class="m" style="margin-bottom:9px">Rounds are saved on this phone. Paste the same data key you use in Caddie 9.9 to back them up too.</div><input id="key" type="password" placeholder="${key() ? 'Key saved' : 'Data key'}" autocomplete="off"><div style="display:flex;gap:8px;margin-top:9px"><button class="f" style="flex:1" ${A('key')}>Save key</button><button class="f" style="flex:1" ${A('sync')}>Back up now</button></div><div class="m" id="sy" style="margin-top:9px">${esc(syncTxt())}</div></div>` + sec('About') + `<div class="c">${L(T('Version'), `<span class="m">${VER}</span>`)}${L(T('Course'), `<span class="m">${esc(E.COURSES.crow.name)}</span>`)}</div>`;
    }
  };
  function strokeLine(g) {
    if (g.k === 'quota') return 'Targets use full course handicaps.';
    if (G[g.k].B) { const t = E.teamStrokes({ ...R, games: [g] }), m = g.ver === 'stroke' ? 0 : Math.min(...t.t); return t.S.map((s, i) => s.map(p => esc(R.players[p].name)).join(' and ') + ' ' + (t.t[i] - m)).join(' · '); }
    if (g.k === 'shamble') { const a = E.full(R).map(x => Math.floor(x * 0.85 + 0.5 + 1e-9)), m = g.ver === 'stroke' ? 0 : Math.min(...a); return R.players.map((p, i) => `${esc(p.name)} ${a[i] - m}`).join(' · '); }
    const v = G[g.k].f || (g.ver === 'stroke') ? E.full(R) : E.given(R); return R.players.map((p, i) => `${esc(p.name)} ${v[i]}`).join(' · ');
  }
  function board(r, t, title) {
    const u = ['$', 'pt'].filter(k => r.games.some(g => (g.unit || '$') === k));
    return u.map(k => sec([title, u.length > 1 ? (k === '$' ? 'Dollars' : 'Points') : ''].filter(Boolean).join(' · ')) + `<div class="c">${r.players.map((p, i) => [p, t[k][i]]).sort((a, b) => b[1] - a[1]).map(([p, v]) => L(T(esc(p.name)), amt(v, k))).join('')}</div>`).join('');
  }
  const details = (r, t) => r.games.map((g, i) => `<div class="sec"><span>${NAME(g.k)} · ${withR(r, () => sumTxt(g))}</span><button class="g" style="min-height:30px;text-transform:none;font-size:14px" ${A('rule', g.k)}>Rules</button></div><div class="c">${t.games[i].lines.map(([a, b]) => L(`<div>${esc(a)}</div>`, `<b>${esc(b)}</b>`)).join('')}${t.games[i].m.some(v => v) ? `<div class="l m"><span>${r.players.map((p, k) => `${esc(p.name)} ${t.games[i].m[k] < 0 ? '−' : t.games[i].m[k] > 0 ? '+' : ''}${g.unit === 'pt' ? +Math.abs(t.games[i].m[k]).toFixed(2) : usd(Math.round(Math.abs(t.games[i].m[k]) * 100) / 100)}`).join(' · ')}</span></div>` : ''}</div>`).join('');
  const withR = (r, f) => { const k = R; R = r; try { return f(); } finally { R = k; } };
  function card(r, tap) {
    const o = [...E.order(r)].sort((a, b) => a - b), ob = E.oneBall(r), S2 = ob && E.sidesOf(r, ob), rows = ob ? S2.map((s, k) => [s.map(p => r.players[p].name).join('/'), h => ((r.holes[h] || {}).ts || [])[k]]) : r.players.map((p, k) => [p.name, h => ((r.holes[h] || {}).s || [])[k]]), c = E.course(r);
    const half = [o.filter(h => h < 10), o.filter(h => h > 9)].filter(a => a.length);
    return half.map(a => `<table><tr><th>Hole</th>${a.map(h => `<th>${tap ? `<button ${A('hole', h)}>${h}</button>` : h}</th>`).join('')}<th></th></tr><tr class="m"><td>Par</td>${a.map(h => `<td>${c.par[h - 1]}</td>`).join('')}<td>${a.reduce((s, h) => s + c.par[h - 1], 0)}</td></tr>${rows.map(([n, f]) => `<tr><td>${esc(n)}</td>${a.map(h => `<td>${f(h) || ''}</td>`).join('')}<td><b>${a.reduce((s, h) => s + (f(h) || 0), 0) || ''}</b></td></tr>`).join('')}</table>`).join('');
  }

  // ---- Random game ----
  const pool = (n, nines) => Object.keys(G).filter(k => !G[k].S && E.fits(k, n, nines));
  const rand = n => { const a = new Uint32Array(1), top = Math.floor(2 ** 32 / n) * n; do crypto.getRandomValues(a); while (a[0] >= top); return a[0] % n; };
  let spin = 0; // every draw is independent, so a game can come up twice in a row

  // ---- Season and debts ----
  function season(y, u = '$') {
    const m = {};
    hist.filter(r => new Date(r.t0).getFullYear() === y).forEach(r => {
      const v = r.games.some(g => g.unit !== 'pt') ? r.total.$ : r.total.pt, top = Math.max(...v);
      r.players.forEach((p, i) => { const q = m[p.id] = m[p.id] || { id: p.id, n: p.name, $: 0, pt: 0, r: 0, w: 0 }; q.$ += Math.round(r.total.$[i] * 100); q.pt += r.total.pt[i]; q.r++; if (top > 0 && v[i] === top) q.w++; });
    });
    return Object.values(m).map(q => { const p = roster.find(z => z.id === q.id); return { ...q, n: p ? p.n : q.n, $: q.$ / 100, pt: Math.round(q.pt * 100) / 100 }; }).sort((a, b) => b[u] - a[u]);
  }
  function owed() {
    const m = {}, names = {};
    hist.forEach(r => { r.players.forEach(p => { names[p.id] = names[p.id] || p.name; }); r.debts.filter(d => !d.paid).forEach(d => { const fw = d.f < d.t, k = fw ? d.f + '|' + d.t : d.t + '|' + d.f; m[k] = (m[k] || 0) + (fw ? 1 : -1) * Math.round(d.a * 100); }); });
    roster.forEach(p => { names[p.id] = p.n; });
    return Object.entries(m).filter(z => z[1]).map(([k, v]) => { const [a, b] = k.split('|'), f = v > 0 ? a : b, t = v > 0 ? b : a; return { f, t, fn: names[f], tn: names[t], a: Math.abs(v) / 100 }; }).sort((a, b) => b.a - a.a);
  }

  // ---- Actions ----
  const nav = (v, keep) => { if (!keep) back.push(V); V = v; tmp = {}; draw(true); };
  const recalc = () => R.players.forEach(p => { p.ch = E.courseHcp(p.idx || 0, p.tee, E.course(R), R.nines !== '18'); });
  const trim = () => { const n = R.players.length; R.games = R.games.filter(g => E.fits(g.k, n, R.cut ? '18' : R.nines)).map(g => { const q = newGame(g.k); return Object.assign(q, g, { sides: g.sides || 0, solo: g.solo < n ? g.solo : 0 }, R.nines !== '18' && !R.cut ? { press: 'off', ver: g.ver === 'nassau' ? 'match' : g.ver } : {}, g.holes ? { holes: g.holes.filter(h => E.order(R).includes(h)) } : {}); }); };
  // An 18 that stops after its first nine can be settled as 9 holes, and back again until it is saved.
  const firstNine = () => R.nines === '18' ? E.order(R).slice(0, 9) : E.order(R);
  const canCut = () => { if (R.nines !== '18') return false; const k = E.playedHoles(R); return k.length < 18 && firstNine().every(h => k.includes(h)); };
  const repick = () => firstNine().forEach(h => { const H = R.holes[h]; ((H || {}).pk || []).forEach((on, p) => { if (on) H.s[p] = E.pickup(R, h, p); }); });
  function nineCard() {
    const o = firstNine(), f = o[0] === 1, N = f ? 'front 9' : 'back 9', M = f ? 'back 9' : 'front 9'; if (!R.cut && !canCut()) return '';
    const on = R.cut, six = `holes ${o[0]} to ${o[5]} ${on ? 'pay' : 'will pay'}. Holes ${o[6]} to ${o[8]} are called off.`, notes = [];
    R.games.forEach(g => {
      if ((g.k === 'nassau' || g.ver === 'nassau') && !g.rot) notes.push(`${NAME(g.k)}: the ${N} bet${g.press && g.press !== 'off' ? ' and its presses' : ''} ${on ? 'pays' : 'will pay'}. The ${M} and total are called off.`);
      if (g.k === 'stroke' && g.three) notes.push(`${NAME(g.k)}: the ${N} bet ${on ? 'pays' : 'will pay'} once. The ${M} and total are called off.`);
      if (g.k === 'sixes' || (g.k === 'two1' && g.rot)) notes.push(`${NAME(g.k)}: ${six}`);
    });
    const extra = Object.keys(R.holes).map(Number).filter(h => !o.includes(h) && ((R.holes[h].s || []).some(v => v > 0) || (R.holes[h].ts || []).some(v => v > 0)));
    if (extra.length) notes.push(`Scores on ${extra.length > 1 ? 'holes' : 'hole'} ${extra.join(', ')} ${on ? 'do' : 'will'} not count.`.replace(/do not count/, extra.length > 1 ? 'do not count' : 'does not count'));
    return `<div class="c p"><div class="t">${on ? 'Finished as 9 holes' : `Stopping after the ${N}?`}</div><div class="m">${on ? 'Strokes are for 9 holes.' : 'Finish as 9 holes to use 9-hole strokes. If you do nothing, it stays an 18.'}</div>${notes.map(z => `<div class="m" style="margin-top:6px">${esc(z)}</div>`).join('')}<div style="margin-top:10px">${on ? go('Change back to 18', A('uncut'), 's') : go('Finish as 9 holes', A('cut'))}</div></div>`;
  }
  const hx = () => { const H = R.holes[R.cur] = R.holes[R.cur] || {}; H.x = H.x || {}; return H; };
  const num = t => { const s = String(t).trim().replace(',', '.'), v = parseFloat(s.replace('+', '')); return Number.isFinite(v) && v <= 54 && v >= -10 ? (s[0] === '+' ? -v : v) : null; };
  const syncRoster = p => { let q = roster.find(z => z.id === p.id); if (!q) { q = { id: p.id }; roster.push(q); } q.n = p.name; q.i = p.idx; q.t = p.tee; q.u = Date.now(); delete q.x; if (!me) me = p.id; };
  const entry = p => ({ id: p.id, name: p.n, idx: p.i, tee: p.t, adj: 0 });
  function addMe() { // puts you first in a round that has no scores yet
    if (!R || Object.keys(R.holes).length) return; const at = R.players.findIndex(p => p.id === me), p = roster.find(q => q.id === me);
    if (at > 0) R.players.unshift(R.players.splice(at, 1)[0]); else if (at < 0 && p && R.players.length < 4) R.players.unshift(entry(p)); else return;
    recalc(); trim(); saveR();
  }
  const G1 = () => R.games.find(g => g.k === V.k);
  const setCfg = g => { const c = { ...g }; delete c.k; delete c.sides; delete c.solo; cfg[g.k] = c; sv('cfg', cfg); saveR(); };
  function shareText(r) {
    const t = E.totals(r), out = [`Side Action · ${day(r.t0)}`, r.games.map(g => NAME(g.k)).join(', ')];
    ['$', 'pt'].forEach(u => { if (r.games.some(g => (g.unit || '$') === u)) out.push('', ...r.players.map((p, i) => [p.name, t[u][i]]).sort((a, b) => b[1] - a[1]).map(([n, v]) => `${n} ${v < 0 ? '−' : v > 0 ? '+' : ''}${u === '$' ? usd(Math.abs(v)) : Math.abs(v) + ' pts'}`)); });
    const d = E.settle(t.$); if (d.length) out.push('', ...d.map(z => `${r.players[z.f].name} pays ${r.players[z.t].name} ${usd(z.a)}`)); return out.join('\n');
  }
  const ACT = {
    back() {
      if (V.s === 'cfg') { V = { s: 'games' }; tmp = {}; back = back.filter(b => b.s !== 'cfg' && b.s !== 'games'); return draw(true); }
      if (V.s === 'games') { V = { s: 'players' }; back = []; tmp = {}; return draw(true); }
      if (V.s === 'players') { V = R.on ? { s: 'stand' } : { s: 'home' }; back = []; tmp = {}; return draw(true); }
      if (V.s === 'stand' || V.s === 'final') { V = { s: 'hole' }; back = []; tmp = {}; return draw(true); }
      V = back.pop() || { s: 'home' }; tmp = {}; draw(true);
    },
    nav(s) { nav({ s }); }, rule(k) { nav({ s: 'rule', k }); }, open(id) { nav({ s: 'round', id }); }, toHole() { back = []; nav({ s: 'hole' }, 1); },
    start() {
      R = { id: uid(), course: 'crow', nines: '18', start: 1, players: [], games: [], holes: {}, cur: 1, on: false, t0: Date.now() };
      R.again = true; if (meOk) addMe(); // you are player 1; the last games come back in togames if the group is the same size
      recalc(); trim(); saveR(); back = []; nav({ s: 'players' }, 1);
    },
    resume() { back = []; nav({ s: R.on ? 'hole' : 'players' }, 1); },
    drop() { if (!tmp.drop) { tmp.drop = 1; return draw(); } del.push(R.id); R = null; tmp = {}; saveAll(); saveR(); draw(); },
    nines(v) { R.nines = ['18', 'front', 'back'][+v.split('|')[1]]; R.start = R.nines === 'back' ? 10 : 1; recalc(); trim(); saveR(); draw(); },
    startOn(v) { R.start = [1, 10][+v.split('|')[1]]; saveR(); draw(); },
    addp(id) { if (meOk && id === me) addMe(); else { R.players.push(entry(roster.find(q => q.id === id))); recalc(); trim(); saveR(); } draw(); },
    newp() {
      const n = $('nn').value.trim(), i = num($('ni').value); if (!n) return toast('Type a name'); if (i === null) return toast('Type an index, such as 14.3');
      if (roster.some(p => p.n.toLowerCase() === n.toLowerCase())) return toast(n + ' is already saved');
      const last = R.players[R.players.length - 1], p = { id: uid(), name: n, idx: i, tee: last ? last.tee : 'White', adj: 0 }; if (!roster.length) { me = p.id; meOk = true; } R.players.push(p); syncRoster(p); recalc(); trim(); saveAll(); saveR(); draw();
    },
    rm(i) { R.players.splice(+i, 1); R.players.forEach(p => { p.adj = 0; }); trim(); saveR(); draw(); },
    up(i) { const p = R.players.splice(+i, 1)[0]; R.players.splice(i - 1, 0, p); saveR(); draw(); },
    adj(v) { const [i, d] = v.split('|').map(Number); R.players[i].adj = (R.players[i].adj || 0) + d; saveR(); draw(); },
    togames() { if (R.players.some(p => p.idx === null)) return toast('Every player needs an index'); R.players.forEach(syncRoster); saveAll();
      const k = R.want, l = hist[0]; delete R.want; delete R.wantN;
      if (R.again && !k && !R.games.length && l && l.players.length === R.players.length) R.games = l.games.filter(g => E.fits(g.k, R.players.length, R.nines)).map(g => newGame(g.k));
      delete R.again;
      if (k && E.fits(k, R.players.length, R.nines)) { R.games = [newGame(k)]; saveR(); back = []; return nav({ s: 'cfg', k }, 1); }
      saveR(); nav({ s: 'games' }); if (k) toast(`${NAME(k)} does not fit this group. Pick another.`);
    },
    filter(v) { const n = R.players.length, a = ['all', 'own']; if (n === 4) a.push('team'); a.push('side'); tmp.f = a[+v.split('|')[1]]; draw(); },
    random(v) { nav(v ? { s: 'random', n: R.players.length, setup: 1 } : { s: 'random', n: ld('rn', 4), h: ld('rh', '18') }); },
    rh(v) { V.h = ['18', 'front', 'back'][+v.split('|')[1]]; V.g = null; sv('rh', V.h); draw(); },
    rn(v) { V.n = [2, 3, 4][+v.split('|')[1]]; V.g = null; sv('rn', V.n); draw(); },
    spin() {
      if (spin) return; const ks = pool(V.n, V.setup ? R.nines : V.h); const k = ks[rand(ks.length)], at = V; ['rd', 'rl'].forEach(z => { if ($(z)) $(z).style.visibility = 'hidden'; });
      const end = () => { clearInterval(spin); spin = 0; if (V !== at) return; V.g = k; draw(); };
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return end();
      let i = 0; $('rt').textContent = 'Picking…'; spin = setInterval(() => { if (V !== at || ++i > 11) return end(); $('rg').textContent = NAME(ks[rand(ks.length)]); }, 90);
    },
    userand() {
      if (spin) return; const k = V.g;
      if (V.setup) { R.games = R.games.filter(g => G[g.k].S && !(G[k].B && G[g.k].own)); R.games.unshift(newGame(k)); saveR(); back = []; return nav({ s: 'cfg', k }, 1); }
      const n = V.n, w = V.h; ACT.start(); R.nines = w; R.start = w === 'back' ? 10 : 1; recalc();
      R.games = []; R.want = k; R.wantN = n; saveR(); draw(true);
    },
    pick(k) {
      const ob = E.oneBall(R), own = R.games.some(g => !G[g.k].S || G[g.k].own);
      if (ob && !G[k].S) return toast(`Remove ${NAME(ob.k)} first. It has one score per team.`); if (ob && G[k].own) return toast(`${NAME(k)} needs each player's own score`); if (G[k].B && own) return toast(`${NAME(k)} has one score per team. Remove the other games first.`);
      R.games.push(newGame(k)); saveR(); nav({ s: 'cfg', k });
    },
    cfg(k) { nav({ s: 'cfg', k }); },
    unpick(k) { R.games = R.games.filter(g => g.k !== k); saveR(); ACT.back(); },
    opt(v) {
      const [f, i] = v.split('|'), g = G1(), c = f === 'net' ? [[true], [false]] : f === 'unit' ? [['$'], ['pt']] : opts(g).find(z => z[0] === f)[2]; g[f] = c[+i][0];
      if (f === 'unit' && g.unit === 'pt') ['stake', 'stake2', 'max'].forEach(z => { if (g[z] && g[z] < 1) g[z] = 1; });
      opts(g).forEach(([q, , ch]) => { if (g[q] === undefined || !ch.some(z => z[0] === g[q])) g[q] = ch.some(z => z[0] === DEF[q]) ? DEF[q] : ch[0][0]; }); setCfg(g); draw();
    },
    stk(v) { const [f, d] = v.split('|'), g = G1(), a = g.unit === 'pt' ? STEPS.filter(z => z >= 1) : STEPS; let i = a.findIndex(z => z >= g[f]); g[f] = a[Math.max(0, Math.min(a.length - 1, i + +d))]; if (g.k === 'banker') { if (f === 'stake') g.max = Math.max(g.max, g.stake); else g.stake = Math.min(g.max, g.stake); } setCfg(g); draw(); },
    swap() { const g = G1(); g.sides = ((g.sides || 0) + 1) % 3; saveR(); draw(); },
    ldh(h) { const g = G1(), x = +h; g.holes = g.holes.includes(x) ? g.holes.filter(z => z !== x) : [...g.holes, x].sort((a, b) => a - b); setCfg(g); draw(); },
    play() { if (!R.on) { R.on = true; R.t0 = Date.now(); R.cur = E.order(R)[0]; } saveR(); back = []; nav({ s: 'hole' }, 1); },
    hole(h) { R.cur = +h; saveR(); back = []; nav({ s: 'hole' }, 1); },
    more(k) { tmp.more = k || null; draw(); }, tmp(k) { tmp[k] = 1; draw(); },
    sc(v) { const [p, s] = v.split('|').map(Number), H = hx(); H.s = H.s || []; H.pk = H.pk || []; H.s[p] = H.s[p] === s && !H.pk[p] ? null : s; H.pk[p] = false; tmp.more = null; saveR(); draw(); },
    'pick up'(p) { const H = hx(); H.s = H.s || []; H.pk = H.pk || []; H.s[+p] = E.pickup(R, R.cur, +p); H.pk[+p] = true; tmp.more = null; saveR(); draw(); },
    ts(v) { const [k, s] = v.split('|').map(Number), H = hx(); H.ts = H.ts || []; H.ts[k] = H.ts[k] === s ? null : s; tmp.more = null; saveR(); draw(); },
    x(v) { const [k, a] = v.split('|'), x = hx().x, val = a === 'lone' || a === 'blind' ? a : +a; x[k] = x[k] === val && k !== 'wolf' ? null : val; tmp.wolf = null; saveR(); draw(); },
    bbb(v) { const [k, a] = v.split('|').map(Number), x = hx().x; x.bbb = x.bbb || [null, null, null]; x.bbb[k] = x.bbb[k] === a ? null : a; saveR(); draw(); },
    flag(v) { const [k, a] = v.split('|'), p = +a, x = hx().x; if (k === 'snake') { const s = x.snake || []; x.snake = s.includes(p) ? s.filter(z => z !== p) : [...s, p]; } else { x[k] = x[k] || []; x[k][p] = !x[k][p]; } saveR(); draw(); },
    press(id) { const x = hx().x; x.press = x.press || {}; x.press[id] = x.press[id] ? 0 : 1; saveR(); draw(); },
    bk(v) { const [k, a, d] = v.split('|'), g = R.games.find(z => z.k === 'banker'), x = hx().x, B = x.banker = x.banker || { bets: [], dbl: [], back: false }, p = +a; if (k === 'back') B.back = !B.back; else if (k === 'dbl') B.dbl[p] = !B.dbl[p]; else { const st = g.unit === '$' && g.stake < 1 ? g.stake : 1; B.bets[p] = Math.round(Math.max(g.stake, Math.min(g.max, (B.bets[p] || g.stake) + d * st)) * 100) / 100; } saveR(); draw(); },
    ham(s) { tmp.ham = +s; draw(); }, hamAns(a) { const x = hx().x; x.hammer = [...(x.hammer || []), { by: tmp.ham, ok: a === 'yes' }]; tmp.ham = null; saveR(); draw(); }, hamUndo() { hx().x.hammer.pop(); saveR(); draw(); },
    next() {
      const o = E.order(R), i = o.indexOf(R.cur), H = R.holes[R.cur] || {}, ob = E.oneBall(R), miss = (ob ? [0, 1] : R.players.map((_, p) => p)).filter(p => !(((ob ? H.ts : H.s) || [])[p] > 0)), q = E.totals(R).games.find(g => g.need.some(z => z[0] === R.cur));
      if (!tmp.sure && (miss.length || q)) { tmp.sure = 1; return toast(miss.length ? `${ob ? 'A team score' : R.players[miss[0]].name + "'s score"} is missing. Tap again to go on.` : `${NAME(q.k)}: ${q.need.find(z => z[0] === R.cur)[1]} is missing. Tap again to go on.`); }
      if (i === o.length - 1) return nav({ s: 'final' }); R.cur = o[i + 1]; saveR(); nav({ s: 'hole' }, 1);
    },
    finish() { nav({ s: 'final' }); },
    cut() {
      if (!canCut()) return; const o = firstNine(); R.was = { start: R.start, cur: R.cur, adj: R.players.map(p => p.adj || 0) };
      R.nines = o[0] === 1 ? 'front' : 'back'; R.start = o[0]; R.cut = true; if (!o.includes(R.cur)) R.cur = o[8];
      R.players.forEach(p => { p.adj = Math.sign(p.adj || 0) * Math.round(Math.abs(p.adj || 0) / 2); }); recalc(); repick(); saveR(); draw(true);
    },
    uncut() {
      const w = R.was; if (!R.cut || !w) return; R.nines = '18'; R.start = w.start; R.cur = w.cur; R.players.forEach((p, i) => { p.adj = w.adj[i] || 0; }); delete R.cut; delete R.was; recalc(); repick(); saveR(); draw(true);
    },
    save(how) {
      if (!E.playedHoles(R).length) return toast('No scores to save yet');
      const t = E.totals(R), r = { ...R, on: false, t1: Date.now(), u: Date.now(), total: { $: t.$, pt: t.pt }, debts: E.settle(t.$).map(d => ({ f: R.players[d.f].id, t: R.players[d.t].id, a: d.a, paid: how === 'paid' })) };
      hist = [r, ...hist.filter(q => q.id !== r.id)].sort((a, b) => b.t0 - a.t0); R = null; saveAll(); saveR(); back = []; nav({ s: 'home' }, 1); toast(how === 'carry' ? 'Saved. The balance carries over.' : 'Round saved');
    },
    paid(v) { const [id, i] = v.split('|'), r = hist.find(q => q.id === id); r.debts[+i].paid = !r.debts[+i].paid; r.u = Date.now(); saveAll(); draw(); },
    payall(v) { const [f, t] = v.split('|'); hist.forEach(r => r.debts.forEach(d => { if (!d.paid && ((d.f === f && d.t === t) || (d.f === t && d.t === f))) { d.paid = true; r.u = Date.now(); } })); saveAll(); draw(); toast('Marked as paid'); },
    reopen(id) { const r = hist.find(q => q.id === id); hist = hist.filter(q => q.id !== id); R = { ...r, on: true }; delete R.total; delete R.debts; delete R.t1; saveAll(); saveR(); back = []; nav({ s: 'stand' }, 1); },
    delr(id) { if (!tmp.del) { tmp.del = 1; return draw(); } hist = hist.filter(q => q.id !== id); del.push(id); saveAll(); ACT.back(); },
    me(id) { me = id; meOk = true; if (V.s === 'players') addMe(); saveAll(); draw(); },
    delp(id) { if (tmp.dp !== id) { tmp.dp = id; return draw(); } if (R && R.players.some(p => p.id === id)) return toast('They are in the current round'); roster = roster.filter(p => p.id !== id); del.push(id); if (me === id) { me = null; meOk = false; } tmp = {}; saveAll(); draw(); },
    tset(v) { const [f, i] = v.split('|'); if (f === 'u') tmp.u = ['$', 'pt'][+i]; else { const now = new Date().getFullYear(); tmp.y = [...new Set([now, ...hist.map(r => new Date(r.t0).getFullYear())])].sort((a, b) => b - a)[+i]; } draw(); },
    async share(id) { const t = shareText(id ? hist.find(r => r.id === id) : R); try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast('Copied'); } } catch (e) { if (e.name !== 'AbortError') toast('Sharing did not work'); } },
    key() { const k = $('key').value.trim(); if (!k) return toast('Paste the key first'); sv('key', k); toast('Key saved'); ready = false; pull(); draw(); }, sync() { if (!key()) return toast('Paste the key first'); ready ? push() : pull(); }
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) ACT[b.dataset.a](b.dataset.v); });
  document.addEventListener('input', e => {
    const f = e.target.dataset.i; if (!f) return; const p = R.players[+e.target.dataset.v];
    if (f === 'idx') p.idx = num(e.target.value); else p.tee = e.target.value;
    p.adj = 0; recalc(); saveR(); const g = E.given(R); R.players.forEach((q, i) => { $('ch' + i).textContent = q.ch; $('gv' + i).textContent = g[i]; });
  });
  function draw(top) { const y = scrollY; app.innerHTML = (S[V.s] || S.home)(); scrollTo(0, top ? 0 : y); }

  // ---- Backup to the private data repo (same key as Caddie 9.9) ----
  const REPO = 'uscscott32-ai/crow-practice-data', URL_ = `https://api.github.com/repos/${REPO}/contents/data/side-action.json`;
  const other = k => { try { return JSON.parse(localStorage.getItem(k)) || ''; } catch (e) { return ''; } };
  const key = () => ld('key', '') || other('cy_ghkey') || other('cp_tok');
  let ready = false, busy = false, timer = 0, due = 0;
  function mark(soon) { sv('dirty', true); if (!ready || !key()) return; const at = Date.now() + (soon ? 4000 : 90000); if (!timer || at < due) { clearTimeout(timer); due = at; timer = setTimeout(push, at - Date.now()); } }
  const syncTxt = () => { const t = ld('synced', 0), er = ld('err', ''); if (!key()) return 'Not backed up yet.'; if (er) return 'Last backup did not work: ' + er; return ld('dirty', false) ? 'Changes waiting to back up.' : t ? 'Backed up ' + new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + '.' : 'Ready to back up.'; };
  const HDR = () => ({ Authorization: 'Bearer ' + key(), Accept: 'application/vnd.github+json' });
  async function get() { const r = await fetch(URL_ + '?t=' + Date.now(), { headers: HDR(), cache: 'no-store' }); if (r.status === 404) return { d: null, sha: null }; if (!r.ok) throw new Error('GitHub ' + r.status); const m = await r.json(); return { d: JSON.parse(decodeURIComponent(escape(atob(m.content.replace(/\n/g, ''))))), sha: m.sha }; }
  function merge(d) {
    if (!d) return; del = [...new Set([...del, ...(d.del || [])])].slice(-300);
    const mix = (a, b) => { const m = {}; [...a, ...(b || [])].forEach(z => { if (!del.includes(z.id) && (!m[z.id] || (z.u || 0) > (m[z.id].u || 0))) m[z.id] = z; }); return Object.values(m); };
    const live = R && R.id; hist = mix(hist, d.hist).filter(r => r.id !== live).sort((a, b) => b.t0 - a.t0); roster = mix(roster, d.roster); if (!meOk && d.meOk) { me = d.me; meOk = true; } if (!me || !roster.some(p => p.id === me)) me = d.me || me; cfg = { ...(d.cfg || {}), ...cfg };
    if (!R && d.round && !del.includes(d.round.id) && !hist.some(r => r.id === d.round.id) && Date.now() - (d.round.u || 0) < 12 * 36e5) { R = d.round; sv('round', R); }
    sv('roster', roster); sv('me', me); sv('meOk', meOk); sv('hist', hist); sv('del', del); sv('cfg', cfg);
  }
  async function push() {
    if (!key() || busy) return; busy = true; clearTimeout(timer); timer = 0;
    try {
      for (let a = 0; a < 3; a++) {
        const { d, sha } = await get(); merge(d); const u = R && R.u, body = JSON.stringify({ kind: 'side-action', v: 1, saved: new Date().toISOString(), roster, me, meOk, hist, del, cfg, round: R }), n = hist.length;
        const r = await fetch(URL_, { method: 'PUT', headers: HDR(), body: JSON.stringify({ message: 'Side Action backup', content: btoa(unescape(encodeURIComponent(body))), sha: sha || undefined }) });
        if (r.ok) { sv('synced', Date.now()); sv('err', ''); if ((R && R.u) === u && hist.length === n) sv('dirty', false); break; }
        if (r.status !== 409 && r.status !== 422) throw new Error('GitHub ' + r.status);
      }
    } catch (e) { sv('err', String(e.message || e)); } finally { busy = false; const s = $('sy'); if (s) s.textContent = syncTxt(); }
  }
  async function pull() { if (!key()) return; try { const { d } = await get(); merge(d); ready = true; sv('err', ''); if (V.s === 'home') draw(); if (ld('dirty', false) || !d) push(); } catch (e) { sv('err', String(e.message || e)); } const s = $('sy'); if (s) s.textContent = syncTxt(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (ld('dirty', false) && ready) push(); } else { if (!ready) pull(); fresh(); } });
  addEventListener('online', () => { if (!ready) pull(); else if (ld('dirty', false)) push(); });
  // A newer version loads by itself, but never while a player is typing or a round is being scored.
  async function fresh() { if (V.s !== 'home') return; try { const v = (await (await fetch('version.txt?t=' + Date.now(), { cache: 'no-store' })).text()).trim(); if (/^[\w-]{5,20}$/.test(v) && v !== VER && V.s === 'home' && sessionStorage.getItem('sa_tried') !== v) { sessionStorage.setItem('sa_tried', v); location.reload(); } } catch (e) { /* no signal */ } }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  draw(true); pull(); fresh();
})();
