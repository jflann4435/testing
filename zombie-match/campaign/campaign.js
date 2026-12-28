// The campaign: three yards joined by two drives, and everything that carries over between them.
const RULES = {
  start: { scrap: 25, ammo: 8, fuel: 30, people: 2 },
  seats: 6,                          // survivors who can ride; anyone found on the road squeezes in
  supply: { scrap: 6, ammo: 2 },     // sent to every later yard by each survivor holding a foothold
  carry: 30,                         // ammo the truck can carry out of a yard
  scout: 8, scoutFloor: 25,          // fuel to scout one route, and the least you can be left with
  glass: 20,                         // scrap for field glasses, so that scouts also report special boards
  patch: { cost: 5, hp: 20 },        // scrap to mend the worst side of the truck
  fuelFloor: 40,                     // you can always siphon this much before setting off
  bottles: 5,                        // fuel per ammo, when the last yard turns spare fuel into fire bottles
  breakUp: .3                        // scrap per point of truck condition, when you break it up at the last yard
};
// ---------- Routes ----------
// Three places to take in the middle, and three roads to the hill. What each is good for is always known.
const PLACES = [
  { yard: 1, name: 'Filling station', the: 'the filling station', icon: 'can', road: 'Back roads', known: 'Tanks to drain: +25 fuel once it is yours', prize: { fuel: 25 } },
  { yard: 3, name: 'Hospital', the: 'the hospital', icon: 'medkit', road: 'Ring road', known: 'Room for more people, and 2 staff who will join', prize: { join: 2 } },
  { yard: 4, name: 'Army depot', the: 'the army depot', icon: 'turret', road: 'Forest track', known: 'A free turret is waiting on arrival', free: 1 }
];
const HILL = { yard: 2, name: 'Radio hill', the: 'the hill', icon: 'mast' };
const ROADS_UP = [
  { road: 'Mountain pass', icon: 'shield', known: 'Too steep for most runners', run: 1.6 },
  { road: 'Rail cut', icon: 'gear', known: 'A fifth shorter than the others', len: .8 },
  { road: 'River road', icon: 'pair', known: 'People live along it, so more to pick up', people: 2.2 }
];
const DANGER = ['Quiet', 'Risky', 'Deadly'];
// The hidden part is dealt fresh each campaign: danger 0 to 2 for each road and place, and which boards they use.
// Danger pays: d is the danger, stash is what you find at the end of that road or in that place
const stash = { road: d => ({ scrap: 8 * d, ammo: 5 * d }), place: d => ({ scrap: 15 * d }) };
function dealRoutes() {
  const mix = a => shuffle([...a]), r1 = mix([0, 1, 2]), r2 = mix([0, 1, 2]), p = mix([0, 1, 2]), t1 = mix([null, 'roll', 'infect']), t2 = mix([null, 'roll', 'infect']), pt = mix([null, 'infect', 'triples']), f = mix([0, 1, 0]);
  return [PLACES.map((_, i) => ({ road: r1[i], twist: t1[i], forks: f[i], place: p[i], board: pt[i], seen: 0 })), ROADS_UP.map((_, i) => ({ road: r2[i], twist: t2[i], forks: 1 - f[i], seen: 0 }))];
}
// Stage i of this campaign: yard, drive, yard, drive, yard
function stage(i) {
  if (!i) return { yard: 0, leg: 0, threat: 1, name: 'Scrap yard', the: 'the scrap yard' };
  const leg = i < 3 ? 0 : 1, k = C.path[leg], o = C.routes[leg][k ?? 0], p = PLACES[C.path[0] ?? 0], on = t => C.plain ? null : t;
  if (i === 4) return { ...HILL, leg: 2, threat: 1, twist: on('triples') };
  if (i === 2) return { ...p, leg: 1, threat: o.place, twist: on(o.board) };
  const w = leg ? ROADS_UP[k ?? 0] : p; return { drive: leg, name: w.road, lvl: leg * 2 + 1 + o.road, twist: on(o.twist), forks: o.forks, len: w.len, run: w.run, people: leg ? w.people : 1, danger: o.road };
}
const JUMPS = ['Scrap yard', 'First road', 'Second yard', 'Second road', 'Radio hill'];
// Typical supplies for jumping straight to a stage, taken from simulated runs
const STOCK = [null, { scrap: 45, ammo: 30, fuel: 85, people: 10, side: 100 }, { scrap: 60, ammo: 50, fuel: 60, people: 9, side: 95, held: [4] }, { scrap: 45, ammo: 30, fuel: 90, people: 13, side: 95, held: [4] }, { scrap: 50, ammo: 50, fuel: 50, people: 10, side: 85, held: [4, 7] }];

