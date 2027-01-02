// The yard: hold the fence while you match, until the boss falls. Shared by the region's yards and the short fights for footholds.
const Yard = (() => {
// ---------- Tuning: every number that sets the feel of the game ----------
const TUNE = {
  boards: [6, 8, 10, 12],          // pairs; the phase picks the size, and each yard moves it up one
  timerBase: 14, timerPerPair: 4,  // seconds before unmatched cards reshuffle
  timerPerPairMin: 2.8,
  triplePay: 2, tripleTimer: 1.6, tripleHit: 6, // triples: payout, card clock and extra boss damage
  spread: 7,                       // seconds between infections, on the infected board
  missShow: 0.75,                  // seconds a wrong pair stays visible
  streakBonus: 0.25, streakMax: 4, // each match in a row adds 25%, up to +100%
  clearBonus: { scrap: 4, ammo: 1 },
  fenceHp: [0, 100, 160, 240], upgradeCost: [0, 15, 30], // by fence level 1 to 3
  repairCost: 5, repairHp: 30, shotCost: 1, shotDmg: 2, // your own shots hit twice as hard as the crew's
  turret: { cost: 25, hp: 70, every: 2.2 },          // costs scrap
  turretStep: 8,                                    // each turret standing makes the next one dearer
  bow: { cost: 10, every: 3.4 },                    // costs scrap, never runs out
  gun: { cost: 8, every: .6, shots: 20 },           // costs ammo, then it is empty
  shield: { cost: 8, hp: 60 },                      // costs scrap, soaks all damage to its section
  freeTurretChance: .45,                            // per board, from the second board on
  survivorSpeed: .4,                                // fence sides per second
  walkSecs: 14,                    // seconds from the edge to the fence at speed 1
  matchHitsBoss: 3,                // boss damage per pair, plus 1 per match in a row (up to 4)
  bossReward: { scrap: 15, ammo: 6, heal: 20 }, fuelMax: 100,
  // reminders to build: seconds with something to build and nothing built before a survivor asks, how much longer after each thing built, the longest, and how long the words stay
  ask: { after: 20, perBuilt: 8, most: 60, shown: 4.5 },
  pulse: { after: 8, again: 10, perBuilt: 4, most: 30 }, // seconds before the whole bar pulses, then between pulses
  blast: { fence: 30, zombies: 3, radius: 38 }
};
// kind, payout for each card face
const ITEMS = {
  gear: ['scrap', 6], pipe: ['scrap', 6], tyre: ['scrap', 6], plank: ['scrap', 5], spring: ['scrap', 5],
  medkit: ['health', 12], bandage: ['health', 8], pills: ['health', 8],
  shells: ['ammo', 3], box: ['ammo', 2], mag: ['ammo', 3], gun: ['ammo', 2],
  can: ['fuel', 3], barrel: ['fuel', 3], pump: ['fuel', 3],
  survivor: ['people', 1], pair: ['people', 2], turret: ['turret', 1]
};
const PLAIN = Object.keys(ITEMS); for (const k in SPECIAL) ITEMS[k] = ['power', 1]; ITEMS.photo = ['photo', 1];
// Resource mix as boards grow: a board of n pairs uses the first n
const MIX = ['scrap', 'ammo', 'people', 'scrap', 'health', 'fuel', 'scrap', 'people', 'ammo', 'fuel', 'health', 'ammo'];

// One cycle. gap = seconds between zombies, board = index into TUNE.boards, beat = seconds between drum hits
const PHASES = [
  { name: 'Set up', secs: 14, gap: 0, board: 0, beat: 0, tint: 0, calm: 1 },
  { name: 'Trickle', secs: 30, gap: 5, board: 0, beat: 1.3, tint: 0 },
  { name: 'Attack', secs: 35, gap: 2.5, board: 1, beat: .8, tint: .1 },
  { name: 'Horde', secs: 35, gap: 1.8, board: 2, beat: .5, tint: .22 },
  { name: 'Boss', gap: 3.4, board: 2, beat: .4, tint: .34 },
  { name: 'Secured', secs: 25, gap: 0, board: 0, beat: 0, tint: 0, calm: 1 }
];
// from = [cycle, phase] when the type first shows up; stop = distance it attacks from (0 is the fence)
const KINDS = {
  walker: { hp: 1, speed: 1, bite: 3, every: 1.2, weight: 10, from: [1, 1] },
  runner: { hp: 1, speed: 2.3, bite: 2, every: .8, weight: 4, from: [1, 3], name: 'Runners', tip: 'Fast, but weak' },
  spitter: { hp: 2, speed: .9, bite: 5, every: 2.6, stop: .4, weight: 3, from: [2, 2], name: 'Spitters', tip: 'They hit the fence from a distance' },
  bloater: { hp: 1, speed: .8, bite: 0, every: .4, weight: 3, from: [2, 3], name: 'Bloaters', tip: 'Shoot them in a crowd, away from the fence' },
  tank: { hp: 10, speed: .55, bite: 11, every: 1.6, weight: 1.6, from: [3, 2], name: 'Tanks', tip: 'Your own shots hit them hardest' },
  brute: { boss: 1, speed: .55, bite: 12, every: 1.6, name: 'The Brute' },
  spewer: { boss: 1, speed: .6, bite: 11, every: 2, stop: .42, name: 'The Spewer' },
  carrier: { boss: 1, speed: .5, bite: 10, every: 1.8, brood: 2.6, name: 'The Carrier' },
  hollow: { boss: 1, speed: .5, bite: 10, every: 1.8, eat: 6, brood: 5, name: 'The Hollow' } // it swaps your cards
};
// How a yard's danger, 0 to 2, changes the crowd and the boss
const THREAT = { gap: [1.25, 1, .8], boss: [.85, 1, 1.2] };
// The yards you can defend: the first, one of three in the middle, and the last. gap scales the time between zombies, timer cuts seconds per pair from the card clock, fence = starting level, room = when people cards stop
const YARDS = [
  { name: 'Scrap yard', boss: 'brute', bossHp: 20, gap: .9, room: 9, timer: 0, fence: 1, look: ['#8b7b4e', '#80704a', '#978757', '#6d6a3a', '#a79c5e', '#73633f'], floor: ['#4b3b4e', '#544358', '#433446'], prop: 'wreck' },
  { name: 'Filling station', boss: 'spewer', bossHp: 55, gap: .35, room: 12, timer: .3, fence: 1, look: ['#a0734f', '#936747', '#ae805a', '#7d5a35', '#c79a63', '#7f5a41'], floor: ['#4a4552', '#545060', '#403b48'], prop: 'pumps' },
  { name: 'Radio hill', boss: 'carrier', bossHp: 60, gap: .25, room: 14, timer: .6, fence: 1, last: 1, look: ['#4a5a52', '#42514a', '#53655b', '#33433c', '#6f8a76', '#3a4740'], floor: ['#3d3547', '#463d51', '#342d3e'], prop: 'mast' },
  { name: 'Hospital', boss: 'spewer', bossHp: 55, gap: .35, room: 15, timer: .3, fence: 1, look: ['#77856f', '#6c7a65', '#84927b', '#4f6350', '#a4b38c', '#5f6b5a'], floor: ['#4d4a5c', '#58556a', '#423f50'], prop: 'ambulance' },
  { name: 'Army depot', boss: 'brute', bossHp: 60, gap: .35, room: 12, timer: .3, fence: 1, look: ['#80794f', '#757046', '#8d865b', '#5a5a32', '#a9a060', '#676239'], floor: ['#454a4a', '#505656', '#3b4040'], prop: 'crates' },
  { name: 'School', look: ['#8a8a58', '#7f7f50', '#979764', '#5d6a38', '#b3b070', '#6d6d48'], floor: ['#5a4a52', '#66555e', '#4c3e46'], prop: 'bus' },
  { name: 'Farmstead', look: ['#a08a48', '#947f40', '#b09a56', '#7a7030', '#d9bd62', '#80703c'], floor: ['#5a4636', '#665040', '#4b3a2c'], prop: 'silo' },
  { name: 'Rail yard', look: ['#80766c', '#756b62', '#8d8378', '#5f6048', '#a29a80', '#5f5650'], floor: ['#46404c', '#514a58', '#3a3540'], prop: 'boxcar' },
  { name: 'Police station', look: ['#6f7a80', '#657076', '#7c878d', '#4c5c4c', '#95a58c', '#565f64'], floor: ['#3f4658', '#4a5266', '#353b4b'], prop: 'cruiser' },
  { name: 'The bridge', look: ['#4f7890', '#476e86', '#5b869e', '#3d6078', '#8fb8c8', '#3a5c72'], floor: ['#55505c', '#625c6a', '#48434e'], prop: 'boxcar' }
];
YARDS.push( // the ground on the newer roads
  { name: 'Beach', look: ['#d0b67c', '#c2a76d', '#dcc48c', '#8f9a5a', '#e9d8a8', '#a98f5c'], floor: ['#6a5a52', '#75645c', '#5c4d46'], prop: 'wreck' },
  { name: 'Snow', look: ['#cfdbe4', '#bccbd7', '#e3ebf0', '#7d93a0', '#f7fafb', '#9fb2bf'], floor: ['#4d5568', '#5a6378', '#424959'], prop: 'crates' },
  { name: 'Street', look: ['#676070', '#5d5666', '#736c7d', '#4b4654', '#878090', '#4f4959'], floor: ['#43394a', '#4d4255', '#393040'], prop: 'cruiser' });
const YD = () => YARDS[G.place];
const faces = {}; for (const k in ITEMS) faces[k] = cardFace(k, ITEMS[k][0]);
const ART = CAST;
// Width that counts as a hit when you tap. The drawings are a little wider than this, so new art doesn't change the difficulty
const HIT = { walker: 18, runner: 18, spitter: 20, bloater: 24, tank: 26, brute: 34, spewer: 32, carrier: 36, hollow: 36 };
for (const k in KINDS) { KINDS[k].h = ART[k][0][0][0].height; KINDS[k].w = ART[k][0][0][0].width; }
// ---------- Game state: plain data only ----------
let G, done, failed;
const fresh = c => ({
  twist: c.twist, sickIn: 0, nudge: c.nudge ? 1 : 0, test: c.test ? 1 : 0, idle: 0, ask: null, wait: 0, pulsed: 0,
  v: 1, t: 0, name: c.name, prop: c.prop, setup: c.setup || 0, place: c.yard, threat: c.threat ?? 1, cyc: c.cyc, gap: c.gap, bossHp: c.bossHp, boss: c.boss, timer: c.timer, room: c.room, last: c.last, raid: c.raid, ease: c.ease || 0, label: c.label, pack: c.pack, skill: c.skill, photo: c.photo ? 1 : 0, chill: 0, fogAt: 0, fogIn: 4, ph: 0, pt: 0, met: [...c.met], beat: 0, scrap: c.scrap, ammo: c.ammo, fuel: c.fuel, free: (c.raid ? 0 : c.perk.turrets || 0) + (c.free || 0), z: [],
  // Eight fence sections, two per side, clockwise from the top: health, level, turret, wall gear
  fence: Array(8).fill(TUNE.fenceHp[c.fence || 1]), lv: Array(8).fill(c.fence || 1), emp: Array(8).fill(null), gear: Array(8).fill(null),
  folk: c.crew.map((p, i) => ({ ...p, u: 3.95 - i * .06, post: null })), spawnIn: 1.5,
  board: -1, cards: [], up: [], hold: 0, left: 0, limit: 1, streak: 0,
  stat: { pairs: 0, tries: 0, boards: 0, kills: 0, resets: 0, best: 0, built: 0, crew: 0, bosses: 0 }
});
const maxHp = s => TUNE.fenceHp[G.lv[s]];
const need = () => G.twist === 'triples' ? 3 : 2; // cards in a match
function deal() {
  G.board++;
  const pairs = TUNE.boards[Math.min(PHASES[G.ph].board + G.cyc - 1, TUNE.boards.length - 1)], three = need() > 2;
  const n = three ? Math.round(pairs / 3) * 2 : pairs; // about as many cards either way, and always an even number of triples to fill the grid
  const pool = {}; for (const k of shuffle(PLAIN)) (pool[ITEMS[k][0]] ||= []).push(k);
  const ks = MIX.slice(0, n).map((kind, i) => kind === 'people' && G.folk.length >= G.room ? (i < 6 ? 'scrap' : 'health') : kind).map(kind => pool[kind].pop());
  if (G.last) ks.forEach((k, i) => { if (ITEMS[k][0] === 'fuel') ks[i] = (i === 5 ? pool.ammo : pool.scrap).pop() || pool.fuel.pop(); }); // nowhere left to drive
  if (G.board > 0 && Math.random() < TUNE.freeTurretChance) ks[n - 1] = 'turret';
  slipIn(ks, Object.keys(G.pack), k => ITEMS[k][0]);
  if (G.photo === 1 && G.board > 0) ks[ks.findLastIndex(k => !SPECIAL[k])] = 'photo';
  G.cards = shuffle(ks.flatMap(k => Array(need()).fill(k))).map(k => ({ k, up: false, gone: false }));
  G.up = []; G.hold = 0; G.limit = G.left = TUNE.timerBase + Math.max(TUNE.timerPerPairMin, TUNE.timerPerPair - G.timer) * n * (three ? TUNE.tripleTimer : 1);
  if (G.twist === 'infect') { G.cards[Math.random() * G.cards.length | 0].sick = true; G.sickIn = TUNE.spread; }
  if (G.skill.spotter) peek(G.cards, G.skill.spotter, 1.6);
  buildCards(); if (G.twist === 'fog') { fogUp(G.cards, G.cols, G.fogAt); paintCards(); }
}
// Clear every infected card and the board stays clean
function spread() { const j = creep(G.cards, G.cols); if (j < 0) return; paintCards(); if (!calm) els[j]?.animate([{ transform: 'scale(1.18)' }, { transform: 'none' }], 260); }
function flip(i) {
  if (mode !== 'play' || guideBars('flip', i)) return;
  if (G.hold > 0) hideMiss();
  const c = G.cards[i]; if (!c || c.up || c.gone) return; if (c.fog) { sfx.no(); return say('The fog is on that one'); }
  c.up = true; G.up.push(i); sfx.flip();
  if (G.up.length > 1) {
    const same = G.cards[G.up[0]].k === c.k; if (!same || G.up.length === need()) G.stat.tries++;
    if (same) { if (G.up.length === need()) matched([...G.up]); }
    else { G.streak = 0; G.hold = TUNE.missShow; sfx.miss(); for (const j of G.up) els[j]?.classList.add('miss'); }
  }
  paintCards();
}
function hideMiss() { for (const j of G.up) { G.cards[j].up = false; els[j]?.classList.remove('miss'); } G.up = []; G.hold = 0; paintCards(); }
function matched(set) {
  const was = G.nudge && !window.SIM && purse(set);
  const b = set.at(-1), sick = set.some(j => G.cards[j].sick), [kind, base] = sick && G.cards[b].k !== 'photo' ? ['none', 0] : ITEMS[G.cards[b].k], who = [];
  G.streak++; G.stat.pairs++; G.stat.best = Math.max(G.stat.best, G.streak);
  let n = Math.round(base * (need() > 2 ? TUNE.triplePay : 1) * (1 + TUNE.streakBonus * Math.min(G.streak - 1, TUNE.streakMax)));
  if (sick && kind !== 'photo') G.stat.sick = (G.stat.sick || 0) + 1; let special = '';
  if (kind === 'power') special = unleash(G.cards[b].k); else if (kind === 'photo') { G.photo = 2; special = 'You remember something'; sfx.clear(); }
  else if (kind === 'health') heal(n = Math.round(n * (1 + .3 * G.skill.medic)));
  else if (kind === 'people') { for (let i = 0; i < base; i++) { const p = newPerson(); who.push(p.n); G.folk.push({ ...p, u: 3.95 - i * .06, post: null }); } G.stat.crew += base; sfx.join(); }
  else if (kind === 'turret') G.free++; else if (kind === 'fuel') G.fuel = Math.min(TUNE.fuelMax, G.fuel + n); else if (kind !== 'none') G[kind] += n;
  const text = special || (kind === 'none' ? 'Infection cleared' : kind === 'scrap' ? `+${n} scrap` : kind === 'ammo' || kind === 'fuel' ? `+${n} ${kind}` : kind === 'people' ? `${who.join(' and ')} joined` : kind === 'turret' ? 'Free turret' : `Whole fence +${n}`);
  for (const j of set) G.cards[j].gone = true;
  floatAt(els[b], text + (G.streak > 1 ? `, ${G.streak} in a row` : '')); sfx.match(Math.min(G.streak, 6)); G.up = [];
  const boss = G.z.find(z => z.boss); if (boss) { const r = els[b]?.getBoundingClientRect(), o = field.getBoundingClientRect(); hit(boss, TUNE.matchHitsBoss + (need() > 2 ? TUNE.tripleHit : 0) + Math.min(G.streak - 1, 4), r && [(r.left - o.left + r.width / 2) / S, (r.top - o.top + r.height / 2) / S]); }
  if (G.cards.every(c => c.gone)) {
    G.stat.boards++; G.scrap += TUNE.clearBonus.scrap; G.ammo += TUNE.clearBonus.ammo;
    say(`Board cleared: +${TUNE.clearBonus.scrap} scrap, +${TUNE.clearBonus.ammo} ammo`); sfx.clear(); deal();
  } else if (G.twist === 'swap' && trade(G.cards, els)) sfx.bump();
  if (was) payOut(was);
}
// What a special card does here
function unleash(id) {
  const n = power(G.pack[id]);
  if (id === 'magnet') G.scrap += n(18); else if (id === 'ammocrate') G.ammo += n(7); else if (id === 'rack') G.fuel = Math.min(TUNE.fuelMax, G.fuel + n(10));
  else if (id === 'fire') { const q = [0, 1, 2, 3].map(s => G.z.filter(z => z.s >> 1 === s).reduce((a, z) => a + (z.boss ? 3 : 1), 0)), s = q.indexOf(Math.max(...q)); sfx.boom(); for (const z of [...G.z]) if (z.s >> 1 === s && G.z.includes(z)) { const [x, y] = mid(z); burst(x, y, ['#ffd34d', '#ff5a36', '#fff3a8'], 10, 1.2); hit(z, n(3) * (z.boss ? 2 : 1)); } }
  else if (id === 'lantern') peek(G.cards, n(2), 1.8);
  else if (id === 'welder') { const f = [0, 1, 2, 3, 4, 5, 6, 7].sort((a, b) => G.fence[a] / maxHp(a) - G.fence[b] / maxHp(b))[0]; mend(f, n(90)); sfx.fix(); }
  else if (id === 'siren') { sfx.horn(); for (const z of G.z) z.d = Math.min(1, z.d + n(30) / 100 * (z.boss ? .5 : 1)); }
  else if (id === 'frost') G.chill = n(4); else if (id === 'clover') G.streak += n(2);
  return SPECIAL[id].name;
}
function reshuffle() {
  G.stat.resets++; G.streak = 0; G.up = []; G.hold = 0;
  const left = G.cards.map((c, i) => c.gone ? -1 : i).filter(i => i >= 0), ks = shuffle(left.map(i => G.cards[i].k));
  left.forEach((i, n) => { G.cards[i].k = ks[n]; G.cards[i].up = false; });
  G.left = G.limit; say('Time ran out. The cards moved.'); sfx.shuffle(); buildCards(true);
}
function mend(s, n) {
  G.fence[s] = Math.min(maxHp(s), G.fence[s] + n); if (G.emp[s]) G.emp[s].hp = Math.min(TUNE.turret.hp, G.emp[s].hp + n); flash[s] = .35;
}
function heal(n) { for (let s = 0; s < 8; s++) mend(s, n); }
function repair(s) {
  if (guideBars('repair')) return;
  if (G.fence[s] >= maxHp(s) && !(G.emp[s]?.hp < TUNE.turret.hp)) return;
  if (G.scrap < TUNE.repairCost) return broke('rScrap', 'Not enough scrap');
  G.scrap -= TUNE.repairCost; mend(s, Math.round(TUNE.repairHp * (1 + .3 * G.skill.mechanic))); sfx.fix();
}

// ---------- Building: pick a tool, then tap a fence section ----------
const TOOLS = [['upgrade', 'Upgrade', 'scrap'], ['turret', 'Turret', 'scrap'], ['bow', 'Bow', 'scrap'], ['gun', 'Gun', 'ammo'], ['shield', 'Shield', 'scrap']];
let tool = null;
const cost = (k, s) => guideStep()?.free && k === 'bow' ? 0 : k === 'upgrade' ? TUNE.upgradeCost[s === undefined ? Math.min(2, ...G.lv) : G.lv[s]] : k === 'turret' ? G.free ? 0 : TUNE.turret.cost + TUNE.turretStep * G.emp.filter(Boolean).length : TUNE[k].cost;
const blocked = (k, s) => k === 'upgrade' ? G.lv[s] > 2 && 'That section is fully upgraded' : k === 'turret' ? G.emp[s] && 'That section has a turret'
  : G.gear[s]?.k === k && !(k !== 'bow' && G.gear[s].left < (TUNE[k].shots || TUNE[k].hp) / 2) && `That section has a ${k}`;
function pick(k) {
  if (mode !== 'play' || guideBars('pick', k)) return;
  if (tool === k) { tool = null; return; }
  const pay = TOOLS.find(t => t[0] === k)[2];
  if (G[pay] < cost(k)) return broke(pay === 'scrap' ? 'rScrap' : 'rAmmo', `Not enough ${pay}`);
  tool = k; dim(k); $('tools').classList.remove('pulse'); if (!guideStep()) say(`Tap a fence section to place: ${k}`);
}
function place(k, s) {
  if (guideBars('place')) return;
  const no = blocked(k, s); if (no) { sfx.no(); return say(no); }
  const pay = TOOLS.find(t => t[0] === k)[2], c = cost(k, s);
  if (G[pay] < c) return broke(pay === 'scrap' ? 'rScrap' : 'rAmmo', `That costs ${c} ${pay}`);
  if (k === 'turret' && G.free) G.free--; else G[pay] -= c;
  if (k === 'upgrade') { const old = maxHp(s); G.lv[s]++; G.fence[s] += maxHp(s) - old; flash[s] = .35; }
  else if (k === 'turret') { G.emp[s] = { hp: TUNE.turret.hp, cd: 0, a: [-1.57, 0, 1.57, 3.14][s >> 1] }; lure(s >> 1); }
  else G.gear[s] = { k, left: TUNE[k].shots || TUNE[k].hp || 1, cd: 0 };
  G.stat.built++; G.stat.first ??= G.t; G.idle = 0; G.ask = null; G.wait = 0; G.pulsed = 0; $('tools').classList.remove('pulse'); tool = null; sfx.place(); staff();
  if (k !== 'upgrade' && !G.folk.some(f => f.post && f.post[0] === s && f.post[1] === (k === 'turret' ? 'emp' : 'gear'))) say('Nobody is free to use it. Match survivors.');
}
// ---------- Reminders to build, when G.nudge is on ----------
const affordable = () => TOOLS.filter(([k, , pay]) => G[pay] >= cost(k) && [0, 1, 2, 3, 4, 5, 6, 7].some(s => !blocked(k, s))).map(t => t[0]);
// One: what a match earns flies from its cards to the buttons it pays for, and they fill up as it lands
const FLY = 700, LIT = 3600; let flying = null;
const purse = set => ({ can: affordable(), scrap: G.scrap, ammo: G.ammo, free: G.free, from: set.map(j => els[j]?.getBoundingClientRect()).filter(Boolean) });
function payOut(was) {
  const go = []; if (G.scrap > was.scrap) for (const [k, , pay] of TOOLS) if (pay === 'scrap') go.push([k, icons.gear]); if (G.ammo > was.ammo) for (let i = 0; i < 3; i++) go.push(['gun', icons.shells]); if (G.free > was.free) go.push(['turret', icons.turret]);
  const land = calm || !go.length || !was.from.length ? 0 : FLY + go.length * 45, at = G; if (land) flying = { scrap: was.scrap, ammo: was.ammo, free: was.free, end: performance.now() + land };
  if (land) go.forEach(([k, pic], i) => {
    const a = was.from[i % was.from.length], b = $('t-' + k).getBoundingClientRect(), e = new Image(), x = a.left + a.width / 2 - 16, y = a.top + a.height / 2 - 16, X = b.left + b.width / 2 - 16, Y1 = b.top + 6; e.src = pic.toDataURL(); e.alt = ''; e.className = 'fly'; document.body.append(e);
    e.animate([{ transform: `translate(${x}px,${y}px) scale(1.5)`, easing: 'ease-out' }, { transform: `translate(${x + (X - x) * .15}px,${y - 34}px) scale(1.5)`, offset: .3, easing: 'ease-in' }, { transform: `translate(${X}px,${Y1}px)` }], { duration: FLY, delay: i * 45, fill: 'both' }).onfinish = () => e.remove();
  });
  if (guideStep()) return; const fresh = affordable().filter(k => !was.can.includes(k)); if (fresh.length) setTimeout(() => { if (G === at && live === Yard && mode === 'play') lightUp(fresh.filter(k => k !== tool && affordable().includes(k))); }, land);
}
// What the buttons show as saved: the new part only counts once it has landed
const purseNow = k => flying && performance.now() < flying.end ? Math.min(G[k], flying[k]) : G[k];
// Then a button bounces and chimes when a match has just earned enough for it
function lightUp(ks) {
  if (!ks.length) return; sfx.ready();
  const hop = [[0, 0], [.07, -26], [.15, 0], [.22, -20], [.3, 0], [.36, -14], [.43, 0], [.48, -8], [.54, 0], [.58, -3], [.62, 0], [1, 0]];
  for (const k of ks) { const el = $('t-' + k); dim(k); el.classList.add('lit'); lights[k] = el.animate(hop.map(([offset, y]) => ({ offset, transform: `translateY(${calm ? 0 : y}px)`, easing: y ? 'ease-in' : 'ease-out' })), { duration: LIT }); lights[k].onfinish = () => dim(k); }
}
const lights = {}, dim = k => { lights[k]?.cancel(); delete lights[k]; $('t-' + k).classList.remove('lit'); };
// Three: the whole bar pulses if nothing gets built while a stretch of fence is bare and somebody is waiting
function pulsing(dt) {
  if (G.ph === 5 || tool || !resting() || ![0, 1, 2, 3, 4, 5, 6, 7].some(s => !G.gear[s] && !G.emp[s]) || !affordable().some(k => ASKS[k])) return;
  if ((G.wait += dt) < Math.min(TUNE.pulse.most, (G.pulsed ? TUNE.pulse.again : TUNE.pulse.after) + TUNE.pulse.perBuilt * G.stat.built)) return;
  G.wait = 0; G.pulsed = 1; G.stat.pulses = (G.stat.pulses || 0) + 1; const el = $('tools'); el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse');
}
$('tools').addEventListener('animationend', e => { if (e.target === $('tools')) $('tools').classList.remove('pulse'); });
// Four: somebody with nothing to do asks for something you can afford
const ASKS = { bow: 'I could use a bow up here!', gun: 'Get me a gun and I can help!', turret: 'Let me work a turret!', shield: 'I could hold a shield!' };
const resting = () => G.folk.filter(f => !f.post).sort((a, b) => upos(a.u)[1] - upos(b.u)[1])[0];
function asking(dt) {
  const f = resting(), ks = f ? affordable().filter(k => ASKS[k]) : [];
  if (G.ask && (G.t > G.ask.end || !ks.includes(G.ask.k) || tool)) G.ask = null;
  if (PHASES[G.ph].calm || !ks.length || G.ask || tool) return;
  if ((G.idle += dt) < Math.min(TUNE.ask.most, TUNE.ask.after + TUNE.ask.perBuilt * G.stat.built)) return;
  const k = G.free && ks.includes('turret') ? 'turret' : ks.filter(k => ks.length < 2 || k !== G.asked)[Math.random() * (ks.length < 2 ? 1 : ks.length - (ks.includes(G.asked) ? 1 : 0)) | 0];
  G.idle = 0; G.asked = k; G.ask = { k, end: G.t + TUNE.ask.shown }; G.stat.asks = (G.stat.asks || 0) + 1; sfx.hey();
}
const bubble = document.createElement('div'); bubble.id = 'ask'; bubble.className = 'yard'; bubble.hidden = true; bubble.setAttribute('role', 'status'); $('stage').append(bubble);
let asked = null;
function drawAsk() {
  const a = mode === 'play' && G.ask, f = a && resting();
  if (asked !== (f ? a : null)) { asked = f ? a : null; bubble.hidden = !asked; for (const [k] of TOOLS) $('t-' + k).classList.toggle('asked', asked?.k === k); if (asked) bubble.innerHTML = `<img alt="" src="${icons[a.k].toDataURL()}"><span>${ASKS[a.k]}</span><i></i>`; }
  if (!asked) return;
  const [x, y] = upos(f.u), w = bubble.offsetWidth, l = Math.max(8, Math.min($('stage').clientWidth - w - 8, x * S - 26));
  bubble.style.left = l + 'px'; bubble.style.top = Math.max(6, (y - 20) * S - bubble.offsetHeight - 12) + 'px'; bubble.lastChild.style.left = Math.max(8, Math.min(w - 20, x * S - l - 6)) + 'px';
}
// Zombies go for a turret on their side of the yard before anything else
function lure(side) {
  const has = [0, 1].filter(h => G.emp[side * 2 + h]);
  if (has.length === 1) for (const z of G.z) if (z.s >> 1 === side) z.s = side * 2 + has[0];
}
// Survivors loop the fence top; u runs 0 to 4 clockwise from the top left corner
const postU = ([s, t]) => { const side = s >> 1, f = ((s & 1) + (t === 'emp' ? .36 : .7)) / 2; return side + (side > 1 ? 1 - f : f); };
const gap = (a, b) => ((b - a + 6) % 4) - 2;
const manned = (s, t) => G.folk.find(f => f.post && f.post[0] === s && f.post[1] === t && f.on);
function staff() {
  for (const f of G.folk) if (f.post && !G[f.post[1]][f.post[0]]) f.post = null, f.on = false;
  for (const t of ['emp', 'gear']) for (let s = 0; s < 8; s++) {
    if (!G[t][s] || G.folk.some(f => f.post && f.post[0] === s && f.post[1] === t)) continue;
    const u = postU([s, t]), near = l => l.sort((a, b) => Math.abs(gap(a.u, u)) - Math.abs(gap(b.u, u)))[0];
    const f = near(G.folk.filter(f => !f.post)) || t === 'emp' && near(G.folk.filter(f => f.post[1] === 'gear'));
    if (f) f.post = [s, t], f.on = false;
  }
}
function crew(dt) {
  staff();
  for (const f of G.folk) if (f.post) { const d = gap(f.u, postU(f.post)), m = dt * TUNE.survivorSpeed; f.on = Math.abs(d) <= m; f.u = f.on ? postU(f.post) : (f.u + Math.sign(d) * m + 4) % 4; }
  for (let s = 0; s < 8; s++) for (const t of ['emp', 'gear']) {
    const w = G[t][s]; if (!w || w.k === 'shield') continue; w.cd -= dt;
    if (w.cd > 0 || !manned(s, t)) continue;
    let best; for (const z of G.z) if (z.s >> 1 === s >> 1 && z.d < .8 && (!best || z.d < best.d)) best = z;
    if (!best) continue;
    const kind = t === 'emp' ? 'turret' : w.k, [x, y] = upos(postU([s, t])), [zx, zy] = mid(best);
    w.cd = TUNE[kind].every / (1 + .15 * G.skill.gunner); w.a = Math.atan2(zy - y, zx - x); hit(best, 1, [x, y - 5]); if (best.hp <= 0) G.stat.crewKills = (G.stat.crewKills || 0) + 1;
    kind === 'bow' ? sfx.arrow() : sfx.burst();
    if (kind === 'gun' && --w.left <= 0) { G.gear[s] = null; floatXY(x * S, y * S, 'Gun empty'); }
  }
}
function hurt(s, n) {
  const g = G.gear[s]; shake[s] = .15; sfx.bang();
  if (g?.k === 'shield' && manned(s, 'gear')) { if ((g.left -= n) <= 0) { G.gear[s] = null; sfx.crash(); say('A shield broke'); } return; }
  if (G.emp[s]) { if ((G.emp[s].hp -= n) <= 0) { G.emp[s] = null; lure(s >> 1); sfx.crash(); say('A turret was destroyed'); } return; }
  if ((G.fence[s] -= n) <= 0) { G.fence[s] = 0; over(s); }
}
function shoot(z) {
  if (guideBars('shoot')) return;
  if (G.ammo < TUNE.shotCost) return broke('rAmmo', 'No ammo. Match ammo cards.');
  G.ammo -= TUNE.shotCost; sfx.shot(); hit(z, TUNE.shotDmg); if (z.hp <= 0) G.stat.kills++;
}
const mid = z => { const [x, y] = zpos(z); return [x, y - (KINDS[z.k].h >> 1)]; };
function hit(z, n, from) {
  const [x, y] = mid(z), side = z.s >> 1;
  fx.push({ line: from ? [...from, x, y] : [side === 1 ? Y.x + Y.w : side === 3 ? Y.x : x, side === 0 ? Y.y : side === 2 ? Y.y + Y.h : y, x, y], t: .08 });
  z.hp -= n; z.f = .09; z.hu = .3; if (z.hp <= 0) die(z); else sfx.thud();
}
function burst(x, y, cols, n, v = 1) { for (let i = 0; i < n; i++) fx.push({ x, y, vx: rnd(-45, 45) * v, vy: rnd(-60, 15) * v, c: cols[i % cols.length], t: rnd(.25, .55) * v }); }
// Which way each side's zombies face: down, left, up, right
const TOWARD = [[0, 1], [-1, 0], [0, -1], [1, 0]], viewOf = z => { const set = ART[z.k], side = z.s >> 1; return set[z.o % set.length][side === 0 ? 0 : side === 2 ? 1 : 2]; };
let fallen = []; // the dead, still falling over
function fall(z) { const [x, y] = zpos(z), side = z.s >> 1, T = z.boss ? 1.3 : z.k === 'tank' ? .8 : .6; fallen.push({ view: viewOf(z), back: side === 1, x, y, dx: -TOWARD[side][0], dy: -TOWARD[side][1], t: T, T, big: z.boss || z.k === 'tank' }); }
function die(z) {
  const i = G.z.indexOf(z); if (i < 0) return; G.z.splice(i, 1); if (z.k !== 'bloater') fall(z); sfx.splat();
  const [x, y] = mid(z), big = z.boss ? 60 : z.k === 'tank' ? 30 : 16;
  burst(x, y, ['#8fc06a', '#5c8a48', '#b3202a', OUTFITS[z.o][0]], big, z.boss ? 2 : 1);
  if (z.k === 'bloater') blast(x, y);
  if (z.boss) {
    const r = TUNE.bossReward; G.stat.bosses++; G.scrap += r.scrap; G.ammo += r.ammo; heal(r.heal); sfx.boom();
    fx.push({ ring: 90, x, y, t: .5, T: .5 }); for (const q of [...G.z]) die(q);
    enter(5); banner(`${KINDS[z.k].name} is down`, G.last ? 'That was the last of them' : 'The yard is yours. Match what you can, then load the truck.'); sfx.clear();
  }
}
function blast(x, y) {
  sfx.boom(); burst(x, y, ['#ffd34d', '#ff5a36', '#fff3a8'], 26, 1.5); fx.push({ ring: TUNE.blast.radius, x, y, t: .3, T: .3 });
  for (const q of [...G.z]) { const [a, b] = mid(q); if (G.z.includes(q) && Math.hypot(a - x, b - y) < TUNE.blast.radius) { q.hp -= TUNE.blast.zombies; q.f = .09; q.hu = .3; if (q.hp <= 0) die(q); } }
}
// ---------- Waves ----------
const open = k => { const [c, p] = KINDS[k].from; return G.cyc > c || G.cyc === c && G.ph >= p; };
function spawn(k, at) {
  const K = KINDS[k], q = Math.random(), side = K.boss ? Math.random() < .5 ? 0 : 2 : Math.random() * 4 | 0;
  const z = { k, s: side * 2 + (q > .5 ? 1 : 0), l: rnd(.12, .88), q, d: 1, o: Math.random() * 3 | 0, b: 0, v: K.speed * rnd(.88, 1.12), hp: K.hp, ...at };
  if (K.boss) { z.boss = 1; z.l = .5; z.hp = Math.round(G.bossHp * (1 - G.ease) * THREAT.boss[G.threat ?? 1]); }
  z.max = z.hp; G.z.push(z); lure(z.s >> 1); return z;
}
function enter(ph) {
  G.ph = ph; G.pt = 0; G.spawnIn = .5; const P = PHASES[ph];
  if (P.name === 'Boss') { const k = G.boss; spawn(k); sfx.roar(); return banner(KINDS[k].name, KINDS[k].eat ? 'It eats what you remember. Every match hits it' : 'Every match hits it'); }
  if (P.calm) { if (!ph) banner(G.raid ? 'They are back' : G.name ? G.name : G.twist ? TWISTS[G.twist].name : G.label, G.raid ? 'Hold the fence until they give up' : { fog: 'You cannot turn over a card in the fog', swap: 'Two cards trade places after every match', infect: 'Clear green cards before they spread', triples: 'Turn over all three to match them' }[G.twist] || 'Get ready. They are coming.'); return; }
  const next = Object.keys(KINDS).find(k => KINDS[k].from && k !== 'walker' && open(k) && !G.met.includes(k));
  if (next) { G.met.push(next); spawn(next); banner(P.name, `New: ${KINDS[next].name}. ${KINDS[next].tip}.`); } else banner(P.name);
}
function waves(dt) {
  const P = PHASES[G.ph]; G.pt += dt;
  if (P.beat && (G.beat -= dt) <= 0) { G.beat = P.beat; G.bn = !G.bn; sfx.drum(G.bn); }
  if (P.calm) { if (G.pt >= P.secs) moveOn(); return; }
  if (P.secs && G.pt >= P.secs) { if (G.raid && G.ph === 3) { for (const q of [...G.z]) die(q); enter(5); banner('The yard holds', 'They are not coming back'); return sfx.clear(); } return enter(G.ph + 1); }
  if ((G.spawnIn -= dt) > 0) return;
  G.spawnIn = P.gap * G.gap / (1 - G.ease) * THREAT.gap[G.threat ?? 1] * rnd(.7, 1.3);
  const ks = Object.keys(KINDS).filter(k => KINDS[k].from && open(k)); let r = Math.random() * ks.reduce((a, k) => a + KINDS[k].weight, 0);
  spawn(ks.find(k => (r -= KINDS[k].weight) <= 0) || 'walker');
}
// Calm phases end early if you say so
function moveOn() { if (mode !== 'play' || guideStep() || !PHASES[G.ph].calm) return; if (!G.ph) return enter(G.raid ? 2 : 1); mode = 'over'; tool = null; done(result()); }
const result = () => ({ scrap: G.scrap, ammo: G.ammo, fuel: G.fuel, crew: G.folk.map(({ n, o, k }) => ({ n, o, k })), t: G.t, stat: G.stat, met: G.met, photo: G.photo === 2 });
function over(s) { mode = 'over'; tool = null; sfx.end(); failed({ side: ['top', 'right', 'bottom', 'left'][s >> 1], phase: PHASES[G.ph].name, t: G.t, stat: G.stat }); }
function update(dt) {
  if (guideStep()) { if (G.hold > 0 && (G.hold -= dt) <= 0) hideMiss(); if (unpeek(G.cards, dt)) paintCards(); crew(dt); for (const z of G.z) if (z.f > 0) z.f -= dt; return guideTick(); }
  G.t += dt; if (!PHASES[G.ph].calm) { G.left -= dt; if (G.twist === 'infect' && (G.sickIn -= dt) <= 0) { G.sickIn = TUNE.spread; spread(); } } // cards rest while it is calm
  if (G.hold > 0 && (G.hold -= dt) <= 0) hideMiss();
  if (unpeek(G.cards, dt)) paintCards(); G.chill = Math.max(0, G.chill - dt);
  if (G.twist === 'fog' && (G.fogIn -= dt) <= 0) { G.fogIn = 4; fogUp(G.cards, G.cols, ++G.fogAt); paintCards(); }
  if (G.left <= 0) reshuffle();
  waves(dt); if (mode !== 'play') return; crew(dt); if (G.nudge) { pulsing(dt); asking(dt); }
  for (const z of [...G.z]) {
    if (!G.z.includes(z)) continue; if (G.chill) { if (z.f > 0) z.f -= dt; continue; }
    const K = KINDS[z.k], off = ((z.s & 1) + z.l) / 2 - z.q, m = dt * .07 * z.v, stop = K.stop || 0; if (z.f > 0) z.f -= dt; z.q += Math.max(-m, Math.min(m, off));
    if (K.eat && (z.eat = (z.eat || 0) + dt) >= K.eat) { z.eat = 0; if (trade(G.cards, els)) sfx.spit(); }
    if (K.brood && (z.br = (z.br || 0) + dt) >= K.brood) { z.br = 0; spawn(Math.random() < .5 ? 'runner' : 'walker', { s: z.s, q: z.q, d: Math.max(.05, z.d) }); }
    if (z.d > stop) { z.d = Math.max(stop, z.d - dt * z.v / TUNE.walkSecs); continue; }
    if (Math.abs(off) > .03) continue; // sidling along the fence to its target
    if ((z.b += dt) < K.every) continue;
    z.b = 0; z.a = z.boss || z.k === 'tank' ? .32 : .22;
    if (z.k === 'bloater') { die(z); hurt(z.s, TUNE.blast.fence); }
    else { if (stop) { const [x, y] = mid(z), [a, b] = upos(postU([z.s, 'emp'])); fx.push({ lob: [x, y, a, b], big: z.boss, t: .3, T: .3 }); sfx.spit(); } hurt(z.s, K.bite); }
    if (mode !== 'play') return;
  }
}

// ---------- Layout ----------
const T = 14;
let S = 3, W = 0, H = 0, Y = { x: 0, y: 0, w: 1, h: 1 }, ground, inner = [100, 100], els = [];
const flash = Array(8).fill(0), shake = Array(8).fill(0); let fx = [];
const fit = (n, w, h) => { let best = [0]; for (let c = 2; c <= n; c++) if (n % c === 0) { const s = Math.min(w / c, h / (n / c)); if (s > best[0]) best = [s, c]; } return best; };
function layout() {
  const w = $('stage').clientWidth, h = $('stage').clientHeight;
  S = Math.min(w, h) < 520 ? 2 : 3; W = Math.ceil(w / S); H = Math.ceil(h / S); field.width = W; field.height = H; field.style.width = W * S + 'px'; field.style.height = H * S + 'px';
  const rim = 2 * T * S + 12, aw = w - 2 * Math.max(20 * S, w * .1) - rim, ah = h - 2 * Math.max(30 * S, h * .12) - rim - 28;
  const max = Math.max(...TUNE.boards) * 2, [cell, cols] = fit(max, aw, ah), c = Math.min(cell, 108);
  inner = [c * cols, c * max / cols];
  const yw = Math.round((inner[0] + rim) / S), yh = Math.round((inner[1] + rim + 28) / S);
  Y = { x: (W - yw) >> 1, y: (H - yh) >> 1, w: yw, h: yh };
  Object.assign($('yard').style, { left: (Y.x + T) * S + 'px', top: (Y.y + T) * S + 6 + 'px', width: (Y.w - 2 * T) * S + 'px', height: (Y.h - 2 * T) * S - 6 + 'px' });
  paintGround(); if (G) buildCards();
}
function paintGround() {
  ground = document.createElement('canvas'); ground.width = W; ground.height = H;
  const g = ground.getContext('2d'), R = seeded(77), r = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, a, b); };
  const [base, dk, hi, grass, tip, track] = YD().look, [fl, flHi, flDk] = YD().floor;
  r(base, 0, 0, W, H);
  for (let i = 0; i < W * H / 260; i++) { const x = R() * W, y = R() * H, n = 5 + R() * 16; r(i % 2 ? dk : hi, x, y, n, 2); r(i % 2 ? dk : hi, x + 2, y + 2, n * .7, 1); }
  for (let i = 0; i < W * H / 420; i++) { const x = R() * W, y = R() * H; r(grass, x, y, 1, 3); r(grass, x + 2, y + 1, 1, 2); r(tip, x + 1, y - 1, 1, 3); }
  for (let i = 0; i < H; i += 5) { r(track, W * .06 + Math.sin(i / 30) * 4, i, 4, 3); r(track, W * .06 + 13 + Math.sin(i / 30) * 4, i, 4, 3); }
  const free = (x, y, a, b) => x + a < Y.x - 4 || x > Y.x + Y.w + 4 || y + b < Y.y - 4 || y > Y.y + Y.h + 4;
  for (let i = 0; i < W * H / 3200; i++) { const s = [rock, shrub, shrub][i % 3], x = R() * W | 0, y = R() * H | 0; if (free(x, y, 14, 14)) g.drawImage(s, x, y); }
  const prop = PROPS[G?.prop] || PROPS[YD().prop]; if (Y.x > prop.width + 8) { g.drawImage(prop, 4, H * .72 - prop.height | 0); g.drawImage(prop, W - prop.width - 4, H * .12 | 0); }
  r(fl, Y.x, Y.y, Y.w, Y.h);
  for (let i = 0; i < Y.w * Y.h / 130; i++) r(i % 2 ? flHi : flDk, Y.x + R() * (Y.w - 8), Y.y + R() * (Y.h - 3), 3 + R() * 6, 1 + R() * 2);
}
// Screen position of a zombie's feet: side, lane and distance only, so resizing is safe
function zpos(z) {
  const side = z.s >> 1, l = z.q, m = (a, b) => a + (b - a) * z.d;
  if (side === 0) return [Y.x + l * Y.w, m(Y.y + 3, 0)];
  if (side === 2) return [Y.x + l * Y.w, m(Y.y + Y.h + 19, H + 23)];
  const y = Y.y + 12 + l * (Y.h - 8);
  return side === 3 ? [m(Y.x - 6, -9), y] : [m(Y.x + Y.w + 6, W + 9), y];
}
function upos(u) {
  const side = u | 0, f = u - side, y = Y.y + T - 2, h = Y.h - T;
  return side === 0 ? [Y.x + f * Y.w, y] : side === 1 ? [Y.x + Y.w - T / 2, y + f * h] : side === 2 ? [Y.x + (1 - f) * Y.w, y + h] : [Y.x + T / 2, y + (1 - f) * h];
}
function segRect(s) {
  const side = s >> 1, h = s & 1, hw = Y.w / 2, hh = (Y.h - 2 * T) / 2;
  return side === 0 ? [Y.x + h * hw, Y.y, hw, T] : side === 2 ? [Y.x + h * hw, Y.y + Y.h - T, hw, T]
    : [side === 3 ? Y.x : Y.x + Y.w - T, Y.y + T + h * hh, T, hh];
}

