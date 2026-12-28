// The region: nine yards joined by eight drives, on a branching map, and everything that carries over between them.
const RULES = {
  start: { scrap: 25, ammo: 8, fuel: 30, people: 3 },
  seats: 6,                          // survivors who can ride; anyone found on the road squeezes in
  carry: 30,                         // ammo the truck can carry out of a yard
  scout: 12, scoutLess: 3, scoutFloor: 25, // fuel to scout one route, how much less for each scout, and the least you can be left with
  glass: 20,                         // scrap for field glasses, so that scouts also report special boards
  patch: { cost: 5, hp: 20 },        // scrap to mend the worst side of the truck
  fuelFloor: 40,                     // you can always siphon this much before setting off
  bottles: 5,                        // fuel per ammo, when the last yard turns spare fuel into fire bottles
  breakUp: .3,                       // scrap per point of truck condition, when you break it up at the last yard
  pack: [3, 4],                      // special cards you can pack, before and after the bridge
  ease: [.15, .5],                   // each failed try thins the horde by this much, up to a limit
  attack: { after: [2, 3, 5, 7], fuel: 12, ammo: 10, help: 2, step: .13, fallen: .5 } // yards after which a foothold is attacked, what it costs to go back or send help, how much each point of strength shifts the odds, and the share of people lost with a yard
};
// ---------- The ramp, one entry per yard ----------
// cyc 1 to 3 sets the zombie types and board sizes, gap scales the time between zombies, timer cuts seconds per pair from the card clock, lvl is the drive that leads there before its own danger
const RAMP = [
  { cyc: 1, gap: .9, hp: 20, timer: 0, room: 8 },
  { cyc: 2, gap: .65, hp: 32, timer: .1, room: 8, lvl: 1 },
  { cyc: 2, gap: .5, hp: 42, timer: .2, room: 9, lvl: 1 },
  { cyc: 2, gap: .4, hp: 50, timer: .3, room: 9, lvl: 2 },
  { cyc: 3, gap: .26, hp: 62, timer: .4, room: 10, lvl: 2 }, // the bridge: the first peak
  { cyc: 2, gap: .38, hp: 52, timer: .3, room: 10, lvl: 2 }, // and some relief after it
  { cyc: 3, gap: .27, hp: 68, timer: .4, room: 10, lvl: 3 },
  { cyc: 3, gap: .22, hp: 76, timer: .5, room: 10, lvl: 3 },
  { cyc: 3, gap: .18, hp: 92, timer: .5, room: 12, lvl: 4 }  // the hill
];
const LAST = RAMP.length - 1, BRIDGE = 4, single = c => c === 0 || c === BRIDGE || c === LAST;
// ---------- Routes ----------
const PLACES = {
  station: { yard: 1, noun: 'filling station', icon: 'can', boss: 'spewer', col: '#d23a3a', known: '+25 fuel once it is yours', prize: { fuel: 25 } },
  hospital: { yard: 3, noun: 'hospital', icon: 'medkit', boss: 'spewer', col: '#d8d2c0', known: '2 staff will join you', prize: { join: 2 } },
  depot: { yard: 4, noun: 'army depot', icon: 'turret', boss: 'brute', col: '#5f7a45', known: 'A free turret on arrival', free: 1 },
  school: { yard: 5, noun: 'school', icon: 'book', boss: 'carrier', col: '#e3a72c', known: 'Pick 2 special cards, not 1', prize: { picks: 1 } },
  farm: { yard: 6, noun: 'farm', icon: 'wheat', boss: 'brute', col: '#a07a3a', known: 'As a foothold it sends double', double: 1 },
  rail: { yard: 7, noun: 'rail yard', icon: 'gear', boss: 'carrier', col: '#9c4f33', known: '+35 scrap once it is yours', prize: { scrap: 35 } },
  police: { yard: 8, noun: 'police station', icon: 'star', boss: 'brute', col: '#4f6a94', known: 'Starts with a stronger fence', fence: 2 }
};
const START = { yard: 0, name: 'Scrap yard', the: 'the scrap yard', icon: 'gear', boss: 'brute', col: '#b5653a' };
const THE_BRIDGE = { yard: 9, name: 'The bridge', the: 'the bridge', icon: 'bridge', boss: 'carrier', col: '#8b98a0', known: 'The only way over the river', board: 'fog' };
const HILL = { yard: 2, name: 'Radio hill', the: 'Radio hill', icon: 'gun', boss: 'hollow', col: '#7f8f9c', known: 'The end of the valley', board: 'triples', last: 1 };
const TOWNS = ['Harlow', 'Eastgate', 'Millbrook', 'Dunmore', 'Ashby', 'Corrie', 'Stonefield', 'Larkhill', 'Fenwick', 'Redmoor', 'Oakley', 'Tarn', 'Hollis', 'Wexcombe', 'Birch End', 'Saltby', 'Kettle', 'Marlow', 'Pinner', 'Norbridge'];
const ROADS_UP = [
  { names: ['Mountain pass', 'Ridge road', 'Quarry climb'], icon: 'shield', known: 'too steep for most runners', run: 1.6, len: .9, people: .6 },
  { names: ['Rail cut', 'Canal path', 'Old bypass'], icon: 'gear', known: 'a fifth shorter', len: .72, people: .6 },
  { names: ['River road', 'Mill lane', 'Market street'], icon: 'pair', known: 'more people to pick up', people: 1.6, len: .9 }
];
const DANGER = ['Quiet', 'Risky', 'Deadly'];
// Danger pays: d is the danger, stash is what you find at the end of that road or in that place
const stash = { road: d => ({ scrap: 8 * d, ammo: 5 * d }), place: d => ({ scrap: 15 * d }) };
// The whole map shows from the start. Danger and special boards stay hidden until you scout, and are dealt separately
function dealMap() {
  const mix = a => shuffle([...a]), towns = mix(TOWNS); let bag = [], out = [null];
  for (let c = 1; c <= LAST; c++) {
    const rd = mix([0, 1, 2]), pd = mix([0, 1, 2]), way = mix([0, 1, 2]), forks = mix([0, 1, 2, 3]);
    const twists = mix(c === 1 ? [null, null, 'infect'] : c === 2 ? [null, 'roll', 'infect'] : [null, ...mix(['roll', 'infect', 'fog', 'swap']).slice(0, 2)]), boards = mix(c === 1 ? [null, null, 'infect'] : c === 2 ? [null, 'infect', 'triples'] : [null, ...mix(['infect', 'triples', 'fog', 'swap']).slice(0, 2)]);
    const kinds = []; while (kinds.length < 3) { if (!bag.length) bag = mix(Object.keys(PLACES)); const i = bag.findIndex(k => !kinds.includes(k)); if (i < 0) { bag.push(...mix(Object.keys(PLACES))); continue; } kinds.push(bag.splice(i, 1)[0]); }
    out.push([0, 1, 2].map(r => ({ kind: single(c) ? null : kinds[r], town: single(c) ? '' : towns.pop() || 'Lower ' + TOWNS[r], way: way[r], road: ROADS_UP[way[r]].names[Math.random() * 3 | 0], rd: rd[r], twist: twists[r], forks: forks[r], pd: single(c) ? 1 : pd[r], board: single(c) ? null : boards[r], seen: 0 })));
  }
  return out;
}
// A place on the map: column c, row r
function spotAt(c, r) {
  if (!c) return START; if (c === BRIDGE) return THE_BRIDGE; if (c === LAST) return HILL;
  const o = C.map[c][r ?? 1], p = PLACES[o.kind], name = `${o.town} ${p.noun}`; return { ...p, name, the: name, board: o.board };
}
const reach = c => single(c) || single(c - 1) ? [0, 1, 2] : [0, 1, 2].filter(r => Math.abs(r - C.path[c - 1]) < 2);
// Stage i: even is a yard, odd is the drive to the next one
function stage(i) {
  const c = i + 1 >> 1, on = t => C.plain ? null : t, s = spotAt(c, C.path[c]), o = C.map[c]?.[C.path[c] ?? 1];
  if (i % 2) { const w = ROADS_UP[o.way]; return { drive: c - 1, col: c, name: o.road, lvl: RAMP[c].lvl + o.rd, twist: on(o.twist), forks: o.forks, len: w.len, run: w.run, people: w.people, danger: o.rd, label: `Drive ${c}/${LAST}` }; }
  const q = RAMP[c]; return { ...s, col: c, cyc: q.cyc, gap: q.gap, bossHp: q.hp, timer: q.timer, room: q.room, threat: o ? o.pd : 1, twist: on(s.board), label: `Yard ${c + 1}/${LAST + 1}` };
}
const placeHere = () => spotAt(C.step >> 1, C.path[C.step >> 1]).the;