icons.scout = sprite(16, 16, p => { p.disk('#59636b', 4.5, 10, 4); p.disk('#59636b', 11.5, 10, 4); p.disk('#a9cbe6', 4.5, 10.5, 2.4); p.disk('#a9cbe6', 11.5, 10.5, 2.4); p.r('#3c444b', 3, 2, 4, 5); p.r('#3c444b', 9, 2, 4, 5); p.r('#8b98a0', 6, 6, 4, 3); p.r('#f6ead0', 3, 9); p.r('#f6ead0', 10, 9); });
let scene = null, campAt = null, stageAt = null; // the two saves you can go back to: before packing, and as the stage began
const copy = o => JSON.parse(JSON.stringify(o));
const crewNow = () => C.folk.filter(p => p.at === 'crew'), holding = y => C.folk.filter(p => p.at === y).length;
const fresh = () => ({ v: 2, plain, step: 0, at: 'ready', routes: dealRoutes(), path: [], glass: false, scrap: RULES.start.scrap, ammo: RULES.start.ammo, fuel: RULES.start.fuel, side: [100, 100, 100, 100], folk: [], names: [], flags: {}, perk: {}, tale: [], ev: null, time: 0, tries: [0, 0, 0, 0, 0], sum: { pairs: 0, tries: 0, best: 0 } });
// Saves from before the branching map took the filling station and one road
function migrate(s, playing) { if (s?.v === 1) { const n = playing ? Math.ceil(s.step / 2) : s.step >> 1; Object.assign(s, { v: 2, routes: dealRoutes(), path: [0, 0].slice(0, n), glass: false }); if (s.at === 'camp') s.at = 'route'; } return s; }
const store = s => { try { s ? localStorage.setItem('zm-campaign', JSON.stringify(s)) : localStorage.removeItem('zm-campaign'); } catch { } };
const stored = () => { try { const s = JSON.parse(localStorage.getItem('zm-campaign')); return (s?.v === 1 || s?.v === 2) && s.step >= 0 && s.step < 5 && s.folk ? migrate(s) : null; } catch { return null; } };
const twistNote = i => { const t = !C.plain && TWISTS[stage(i).twist]; return t ? `<p class="twist"><b>Special board: ${t.name}.</b> ${t.how}</p>` : ''; };
let plain = false; // the start screen's choice of boards
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const img = c => `<img alt="" src="${c.toDataURL()}">`;
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