// ---------- Drawing ----------
function drawFence(s) {
  let [x, y, w, h] = segRect(s); const side = s >> 1, flat = side % 2 === 0, hp = G.fence[s] / maxHp(s), lv = G.lv[s], R = seeded(100 + s * 37);
  if (shake[s] > 0 && !calm) { if (flat) y += Math.random() < .5 ? 1 : -1; else x += Math.random() < .5 ? 1 : -1; }
  x |= 0; y |= 0; w = Math.ceil(w); h = Math.ceil(h);
  const len = flat ? w : h, put = (c, a, b, n, m) => { ctx.fillStyle = c; flat ? ctx.fillRect(x + a, y + b, n, m) : ctx.fillRect(x + b, y + a, m, n); };
  put('#1d1221', 0, 0, len, T);
  for (let a = 1; a < len - 1;) {
    const n = Math.min(len - 1 - a, 10 + (R() * 12 | 0)), [c, hi] = [[['#5f8f8c', '#86b5ab'], ['#b5653a', '#d98a55'], ['#8d8f94', '#b8bab8'], ['#9c4f33', '#bd6c44']], [['#7f8f9c', '#a3b3bd'], ['#75858f', '#97a8b2']], [['#4a5c70', '#6b8096'], ['#435468', '#61778c']]][lv - 1].at(R() * 4 & (lv > 1 ? 1 : 3));
    put(c, a, 1, n - 1, T - 2); for (let i = a; i < a + n - 1; i += 3) put(hi, i, 1, 1, T - 2); put('#1d122155', a, T - 4, n - 1, 3);
    if (lv > 1) { put('#1d1221', a, 6, n - 1, 2); put('#f6ead0', a + 1, 2, 1, 1); put('#f6ead0', a + n - 3, 2, 1, 1); } a += n;
  }
  if (lv > 2) for (let a = 4; a < len - 4; a += 7) { const o = side === 0 || side === 3; put('#1d1221', a - 1, o ? -4 : T, 4, 4); put('#f6ead0', a, o ? -3 : T, 2, 3); }
  if (tool && !blocked(tool, s) && (calm || performance.now() % 600 < 400)) { put('#ffd34d', 0, 0, len, 2); put('#ffd34d', 0, T - 2, len, 2); put('#ffd34d', 0, 0, 2, T); put('#ffd34d', len - 2, 0, 2, T); }
  const holes = Math.ceil((1 - hp) * len / 6);
  for (let i = 0; i < holes; i++) { const a = R() * (len - 8) | 0, b = 1 + (R() * 7 | 0); put('#1d1221', a, b, 3 + (R() * 5 | 0), 2 + (R() * 4 | 0)); }
  if (flash[s] > 0) put('#ffffffaa', 0, 0, len, T);
  if (hp < 1) {
    const low = hp < .35, on = !low || calm || performance.now() % 500 < 300, b = side === 0 || side === 3 ? T + 1 : -4;
    put('#1d1221', 3, b, len - 6, 3); put(on ? low ? '#ff5a36' : '#f6ead0' : '#7a2a24', 3, b, Math.max(1, (len - 6) * hp | 0), 3);
  }
}
function drawCrew() {
  const out = [[0, -4], [4, 0], [0, 3], [-4, 0]], items = [];
  const bar = (x, y, f) => { if (f >= 1) return; ctx.fillStyle = '#1d1221'; ctx.fillRect(x - 8, y, 16, 3); ctx.fillStyle = f < .35 ? '#ff5a36' : '#ffd34d'; ctx.fillRect(x - 7, y + 1, Math.max(1, 14 * f | 0), 1); };
  const alert = (x, y) => { if (!calm && performance.now() % 900 > 600) return; ctx.fillStyle = '#1d1221'; ctx.fillRect(x - 3, y - 9, 6, 10); ctx.fillStyle = '#ffd34d'; ctx.fillRect(x - 1, y - 8, 2, 5); ctx.fillRect(x - 1, y - 2, 2, 2); };
  for (const f of G.folk) { const [x, y] = upos(f.u).map(Math.round), step = f.post && !f.on ? 1 + (G.t * 7 | 0) % 2 : 0, out = f.on ? f.u | 0 : 2, // on guard, they look out over the fence
    im = (out === 0 ? folk[f.o].back : out === 2 ? folk[f.o] : folk[f.o].side)[step], low = f.on && f.post[1] === 'emp' && f.post[0] < 2 ? 9 : 0; items.push([y + low, () => { if (out !== 3) return ctx.drawImage(im, x - 7, y - 19 + low); ctx.save(); ctx.translate(x, 0); ctx.scale(-1, 1); ctx.drawImage(im, -7, y - 19 + low); ctx.restore(); }]); }
  for (let s = 0; s < 8; s++) {
    const o = out[s >> 1], e = G.emp[s], g = G.gear[s];
    if (e) { const [x, y] = upos(postU([s, 'emp'])).map(Math.round), X = x + o[0], Y0 = y + o[1]; items.push([y + 1, () => {
      ctx.save(); ctx.translate(X, Y0 - 6); ctx.rotate(e.a); ctx.fillStyle = '#1d1221'; ctx.fillRect(-5, -4, 9, 8); ctx.fillRect(3, -3, 12, 6); ctx.fillStyle = '#59636b'; ctx.fillRect(-4, -3, 7, 6); ctx.fillRect(3, -2, 11, 4); ctx.fillStyle = '#a9b8c0'; ctx.fillRect(-4, -3, 18, 1);
      if (e.cd > TUNE.turret.every - .09) { ctx.fillStyle = '#fff3a8'; ctx.fillRect(14, -4, 5, 8); } ctx.restore();
      ctx.drawImage(bags, X - 8, Y0 - 5); bar(X, Y0 + 4, e.hp / TUNE.turret.hp); if (!manned(s, 'emp')) alert(X, Y0 - 14); }]); }
    if (g) { const [x, y] = upos(postU([s, 'gear'])).map(Math.round), on = manned(s, 'gear'), X = x + o[0] * (on ? 1.6 : 0) | 0, Y0 = y + (on ? o[1] : 0); items.push([y + 1, () => {
      if (s >> 1 === 3 && g.k !== 'shield') { ctx.save(); ctx.translate(X, 0); ctx.scale(-1, 1); ctx.drawImage(small[g.k], -5, Y0 - 10); ctx.restore(); } else ctx.drawImage(small[g.k], X - 5, Y0 - 10);
      if (g.k !== 'bow') bar(X, Y0 + 1, g.left / (TUNE[g.k].shots || TUNE[g.k].hp)); if (!on) alert(X, Y0 - 12); }]); }
  }
  items.sort((a, b) => a[0] - b[0]).forEach(i => i[1]());
}
let tint = 0, again = 0;
function draw(dt) {
  ctx.drawImage(ground, 0, 0);
  tint += (PHASES[G.ph].tint - tint) * Math.min(1, dt * .8); if (tint > .01) { ctx.fillStyle = `rgba(120,16,40,${tint})`; ctx.fillRect(0, 0, W, H); }
  fallen = fallen.filter(e => (e.t -= dt) > 0); for (const e of fallen) drawFallen(ctx, e, calm);
  const list = G.z.map(z => [z, ...zpos(z)]).sort((a, b) => a[2] - b[2]);
  const zed = ([z, x, y]) => {
    const side = z.s >> 1, K = KINDS[z.k], hw = K.w >> 1, walking = z.d > (K.stop || 0), f = (G.t * (walking ? 3 * Math.max(.7, z.v) : 5) + z.l * 9 | 0) % 2, mv = zombieMove(z, walking ? 9 : K.every - z.b, calm, TOWARD[side]);
    if (!again) { z.a -= dt; z.hu -= dt; }
    x = Math.round(x + (walking && side % 2 === 0 ? Math.sin(G.t * 2 + z.l * 20) * 2 : 0)) + mv.dx; y = Math.round(y);
    ctx.fillStyle = '#1d122155'; ctx.fillRect(x - hw + 3, y - 2, K.w - 6, 3);
    drawZombie(ctx, viewOf(z), f, x - hw, y - K.h + 1 + mv.dy, { move: mv.move, back: side === 1, lit: z.f > 0 && !calm });
    if (z.max > 2 && z.hp < z.max) { ctx.fillStyle = '#1d1221'; ctx.fillRect(x - hw, y + 1, K.w, 4); ctx.fillStyle = '#ff5a36'; ctx.fillRect(x - hw + 1, y + 2, Math.max(1, (K.w - 2) * z.hp / z.max | 0), 2); }
  };
  if (G.chill) { ctx.fillStyle = 'rgba(120,200,235,.22)'; ctx.fillRect(0, 0, W, H); }
  list.filter(q => q[0].s >> 1 !== 2).forEach(zed);
  for (let s = 0; s < 8; s++) { drawFence(s); flash[s] -= dt; shake[s] -= dt; }
  for (const [x, y] of [[Y.x, Y.y], [Y.x + Y.w - T, Y.y], [Y.x, Y.y + Y.h - T], [Y.x + Y.w - T, Y.y + Y.h - T], [Y.x + Y.w / 2 - 3, Y.y], [Y.x + Y.w / 2 - 3, Y.y + Y.h - T]]) { const n = x > Y.x && x < Y.x + Y.w - T ? 6 : T; ctx.fillStyle = '#1d1221'; ctx.fillRect(x | 0, y - 2, n, T + 3); ctx.fillStyle = '#7d5a45'; ctx.fillRect((x | 0) + 1, y - 1, n - 2, T + 1); ctx.fillStyle = '#a57b5a'; ctx.fillRect((x | 0) + 1, y - 1, n - 2, 3); }
  list.filter(q => q[0].s >> 1 === 2).forEach(zed);
  for (const [z, x] of list) if (!(z.s >> 1) && z.a > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x - 40, Y.y - 40, 80, 40 + (T >> 1)); ctx.clip(); again = 1; zed([z, x, zpos(z)[1]]); again = 0; ctx.restore(); } // the top side strikes over the fence, not behind it
  drawCrew();
  fx = fx.filter(p => (p.t -= dt) > 0);
  for (const p of fx) {
    if (p.ring) { ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, p.ring * (1 - p.t / p.T * .8), 0, 7); ctx.stroke(); }
    else if (p.lob) { const [a, b, c, d] = p.lob, f = 1 - p.t / p.T, n = p.big ? 8 : 5, x = a + (c - a) * f, y = b + (d - b) * f - Math.sin(f * 3.14) * 14; ctx.fillStyle = '#1d1221'; ctx.fillRect(x - n / 2 - 1 | 0, y - n / 2 - 1 | 0, n + 2, n + 2); ctx.fillStyle = '#c8f04a'; ctx.fillRect(x - n / 2 | 0, y - n / 2 | 0, n, n); }
    else if (p.line) { ctx.strokeStyle = '#fff3a8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.line[0], p.line[1]); ctx.lineTo(p.line[2], p.line[3]); ctx.stroke(); }
    else { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; ctx.fillStyle = p.c; ctx.fillRect(p.x | 0, p.y | 0, 2, 2); }
  }
}