// ---------- The story ----------
// The first eight memories, recovered in this order from the photographs on the boards and from some encounters
const MEMORIES = [
  'A red light that says ON AIR. You are wearing headphones, and somebody behind the glass is counting you in on their fingers.',
  'A clinic corridor. A doctor lays cards face down in front of a man who cannot say his own name. “It takes the memory first,” she says. “Everything else comes after.”',
  'The man turns over two birds, then two keys. His hands stop shaking. “The ones who keep playing last the longest,” the doctor tells you.',
  'You and the doctor, driving up the valley with boxes of blank tape. “If they cannot come to us, we will read it to them.” She is laughing. You cannot get back her name.',
  'Your own arm, with the sleeve rolled up. Two rows of small marks, already old. You were bitten long before the scrap yard.',
  'The room under the mast, at night. You are leaning into the microphone. “Lamp, lamp. River, river.” The voice on the radio is yours.',
  'The doctor at the gate at the foot of the hill, on the wrong side of it, knocking. She is saying your name. You are holding the key.',
  'You did not open it. You set the tape to play for ever, went down the far side of the hill, and walked until you could not remember why.'
];
function remember() { const t = MEMORIES[C.mem++]; return `<div class="mem"><b>You remember (${C.mem} of ${MEMORIES.length})</b><p>${t}</p></div>`; }

// ---------- Special cards ----------
const cardName = id => SPECIAL[id].name + (C.cards[id] > 1 ? ' II' : '');
const cardFacts = (id, lv) => { const s = SPECIAL[id], n = power(lv), a = s.yard(n), b = s.road(n); return a === b ? `Yard and road: ${a}` : `Yard: ${a}. Road: ${b}`; };
const slots = () => RULES.pack[C.step > BRIDGE * 2 ? 1 : 0];
const offers = n => shuffle(Object.keys(SPECIAL).filter(id => (C.cards[id] || 0) < 2)).slice(0, n);
function gainCard(id) { C.cards[id] = (C.cards[id] || 0) + 1; if (!C.pack.includes(id) && C.pack.length < slots()) C.pack.push(id); }

// ---------- State ----------
let scene = null, campAt = null, stageAt = null; // the two saves you can go back to: before packing, and as the stage began
const copy = o => JSON.parse(JSON.stringify(o));
const crewNow = () => C.folk.filter(p => p.at === 'crew'), holders = y => C.folk.filter(p => p.at === y), holding = y => holders(y).length;
const behind = () => C.folk.filter(p => typeof p.at === 'number');
const fresh = () => ({ v: 1, plain, step: 0, map: dealMap(), path: [0], glass: false, scrap: RULES.start.scrap, ammo: RULES.start.ammo, fuel: RULES.start.fuel, side: [100, 100, 100, 100], folk: [], names: [], flags: {}, perk: {}, tale: [], seen: [], ev: null, met: ['walker'], cards: {}, pack: [], mem: 0, fort: {}, fell: [], raid: null, raided: 0, todo: null, time: 0, tries: Array(LAST * 2 + 1).fill(0), sum: { pairs: 0, tries: 0, best: 0 } });
const store = s => { try { s ? localStorage.setItem('zm-region', JSON.stringify(s)) : localStorage.removeItem('zm-region'); } catch { } };
const stored = () => { try { const s = JSON.parse(localStorage.getItem('zm-region')); return s?.v === 1 && s.map && s.folk ? s : null; } catch { return null; } };
const twistNote = t => !C.plain && TWISTS[t] ? `<p class="twist"><b>Special board: ${TWISTS[t].name}.</b> ${TWISTS[t].how}</p>` : '';
let plain = false; // the start screen's choice of boards
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const img = c => `<img alt="" src="${c.toDataURL()}">`;
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const withSkill = p => `${p.n} (${SKILLS[p.k].name.toLowerCase()})`;
// What the footholds send each time you reach a yard
function supplies() { const s = { scrap: 0, ammo: 0, fuel: 0 }; for (const p of behind()) if (p.at < C.step / 2) { const q = SKILLS[p.k].send, x = spotAt(p.at, C.path[p.at]).double ? 2 : 1; for (const k in q) s[k] += q[k] * x; } return s; }
const sum = o => list(['scrap', 'ammo', 'fuel'].filter(k => o[k]).map(k => `${o[k]} ${k}`));