// ---------- The map ----------
// Before a route is chosen, hl is the option to light up
function map(step, pos = step, hl = -1) {
  const TALL = 92, c = document.createElement('canvas'); c.width = 240; c.height = TALL; const g = c.getContext('2d'), R = seeded(31), r = (col, x, y, a, b) => { g.fillStyle = col; g.fillRect(x | 0, y | 0, a, b); };
  const looks = [0, 1, 2].map(i => Yard.YARDS[i].look), mids = [18, 46, 74], A = [24, 46], Z = [214, 46], X = 112;
  for (let x = 0; x < 240; x += 4) for (let y = 0; y < TALL; y += 4) { const f = x / 240 * 2 + (R() - .5) * .35, l = looks[Math.max(0, Math.min(2, Math.round(f)))]; r(l[R() * 3 | 0], x, y, 4, 4); }
  for (let i = 0; i < 34; i++) g.drawImage([shrub, rock][i % 2], R() * 226 | 0, R() * (TALL - 14) | 0);
  const mix = (a, b, f) => a + (b - a) * f, ease = f => f * f * (3 - 2 * f), first = i => f => [mix(A[0], X, f), mix(A[1], mids[i], ease(f))], second = (i, j) => f => [mix(X, Z[0], f), (1 - f) ** 2 * mids[i] + 2 * f * (1 - f) * [-22, 46, 114][j] + f * f * Z[1]];
  const line = (at, on, done = on) => { for (let f = 0; f <= 1; f += .006) { const [x, y] = at(f); r('#2b1d30', x - 3, y - 3, 7, 7); } for (let f = 0; f <= 1; f += .006) { const [x, y] = at(f); r(on ? '#5b5560' : '#6f6660', x - 2, y - 2, 5, 5); } for (let f = 0; f <= 1; f += .08) { const [x, y] = at(f); r(done ? '#ffd34d' : '#a39c8c', x - 1, y, 3, 1); } };
  const [p, q] = C.path, open1 = p === undefined, open2 = q === undefined, m = open1 ? hl < 0 ? 1 : hl : p;
  if (open1) [0, 1, 2].forEach(i => line(second(i, i), false)); else { [0, 1, 2].forEach(j => (open2 ? hl : q) !== j && line(second(p, j), false)); const j = open2 ? hl : q; if (j >= 0) line(second(p, j), true); }
  [0, 1, 2].forEach(i => (open1 ? hl : p) !== i && line(first(i), false)); if ((open1 ? hl : p) >= 0) line(first(open1 ? hl : p), true);
  const yard = (x, y, col, icon, held, dim) => {
    r('#1d1221', x - 14, y - 11, 28, 22); r(col, x - 13, y - 10, 26, 20); r('#4b3b4e', x - 10, y - 7, 20, 14); g.drawImage(icon, x - 8, y - 8); if (dim) r('#2b1d30a0', x - 14, y - 11, 28, 22);
    if (held) { r('#1d1221', x + 11, y - 17, 3, 14); r('#f6ead0', x + 12, y - 16, 1, 13); r('#1d1221', x + 13, y - 17, 12, 9); r('#2f8f8b', x + 13, y - 16, 11, 7); r('#f6ead0', x + 17, y - 14, 3, 3); }
  };
  yard(...A, '#b5653a', icons.gear, step > 0); PLACES.forEach((s, i) => yard(X, mids[i], ['#d23a3a', '#d8d2c0', '#5f7a45'][i], icons[s.icon], step > 2 && p === i, (open1 ? hl >= 0 && hl : p) !== i && !(open1 && hl < 0))); yard(...Z, '#7f8f9c', small.gun, false);
  g.drawImage(mapMast, Z[0] - 6, Z[1] - 24);
  const [tx, ty] = (pos === 0 ? A : pos === 1 ? first(m)(.5) : pos === 2 ? [X, mids[m]] : pos === 3 ? second(m, q ?? 1)(.5) : Z).map(Math.round), k = pos % 2 ? 0 : 14; // the truck
  r('#1d1221', tx - 12, ty - 9 + k, 25, 12); r('#b5653a', tx - 11, ty - 8 + k, 14, 8); r('#7a563c', tx - 9, ty - 6 + k, 10, 4); r('#2f8f8b', tx + 4, ty - 7 + k, 8, 7); r('#a9cbe6', tx + 8, ty - 6 + k, 3, 3); r('#1d1221', tx - 9, ty + k, 5, 3); r('#1d1221', tx + 5, ty + k, 5, 3);
  const tag = (x, y, t, n, now) => `<span class="${now ? 'now' : ''}" style="left:${x / 2.4}%;top:${y / TALL * 100}%">${t}${n ? `<small>${n} holding</small>` : ''}</span>`;
  return `<div id="mapbox"><img id="map" alt="Map of the yards and the roads between them" src="${c.toDataURL()}">${tag(A[0], A[1] - 25, 'Scrap yard', holding(0), step === 0)}${PLACES.map((s, i) => open1 || p === i ? tag(X + 41, mids[i] - 5, s.name, p === i && holding(1), step === 2 || open1 && hl === i) : '').join('')}${tag(Z[0], Z[1] + 13, 'Radio hill', 0, step === 4)}</div>`;
}
const mapMast = sprite(14, 18, p => { p.r('#ff5a36', 6, 1, 2, 2); for (let i = 0; i < 13; i++) { p.r('#d8d2c0', 6 - (i >> 2), 4 + i); p.r('#d8d2c0', 7 + (i >> 2), 4 + i); if (i % 4 === 3) p.r('#d9663f', 6 - (i >> 2), 4 + i, 2 + (i >> 2) * 2, 1); } });
const loadRow = (extra = '') => `<div id="load"><span>${img(icons.can)}${Math.round(C.fuel)} fuel</span><span>${img(icons.shells)}${C.ammo} ammo</span><span>${img(icons.gear)}${C.scrap} scrap</span>${extra}</div>`;
const sides = () => `<div class="bars">${['Front', 'Tail', 'Left', 'Right'].map((n, i) => `<div class="${C.side[i] < 35 ? 'low' : ''}">${n} ${Math.round(C.side[i])}%<div><i style="transform:scaleX(${C.side[i] / 100})"></i></div></div>`).join('')}</div>`;