// ---------- Cards and HUD ----------
function buildCards(moved) {
  const n = G.cards.length; if (!n) return $('ycards').replaceChildren();
  const [cell, cols] = fit(n, inner[0], inner[1]), c = Math.floor(Math.min(cell, 120)); G.cols = cols;
  $('ycards').style.gridTemplateColumns = `repeat(${cols},${c}px)`; $('ycards').style.gridAutoRows = c + 'px'; $('ycards').style.height = inner[1] + 'px';
  els = G.cards.map((card, i) => {
    const b = cardButton(i, flip);
    if (moved && !calm) b.animate([{ transform: `translate(${rnd(-60, 60)}px,${rnd(-60, 60)}px)` }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
    return b;
  });
  $('ycards').replaceChildren(...els); paintCards();
}
function paintCards() {
  G.cards.forEach((c, i) => {
    const b = els[i]; if (!b) return; const show = c.up || c.gone || c.peek > 0; b.classList.toggle('peek', c.peek > 0 && !c.up); b.classList.toggle('fog', !!c.fog && !show);
    if (show) b.querySelector('img+img').src = faces[c.k]; paintSick(b, c);
    b.classList.toggle('up', show); b.classList.toggle('gone', c.gone); b.disabled = c.gone;
    b.setAttribute('aria-label', (show ? c.k : `Card ${i + 1}, face down`) + (c.sick ? ', infected' : ''));
  });
}
function floatAt(el, text) {
  const p = $('stage').getBoundingClientRect(), r = el ? el.getBoundingClientRect() : p; floatXY(r.left - p.left + r.width / 2, r.top - p.top + r.height / 2, text);
}
function hud() {
  put('scrap', G.scrap); put('ammo', G.ammo); put('crew', G.folk.length); $('gauge').firstChild.style.transform = `scaleX(${G.fuel / TUNE.fuelMax})`; $('rFuel').classList.remove('low');
  const calmNow = PHASES[G.ph].calm && mode === 'play' && !guideStep(); $('next').hidden = !calmNow; if (calmNow) put('next', `${G.ph ? G.raid ? 'Head back' : G.last ? 'Finish' : 'Load the truck' : 'Bring them on'} (${Math.ceil(PHASES[G.ph].secs - G.pt)})`);
  for (const [k, , pay] of TOOLS) { const b = $('t-' + k), c = cost(k); const free = k === 'turret' && purseNow('free') > 0, have = purseNow(pay), short = !free && have < (k === 'turret' && G.free ? TUNE.turret.cost : c); b.classList.toggle('poor', short); b.classList.toggle('saving', !!G.nudge && short); if (G.nudge) b.style.setProperty('--fill', short ? Math.round(have / (c || TUNE.turret.cost) * 100) + '%' : '100%'); if (lights[k] && !free && G[pay] < c) dim(k); b.classList.toggle('free', k === 'turret' && G.free > 0); b.setAttribute('aria-pressed', tool === k); put('c-' + k, k === 'turret' && G.free ? `Free x${G.free}` : c ? c + ' ' + pay : 'Free'); } put('clock', mmss(G.t));
  put('cyc', G.raid ? 'Defence' : G.label); const boss = G.z.find(z => z.boss);
  PHASES.forEach((P, i) => { const el = $('w' + i), now = i === G.ph; el.hidden = !!G.raid && (i === 1 || i === 4); el.classList.toggle('now', now); el.firstChild.style.transform = `scaleX(${now ? P.secs ? Math.min(1, G.pt / P.secs) : boss ? boss.hp / boss.max : 0 : i < G.ph ? 1 : 0})`; });
  $('timer').firstChild.style.transform = `scaleX(${Math.max(0, G.left / G.limit)})`; $('timer').classList.toggle('low', G.left < 8); guideDraw(); drawAsk();
}

// Taps outside the cards: the fence itself repairs, anything beyond it shoots
field.addEventListener('pointerdown', e => {
  if (live !== Yard || mode !== 'play' || e.button) return;
  const r = field.getBoundingClientRect(), x = (e.clientX - r.left) / S, y = (e.clientY - r.top) / S;
  for (let s = 0; s < 8; s++) { const [a, b, w, h] = segRect(s), side = s >> 1, i = 5; if (x >= a - (side === 1 ? i : 0) && x < a + w + (side === 3 ? i : 0) && y >= b - (side === 2 ? i : 0) && y < b + h + (side === 0 ? i : 0)) return tool ? place(tool, s) : repair(s); }
  let best, near = 22; for (const z of G.z) { const [zx, zy] = zpos(z), d = Math.hypot(zx - x, zy - (KINDS[z.k].h >> 1) - y) - (HIT[z.k] - 18) / 2; if (d < near) near = d, best = z; }
  if (best) shoot(best);
});

const mast = sprite(34, 70, p => { for (let i = 0; i < 60; i++) { const w = 3 + i * .2; p.r('#b8c4c4', 16 - w / 2 | 0, 8 + i, 2, 1); p.r('#8b98a0', 16 + w / 2 | 0, 8 + i, 2, 1); if (i % 9 === 0) p.r('#d9663f', 16 - w / 2 | 0, 8 + i, w + 2 | 0, 2); } p.r('#ff5a36', 15, 2, 4, 4); p.r('#f6ead0', 16, 5, 2, 4); for (const x of [6, 25]) { p.r('#d8d2c0', x, 14, 3, 8); p.r('#8b8578', x < 16 ? x + 3 : x - 6, 17, 6, 2); } });
const pumps = sprite(44, 42, p => { p.r('#d23a3a', 1, 2, 42, 9); p.r('#f6ead0', 1, 6, 42, 2); p.r('#8b8578', 4, 11, 3, 28); p.r('#8b8578', 37, 11, 3, 28); for (const x of [10, 24]) { p.r('#f7f1e1', x, 20, 10, 19); p.r('#2f8f8b', x, 20, 10, 3); p.r('#1d1221', x + 2, 25, 6, 4); p.r('#ffd34d', x + 3, 26, 3, 1); } p.r('#59636b', 2, 38, 40, 3); });
const ambulance = sprite(42, 26, p => { p.r('#f7f1e1', 1, 3, 28, 17); p.r('#f7f1e1', 29, 9, 11, 11); p.r('#a9cbe6', 32, 10, 6, 5); p.r('#e23b3b', 1, 14, 39, 2); p.r('#e23b3b', 13, 5, 3, 8); p.r('#e23b3b', 10, 8, 9, 2); p.r('#ff5a36', 24, 1, 4, 2); p.disk('#33272f', 9, 20, 4); p.disk('#33272f', 32, 20, 4); p.disk('#8b8578', 9, 20, 1.6); p.disk('#8b8578', 32, 20, 1.6); });
const crates = sprite(42, 32, p => { for (const [x, y] of [[1, 17], [16, 17], [8, 3]]) { p.r('#5f7a45', x, y, 14, 13); p.r('#86a562', x, y, 14, 2); p.r('#465c32', x, y + 6, 14, 1); p.r('#ffd34d', x + 5, y + 4, 4, 5); } p.r('#8b8578', 32, 8, 2, 22); p.r('#5f7a45', 34, 8, 7, 5); });
const bus = sprite(46, 26, p => { p.r('#e3a72c', 1, 3, 40, 17); p.r('#e3a72c', 40, 10, 5, 10); p.r('#ffd34d', 1, 3, 40, 2); for (let i = 0; i < 5; i++) p.r('#a9cbe6', 4 + i * 7, 7, 5, 5); p.r('#1d1221', 1, 15, 42, 1); p.disk('#33272f', 10, 21, 4); p.disk('#33272f', 34, 21, 4); });
const silo = sprite(30, 48, p => { p.r('#a3b3bd', 4, 10, 14, 36); p.r('#c9d5da', 5, 10, 3, 36); p.disk('#8b98a0', 11, 10, 7); for (let y = 16; y < 44; y += 7) p.r('#7f8f9c', 4, y, 14, 1); p.r('#a8452f', 18, 28, 11, 18); p.r('#f6ead0', 21, 36, 5, 10); });
const boxcar = sprite(48, 26, p => { p.r('#9c4f33', 1, 2, 46, 17); p.r('#bd6c44', 1, 2, 46, 2); for (let x = 4; x < 46; x += 5) p.r('#7f3c26', x, 4, 1, 15); p.r('#59636b', 18, 4, 12, 14); p.r('#59636b', 1, 19, 46, 2); for (const x of [8, 15, 34, 41]) p.disk('#33272f', x, 22, 3); });
const cruiser = sprite(42, 22, p => { p.r('#f7f1e1', 2, 9, 38, 7); p.r('#33415c', 2, 12, 38, 4); p.r('#33415c', 11, 3, 18, 7); p.r('#a9cbe6', 13, 4, 6, 5); p.r('#a9cbe6', 21, 4, 6, 5); p.r('#d23a3a', 17, 1, 3, 2); p.r('#5fd0ee', 21, 1, 3, 2); p.disk('#33272f', 10, 17, 4); p.disk('#33272f', 31, 17, 4); });
const PROPS = { wreck, mast, pumps, ambulance, crates, bus, silo, boxcar, cruiser };
$('waves').innerHTML = '<span id="cyc"></span>' + PHASES.map((P, i) => `<span id="w${i}" class="${P.calm ? 'calm' : ''}"><i></i><b>${P.name}</b></span>`).join('');
$('tools').innerHTML = TOOLS.map(([k, n], i) => `<button class="tool" id="t-${k}" aria-pressed="false"><img alt="" src="${icons[k].toDataURL()}"><b>${n} <kbd>${i + 1}</kbd></b><small id="c-${k}"></small></button>`).join('');
TOOLS.forEach(([k]) => $('t-' + k).onclick = () => pick(k));
$('next').onclick = moveOn;
function key(e) { const t = TOOLS[+e.key - 1]; if (t) pick(t[0]); if (e.key === 'Escape' && tool) { tool = null; return true; } }
function start(c, ok, bad) { G = fresh(c); done = ok; failed = bad; tool = null; fx = []; fallen = []; flying = null; for (const k in lights) dim(k); $('tools').classList.remove('pulse'); tint = 0; flash.fill(0); shake.fill(0); layout(); deal(); mode = 'play'; enter(0); G.pt = -G.setup; }
// For guide.js: where things are on the page, a zombie to practise on, and the start of the real fight
const box = (x, y, w, h) => { const r = field.getBoundingClientRect(); return { left: r.left + x * S, top: r.top + y * S, right: r.left + (x + w) * S, bottom: r.top + (y + h) * S }; };
const geom = { fence: () => box(Y.x, Y.y, Y.w, Y.h), walker: s => { G.z = []; spawn('walker', { s, l: .5, q: .5, d: .15 }); }, zombie: z => { const [x, y] = zpos(z), K = KINDS[z.k]; return box(x - K.w / 2, y - K.h, K.w, K.h + 2); } };
function guided() { delete G.guide; for (const c of G.cards) delete c.guide; G.z = []; tool = null; enter(0); G.pt = -G.setup; }
function restore(g, ok, bad) { G = g; done = ok; failed = bad; layout(); }
return { YARDS, PROPS, start, restore, update, draw, hud, layout, key, get G() { return G; }, get tool() { return tool; }, set tool(k) { tool = k; }, geom, guided, bot: { flip, shoot, pick, place, repair, moveOn, blocked, cost, maxHp, TUNE, PHASES, KINDS, ITEMS } };
})();