// ---------- The map ----------
// pos is the stage the truck is at; hl is the row to light up in the next column
function map(pos, hl = -1) {
  const TALL = 96, c = document.createElement('canvas'); c.width = 240; c.height = TALL; const g = c.getContext('2d'), R = seeded(31), r = (col, x, y, a, b) => { g.fillStyle = col; g.fillRect(x | 0, y | 0, a, b); };
  const looks = [0, 1, 9, 6, 2].map(i => Yard.YARDS[i].look), X = c => 14 + c * 26.5, Yy = (c, r) => single(c) ? 48 : [18, 48, 78][r];
  for (let x = 0; x < 240; x += 4) for (let y = 0; y < TALL; y += 4) { const f = x / 240 * 4 + (R() - .5) * .35, l = looks[[0, 1, 3, 3, 4][Math.max(0, Math.min(4, Math.round(f)))]]; r(l[R() * 3 | 0], x, y, 4, 4); }
  for (let i = 0; i < 26; i++) g.drawImage([shrub, rock][i % 2], R() * 226 | 0, R() * (TALL - 14) | 0);
  for (let y = 0; y < TALL; y++) { const x = X(BRIDGE) - 9 + Math.sin(y / 11) * 3; r('#3d6078', x - 1, y, 20, 1); r(y % 7 < 2 ? '#8fb8c8' : '#4f7890', x + 1, y, 16, 1); }
  const now = pos + 1 >> 1, here = pos % 2 ? now - 1 : now; // the column you are in, or have just left
  const line = (c, a, b, on) => { const p = f => [X(c) + (X(c + 1) - X(c)) * f, Yy(c, a) + (Yy(c + 1, b) - Yy(c, a)) * f * f * (3 - 2 * f) + (single(c + 1) ? (b - 1) * 26 * 4 * f * (1 - f) * (single(c) ? 1.3 : .5) : 0)]; const w = on ? 3 : 1; for (let f = 0; f <= 1; f += .02) { const [x, y] = p(f); r('#2b1d30', x - w / 2 - 1, y - w / 2 - 1, w + 2, w + 2); } for (let f = 0; f <= 1; f += .02) { const [x, y] = p(f); r(on ? '#ffd34d' : c < here ? '#6f6660' : '#d9c8b4', x - w / 2, y - w / 2, w, w); } };
  for (let c = 0; c < LAST; c++) for (const a of single(c) ? [1] : [0, 1, 2]) for (const b of [0, 1, 2]) if (single(c) || single(c + 1) || Math.abs(a - b) < 2) { if (c === here && !single(c) && a !== C.path[c]) { line(c, a, b, 0); continue; } line(c, a, b, 0); }
  for (let c = 0; c < LAST; c++) { const a = single(c) ? 1 : C.path[c], b = c + 1 <= now && C.path[c + 1] !== undefined ? C.path[c + 1] : c === here ? hl : -1; if (a !== undefined && b >= 0 && c <= here) line(c, a, b, 1); }
  for (let c = 0; c <= LAST; c++) for (const q of single(c) ? [1] : [0, 1, 2]) {
    const s = spotAt(c, q), x = X(c), y = Yy(c, q), mine = single(c) || C.path[c] === q, past = c <= here && !mine, lit = c === here + 1 && (single(c) || hl === q); r(lit ? '#ffd34d' : '#1d1221', x - 10, y - 10, 20, 20); r(s.col, x - 9, y - 9, 18, 18); r('#4b3b4e', x - 7, y - 7, 14, 14); g.drawImage(c === LAST ? mapMast : icons[s.icon], 0, 0, c === LAST ? 14 : 16, c === LAST ? 18 : 16, x - 7, y - 7, 14, 14); if (past) r('#2b1d30b0', x - 10, y - 10, 20, 20);
    if (mine && c < now) { if (C.fell.includes(c)) { for (let i = 0; i < 12; i++) { r('#ff5a36', x - 6 + i, y - 6 + i, 2, 2); r('#ff5a36', x + 5 - i, y - 6 + i, 2, 2); } } else if (holding(c)) { r('#1d1221', x + 5, y - 17, 3, 12); r('#f6ead0', x + 6, y - 16, 1, 11); r('#2f8f8b', x + 7, y - 16, 8, 6); } }
  }
  const [tx, ty] = (pos % 2 ? [X(now) - 13, (Yy(now, C.path[now] ?? 1) + Yy(now - 1, C.path[now - 1])) / 2] : [X(now), Yy(now, C.path[now] ?? 1) + 13]).map(Math.round); // the truck
  r('#1d1221', tx - 9, ty - 5, 18, 9); r('#b5653a', tx - 8, ty - 4, 10, 6); r('#2f8f8b', tx + 3, ty - 3, 5, 5); r('#1d1221', tx - 6, ty + 3, 4, 2); r('#1d1221', tx + 3, ty + 3, 4, 2);
  const tag = (x, y, t, cls = '') => `<span class="${cls}" style="left:${x / 2.4}%;top:${y / TALL * 100}%">${t}</span>`; let tags = tag(X(BRIDGE), 18, 'The bridge') + tag(X(LAST) - 6, 22, 'Radio hill') + tag(X(0) + 4, 24, 'Scrap yard');
  for (let c = 0; c < now; c++) if (holding(c)) tags += tag(X(c) + 11, Yy(c, C.path[c]) - 19, holding(c), 'n');
  return `<div id="mapbox"><img id="map" alt="Map of the valley, from the scrap yard to Radio hill" src="${c.toDataURL()}">${tags}</div>`;
}
const mapMast = sprite(14, 18, p => { p.r('#ff5a36', 6, 1, 2, 2); for (let i = 0; i < 13; i++) { p.r('#d8d2c0', 6 - (i >> 2), 4 + i); p.r('#d8d2c0', 7 + (i >> 2), 4 + i); if (i % 4 === 3) p.r('#d9663f', 6 - (i >> 2), 4 + i, 2 + (i >> 2) * 2, 1); } });
const loadRow = (extra = '') => `<div id="load"><span>${img(icons.can)}${Math.round(C.fuel)} fuel</span><span>${img(icons.shells)}${C.ammo} ammo</span><span>${img(icons.gear)}${C.scrap} scrap</span>${extra}</div>`;
const sides = () => `<div class="bars">${['Front', 'Tail', 'Left', 'Right'].map((n, i) => `<div class="${C.side[i] < 35 ? 'low' : ''}">${n} ${Math.round(C.side[i])}%<div><i style="transform:scaleX(${C.side[i] / 100})"></i></div></div>`).join('')}</div>`;
const crewSpan = () => `<span>${img(icons.survivor)}${plural(crewNow().length, 'survivor')}</span>`;