// ---------- Screens ----------
function show(s) { scene = s; document.body.dataset.scene = s === Yard ? 'yard' : s === Drive ? 'drive' : 'none'; $('banner').getAnimations().forEach(a => a.cancel()); put('say', ''); }
function title() {
  mode = 'title'; show(null); C = fresh(); const save = stored();
  panel(`<h1>The Road to Radio Hill</h1><p>There is a working transmitter on Radio hill. Hold three yards, drive the roads between them, and get as many people there as you can.</p>${map(0)}<ul>
  <li>${img(icons.shells)}<span>Everything carries over: fuel, ammo, scrap, damage and people. Your truck seats ${RULES.seats}, and those who stay hold the yard and send supplies.</span></li>
  <li>${img(icons.scout)}<span>You pick the route. Scout ahead to see how dangerous it is. Danger pays better.</span></li>
  <li>${img(icons.pair)}<span>Choices with the survivors you meet have consequences. The hard ones are match games with a move limit.</span></li></ul>`, save ? `Continue: ${JUMPS[save.step]}` : 'Start', () => save ? open(save) : begin(), true);
  if (save) alt('Start a new campaign', () => { store(null); begin(); });
  const k = alt('', () => { plain = !plain; name(); }), name = () => k.textContent = plain ? 'Boards: plain pairs everywhere' : 'Boards: special boards on some routes'; name();
  const h = document.createElement('h2'), d = document.createElement('div'); h.textContent = 'Or jump to a stage with typical supplies'; d.id = 'pick'; $('box').append(h, d);
  JUMPS.forEach((n, i) => { const b = document.createElement('button'); b.textContent = n; b.onclick = () => jump(i); d.append(b); });
}
function begin() { C = fresh(); for (let i = 0; i < RULES.start.people; i++) C.folk.push({ ...newPerson(i), at: 'crew' }); launch(); }
function jump(i) {
  if (!i) return begin(); C = fresh(); const s = STOCK[i]; Object.assign(C, { step: i, scrap: s.scrap, ammo: s.ammo, fuel: s.fuel, side: Array(4).fill(s.side), path: [Math.random() * 3 | 0, Math.random() * 3 | 0].slice(0, i >> 1) });
  (s.held || []).forEach((n, y) => { while (n--) C.folk.push({ ...newPerson(), at: y }); }); for (let n = 0; n < s.people; n++) C.folk.push({ ...newPerson(), at: 'crew' });
  encounter(i % 2 ? route : () => ready([]));
}
function open(s) {
  C = s; const on = C.step % 2 ? route : () => ready([]);
  C.at === 'camp' ? camp() : C.at === 'event' ? encounter(on) : C.step ? on() : launch();
}