// ---------- Screens ----------
function show(s) { scene = s; document.body.dataset.scene = s === Yard ? 'yard' : s === Drive ? 'drive' : 'none'; $('banner').getAnimations().forEach(a => a.cancel()); put('say', ''); }
const JUMPS = [['Start', 0], ['Yard 3', 4], ['The bridge', 8], ['Yard 7', 12], ['Radio hill', 16]];
function title() {
  mode = 'title'; show(null); C = fresh(); const save = stored();
  panel(`<h1>The Valley Road</h1><p>You woke up in a scrap yard with an old bite on your arm and no name. Every night a voice on the radio reads out words in pairs. It comes from Radio hill, at the far end of the valley.</p>${map(0)}<ul>
  <li>${img(icons.survivor)}<span><b>Everyone has a skill.</b> It works for you if they ride along, and it decides what they send if they stay behind.</span></li>
  <li>${img(icons.shield)}<span><b>Yards you hold can be attacked.</b> Go back and fight, send help, or trust the people you left there.</span></li>
  <li>${img(icons.magnet)}<span><b>You choose your cards.</b> Win special cards, and pack the few that suit the road ahead.</span></li></ul><p>It takes about an hour, and it saves between stages.</p>`, save ? 'Continue' : 'Start', () => save ? open(save) : begin(), true);
  if (save) alt('Start again from the beginning', () => { store(null); begin(); });
  const k = alt('', () => { plain = !plain; name(); }), name = () => k.textContent = plain ? 'Boards: plain pairs everywhere' : 'Boards: special boards on some routes'; name();
  const h = document.createElement('h2'), d = document.createElement('div'); h.textContent = 'Or jump ahead with typical supplies'; d.id = 'pick'; $('box').append(h, d);
  JUMPS.forEach(([n, i]) => { const b = document.createElement('button'); b.textContent = n; b.onclick = () => jump(i); d.append(b); });
}
function begin() { C = fresh(); for (let i = 0; i < RULES.start.people; i++) C.folk.push({ ...newPerson(i), at: 'crew' }); ready([]); }
// Typical supplies for jumping ahead, taken from simulated runs
const STOCK = { 4: [70, 45, 70], 8: [75, 40, 60], 12: [80, 42, 65], 16: [80, 45, 60] };
function jump(i) {
  if (!i) return begin(); C = fresh(); const [scrap, ammo, fuel] = STOCK[i], c = i / 2; Object.assign(C, { step: i, scrap, ammo, fuel, side: Array(4).fill(85), mem: Math.max(0, c - 2), met: ['walker', 'runner', 'spitter', 'bloater', ...(c > BRIDGE ? ['tank'] : [])] });
  for (let k = 1; k <= c; k++) { C.path[k] = 1; C.path[k] = reach(k)[Math.random() * reach(k).length | 0]; } for (let k = 0; k < c; k++) for (const id of offers(1)) gainCard(id);
  for (let k = 0; k < c; k++) for (let n = 0; n < 3; n++) C.folk.push({ ...newPerson(), at: k }); for (let n = 0; n < 8; n++) C.folk.push({ ...newPerson(), at: 'crew' });
  C.ev = { slot: i }; ready([]);
}
// Between stages there is a short queue of screens, saved as it empties, so you can stop anywhere
const STEPS = { spoils, meet: () => C.ev?.slot === C.step && C.told === C.step ? go() : encounter(go), attack, route: () => route(), camp: () => camp(), ready: () => ready(C.news || []) };
function go() { C.todo.shift(); step(); }
function step() { store(C); STEPS[C.todo[0]](); }
function open(s) { C = s; C.todo?.length ? step() : ready([]); }

// The yard is yours: what it held, what you remembered, and a special card to keep
function spoils() {
  mode = 'over'; show(null); const s = stage(C.step - 1), w = C.won; let left = w.picks;
  const cards = () => w.offer.map(id => `<button data-id="${id}"><img alt="" src="${cardFace(id, 'power')}"><span><b>${SPECIAL[id].name}${C.cards[id] ? ' II' : ''}</b><small>${cardFacts(id, (C.cards[id] || 0) + 1)}</small></span></button>`).join('');
  panel(`<h1>${s.name} secured</h1>${w.found.length ? `<p>You found ${list(w.found)} here.</p>` : ''}${w.memory || (w.missed ? '<p>There was a photograph among the cards, but you never found its pair.</p>' : '')}<h2 id="ph"></h2><div id="deal">${cards()}</div>`, 'Take none of them', go, true);
  const name = () => $('ph').textContent = left > 1 ? `Take ${left} special cards` : left ? 'Take one special card' : 'Packed away'; name(); const at = performance.now();
  for (const b of $('deal').children) b.onclick = () => { if (!left || b.disabled || performance.now() - at < 500 && !window.SIM) return; gainCard(b.dataset.id); w.picks = --left; w.offer = w.offer.filter(x => x !== b.dataset.id); store(C); b.disabled = true; b.classList.add('got'); sfx.join(); name(); if (!left) go(); };
  $('box').focus({ preventScroll: true });
}