// Choosing the way ahead. Scouts report the danger; with field glasses they report the boards too
function facts(leg, i) {
  const o = C.routes[leg][i], pips = d => `<i class="d${d}">${'<u></u>'.repeat(d + 1)}</i>${DANGER[d]}`, board = t => C.plain ? '' : `<small>${C.glass ? 'Board: ' + (t ? TWISTS[t].name.toLowerCase() : 'plain pairs') : 'Board: unknown'}</small>`;
  const loot = o.seen ? (d => { const a = stash.road(o.road), b = leg ? {} : stash.place(o.place), n = a.scrap + (b.scrap || 0); return n || a.ammo ? `Stashes: ${[n && n + ' scrap', a.ammo && a.ammo + ' ammo'].filter(Boolean).join(' and ')}` : 'No stashes to find'; })() : '';
  return o.seen ? `<div>Road: ${pips(o.road)}${board(o.twist)}</div>${leg ? '' : `<div>Yard: ${pips(o.place)}${board(o.board)}</div>`}<div>${loot}</div>` : `<div>Road: not scouted</div>${leg ? '' : '<div>Yard: not scouted</div>'}`;
}
function route(extra) {
  mode = 'over'; show(null); C.at = 'route'; const leg = C.step >> 1, from = stage(C.step - 1), opts = leg ? ROADS_UP : PLACES; C.path.length = leg; let pick = 0;
  if (C.topped !== C.step) { // once per yard, so scouting cannot be refilled for free
    C.topped = C.step; delete C.siphon; delete C.heavy; const heavy = C.ammo - RULES.carry;
    if (C.fuel < RULES.fuelFloor) { C.fuel = RULES.fuelFloor; C.siphon = 1; }
    if (heavy > 0) { C.ammo = RULES.carry; C.heavy = heavy; }
  }
  store(C); campAt = copy(C);
  panel(`<h1>${from.name} secured</h1>${extra?.length ? `<p>You found ${list(extra)} here.</p>` : ''}<div id="mapspot"></div><h2>${leg ? 'Which road to Radio hill?' : 'Where next?'}</h2><div id="opts">${opts.map((o, i) => `<div class="opt"><button class="take" data-i="${i}"><b>${img(o.icon === 'mast' ? mapMast : icons[o.icon])}${leg ? o.road : o.name}</b><em>${leg ? '' : `By the ${o.road}. `}${o.known}</em><span class="facts"></span></button><button class="scout" data-i="${i}"></button></div>`).join('')}</div><div id="glass"><span></span><button></button></div><div id="loads"></div>`, '', () => { C.path[leg] = pick; camp(); }, true);
  const paint = () => {
    $('mapspot').innerHTML = map(C.step, C.step - 1, pick); $('go').textContent = leg ? `Take the ${opts[pick].road}` : `Head for ${opts[pick].the}`;
    $('opts').querySelectorAll('.take').forEach((b, i) => { b.setAttribute('aria-pressed', i === pick); b.querySelector('.facts').innerHTML = facts(leg, i); });
    $('opts').querySelectorAll('.scout').forEach((b, i) => { const seen = C.routes[leg][i].seen; b.textContent = seen ? 'Scouted' : `Scout: ${RULES.scout} fuel`; b.disabled = seen || C.fuel - RULES.scout < RULES.scoutFloor; });
    const [t, b] = $('glass').children; $('glass').hidden = C.plain; t.textContent = C.glass ? 'Your scouts carry field glasses, so they report special boards.' : 'Field glasses let every scout report special boards too.'; b.hidden = C.glass; b.textContent = `Buy: ${RULES.glass} scrap`; b.disabled = C.scrap < RULES.glass;
    $('loads').innerHTML = loadRow(C.siphon ? '<span>Your crew siphoned enough fuel to set off.</span>' : C.heavy ? `<span>The truck carries ${RULES.carry} ammo, so ${C.heavy} stays here.</span>` : '');
  };
  $('opts').querySelectorAll('.take').forEach(b => b.onclick = () => { pick = +b.dataset.i; sfx.flip(); paint(); });
  $('opts').querySelectorAll('.scout').forEach(b => b.onclick = () => { C.fuel -= RULES.scout; C.routes[leg][+b.dataset.i].seen = 1; pick = +b.dataset.i; sfx.get(); store(C); campAt = copy(C); paint(); });
  $('glass').querySelector('button').onclick = () => { C.scrap -= RULES.glass; C.glass = true; sfx.place(); store(C); campAt = copy(C); paint(); };
  paint();
}
// Loading the truck: who rides, who holds the yard, and how much scrap goes into the bodywork
function camp() {
  mode = 'over'; show(null); C.at = 'camp'; const yard = C.step >> 1, to = stage(C.step + 1), way = stage(C.step), o = C.routes[yard][C.path[yard]], told = o.seen && C.glass;
  store(C); const all = crewNow(), ride = new Set(all.slice(0, RULES.seats).map(p => p.n));
  panel(`<h1>Load the truck</h1><p>${way.name} to ${to.the}. ${o.seen ? `The road is ${DANGER[o.road].toLowerCase()}${yard ? '' : ` and the yard is ${DANGER[o.place].toLowerCase()}`}.` : 'You have not scouted it.'}</p>${told ? twistNote(C.step) : ''}<h2>Who rides? The truck seats ${RULES.seats}.</h2><div id="folk">${all.map(p => `<button data-n="${p.n}">${img(folk[p.o][0])}${p.n}</button>`).join('')}</div><p id="count"></p>
  <h2>The truck</h2><div id="truck"><div id="sides"></div><button id="patch"></button></div><div id="loads"></div>`, `Drive to ${to.the}`, () => {
    for (const p of all) if (!ride.has(p.n)) p.at = yard; launch(told);
  }, true);
  alt('Back to the map', () => { again(campAt); route(); });
  const paint = () => {
    for (const b of $('folk').children) b.setAttribute('aria-pressed', ride.has(b.dataset.n));
    const stay = all.length - ride.size; $('count').textContent = `${ride.size} riding. ` + (stay ? `${stay} ${stay === 1 ? 'stays and sends' : 'stay and send'} ${stay * RULES.supply.scrap} scrap and ${stay * RULES.supply.ammo} ammo to ${yard ? 'Radio hill' : 'both later yards'}.` : 'Nobody stays, so no supplies will follow you.');
    $('sides').innerHTML = sides(); $('loads').innerHTML = loadRow();
    const whole = Math.min(...C.side) >= 100; $('patch').textContent = whole ? 'Truck is whole' : `Patch worst side: ${RULES.patch.cost} scrap`; $('patch').disabled = whole || C.scrap < RULES.patch.cost;
  };
  for (const b of $('folk').children) b.onclick = () => { const n = b.dataset.n; if (ride.has(n)) ride.delete(n); else if (ride.size < RULES.seats) ride.add(n); else { sfx.no(); $('count').textContent = `All ${RULES.seats} seats are taken. Leave someone here first.`; return; } sfx.flip(); paint(); };
  $('patch').onclick = () => { const s = C.side.indexOf(Math.min(...C.side)); C.scrap -= RULES.patch.cost; C.side[s] = Math.min(100, C.side[s] + RULES.patch.hp); sfx.fix(); paint(); };
  paint();
}
// Pulling in to a yard: who made it, and what the footholds sent
function ready(news) {
  mode = 'over'; show(null); C.at = 'ready'; store(C); const s = stage(C.step), last = C.step === 4, held = C.folk.filter(p => typeof p.at === 'number' && p.at < C.step / 2).length;
  const sent = held ? `${held} ${held === 1 ? 'person' : 'people'} holding the ${last ? 'yards' : 'yard'} behind you sent ${held * RULES.supply.scrap} scrap and ${held * RULES.supply.ammo} ammo.` : 'Nobody is holding the yards behind you, so no supplies came.';
  panel(`<h1>${s.name}</h1>${map(C.step)}${[...news, sent, last ? `This is the end of the road. The spare fuel becomes ${Math.floor(C.fuel / RULES.bottles)} fire bottles for ammo, and the truck breaks up into ${scrapped()} scrap.` : 'The fence here is bare. Build on it before they arrive.' + (s.free ? ' One turret is ready to place.' : '')].map(t => `<p>${t}</p>`).join('')}${twistNote(C.step)}${loadRow(`<span>${img(icons.survivor)}${plural(crewNow().length, 'survivor')}</span>`)}`, `Defend ${s.the}`, () => {
    C.scrap += held * RULES.supply.scrap; C.ammo += held * RULES.supply.ammo;
    if (last) { C.ammo += Math.floor(C.fuel / RULES.bottles); C.scrap += scrapped(); C.fuel = 0; }
    launch(true);
  }, true);
}
const scrapped = () => Math.round(C.side.reduce((a, b) => a + b) / 4 * RULES.breakUp);