// ---------- Footholds under attack ----------
const strength = c => holders(c).reduce((a, p) => a + SKILLS[p.k].guard, 0) + 2 * (C.fort[c] || 0);
const odds = (c, extra = 0) => Math.max(.05, Math.min(.95, .5 + (strength(c) + extra - C.raid.force) * RULES.attack.step));
function attack() {
  const col = (C.step >> 1); if (C.raided !== C.step) { C.raided = C.step; const at = [...new Set(behind().map(p => p.at))].filter(c => c < col); if (!at.length) return go(); C.raid = { col: at[Math.random() * at.length | 0], force: 2 + Math.ceil(col * .3) + (Math.random() * 2 | 0) }; }
  if (!C.raid) return go(); mode = 'over'; show(null); store(C);
  const R = RULES.attack, c = C.raid.col, s = spotAt(c, C.path[c]), who = holders(c), pc = x => Math.round(x * 100) + '%', aid = who.some(p => SKILLS[p.k].safe);
  panel(`<h1>${s.name} is under attack</h1><p>The call comes in on the radio. ${list(who.map(withSkill))} ${who.length === 1 ? 'is' : 'are'} holding it${C.fort[c] ? ', behind the fence you strengthened' : ''}.</p>${map(C.step)}<div id="choices"><button data-i="0" ${C.fuel < R.fuel ? 'disabled' : ''}>Go back and fight beside them<small>Costs ${R.fuel} fuel. A short fight. Win it and the yard is stronger for good.</small></button><button data-i="1" ${C.ammo < R.ammo ? 'disabled' : ''}>Send ammo<small>Costs ${R.ammo} ammo. Their chance goes from ${pc(odds(c))} to ${pc(odds(c, R.help))}.</small></button><button data-i="2">Trust them to hold<small>They have a ${pc(odds(c))} chance.</small></button></div><p>If the yard falls, its supplies stop and ${aid ? 'the medic there gets everyone out' : 'about half its people are lost. The rest find their way back to you'}.</p>${loadRow(crewSpan())}`, '', () => { }, true);
  $('go').remove(); $('box').focus({ preventScroll: true }); const at = performance.now();
  for (const b of $('choices').children) b.onclick = () => {
    if (performance.now() - at < 600 && !window.SIM) return; const i = +b.dataset.i;
    if (!i) { C.fuel -= R.fuel; stageAt = copy(C); C.raid.on = 1; return play(); }
    if (i === 1) C.ammo -= R.ammo; settleRaid(Math.random() < odds(c, i === 1 ? R.help : 0));
  };
}
function settleRaid(held, fought) {
  const c = C.raid.col, s = spotAt(c, C.path[c]), who = holders(c); let t; C.raid = null;
  if (held && fought) { C.fort[c] = (C.fort[c] || 0) + 1; t = `<p>You and ${list(who.map(p => p.n))} saw them off. Before you leave you help to strengthen the fence, so the next attack will be easier to hold.</p>`; }
  else if (held) t = `<p>The radio crackles just before dawn. ${list(who.map(p => p.n))} ${who.length === 1 ? 'is' : 'are'} still there, and so is the fence.</p>`;
  else {
    const safe = who.some(p => SKILLS[p.k].safe), gone = []; for (const p of who) if (!safe && Math.random() < RULES.attack.fallen) { p.at = 'lost'; p.where = s.name; gone.push(p.n); } else p.at = 'crew';
    const out = who.filter(p => p.at === 'crew'); C.fell.push(c); sfx.lost(); t = `<p>${s.name} has fallen. ${gone.length ? `You lost ${list(gone)}.` : 'The medic got everyone out.'} ${out.length ? `${list(out.map(p => p.n))} ${out.length === 1 ? 'catches' : 'catch'} up with your truck on foot.` : ''}</p>`;
  }
  C.todo.shift(); store(C); mode = 'over'; show(null); panel(`<h1>${held ? 'The yard holds' : 'The yard falls'}</h1>${t}${map(C.step)}`, 'Go on', step, true); if (held) sfx.clear();
}