// ---------- Playing a stage ----------
// A special board you were not warned about gets explained as you reach it
function launch(told) {
  stageAt = copy(C); if (C.step === 0) { C.at = 'ready'; store(C); } const note = twistNote(C.step);
  told || !note ? play() : panel(`<h1>${stage(C.step).name}</h1><p>Nobody warned you about this one.</p>${note}`, 'Keep going', play);
}
function play() {
  const s = stage(C.step), load = { ...s, scrap: C.scrap, ammo: C.ammo, fuel: C.fuel, side: C.side, perk: C.perk, crew: crewNow().map(({ n, o }) => ({ n, o })) }, k = s.drive === undefined ? Yard : Drive;
  resume(); show(k); k.start(load, won, lost);
}
function tally(r) { C.time += r.t; C.sum.pairs += r.stat.pairs; C.sum.tries += r.stat.tries; C.sum.best = Math.max(C.sum.best, r.stat.best); }
const later = (fn, ms) => { const at = C; setTimeout(() => { if (C === at && mode === 'over') fn(); }, window.SIM ? 0 : ms); };
function won(r) {
  const s = stage(C.step); tally(r); C.perk = {}; C.scrap = r.scrap; C.ammo = r.ammo; C.fuel = r.fuel; if (r.side) C.side = r.side;
  const found = r.crew.filter(p => !C.folk.some(q => q.n === p.n)); for (const p of found) C.folk.push({ n: p.n, o: p.o, at: 'crew' });
  const gone = r.gone || []; for (const n of gone) { const p = C.folk.find(q => q.n === n); if (p) p.at = 'lost'; else C.folk.push({ n, o: 0, at: 'lost' }); C.folk.find(q => q.n === n).where = s.name; }
  // What the danger was worth, and what this place is good for
  const o = C.step % 4 && C.routes[C.step < 3 ? 0 : 1][C.path[C.step < 3 ? 0 : 1]], got = o ? s.drive === undefined ? stash.place(o.place) : stash.road(o.road) : {}; C.scrap += got.scrap || 0; C.ammo += got.ammo || 0;
  const extra = []; if (got.scrap) extra.push(`${got.scrap} scrap`); if (got.ammo) extra.push(`${got.ammo} ammo`);
  if (s.prize?.fuel) { C.fuel = Math.min(100, C.fuel + s.prize.fuel); extra.push(`${s.prize.fuel} fuel`); }
  if (s.prize?.join) for (let i = 0; i < s.prize.join; i++) { const p = newPerson(); C.folk.push({ ...p, at: 'crew' }); extra.push(p.n); }
  if (C.step === 4) return later(ending, 1500);
  C.step++;
  if (s.drive === undefined) return later(() => encounter(() => route(extra)), 300);
  const f = found.map(p => p.n); const news = [`You came through ${r.by[0]} and ${r.by[1]} in ${mmss(r.t)}.` + (f.length ? ` ${list(f)} joined you on the road.` : ''), gone.length ? `You lost ${list(gone)}.` : 'Everyone aboard made it.', ...(extra.length ? [`A stash at the end of the road held ${list(extra)}.`] : [])];
  later(() => encounter(() => ready(news)), 800);
}
function again(from) { const t = C.tries; C = copy(from); C.tries = t; }
function lost(r) {
  const s = stage(C.step); C.tries[C.step]++;
  later(() => {
    const how = r.side ? `The ${r.side} fence came down after ${mmss(r.t)}, during ${r.phase === 'Boss' ? 'the boss fight' : 'the ' + r.phase}.` : `${r.why} gave out ${r.far}% of the way along ${s.name}.`;
    panel(`<h1>${r.side ? 'Breach' : 'Wrecked'}</h1><p>${how}</p><p>You matched ${plural(r.stat.pairs, 'pair')} with ${r.stat.tries ? Math.round(r.stat.pairs / r.stat.tries * 100) : 0}% accuracy. You can go again with the same supplies and people.</p>`, 'Try this stage again', () => { again(stageAt); play(); });
    if (!r.side && campAt) alt('Go back to the map', () => { again(campAt); route(); });
    alt('Main menu', title);
  }, 900);
}
function ending() {
  store(null); show(null); const here = crewNow().map(p => p.n), held = C.folk.filter(p => typeof p.at === 'number'), gone = C.folk.filter(p => p.at === 'lost'), t = C.tries.reduce((a, b) => a + b);
  sfx.clear(); panel(`<h1>Radio hill is on the air</h1><p>The Carrier is down and the transmitter works. ${plural(here.length, 'survivor')} made it to the hill, and ${held.length} more ${held.length === 1 ? 'holds' : 'hold'} the yards behind you.${gone.length ? ` You lost ${list(gone.map(p => p.n))} on the way.` : ' You lost nobody.'}</p>${map(4)}<div class="fates">${C.folk.map(p => `<span class="${p.at === 'lost' ? 'gone' : p.at === 'crew' ? '' : 'held'}">${p.n}: ${p.at === 'lost' ? 'lost, ' + (p.where || 'on the road') : p.at === 'crew' ? 'Radio hill' : stage(p.at * 2).name}</span>`).join('')}</div>
  <dl><dt>Time on the winning runs</dt><dd>${mmss(C.time)}</dd><dt>Stages retried</dt><dd>${t}</dd><dt>Pairs matched</dt><dd>${C.sum.pairs}</dd><dt>Accuracy</dt><dd>${C.sum.tries ? Math.round(C.sum.pairs / C.sum.tries * 100) : 0}%</dd><dt>Longest streak</dt><dd>${C.sum.best}</dd></dl>`, 'Main menu', title, true);
}