// Choosing the way ahead. Scouts report the danger; with field glasses they report the boards too
const scoutCost = () => Math.max(1, RULES.scout - RULES.scoutLess * countSkills(crewNow()).scout);
function facts(c, i) {
  const o = C.map[c][i], pips = d => `<i class="d${d}">${'<u></u>'.repeat(d + 1)}</i>${DANGER[d]}`, board = t => C.plain ? '' : `<small>${C.glass ? 'Board: ' + (t ? TWISTS[t].name.toLowerCase() : 'plain pairs') : 'Board: unknown'}</small>`, one = single(c);
  if (!o.seen) return `<div>Road: not scouted</div>${one ? '' : '<div>Yard: not scouted</div>'}`;
  const a = stash.road(o.rd), n = a.scrap + (one ? 0 : stash.place(o.pd).scrap); return `<div>Road: ${pips(o.rd)}${board(o.twist)}</div>${one ? '' : `<div>Yard: ${pips(o.pd)}${board(o.board)}</div>`}<div>${n || a.ammo ? `Stashes: ${[n && n + ' scrap', a.ammo && a.ammo + ' ammo'].filter(Boolean).join(' and ')}` : 'No stashes to find'}</div>`;
}
function route() {
  mode = 'over'; show(null); const c = C.step + 1 >> 1, rows = reach(c), from = spotAt(c - 1, C.path[c - 1]), one = single(c); C.path.length = c; let pick = rows[rows.length >> 1];
  if (C.topped !== C.step) { // once per yard, so scouting cannot be refilled for free
    C.topped = C.step; delete C.siphon; delete C.heavy; const heavy = C.ammo - RULES.carry;
    if (C.fuel < RULES.fuelFloor) { C.fuel = RULES.fuelFloor; C.siphon = 1; }
    if (heavy > 0) { C.ammo = RULES.carry; C.heavy = heavy; }
  }
  store(C); campAt = copy(C); const cost = scoutCost();
  panel(`<h1>${one ? `The road to ${spotAt(c).the}` : 'Where next?'}</h1><div id="mapspot"></div><div id="opts" style="--n:${rows.length}">${rows.map(r => { const o = C.map[c][r], w = ROADS_UP[o.way], s = spotAt(c, r); return `<div class="opt"><button class="take" data-r="${r}"><b>${img(icons[one ? w.icon : s.icon])}${one ? o.road : s.name}</b><em>${one ? '' : `${s.known}. `}${one ? w.known[0].toUpperCase() + w.known.slice(1) : `By the ${o.road}: ${w.known}`}.</em><span class="facts"></span></button><button class="scout" data-r="${r}"></button></div>`; }).join('')}</div><div id="glass"><span></span><button></button></div><div id="loads"></div>`, '', () => { C.path[c] = pick; C.todo = ['camp']; step(); }, true);
  const paint = () => {
    $('mapspot').innerHTML = map(C.step - 1, pick); $('go').textContent = one ? `Take the ${C.map[c][pick].road}` : `Head for ${spotAt(c, pick).the}`;
    $('opts').querySelectorAll('.take').forEach(b => { const r = +b.dataset.r; b.setAttribute('aria-pressed', r === pick); b.querySelector('.facts').innerHTML = facts(c, r); });
    $('opts').querySelectorAll('.scout').forEach(b => { const seen = C.map[c][+b.dataset.r].seen; b.textContent = seen ? 'Scouted' : `Scout: ${cost} fuel`; b.disabled = seen || C.fuel - cost < RULES.scoutFloor; });
    const [t, b] = $('glass').children; $('glass').hidden = C.plain; t.textContent = C.glass ? 'Your scouts carry field glasses, so they report special boards.' : 'Field glasses let every scout report special boards too.'; b.hidden = C.glass; b.textContent = `Buy: ${RULES.glass} scrap`; b.disabled = C.scrap < RULES.glass;
    $('loads').innerHTML = loadRow(C.siphon ? '<span>Your crew siphoned enough fuel to set off.</span>' : C.heavy ? `<span>The truck carries ${RULES.carry} ammo, so ${C.heavy} stays here.</span>` : '');
  };
  $('opts').querySelectorAll('.take').forEach(b => b.onclick = () => { pick = +b.dataset.r; sfx.flip(); paint(); });
  $('opts').querySelectorAll('.scout').forEach(b => b.onclick = () => { C.fuel -= cost; C.map[c][+b.dataset.r].seen = 1; pick = +b.dataset.r; sfx.get(); store(C); campAt = copy(C); paint(); });
  $('glass').querySelector('button').onclick = () => { C.scrap -= RULES.glass; C.glass = true; sfx.place(); store(C); campAt = copy(C); paint(); };
  paint();
}
// Loading the truck: who rides, which cards you pack, and how much scrap goes into the bodywork
function camp() {
  mode = 'over'; show(null); const c = C.step + 1 >> 1, y = c - 1, to = spotAt(c, C.path[c]), way = stage(C.step), o = C.map[c][C.path[c]], told = o.seen && C.glass, from = spotAt(y, C.path[y]);
  store(C); const all = crewNow(), ride = new Set(all.slice(0, RULES.seats).map(p => p.n)), own = Object.keys(C.cards), max = slots(); C.pack = C.pack.filter(id => C.cards[id]).slice(0, max);
  panel(`<h1>Load the truck</h1><p>${way.name} to ${to.the}. ${o.seen ? `The road is ${DANGER[o.rd].toLowerCase()}${single(c) ? '' : ` and the yard is ${DANGER[o.pd].toLowerCase()}`}.` : 'You have not scouted it.'}</p>${told ? twistNote(way.twist) : ''}<h2>Who rides? The truck seats ${RULES.seats}. The others hold ${from.the}.</h2><div id="folk">${all.map(p => `<button data-n="${p.n}">${img(folk[p.o][0])}<span>${p.n}<small>${SKILLS[p.k].name}</small></span></button>`).join('')}</div><p id="count"></p>
  ${own.length ? `<h2 id="packh"></h2><div id="deck">${own.map(id => `<button data-id="${id}"><img alt="" src="${cardFace(id, 'power')}"><span>${cardName(id)}<small>${cardFacts(id, C.cards[id])}. Replaces ${SPECIAL[id].for === "ammo" ? "an" : "a"} ${SPECIAL[id].for} card</small></span></button>`).join('')}</div>` : ''}
  <h2>The truck</h2><div id="truck"><div id="sides"></div><button id="patch"></button></div><div id="loads"></div>`, `Drive to ${to.the}`, () => {
    for (const p of all) if (!ride.has(p.n)) p.at = y; C.todo = null; launch(told);
  }, true);
  alt('Back to the map', () => { again(campAt); C.todo = ['route']; route(); });
  const paint = () => {
    for (const b of $('folk').children) b.setAttribute('aria-pressed', ride.has(b.dataset.n));
    const on = countSkills(all.filter(p => ride.has(p.n))), stay = all.filter(p => !ride.has(p.n)), s = { scrap: 0, ammo: 0, fuel: 0 }; for (const p of stay) for (const k in SKILLS[p.k].send) s[k] += SKILLS[p.k].send[k] * (from.double ? 2 : 1);
    $('count').innerHTML = `<b>Riding:</b> ${SKILL_KEYS.filter(k => on[k]).map(k => SKILLS[k].ride + (on[k] > 1 ? ` (x${on[k]})` : '')).join('; ') || 'nobody'}.<br><b>Staying:</b> ${stay.length ? `${stay.length} will send ${sum(s)} to every later yard. Strength ${stay.reduce((a, p) => a + SKILLS[p.k].guard, 0)} if attacked` : 'nobody, so no supplies will follow you from here'}.`;
    if (own.length) { $('packh').textContent = `Which special cards? You have packed ${C.pack.length} of ${max}.`; for (const b of $('deck').children) b.setAttribute('aria-pressed', C.pack.includes(b.dataset.id)); }
    $('sides').innerHTML = sides(); $('loads').innerHTML = loadRow();
    const whole = Math.min(...C.side) >= 100; $('patch').textContent = whole ? 'Truck is whole' : `Patch worst side: ${RULES.patch.cost} scrap`; $('patch').disabled = whole || C.scrap < RULES.patch.cost;
  };
  for (const b of $('folk').children) b.onclick = () => { const n = b.dataset.n; if (ride.has(n)) ride.delete(n); else if (ride.size < RULES.seats) ride.add(n); else { sfx.no(); $('count').textContent = `All ${RULES.seats} seats are taken. Leave someone here first.`; return; } sfx.flip(); paint(); };
  for (const b of $('deck')?.children || []) b.onclick = () => { const id = b.dataset.id; if (C.pack.includes(id)) C.pack = C.pack.filter(x => x !== id); else if (C.pack.length < max) C.pack.push(id); else { sfx.no(); $('packh').textContent = `You can pack ${max}. Take one out first.`; return; } sfx.flip(); paint(); };
  $('patch').onclick = () => { const s = C.side.indexOf(Math.min(...C.side)); C.scrap -= RULES.patch.cost; C.side[s] = Math.min(100, C.side[s] + RULES.patch.hp); sfx.fix(); paint(); };
  paint();
}
// Pulling in to a yard: who made it, and what the footholds sent
function ready(news) {
  mode = 'over'; show(null); C.todo = ['ready']; C.news = news; store(C); const s = stage(C.step), got = supplies(), some = sum(got);
  const sent = !C.step ? '' : some ? `The ${plural(new Set(behind().map(p => p.at)).size, 'yard')} you hold sent ${some}.` : 'Nobody is holding the yards behind you, so no supplies came.';
  panel(`<h1>${s.name}</h1>${map(C.step)}${[...news, sent, s.last ? `This is the end of the road. The spare fuel becomes ${Math.floor((C.fuel + got.fuel) / RULES.bottles)} fire bottles for ammo, and the truck breaks up into ${scrapped()} scrap.` : C.step ? `The fence here is ${s.fence ? 'solid' : 'bare. Build on it before they arrive'}.${s.free ? ' One turret is ready to place.' : ''}` : 'Three people are here when you wake up. They say you have been talking in your sleep, always in pairs. Then the fence starts to rattle.'].filter(Boolean).map(t => `<p>${t}</p>`).join('')}${twistNote(s.twist)}${loadRow(crewSpan())}`, `Defend ${s.the}`, () => {
    C.scrap += got.scrap; C.ammo += got.ammo; C.fuel = Math.min(100, C.fuel + got.fuel);
    if (s.last) { C.ammo += Math.floor(C.fuel / RULES.bottles); C.scrap += scrapped(); C.fuel = 0; }
    C.todo = null; launch(true);
  }, true);
}
const scrapped = () => Math.round(C.side.reduce((a, b) => a + b) / 4 * RULES.breakUp);

// ---------- Playing a stage ----------
// A special board you were not warned about gets explained as you reach it
function launch(told) {
  stageAt = copy(C); const s = stage(C.step), note = twistNote(s.twist);
  told || !note ? play() : panel(`<h1>${s.name}</h1><p>Nobody warned you about this one.</p>${note}`, 'Keep going', play);
}
const easing = () => Math.min(RULES.ease[1], RULES.ease[0] * C.tries[C.step]);
function load() {
  const own = { scrap: C.scrap, ammo: C.ammo, fuel: C.fuel, side: C.side, perk: C.perk, met: C.met, ease: easing(), pack: Object.fromEntries(C.pack.map(id => [id, C.cards[id]])) };
  if (C.raid?.on) { const c = C.raid.col, s = spotAt(c, C.path[c]), q = RAMP[C.step >> 1], crew = [...holders(c), ...crewNow()]; return { ...own, ...s, raid: 1, col: c, cyc: Math.min(3, q.cyc), gap: q.gap * .9, bossHp: 1, timer: q.timer, room: 0, threat: 1, twist: null, last: 0, fence: 2, free: 1 + (C.fort[c] || 0), crew: crew.map(({ n, o, k }) => ({ n, o, k })), skill: countSkills(crew), label: 'Defence' }; }
  const s = stage(C.step), crew = crewNow(); return { ...own, ...s, photo: s.drive === undefined && C.step && C.mem < MEMORIES.length, crew: crew.map(({ n, o, k }) => ({ n, o, k })), skill: countSkills(crew) };
}
function play() { const s = load(), k = s.drive === undefined ? Yard : Drive; resume(); show(k); k.start(s, won, lost); }
function tally(r) { C.time += r.t; C.sum.pairs += r.stat.pairs; C.sum.tries += r.stat.tries; C.sum.best = Math.max(C.sum.best, r.stat.best); }
const later = (fn, ms) => { const at = C; setTimeout(() => { if (C === at && mode === 'over') fn(); }, window.SIM ? 0 : ms); };
function won(r) {
  tally(r); C.scrap = r.scrap; C.ammo = r.ammo; C.fuel = r.fuel; if (r.met) C.met = r.met;
  if (C.raid?.on) return later(() => settleRaid(true, true), 300);
  const s = stage(C.step), yard = s.drive === undefined; C.perk = {}; if (r.side) C.side = r.side;
  const found = r.crew.filter(p => !C.folk.some(q => q.n === p.n)); for (const p of found) C.folk.push({ n: p.n, o: p.o, k: p.k, at: 'crew' });
  const gone = r.gone || []; for (const n of gone) { let p = C.folk.find(q => q.n === n); if (!p) C.folk.push(p = { n, o: 0, k: 'scout' }); p.at = 'lost'; p.where = s.name; }
  if (s.last) return later(ending, 1500);
  // What the danger was worth, and what this place is good for
  const got = yard ? C.step && !single(s.col) ? stash.place(s.threat) : {} : stash.road(s.danger), z = s.prize || {}, extra = [], add = (k, n) => { if (!n) return; C[k] = k === 'fuel' ? Math.min(100, C.fuel + n) : C[k] + n; extra.push(`${n} ${k}`); };
  add('scrap', (got.scrap || 0) + (z.scrap || 0)); add('ammo', got.ammo); add('fuel', z.fuel);
  for (let i = 0; i < (z.join || 0); i++) { const p = newPerson(); C.folk.push({ ...p, at: 'crew' }); extra.push(withSkill(p)); }
  C.step++;
  if (yard) { const n = 1 + (z.picks || 0); C.won = { found: extra, picks: n, offer: offers(2 + n), memory: r.photo ? remember() : '', missed: C.step > 1 && !r.photo && C.mem < MEMORIES.length }; C.todo = ['spoils', ...(RULES.attack.after.includes(s.col) ? ['attack'] : ['meet']), 'route']; return later(step, 300); }
  C.news = [`You came through ${r.by[0]} and ${r.by[1]} in ${mmss(r.t)}.` + (found.length ? ` ${list(found.map(withSkill))} joined you on the road.` : ''), gone.length ? `You lost ${list(gone)}.` : 'Everyone aboard made it.', ...(extra.length ? [`A stash at the end of the road held ${list(extra)}.`] : [])];
  C.todo = ['meet', 'ready']; later(step, 800);
}
function again(from) { const t = C.tries; C = copy(from); C.tries = t; }
function lost(r) {
  const raid = C.raid?.on, s = raid ? spotAt(C.raid.col, C.path[C.raid.col]) : stage(C.step); C.tries[C.step]++;
  later(() => {
    const how = r.side ? `The ${r.side} fence came down after ${mmss(r.t)}, during ${r.phase === 'Boss' ? 'the boss fight' : 'the ' + r.phase}.` : `${r.why} gave out ${r.far}% of the way along ${s.name}.`;
    panel(`<h1>${r.side ? 'Breach' : 'Wrecked'}</h1><p>${how}</p><p>You matched ${plural(r.stat.pairs, 'pair')} with ${r.stat.tries ? Math.round(r.stat.pairs / r.stat.tries * 100) : 0}% accuracy. You can go again with the same supplies and people, and ${easing() > RULES.ease[0] * (C.tries[C.step] - 1) ? 'the horde will be a little thinner' : 'the horde will stay as thin as it was'}.</p>`, 'Try this again', () => { again(stageAt); if (raid) C.raid.on = 1; play(); });
    if (raid) alt('Let the yard fall', () => { again(stageAt); settleRaid(false); });
    if (!r.side && campAt) alt('Go back to the map', () => { again(campAt); C.todo = ['route']; route(); });
    alt('Main menu', title);
  }, 900);
}
function ending() {
  store(null); show(null); const here = crewNow().map(p => p.n), held = behind(), gone = C.folk.filter(p => p.at === 'lost'), t = C.tries.reduce((a, b) => a + b);
  const tale = C.mem >= 6 ? 'The room under the mast is just as you remember it. A tape is turning, and the voice on it is yours. Next to the microphone is a note in the doctor’s handwriting, dated a week after you left: “I got in. You were right to lock it. Gone to the coast to find the others. If you remember me, come.”' : 'There is a room under the mast, and nobody in it. A tape is turning. You have the feeling that you know the voice, and that you should know why there is a second cup by the microphone. A note beside it begins with a name. It might be yours.';
  sfx.clear(); panel(`<h1>Radio hill</h1><p>${tale}</p><p>${plural(here.length, 'survivor')} reached the hill with you, and ${held.length} more ${held.length === 1 ? 'holds' : 'hold'} ${plural(new Set(held.map(p => p.at)).size, 'yard')} along the valley.${gone.length ? ` You lost ${list(gone.map(p => p.n))}.` : ' You lost nobody.'}</p><div class="mem"><b>You recovered ${C.mem} of ${MEMORIES.length} memories</b></div>${map(LAST * 2)}<div class="fates">${C.folk.map(p => `<span class="${p.at === 'lost' ? 'gone' : p.at === 'crew' ? '' : 'held'}">${p.n}: ${p.at === 'lost' ? 'lost, ' + (p.where || 'on the road') : p.at === 'crew' ? 'Radio hill' : spotAt(p.at, C.path[p.at]).name}</span>`).join('')}</div>
  <dl><dt>Time in winning fights</dt><dd>${mmss(C.time)}</dd><dt>Stages retried</dt><dd>${t}</dd><dt>Footholds lost</dt><dd>${C.fell.length}</dd><dt>Pairs matched</dt><dd>${C.sum.pairs}</dd><dt>Accuracy</dt><dd>${C.sum.tries ? Math.round(C.sum.pairs / C.sum.tries * 100) : 0}%</dd><dt>Longest streak</dt><dd>${C.sum.best}</dd></dl>`, 'Main menu', title, true);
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
  if (d?.G && d.C?.v) { C = d.C; campAt = d.campAt; stageAt = d.stageAt; const k = d.k === 'yard' ? Yard : Drive; show(k); k.restore(d.G, won, lost); mode = 'play'; pause(); }
  else title();
  new ResizeObserver(() => scene?.layout()).observe($('stage')); requestAnimationFrame(frame);
}
const hot = window.claude?.hot; hot?.snapshot?.(() => scene && (mode === 'play' || mode === 'paused') ? { C, G: scene.G, k: scene === Yard ? 'yard' : 'drive', campAt, stageAt } : {});
hot?.ready ? hot.ready(boot) : boot(hot?.data);