// ---------- Shell ----------
$('pause').onclick = pause;
$('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? 'Sound off' : 'Sound on'; $('mute').setAttribute('aria-pressed', muted); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (mode === 'paused') { if (e.key === 'Escape' || e.key.toLowerCase() === 'p') resume(); return; }
  if (mode !== 'play' || scene?.key(e)) return;
  if (e.key === 'Escape' || e.key.toLowerCase() === 'p') pause();
});
$('iFuel').src = icons.can.toDataURL(); $('iAmmo').src = icons.shells.toDataURL(); $('iScrap').src = icons.gear.toDataURL(); $('iCrew').src = icons.survivor.toDataURL(); $('iHorde').src = zombies[0][0][0].toDataURL();

let last = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (scene && !window.SIM) { const s = scene; if (mode === 'play') s.update(dt); s.draw(mode === 'paused' ? 0 : dt); s.hud(); }
  requestAnimationFrame(frame);
}
function boot(d) {
  if (d?.G && d.C?.v) { C = migrate(d.C, true); campAt = migrate(d.campAt); stageAt = migrate(d.stageAt, true); if (campAt) campAt.routes = C.routes; if (stageAt) stageAt.routes = C.routes; const k = d.k === 'yard' ? Yard : Drive; show(k); k.restore(d.G, won, lost); mode = 'play'; pause(); }
  else title();
  new ResizeObserver(() => scene?.layout()).observe($('stage')); requestAnimationFrame(frame);
}
const hot = window.claude?.hot; hot?.snapshot?.(() => scene && (mode === 'play' || mode === 'paused') ? { C, G: scene.G, k: scene === Yard ? 'yard' : 'drive', campAt, stageAt } : {});
hot?.ready ? hot.ready(boot) : boot(hot?.data);
