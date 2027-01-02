// The drive: match on the truck bed while you steer, with a horde behind. Adapted from the drive prototype.
const Drive = (() => {
// ---------- Tuning: every number that sets the feel of the drive ----------
const TUNE = {
  boards: [5, 6, 7, 8],        // pairs per board, one step per stretch of road
  spread: 9,                   // seconds between infections, on the infected board
  roll: 11,                    // seconds between slides, on the sliding board
  missShow: .7, streakBonus: .25, streakMax: 4,
  speed: 16,                   // metres per second with fuel in the tank
  see: 60, early: 26,          // metres visible ahead, and extra metres of edge warning
  legs: [660, 720, 720, 420],  // metres per stretch
  fuelMax: 100, drain: 2.8, swerveFuel: 1.5, crawl: .4, clearFuel: 8,
  boost: .22, boostSecs: 1.5, boostStreak: .35, // every match kicks the truck forward
  horde: [1.03, 1.06, 1.08, 1.13],              // horde speed per stretch, as a share of truck speed
  press: .14,                  // the horde speeds up when you are far ahead and tires when it is close
  leadStart: 50, leadMax: 80, hordeBite: 7,     // bite = tailgate damage per second once it catches you
  side: 100, shotDmg: 2, crewEvery: 3.2, crewMax: 4,
  hit: { wreck: 26, tank: 36, divider: 26, bloater: 24, walker: 1 }, scrape: 12, bite: 4, biteEvery: 1.1,
  grab: .35,                   // chance that a zombie you pass closely grabs on
  tempt: .25,                  // each survivor past the first brings snatchers this much more often
  thrown: .3,                  // chance that a head-on crash throws a survivor off, scaled by the drive
  safe: { shift: 12, seen: 26, step: 2 }, // metres of clear road wanted to change lane, and how far you drive before a new thing comes into view
  plowHits: 2, plowEvery: 2,   // what a cow catcher can ram, and how many boards apart it is dealt
  forkWarn: 8,                 // seconds of warning before a fork
};
// The ramp. Drive 4 is the reference that every number above describes; the others scale it.
// horde = added to its speed, hurt = crash damage, gap = time between hazards, aim = chance a hazard is put in your lane,
// pairs = lanes blocked two at a time, slow = share of speed kept after a crash, drain = fuel use, cards = steps up the board sizes,
// snatch = seconds between snatchers, save = seconds to free a survivor once one is grabbed
const DRIVES = [
  { name: 'First run', horde: -.13, hurt: .45, gap: 1.6, aim: .3, pairs: 0, slow: .65, drain: .8, cards: 0, save: 8, snatch: 34 },
  { name: 'Back roads', horde: -.08, hurt: .6, gap: 1.35, aim: .38, pairs: .4, slow: .5, drain: .88, cards: 0, save: 7, snatch: 28 },
  { name: 'Open country', horde: -.04, hurt: .8, gap: 1.15, aim: .45, pairs: .7, slow: .4, drain: .94, cards: 0, save: 6, snatch: 23 },
  { name: 'Horde country', horde: 0, hurt: 1, gap: 1, aim: .5, pairs: 1, slow: .3, drain: 1, cards: 0, save: 5, snatch: 19 },
  { name: 'The push', horde: .02, hurt: 1.12, gap: .81, aim: .52, pairs: 1.15, slow: .3, drain: 1.05, cards: 1, save: 4.5, snatch: 16 },
  { name: 'The last push', horde: .04, hurt: 1.22, gap: .69, aim: .55, pairs: 1.3, slow: .3, drain: 1.1, cards: 2, save: 4, snatch: 13 }
];
const spareScrap = 6; // repair cards still pay when the truck is whole
// kind, payout for each card face
const ITEMS = {
  can: ['fuel', 20], barrel: ['fuel', 20], pump: ['fuel', 20],
  shells: ['ammo', 2], box: ['ammo', 2], gun: ['ammo', 2],
  gear: ['fix', 14], tyre: ['fix', 14], spring: ['fix', 14], pipe: ['fix', 14]
};
const MIX = ['fuel', 'ammo', 'fix', 'fuel', 'ammo', 'fuel', 'fix', 'ammo']; // a board of n pairs uses the first n
// road = seconds between things in the lanes, run = seconds between chasers, w = how likely each thing is
const ROADS = {
  open: { name: 'Old road', len: 1, road: 2, run: 6.5, w: { walker: 6, wreck: 3, can: .7, crate: 1, survivor: 1 } },
  highway: { name: 'Highway', risk: 'Wrecks everywhere', gain: 'Spare fuel to grab', len: 1, road: 1.7, run: 9, w: { wreck: 4.8, walker: 2.8, can: 2.4, bloater: 1.2, survivor: .8 } },
  town: { name: 'Town', risk: 'Lots of runners', gain: 'Most survivors', len: 1, road: 1.45, run: 2.8, w: { walker: 6, survivor: 2.2, wreck: 2.6, crate: 1, bloater: 1.8 } },
  tunnel: { name: 'Tunnel', risk: 'Dark, with tanks', gain: 'A quarter shorter', len: .75, road: 1.7, run: 7, dark: 1, w: { tank: 2.6, walker: 4, wreck: 2.4, crate: 1, survivor: .8 } },
  farm: { name: 'Farm track', risk: 'Bumps swap your cards', gain: 'Few zombies', len: 1.15, road: 2, run: 8, bump: 5, w: { walker: 3, crate: 1.2, can: 1, wreck: 2, survivor: 1 } },
  home: { name: 'Home stretch', len: 1, road: 1.35, run: 3, w: { walker: 6, wreck: 2.6, tank: 1.6, bloater: 1.4, survivor: .7 } }
};
const ROUTES = [[['highway', 'town'], ['tunnel', 'farm']], [['farm', 'town'], ['tunnel', 'highway']], [['tunnel', 'town'], ['farm', 'highway']], [['highway', 'farm'], ['town', 'tunnel']]]; // the forks on each campaign drive
const THINGS = {
  walker: { zed: 1, hp: 1 }, bloater: { zed: 1, hp: 1, bad: 1 }, tank: { zed: 1, hp: 6, bad: 1 },
  wreck: { bad: 1 }, divider: { bad: 1 }, can: { get: 1 }, crate: { get: 1 }, survivor: { get: 1 }
};
const PLAIN = Object.keys(ITEMS); for (const k in SPECIAL) ITEMS[k] = ['power', 1];
const faces = {}; for (const k in ITEMS) faces[k] = cardFace(k, ITEMS[k][0]);
const ART = CAST;
const divider = sprite(30, 26, p => { for (let i = 0; i < 3; i++) { p.r('#d8d2c0', 2 + i * 9, 2, 8, 22); p.r('#a39c8c', 2 + i * 9, 20, 8, 4); for (let y = 2; y < 20; y += 8) p.r('#ff5a36', 2 + i * 9, y, 8, 4); } });

// ---------- State: plain data only. Sides are front, tailgate, left, right ----------
let G, done, failed;
const fresh = c => ({
  twist: c.twist, rollIn: TUNE.roll, pack: c.pack, skill: c.skill, saves: c.skill.medic, chill: 0, fogAt: 0, fogIn: 4, label: c.label, ease: c.ease || 0,
  v: 1, t: 0, look: c.look, n: c.drive, lvl: c.lvl, name: c.name, forks: c.forks, len: c.len || 1, people: c.people || 1, run: c.run || 1, sickIn: TUNE.spread, scrap: c.scrap, gone: [], leg: 0, route: ['open', null, null, 'home'], at: 0, went: 0,       // at = metres into this stretch
  lane: 1, x: 1, cool: 0, speed: TUNE.speed, boost: 0, fuel: c.fuel, ammo: c.ammo, side: [...c.side], lead: Math.min(TUNE.leadMax, TUNE.leadStart + (c.perk.lead || 0) + 10 * c.skill.driver),
  crew: c.crew.map(p => ({ ...p })), crewCd: 1, z: [], roadIn: 1.5, runIn: 6, snatchIn: 14, bumpIn: 5, bite: 0, beat: 0, dry: false, plow: 0, deals: 0,
  cards: [], up: [], hold: 0, streak: 0, fork: null,
  stat: { pairs: 0, tries: 0, boards: 0, best: 0, crashes: 0, shifted: 0, rammed: 0, shot: 0, thrown: 0, dry: 0, caught: 0, found: 0, saved: 0, lost: 0 }
});
const forkAt = i => (Array.isArray(G.forks) ? G.forks : ROUTES[G.forks ?? G.n])[i]; // a road can bring its own forks
const D = () => { const d = DRIVES[Math.min(G.lvl, DRIVES.length) - 1], e = G.ease; return e ? { ...d, horde: d.horde - e * .3, hurt: d.hurt * (1 - e), gap: d.gap / (1 - e) } : d; }; // ease grows with each failed try
const road = () => ROADS[G.route[G.leg]], legLen = i => TUNE.legs[i] * (G.len || 1) * (ROADS[G.route[i]]?.len || 1), left = () => legLen(G.leg) - G.at;

// ---------- Cards ----------
function deal() {
  const n = TUNE.boards[Math.min(G.leg + D().cards, 3)], pool = {}; for (const k of shuffle(PLAIN)) (pool[ITEMS[k][0]] ||= []).push(k);
  G.cards = shuffle(slipIn(MIX.slice(0, n).map(kind => pool[kind].pop()), [...Object.keys(G.pack), ...(!G.plow && G.deals++ % TUNE.plowEvery === 0 ? ['plow'] : [])], k => ITEMS[k][0], { scrap: 'fix', health: 'fix' }).flatMap(k => [k, k])).map(k => ({ k, up: false, gone: false }));
  G.up = []; G.hold = 0; if (G.twist === 'infect') { G.cards[Math.random() * G.cards.length | 0].sick = true; G.sickIn = TUNE.spread; } if (G.skill.spotter) peek(G.cards, G.skill.spotter, 1.6); if (G.twist === 'fog') fogUp(G.cards, fogCols(), G.fogAt); buildCards();
}
const colsFor = n => land ? Math.ceil(n / grid) : grid, fogCols = () => colsFor(G.cards.length); // the truck can be 2, 3 or 4 cards wide
function flip(i) {
  if (mode !== 'play') return;
  if (G.hold > 0) hideMiss();
  const c = G.cards[i]; if (!c || c.up || c.gone) return; if (c.fog) { sfx.no(); return say('The fog is on that one'); }
  c.up = true; G.up.push(i); sfx.flip();
  if (G.up.length === 2) {
    const [a, b] = G.up; G.stat.tries++;
    if (G.cards[a].k === G.cards[b].k) matched(a, b);
    else { G.streak = 0; G.hold = TUNE.missShow; sfx.miss(); for (const j of G.up) els[j]?.classList.add('miss'); }
  }
  paintCards();
}
function hideMiss() { for (const j of G.up) { G.cards[j].up = false; els[j]?.classList.remove('miss'); } G.up = []; G.hold = 0; paintCards(); }
function matched(a, b) {
  const sick = G.cards[a].sick || G.cards[b].sick, [kind, base] = sick ? ['none', 0] : ITEMS[G.cards[a].k];
  G.streak++; G.stat.pairs++; G.stat.best = Math.max(G.stat.best, G.streak);
  const st = Math.min(G.streak - 1, TUNE.streakMax), n = Math.round(base * (1 + TUNE.streakBonus * st));
  let text;
  if (sick) { text = 'Infection cleared'; G.stat.sick = (G.stat.sick || 0) + 1; }
  else if (kind === 'power') text = unleash(G.cards[a].k);
  else if (kind === 'fuel') { fuel(n); text = `+${n} fuel`; }
  else if (kind === 'ammo') { G.ammo += n; text = `+${n} ammo`; }
  else if (Math.min(...G.side) >= TUNE.side) { G.scrap += spareScrap; text = `Truck is whole: +${spareScrap} scrap`; }
  else { const s = G.side.indexOf(Math.min(...G.side)); const m = Math.round(n * (1 + .3 * G.skill.mechanic)); mend(s, m); for (let i = 0; i < 4; i++) if (i !== s) mend(i, m / 3); text = `Truck +${m}`; }
  G.boost = Math.max(G.boost, TUNE.boostSecs + TUNE.boostStreak * st);
  for (const j of [a, b]) G.cards[j].gone = true;
  floatAt($('bed'), text + (G.streak > 1 ? `, ${G.streak} in a row` : '')); sfx.match(Math.min(G.streak, 6)); sfx.rev(); G.up = [];
  if (G.cards.every(c => c.gone)) { G.stat.boards++; fuel(TUNE.clearFuel); say(`Bed cleared: +${TUNE.clearFuel} fuel`); sfx.clear(); deal(); }
  else if (G.twist === 'swap' && trade(G.cards, els)) sfx.bump();
}
// What a special card does on the road
function unleash(id) {
  const n = power(G.pack[id]);
  if (id === 'magnet') G.scrap += n(10); else if (id === 'ammocrate') G.ammo += n(5); else if (id === 'rack') fuel(n(34));
  else if (id === 'fire') { sfx.boom(); for (const z of [...G.z]) if (z.hp && G.z.includes(z) && z.m < TUNE.see) { const [x, y] = mid(z); burst(x, y, ['#ffd34d', '#ff5a36', '#fff3a8'], 10, 1.2); hit(z, n(3)); } }
  else if (id === 'lantern') peek(G.cards, n(2), 1.8);
  else if (id === 'welder') { mend(G.side.indexOf(Math.min(...G.side)), n(40)); sfx.fix(); }
  else if (id === 'siren') { sfx.horn(); G.lead = Math.min(TUNE.leadMax, G.lead + n(12)); }
  else if (id === 'frost') G.chill = n(4); else if (id === 'clover') G.streak += n(2); else if (id === 'plow') { G.plow = TUNE.plowHits; sfx.fix(); return `Cow catcher: rams ${G.plow}`; }
  return SPECIAL[id].name;
}
const fuel = n => { G.fuel = Math.min(TUNE.fuelMax, G.fuel + n); };
const mend = (s, n) => { G.side[s] = Math.min(TUNE.side, G.side[s] + n); flash[s] = .35; };
// The sliding board: every lane of cards moves one place towards the tailgate, and the last comes round to the front
function roll() {
  const n = G.cards.length, cols = colsFor(n), lanes = land ? [...Array(grid).keys()].map(r => G.cards.map((_, i) => i).filter(i => (i / cols | 0) === r)) : [...Array(grid).keys()].map(c => G.cards.map((_, i) => i).filter(i => i % grid === c).reverse());
  const was = els.map(e => [e.offsetLeft, e.offsetTop]), cards = [...G.cards], nodes = [...els], to = [];
  for (const l of lanes) l.forEach((i, j) => { const o = l[(j - 1 + l.length) % l.length]; G.cards[o] = cards[i]; els[o] = nodes[i]; to[i] = o; });
  G.up = G.up.map(i => to[i]); G.rolls = (G.rolls || 0) + 1; els.forEach((e, i) => e.style.order = i); paintCards(); sfx.bump();
  if (!calm) nodes.forEach((e, i) => { const [x, y] = was[i], dx = x - e.offsetLeft, dy = y - e.offsetTop, wrap = Math.hypot(dx, dy) > e.offsetWidth * 1.6; e.animate(wrap ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 450, easing: 'ease-in-out' }); });
}
// A knock slides face-down cards into each other's places, in plain sight
function jolt(n) {
  const free = shuffle(G.cards.map((c, i) => c.up || c.gone ? -1 : i).filter(i => i >= 0));
  if (!calm) $('bed').animate([{ transform: 'none' }, { transform: 'translate(7px,-6px)' }, { transform: 'translate(-6px,5px)' }, { transform: 'none' }], 220);
  for (; n > 0 && free.length > 1; n--) {
    const a = free.pop(), b = free.pop(); [G.cards[a].k, G.cards[b].k] = [G.cards[b].k, G.cards[a].k]; G.stat.shifted++;
    for (const [i, j] of [[a, b], [b, a]]) { const p = els[i], q = els[j]; if (!p || !q) continue; p.style.zIndex = 2; p.animate([{ transform: `translate(${q.offsetLeft - p.offsetLeft}px,${q.offsetTop - p.offsetTop}px)`, filter: 'brightness(1.7)' }, { transform: 'none', filter: 'brightness(1.3)' }], { duration: 700, easing: 'ease-in-out' }).onfinish = () => p.style.zIndex = ''; }
  }
}

// ---------- Driving ----------
function steer(d) {
  if (mode !== 'play' || G.cool > 0) return; const to = G.lane + d; if (to < 0 || to > 2) return sfx.no();
  G.lane = to; G.cool = .3; if (!G.skill.driver) G.fuel = Math.max(0, G.fuel - TUNE.swerveFuel); sfx.swerve();
  // Swerving into zombies on that side crushes them
  const s = d < 0 ? 2 : 3; for (const z of [...G.z]) if (z.on === s || z.k === 'runner' && z.goal === s && z.m > -TL / M - 2) { G.stat.thrown++; die(z); }
  return true;
}
function dent(s, n) { shake[s] = .2; G.side[s] -= n; if (G.side[s] <= 0) { G.side[s] = 0; over(s); } }
function crash(o, s) {
  const n = (s === 0 ? TUNE.hit[o.k] : TUNE.scrape) * D().hurt; G.stat.crashes++; sfx.crash(); dent(s, n);
  const [x, y] = spot(o); burst(x, y, ['#ffd34d', '#ff5a36', '#8b8578'], 30, 1.5);
  if (s === 0) G.speed *= D().slow; if (s === 0 && free() > 0 && Math.random() < TUNE.thrown * D().hurt) lose(x, y, aboard()[Math.random() * free() | 0].n, 'was thrown off'); jolt(s === 0 ? 2 : 1); if (mode === 'play') say(`${s === 0 ? 'Crash' : 'Scrape'}! The cards slid`);
}
// Survivors: one at a time can be grabbed, and only your own shot or swerve frees them
const held = () => G.z.find(z => z.grab > 0), aboard = () => { const h = held(); return h ? G.crew.filter(p => p.n !== h.who) : G.crew; }, free = () => aboard().length;
function lose(x, y, who, how) { if (G.saves > 0) { G.saves--; G.stat.saved++; sfx.get(); return floatXY(x * S, y * S, `Your medic saves ${who}`); } G.crew = G.crew.filter(p => p.n !== who); G.gone.push(who); G.stat.lost++; const t = `${who} ${how}`; sfx.lost(); floatXY(x * S, y * S, t); const e = $('rCrew'); e.classList.remove('bad'); void e.offsetWidth; e.classList.add('bad'); }
function touch(o, s) {
  const T = THINGS[o.k]; o.done = 1;
  if (T.get) { G.z.splice(G.z.indexOf(o), 1); sfx.get(); const [x, y] = spot(o); let t = '';
    if (o.k === 'can') { fuel(18); t = '+18 fuel'; } else if (o.k === 'crate') { G.ammo += 3; t = '+3 ammo'; } else { const p = newPerson(o.o); G.crew.push(p); G.stat.found++; t = `${p.n} climbs aboard`; }
    return floatXY(x * S, y * S, t); }
  if (s === 0 && G.plow && T.bad && o.k !== 'divider') { // the cow catcher takes the hit
    G.plow--; G.stat.plowed = (G.stat.plowed || 0) + 1; sfx.crash(); shake[0] = .25; const [x, y] = spot(o); burst(x, y, ['#d5dadb', '#ff5a36', '#8b8578', '#ffd34d'], 34, 1.7); T.zed ? die(o) : G.z.splice(G.z.indexOf(o), 1);
    return floatXY(x * S, y * S, G.plow ? `Rammed! ${G.plow} left` : 'Rammed! Cow catcher gone');
  }
  if (o.k === 'walker') { G.stat.rammed++; if (s === 0) dent(0, TUNE.hit.walker); return die(o); }
  crash(o, s); if (T.zed) die(o); else if (s === 0) o.c += o.c > G.x ? .75 : -.75;
}
function shoot(z) {
  if (mode !== 'play') return;
  if (!z) return sfx.no(); if (G.ammo < 1) return broke('rAmmo', 'No ammo. Match ammo cards.');
  G.ammo--; sfx.shot(); G.stat.shot++; hit(z, TUNE.shotDmg);
}
// The most pressing target: anything hanging on, then a tank or bloater in your lane, then the closest chaser
function target(crew) {
  const rank = z => z.snatch ? -1 : z.on ? 0 : z.k === 'runner' ? 3 - z.m / -200 : THINGS[z.k]?.bad && z.m > 0 && z.m < TUNE.see ? Math.abs(z.c - G.lane) < .6 ? 1 + z.m / 100 : 5 + z.m / 100 : z.m > 0 && z.m < TUNE.see ? 6 + z.m / 100 : 99;
  let best, r = 99; for (const z of G.z) if (z.hp && !(crew && z.snatch) && !(z.k === 'runner' && z.m < -TL / M - 14)) { const q = rank(z); if (q < r) r = q, best = z; } return best;
}
function hit(z, n) {
  const [x, y] = mid(z), [a, b] = pt(-CAB / 2, 0); fx.push({ line: [a, b, x, y], t: .08 });
  z.hp -= n; z.f = .09; z.hu = .3; if (z.hp <= 0) die(z); else sfx.bang();
}
function burst(x, y, cols, n, v = 1) { for (let i = 0; i < n; i++) fx.push({ x, y, vx: rnd(-45, 45) * v, vy: rnd(-60, 15) * v, c: cols[i % cols.length], t: rnd(.25, .55) * v }); }
function die(z) {
  const i = G.z.indexOf(z); if (i < 0) return; const [x, y] = mid(z); if (z.grab > 0) { G.stat.saved++; sfx.get(); floatXY(x * S, y * S - 20, `${z.who} is safe`); z.grab = 0; } G.z.splice(i, 1); if (z.k !== 'bloater') fall(z); sfx.splat();
  burst(x, y, ['#8fc06a', '#5c8a48', '#b3202a', OUTFITS[z.o || 0][0]], z.k === 'tank' ? 34 : 16);
  if (z.k === 'bloater') { sfx.crash(); burst(x, y, ['#ffd34d', '#ff5a36', '#fff3a8'], 24, 1.5); fx.push({ ring: 40, x, y, t: .3, T: .3 }); for (const q of [...G.z]) if (q.hp) { const [a, b] = mid(q); if (Math.hypot(a - x, b - y) < 40) { q.hp -= 3; q.f = .09; q.hu = .3; if (q.hp <= 0) die(q); } } }
}
function add(k, c, m = TUNE.see + TUNE.early) { const z = { k, c, m, hp: THINGS[k]?.hp || 0, o: Math.random() * 3 | 0, r: Math.random() }; G.z.push(z); return z; }
function runner(snatch) { const q = Math.random(), goal = q < .25 ? 1 : q < .625 ? 2 : 3; G.z.push({ k: 'runner', snatch, goal, m: -TL / M - 16, c: 0, hp: 1, o: 0, r: Math.random(), b: 0 }); }
// the lanes you could be in when a new thing comes into view, and which of them still lead somewhere.
// The truck is long, so a wreck closes its lane from the nose reaching it until the tailgate has passed it
function openLanes(list) {
  const { shift, seen, step } = TUNE.safe, long = TL / M, end = Math.max(seen + step, Math.max(...list.map(z => z.m)) + long + step * 2), n = Math.ceil((end - seen) / step), k = Math.ceil(shift / step);
  const free = [0, 1, 2].map(l => Array.from({ length: n + k + 1 }, (_, i) => { const at = seen + i * step; return !list.some(z => Math.abs(z.c - l) < .58 && at > z.m - step && at < z.m + long + step); }));
  const ok = [0, 1, 2].map(() => Array(n + k + 1).fill(true)), clear = (l, i) => { for (let j = i; j <= i + k; j++) if (!free[l][j]) return false; return true; };
  for (let i = n; i >= 0; i--) for (const l of [0, 1, 2]) ok[l][i] = free[l][i] && (ok[l][i + 1] || [l - 1, l + 1].some(b => b >= 0 && b <= 2 && i + k <= n + k && clear(l, i) && clear(b, i) && ok[b][i + k]));
  return ok.map(a => a[0]);
}
const inWay = () => G.z.filter(z => THINGS[z.k]?.bad && !z.done);
function safe(c) { const now = inWay(), m = TUNE.see + TUNE.early, was = now.length ? openLanes(now) : [true, true, true], then = openLanes([...now, { c, m }]); return was.every((o, l) => !o || then[l]); }
// Put something solid in a lane only if every way through stays open. If no lane will do, a walker comes instead
function place(k, c) { if (!TUNE.safe) return add(k, c); const l = [c, ...shuffle([0, 1, 2].filter(l => l !== c))].find(safe); return l === undefined ? add('walker', c) : add(k, l); }
function spawnRoad() {
  const w = { ...road().w, survivor: (road().w.survivor || 0) * (G.people || 1) }; let r = Math.random() * Object.values(w).reduce((a, b) => a + b); const k = Object.keys(w).find(k => (r -= w[k]) <= 0) || 'walker';
  const mine = Math.random() < (THINGS[k].bad ? D().aim : .2), c = mine ? G.lane : Math.random() * 3 | 0; THINGS[k].bad ? place(k, c) : add(k, c);
  if (k === 'wreck' && Math.random() < (.22 + .08 * G.leg) * D().pairs) { const b = (c + (Math.random() < .5 ? 1 : 2)) % 3; if (!TUNE.safe || safe(b)) add(k, b); }
  if (k === 'walker' && Math.random() < .4) add(k, (c + 1) % 3);
}
function forks() {
  const f = forkAt(G.leg), l = left(); if (!f) return;
  if (!G.fork && l < TUNE.forkWarn * TUNE.speed) { G.fork = f; for (const i of [0, 1]) { const R = ROADS[f[i]], b = document.createElement('b'), a = document.createElement('em'), c = document.createElement('em'); b.textContent = R.name; a.textContent = R.risk; c.textContent = R.gain; $('s' + i).replaceChildren(b, a, c); } sfx.get(); }
  if (G.fork && !G.fork.set && l < TUNE.see + TUNE.early && !G.z.some(z => z.k === 'divider')) add('divider', 1, l);
}
function nextLeg() {
  const f = forkAt(G.leg); if (f) { G.route[G.leg + 1] = f[G.lane === 0 ? 0 : G.lane === 2 ? 1 : Math.random() * 2 | 0]; dust = .5; }
  G.went += legLen(G.leg); G.at = 0; G.leg++; G.fork = null; G.roadIn = .3; G.bumpIn = 4; const R = road();
  banner(R.name, R.risk || 'The horde is speeding up. Keep matching.'); if (G.leg === 3) sfx.horn();
}
function update(dt) {
  G.t += dt; const R = road(), hard = D().gap;
  if (G.hold > 0 && (G.hold -= dt) <= 0) hideMiss();
  if (unpeek(G.cards, dt)) paintCards(); G.chill = Math.max(0, G.chill - dt);
  if (G.twist === 'fog' && (G.fogIn -= dt) <= 0) { G.fogIn = 4; fogUp(G.cards, fogCols(), ++G.fogAt); paintCards(); }
  // Engine, fuel and the horde
  G.cool -= dt; G.boost = Math.max(0, G.boost - dt); G.fuel = Math.max(0, G.fuel - TUNE.drain * D().drain * dt);
  if (!G.fuel) { G.stat.dry += dt; if (!G.dry) { G.dry = true; sfx.no(); say('Out of fuel. Match any pair to lurch on.'); } } else if (G.fuel > 5) G.dry = false;
  const want = TUNE.speed * (G.fuel ? 1 : TUNE.crawl) * (G.boost ? 1 + TUNE.boost + (G.fuel ? 0 : .6) : 1);
  G.speed += Math.max(-dt * 9, Math.min(dt * 8, want - G.speed)); const go = G.speed * dt; G.at += go;
  G.x += Math.max(-dt * 3.4, Math.min(dt * 3.4, G.lane - G.x));
  G.lead = Math.min(TUNE.leadMax, G.lead + go - (G.chill ? 0 : 1) * TUNE.speed * (TUNE.horde[G.leg] + D().horde + TUNE.press * (G.lead / TUNE.leadMax - .5)) * dt);
  if (G.lead <= 0) { G.lead = 0; G.stat.caught += dt; if ((G.bite += dt) > .6) { G.bite = 0; sfx.bang(); dent(1, TUNE.hordeBite * .6); if (mode !== 'play') return; } }
  const beat = G.lead < 12 ? .4 : G.lead < 28 ? .7 : 1.2; if ((G.beat -= dt) <= 0) { G.beat = beat; G.bn = !G.bn; sfx.drum(G.bn); }
  // What the road brings
  forks();
  // The road is empty from the moment the fork signs appear, so the choice is clean
  const clear = forkAt(G.leg) ? TUNE.forkWarn * TUNE.speed + 4 : 0, quiet = left() < TUNE.see + TUNE.early + clear;
  if ((G.roadIn -= dt * G.speed / TUNE.speed) <= 0) { G.roadIn = R.road * hard * rnd(.75, 1.25); if (!quiet) spawnRoad(); }
  if ((G.runIn -= dt) <= 0) { G.runIn = R.run * (G.run || 1) * hard * rnd(.7, 1.3); if (left() > 60 + clear) runner(); }
  if (G.crew.length && !held() && (G.snatchIn -= dt * (1 + TUNE.tempt * Math.min(5, G.crew.length - 1))) <= 0) { G.snatchIn = D().snatch * rnd(.8, 1.2); if (left() > 100 + clear) { runner(1); sfx.help(); say('Snatcher! Shoot it before it takes someone'); } }
  if (G.twist === 'infect' && (G.sickIn -= dt) <= 0) { G.sickIn = TUNE.spread; if (creep(G.cards, fogCols()) >= 0) paintCards(); }
  if (G.twist === 'roll' && (G.rollIn -= dt) <= 0) { G.rollIn = TUNE.roll; roll(); }
  if (R.bump && (G.bumpIn -= dt) <= 0) { G.bumpIn = R.bump * rnd(.8, 1.2); sfx.bump(); jolt(1); say('Pothole! Two cards slid'); }
  const rear = -TL / M;
  for (const z of [...G.z]) {
    if (!G.z.includes(z)) continue; if (z.f > 0) z.f -= dt; if (G.chill && (z.on || z.k === 'runner')) continue;
    if (z.on) { if ((z.b += dt) > TUNE.biteEvery) { z.b = 0; z.a = .22; sfx.bang(); dent(z.on, TUNE.bite); if (mode !== 'play') return; }
      if (z.grab > 0) { if ((z.tick -= dt) <= 0) { z.tick = .8; sfx.help(); } if ((z.grab -= dt) <= 0) { const [x, y] = spot(z); G.z.splice(G.z.indexOf(z), 1); lose(x, y, z.who, 'was taken'); } }
      continue; }
    if (z.k === 'runner') {
      const goal = z.goal === 1 ? rear : rear * (.25 + z.r * .6); z.m += dt * (6 - (G.speed - TUNE.speed) * .9);
      if (z.m >= goal) { z.m = goal; z.on = z.goal; z.b = 0; if (z.snatch && G.crew.length && !held()) { z.who = G.crew[Math.random() * G.crew.length | 0].n; z.grab = D().save; z.tick = 0; } } continue;
    }
    const was = z.m; z.m -= go + (z.k === 'tank' ? 1.5 * dt : 0);
    if (z.k === 'tank' && z.m > 8) z.c += Math.max(-.2 * dt, Math.min(.2 * dt, G.lane - z.c));
    const near = Math.abs(z.c - G.x), T = THINGS[z.k];
    if (T.bad && !z.warned && z.m < 42 && z.m > 0 && Math.abs(z.c - G.lane) < .55) { z.warned = 1; sfx.horn(); }
    if (!z.done && z.m <= 0 && z.m > rear && near < .58) { touch(z, was > 0 ? 0 : z.c < G.x ? 2 : 3); if (mode !== 'play') return; continue; }
    if (z.k === 'walker' && !z.tried && z.m < rear * .4 && near < 1.3) { z.tried = 1; if (Math.random() < TUNE.grab) { z.on = z.c < G.x ? 2 : 3; z.r = Math.random(); z.b = 0; continue; } }
    if (z.m < rear - 30) G.z.splice(G.z.indexOf(z), 1);
  }
  if (free() > 0 && (G.crewCd -= dt) <= 0) { const z = target(1); if (z) { G.crewCd = TUNE.crewEvery / Math.min(free(), TUNE.crewMax) / (1 + .15 * G.skill.gunner); sfx.arrow(); hit(z, 1); } else G.crewCd = .3; }
  if (left() <= 0) G.leg === 3 ? arrive() : nextLeg();
}

// ---------- Layout. The truck stays still on screen, so the cards never move under your hand ----------
const CAB = 34, RIM = 6;
let S = 3, W = 1, H = 1, land = true, F = 0, C = 0, M = 2, TL = 100, TW = 60, LANE = 64, bedBox = [100, 50], grid = 2, tiles = {}, els = [], dust = 0;
const flash = [0, 0, 0, 0], shake = [0, 0, 0, 0]; let fx = [];
function layout() {
  const w = $('stage').clientWidth, h = $('stage').clientHeight; if (!w || !h) return;
  land = w >= h * 1.05; $('stage').className = land ? 'land' : 'port'; S = Math.min(w, h) < 480 ? 2 : 3;
  W = Math.ceil(w / S); H = Math.ceil(h / S); field.width = W; field.height = H; field.style.width = W * S + 'px'; field.style.height = H * S + 'px';
  const across = land ? h : w, along = land ? w : h; const small = S === 2; grid = land ? small ? 3 : 2 : 4; const long = land ? small ? 6 : 8 : 4; // phones get a wider, shorter truck, for larger cards
  const cell = Math.floor(Math.min(88, (across * (land ? small ? .62 : .4 : .68) - 2 * RIM * S) / grid, along * (land ? .43 : .46) / long));
  bedBox = [cell * long, cell * grid]; TW = Math.ceil(cell * grid / S) + 2 * RIM; TL = Math.ceil(cell * long / S) + 2 * RIM + CAB; LANE = land && !small ? TW + 4 : Math.round(Math.max(TW / 2 + 15, Math.min(TW + 4, across / S / 2 - 15))); // a wide truck overhangs its lane, so that you can still see the lanes beside you
  const back = Math.round(Math.max(26, along / S * .1)), full = along / S; C = Math.round(across / S / 2); F = back + TL; M = (full - F) / TUNE.see;
  const bw = land ? bedBox[0] : bedBox[1], bh = land ? bedBox[1] : bedBox[0], [x, y] = land ? [back + RIM, C - TW / 2 + RIM] : [C - TW / 2 + RIM, H - F + CAB + RIM];
  Object.assign($('bed').style, { left: x * S + 'px', top: y * S + 'px', width: bw + 'px', height: bh + 'px' });
placeArrows();
  tiles = {}; for (const k in ROADS) tiles[k] = paintRoad(k); if (G) buildCards();
}
// a = art pixels ahead of the truck's nose, c = art pixels across, right of the driver is positive
const pt = (a, c) => land ? [F + a, C + c] : [C + c, H - F - a];
const spot = z => {
  if (z.on || z.k === 'runner') { const s = z.on || z.goal, out = TW / 2 + (land && s === 2 ? -4 : land ? 12 : 5) + (z.on ? 0 : 7); return s === 1 ? pt(z.m * M - 7, (z.r - .5) * TW * .7 + (land ? 9 : 0)) : pt(z.m * M, s === 2 ? -out : out); }
  return pt(z.m * M, (z.c - G.x) * LANE);
};
const HT = { snatcher: 28, walker: 23, runner: 22, bloater: 25, tank: 28 };
const mid = z => { const [x, y] = spot(z); return [x, y - (land || z.on || z.k === 'runner' ? 8 : 0)]; };

const TILE = 240, LOOKS = {
  open: ['#8b7b4e', '#80704a', '#978757', '#5b5560'], highway: ['#7f8a6a', '#74805f', '#8b9675', '#4d5260'], town: ['#8f8577', '#847a6d', '#9a9082', '#55505c'],
  tunnel: ['#3b3345', '#352d3e', '#433a4e', '#443f4e'], farm: ['#b8963f', '#a5852f', '#cbaa50', '#8a6a42'], home: ['#8b6f4a', '#7f6442', '#987b54', '#574c57']
};
// The ground beside the road on the newer roads: base, two shades of it, and the road itself
const GROUND = {
  snow: { open: ['#cfdbe4', '#bccbd7', '#e3ebf0', '#565d6c'], highway: ['#c4d2dc', '#b2c2ce', '#d8e3ea', '#4d5464'], home: ['#d6e0e8', '#c3d0db', '#eaf0f4', '#525968'] },
  beach: { open: ['#d0b67c', '#c2a76d', '#dcc48c', '#6b6068'], highway: ['#8b9a58', '#7f8d50', '#98a765', '#5b5560'], home: ['#d6bd84', '#c7ad72', '#e3cd98', '#655b64'] },
  street: { open: ['#676070', '#5d5666', '#736c7d', '#484350'], highway: ['#5f5a6c', '#555061', '#6b6679', '#403c4a'], home: ['#6d6676', '#625b6b', '#797283', '#484350'] },
  wheat: { open: ['#b9a552', '#a08c42', '#cdb965', '#6b5a48'], home: ['#b09c4c', '#97843d', '#c4b05e', '#6b5a48'] }
};
function paintRoad(k) {
  const hw = LANE * 1.5 + 6, wide = Math.ceil(LANE * 5 + 80), mid = wide / 2, c = document.createElement('canvas'); c.width = TILE; c.height = wide;
  const g = c.getContext('2d'), R = seeded(900 + k.length * 77), r = (col, x, y, a, b) => { g.fillStyle = col; g.fillRect(x | 0, y | 0, Math.ceil(a), Math.ceil(b)); }, [base, dk, hi, tar] = GROUND[G?.look]?.[k] || LOOKS[k];
  r(base, 0, 0, TILE, wide); for (let i = 0; i < wide * TILE / 200; i++) r(i % 2 ? dk : hi, R() * (TILE - 16), R() * wide, 4 + R() * 12, 1 + R() * 2);
  const edge = side => side < 0 ? 0 : mid + hw, deep = mid - hw;
  for (const s of [-1, 1]) {
    const y0 = edge(s);
    if (k === 'farm') for (let y = 4; y < deep; y += 9) for (let x = 0; x < TILE; x += 6) { r('#8f6f22', x + 1, y0 + y, 2, 5); r('#e3c766', x, y0 + y - 1, 3, 3); }
    else if (k === 'town') for (let x = 6; x < TILE - 40; x += 78) { const n = s < 0 ? deep - 60 : y0 + 12, q = ['#a8553f', '#5f7f8c', '#c09a5a'][(x / 78 | 0) % 3]; r('#1d1221', x - 1, n - 1, 62, 50); r(q, x, n, 60, 48); r('#00000030', x, n + 24, 60, 24); r('#ffffff30', x, n + 23, 60, 2); for (const a of [8, 40]) { r('#1d1221', x + a, n + 30, 12, 10); r('#ffd34d', x + a + 1, n + 31, 5, 8); } r('#6b4634', x + 26, n + 6, 9, 9); }
    else if (k === 'tunnel') { r('#1d1826', 0, s < 0 ? 0 : y0 + 8, TILE, deep - 8); r('#6a6275', 0, s < 0 ? deep - 8 : y0, TILE, 8); for (let x = 20; x < TILE; x += 60) { r('#ffd34d', x, s < 0 ? deep - 6 : y0 + 2, 10, 3); } }
    else { for (let i = 0; i < 9; i++) g.drawImage([shrub, rock, shrub][i % 3], R() * (TILE - 14) | 0, y0 + R() * (deep - 18) | 0); if (k === 'home') for (let x = 0; x < TILE; x += 20) { r('#1d1221', x, s < 0 ? deep - 12 : y0 + 4, 19, 8); r(['#5f8f8c', '#b5653a', '#8d8f94'][x / 20 % 3], x + 1, (s < 0 ? deep - 12 : y0 + 4) + 1, 17, 6); } }
  }
  r('#1d122144', 0, mid - hw - 2, TILE, hw * 2 + 4); r(tar, 0, mid - hw, TILE, hw * 2);
  for (let i = 0; i < hw * 2.2; i++) r(i % 2 ? '#ffffff0c' : '#0000001c', R() * (TILE - 14), mid - hw + R() * (hw * 2 - 3), 3 + R() * 11, 1 + R() * 2);
  if (k === 'farm') for (const y of [-1, 0, 1]) for (const e of [-16, 12]) for (let x = 0; x < TILE; x += 8) r('#6f5230', x, mid + y * LANE + e, 6, 5);
  else { r('#d8d2c0', 0, mid - hw + 3, TILE, 2); r('#d8d2c0', 0, mid + hw - 5, TILE, 2); for (const y of [-.5, .5]) for (let x = 0; x < TILE; x += 40) r('#e3c766', x, mid + y * LANE - 1, 22, 3); }
  return c;
}

// ---------- Drawing ----------
function ground(k, a0, a1, c0 = -999, c1 = 999) { // along-the-road range, and an across range for the two halves of a fork
  if (a1 <= a0) return; const t = tiles[k], y = -t.height / 2 - (G.x - 1) * LANE; ctx.save(); ctx.beginPath(); ctx.rect(a0, Math.max(c0, -400), a1 - a0, Math.min(c1, 400) - Math.max(c0, -400)); ctx.clip();
  const o = -Math.round((G.went + G.at) * M) % TILE; for (let x = o - TILE * 2; x < a1; x += TILE) if (x + TILE > a0) ctx.drawImage(t, x, Math.round(y)); ctx.restore();
}
function drawTruck() {
  const w2 = TW / 2, bl = TL - CAB, r = (c, x, y, a, b) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); }, R = seeded(41);
  const roll = (G.went + G.at) * M | 0, still = calm;
  r('#1d122166', -TL + 3, -w2 + 5, TL, TW);
  // Wheels: tread that rolls, a mudguard above, and a hub
  for (const x of [-24, -TL + 14, -TL + 35]) for (const s of [-1, 1]) {
    const y = s < 0 ? -w2 - 5 : w2 - 3; r('#1d1221', x - 10, y, 21, 8); r('#34303a', x - 9, y + 1, 19, 6);
    for (let i = 0; i < 4; i++) r('#6b6472', x - 9 + (i * 5 + roll) % 18, y + 1, 2, 6);
    r('#8b98a0', x - 3, s < 0 ? y + 1 : y + 6, 7, 1); r('#d5dadb', x - 1, s < 0 ? y + 1 : y + 6, 2, 1);
  }
  // Bed floor: worn planks with grain, joints and nails
  r('#1d1221', -TL, -w2, bl, TW);
  for (let y = -w2 + RIM, i = 0; y < w2 - RIM; y += 9, i++) {
    const h = Math.min(8, w2 - RIM - y), x0 = -TL + RIM, n = bl - 2 * RIM; r(['#7a563c', '#6b4a33', '#75523a'][i % 3], x0, y, n, h); r('#8d6748', x0, y, n, 1);
    for (let k = 0; k < n / 16; k++) r(k % 3 ? '#5c3f2b' : '#8d6748', x0 + R() * (n - 14), y + 2 + R() * Math.max(1, h - 3), 5 + R() * 9, 1);
    const j = x0 + (i % 2 ? n * .62 : n * .3); if (h > 5) { r('#3b281d', j, y, 1, h); for (const a of [-3, 3]) for (const b of [2, h - 2]) r('#c9a066', j + a, y + b, 1, 1); }
  }
  // Sides: scrap panels bolted on, like the yard fence. Holes open up as they take damage
  const TIN = [['#b5653a', '#d98a55', '#8d4526'], ['#5f8f8c', '#86b5ab', '#3f6c70'], ['#b5653a', '#d98a55', '#8d4526'], ['#8d8f94', '#b8bab8', '#666a72'], ['#9c4f33', '#bd6c44', '#74382a']];
  const wall = (s, x, y, a, b) => { const hp = G.side[s] / TUNE.side, k = shake[s] > 0 && !calm ? rnd(-1.5, 1.5) : 0; x += k; y += k; r('#1d1221', x, y, a, b);
    const L = Math.max(a, b), long = a > b, T = long ? b : a, put = (c, p, q, n, m) => long ? r(c, x + p, y + q, n, m) : r(c, x + q, y + p, m, n), P = seeded(60 + s * 17);
    for (let p = 1; p < L - 1;) { const n = Math.min(L - 1 - p, 13 + (P() * 11 | 0)), [mid, hi, lo] = TIN[P() * 5 | 0]; put(mid, p, 1, n - 1, T - 2); for (let i = p + 1; i < p + n - 1; i += 3) put(hi, i, 1, 1, T - 3); put(lo, p, T - 2, n - 1, 1); if (n > 6) { put('#f6ead0', p + 1, 1, 1, 1); put('#f6ead0', p + n - 3, 1, 1, 1); } p += n; }
    for (let i = 0; i < (1 - hp) * L / 5; i++) { const q = R() * (L - 5), t = R() * 2 + 1; long ? r('#1d1221', x + q, y + t, 3 + R() * 3, 3) : r('#1d1221', x + t, y + q, 3, 3 + R() * 3); }
    if (flash[s] > 0) r('#ffffffaa', x, y, a, b);
    if (hp < 1) { const col = hp < .35 ? '#ff5a36' : '#f6ead0', on = hp >= .35 || calm || performance.now() % 500 < 300; const [bx, by, ba, bb] = long ? [x + 4, s === 2 ? y - 4 : y + b + 1, a - 8, 3] : [s === 1 ? x - 4 : x + a + 1, y + 4, 3, b - 8]; r('#1d1221', bx, by, ba, bb); long ? r(on ? col : '#7a2a24', bx, by, ba * hp, bb) : r(on ? col : '#7a2a24', bx, by, ba, bb * hp); } };
  wall(2, -TL, -w2, bl, RIM); wall(3, -TL, w2 - RIM, bl, RIM); wall(1, -TL, -w2, RIM, TW);
  for (const y of [-w2, w2 - RIM]) { r('#1d1221', -TL - 1, y, 8, RIM); r('#7d5a45', -TL, y + 1, 6, RIM - 2); r('#a07a55', -TL, y + 1, 6, 1); r('#ff5a36', -TL, y + 2, 2, 2); } // corner posts and tail lights
  // Cab: roof with a stripe, doors, mirrors, stacks, windscreen, bonnet and lamps
  const h2 = w2 - 3;
  for (const s of [-1, 1]) { const y = s < 0 ? -h2 - 4 : h2 - 1; r('#1d1221', -17, y, 5, 5); r('#a9cbe6', -16, y + 1, 3, 3); }
  r('#1d1221', -CAB, -h2, CAB - 2, h2 * 2); r('#2f8f8b', -CAB + 1, -h2 + 1, CAB - 4, h2 * 2 - 2); r('#5cc4b6', -CAB + 1, -h2 + 1, CAB - 4, 2); r('#1f6668', -CAB + 1, h2 - 4, CAB - 4, 3); r('#17494f', -CAB + 1, h2 - 2, CAB - 4, 1);
  for (const y of [-h2 + 4, h2 - 7]) { r('#f6ead0', -CAB + 1, y, CAB - 19, 2); r('#c9bfa6', -CAB + 1, y + 1, CAB - 19, 1); } // stripes
  r('#3b2a40', -CAB + 3, -h2 + 8, 12, h2 * 2 - 16); r('#54405a', -CAB + 3, -h2 + 8, 12, 1); // the open roof that people sit in
  for (const [x, y, n] of [[-30, h2 - 9, 3], [-13, -h2 + 5, 3], [-6, h2 - 6, 2]]) { r('#8d4526', x, y, n, 1); r('#b5653a', x + 1, y + 1, 1, 1); } // rust
  for (const s of [-1, 1]) { const y = s * (h2 - 4) - 2; r('#1d1221', -CAB - 4, y, 5, 5); r('#8b98a0', -CAB - 3, y + 1, 3, 3); r('#1d1221', -CAB - 2, y + 2, 1, 1); if (!still) { const q = (performance.now() / 90 + (s > 0 ? 5 : 0)) % 10; r('#d8d2c044', -CAB - 5 - q, y - q / 5, 2 + q / 4, 2 + q / 4); } } // stacks and their smoke
  r('#1d1221', -17, -h2 + 3, 5, h2 * 2 - 6); r('#a9cbe6', -16, -h2 + 4, 3, h2 * 2 - 8); r('#e6f5fb', -15, -h2 + 6, 1, h2 * .7); r('#e6f5fb', -14, -h2 + 8, 1, h2 * .4); r('#1d1221', -16, -1, 3, 1);
  r('#1f6668', -11, -h2 + 7, 7, h2 * 2 - 14); r('#3aa39c', -11, -h2 + 7, 7, 1); for (let y = -h2 + 10; y < h2 - 9; y += 4) { r('#1d1221', -10, y, 5, 2); r('#4bb3a8', -10, y + 2, 5, 1); }
  const danger = G.z.some(z => THINGS[z.k]?.bad && !z.done && z.m > 0 && z.m < 48 && Math.abs(z.c - G.lane) < .55); if (danger && (calm || performance.now() % 260 < 160)) { r('#ff5a36', -CAB + 2, -h2 + 2, 5, h2 * 2 - 4); r('#ffd34d', -CAB + 3, -h2 + 5, 3, h2 * 2 - 10); }
  wall(0, -4, -w2 + 1, 5, TW - 2);
  for (let y = -h2 + 11; y < h2 - 11; y += 8) { r('#1d1221', 1, y - 1, 4, 5); r('#d5dadb', 1, y, 3, 3); r('#8b98a0', 1, y + 2, 3, 1); r('#f6ead0', 3, y + 1, 1, 1); } // the ram
  if (G.plow) for (let y = -w2; y < w2; y += 4) { // the cow catcher: steel bars coming to a point, shorter on one side once it has been hit
    const q = Math.abs(y + 2) / w2, n = Math.round(5 + 13 * (1 - q) - (G.plow < 2 && y > 0 ? 6 * (1 - q) + 1 : 0)); r('#1d1221', 3, y - 1, n + 2, 5); r((y + w2) / 4 % 2 ? '#8b98a0' : '#d5dadb', 4, y, n, 3); r('#ff5a36', 2 + n, y, 2, 3); }
  for (const y of [-h2 + 2, h2 - 8]) { r('#1d1221', -2, y - 1, 5, 8); r('#fff3a8', -1, y, 3, 6); r('#ffffff', 0, y + 1, 1, 3); }
}
// 0 front, 1 back, 2 facing right, 3 facing left. toward = the way to the truck from there
const TOWARD = [[0, 1], [0, -1], [1, 0], [-1, 0]];
function looks(z) {
  const kind = z.snatch ? 'snatcher' : z.k, set = ART[kind], s = z.on || (z.k === 'runner' ? 1 : 0), v = !s ? land ? 3 : 0 : s === 1 || !z.on ? land ? 2 : 1 : s === 2 ? land ? 0 : 2 : land ? 1 : 3;
  return { view: set[z.o % set.length][v === 3 ? 2 : v], back: v === 3, toward: TOWARD[v], h: HT[kind] };
}
let fallen = []; // the dead, still falling over. The road carries them off
function fall(z) { const { view, back, toward } = looks(z), [x, y] = spot(z), big = z.k === 'tank', T = big ? .8 : .6; fallen.push({ view, back, x, y: y + 8, dx: -toward[0], dy: -toward[1], t: T, T, big }); }
function drawZed(z, dt) {
  const [x0, y0] = spot(z), { view, back, toward, h } = looks(z), f = (G.t * (z.on ? 7 : z.k === 'runner' ? 9 : 3) + z.r * 9 | 0) % 2, w = view[0].width;
  if (z.grab > 0) z.a = .05; // it has hold of somebody
  const near = !z.on && z.k === 'walker' && z.m > 0 && z.m < 16 && Math.abs(z.c - G.x) < .8, mv = zombieMove(z, z.on ? TUNE.biteEvery - z.b : near ? 0 : 9, calm, toward); z.a -= dt; z.hu -= dt;
  const x = Math.round(x0 - w / 2) + mv.dx, y = Math.round(y0 + 9 - h + (z.on && !mv.move && !calm ? Math.sin(G.t * 14 + z.r * 9) : 0)) + mv.dy;
  ctx.fillStyle = '#1d122155'; ctx.fillRect(x + 3, y + h - 3, w - 6, 3);
  drawZombie(ctx, view, f, x, y, { move: mv.move, back, lit: z.f > 0 && !calm });
  if (z.k === 'tank' && z.hp < 6) { ctx.fillStyle = '#1d1221'; ctx.fillRect(x, y - 5, w, 4); ctx.fillStyle = '#ff5a36'; ctx.fillRect(x + 1, y - 4, (w - 2) * z.hp / 6, 2); }
}
function drawHorde() {
  const reach = F - TL, gap = G.lead * M; if (gap > reach + 20) return; const R = seeded(7), n = land ? H / 11 : W / 11, list = [];
  for (let row = 0; row < 4; row++) for (let i = 0; i < n; i++) { const c = (i + R()) * 11 - (land ? H : W) / 2, a = -TL - gap - 8 - row * 13 - R() * 9 + (calm ? 0 : Math.sin(G.t * 8 + i * 2 + row) * 2); list.push([...pt(a, c + (land ? 8 : 0)), R() * 3 | 0, R()]); }
  list.sort((a, b) => a[1] - b[1]).forEach(([x, y, o, r]) => ctx.drawImage(zombies[o][land ? 2 : 1][(G.t * 8 + r * 9 | 0) % 2], Math.round(x - 11), Math.round(y - 14)));
}
function draw(dt) {
  const ahead = TUNE.see * M + 4, end = left() * M, cur = G.route[G.leg], next = G.route[G.leg + 1], f = forkAt(G.leg);
  const frame = fn => { ctx.save(); land ? ctx.setTransform(1, 0, 0, 1, F, C) : ctx.setTransform(0, -1, 1, 0, C, H - F); fn(); ctx.restore(); };
  frame(() => {
    const e = Math.min(end, ahead); ground(cur, -F - 4, e);
    if (end < ahead) { const m = Math.round((1 - G.x) * LANE); if (next) ground(next, end, ahead); else if (f) { ground(f[0], end, ahead, -999, m); ground(f[1], end, ahead, m, 999); ctx.fillStyle = '#1d1221'; ctx.fillRect(end, m - 3, ahead - end, 6); ctx.fillStyle = '#ff5a36'; ctx.fillRect(end, m - 1, ahead - end, 2); } else { ground('home', end, ahead); ctx.fillStyle = '#1d1221'; ctx.fillRect(end, -300, 14, 600); ctx.fillStyle = '#7f8f9c'; ctx.fillRect(end + 2, -300, 10, 600); ctx.fillStyle = '#ffd34d'; for (let y = -300; y < 300; y += 24) ctx.fillRect(end + 2, y, 10, 12); } }
    for (const z of G.z) if (!z.hp && z.k !== 'survivor') { const im = z.k === 'wreck' ? wreck : z.k === 'divider' ? divider : null; if (im) { const k = z.k === 'wreck' ? 1.25 : 1, a = Math.round(z.m * M), c = Math.round((z.c - G.x) * LANE); ctx.save(); ctx.translate(a + im.width * k / 2, c); if (z.k === 'wreck' && z.r > .5) ctx.scale(1, -1); ctx.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k); ctx.restore(); } }
  });
  for (const z of G.z) if (THINGS[z.k]?.get) { const [x, y] = spot(z), b = calm ? 0 : Math.round(Math.sin(G.t * 6) * 2); ctx.fillStyle = '#ffd34d55'; ctx.fillRect(Math.round(x) - 12, Math.round(y) - 12, 24, 24); z.k === 'survivor' ? ctx.drawImage(folk[z.o][1 + (G.t * 5 | 0) % 2], Math.round(x) - 7, Math.round(y) - 10 + b) : ctx.drawImage(icons[z.k === 'can' ? 'can' : 'box'], Math.round(x) - 8, Math.round(y) - 8 + b); }
  const zs = G.z.filter(z => z.hp).sort((a, b) => spot(a)[1] - spot(b)[1]), under = z => land ? spot(z)[1] < C : z.k !== 'runner' && !z.on;
  if (mode === 'play') { const [a, b] = pt(0, 0), [c, e] = pt(-G.speed * M * dt, 0); for (const q of fallen) { q.x += c - a; q.y += e - b; } }
  fallen = fallen.filter(e => (e.t -= dt) > 0); for (const e of fallen) drawFallen(ctx, e, calm);
  zs.filter(under).forEach(z => drawZed(z, dt)); drawHorde(); frame(drawTruck);
  const ride = aboard().slice(0, 6), riders = ride.length; for (let i = 0; i < riders; i++) { const [x, y] = pt(-CAB + 9, (i - (riders - 1) / 2) * Math.min(13, (TW - 14) / riders)); ctx.drawImage(folk[ride[i].o][land ? 'side' : 'back'][0], 0, 0, 14, 13, Math.round(x) - 7, Math.round(y) - 7, 14, 13); /* sitting, so only the top half shows */ }
  zs.filter(z => !under(z)).forEach(z => drawZed(z, dt));
  const h = held(); let cry;
  if (h) { const [a, b] = spot(h), [x, y] = [Math.round(a + (land && h.on === 1 ? 12 : h.on === 1 || land ? 13 : h.on === 2 ? 9 : -9)), Math.round(b - (land ? 2 : 11))]; ctx.drawImage(folk[G.crew.find(p => p.n === h.who)?.o || 0][1 + (G.t * 10 | 0) % 2], x - 7, y - 12 + (calm ? 0 : Math.sin(G.t * 20))); cry = [x, y - 14]; }
  if (road().dark) { const [x, y] = pt(TUNE.see * M * .15, 0), R = TUNE.see * M * .62, g = ctx.createRadialGradient(x, y, R * .55, x, y, R * 1.05); g.addColorStop(0, '#0d081000'); g.addColorStop(1, '#0d0810d0'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  if (dust > 0) { dust -= dt; ctx.fillStyle = `rgba(200,180,140,${Math.max(0, dust * 1.6)})`; ctx.fillRect(0, 0, W, H); }
  if (G.lead < 14) { ctx.fillStyle = `rgba(150,16,40,${.2 * (1 - G.lead / 14)})`; ctx.fillRect(0, 0, W, H); }
  if (h) { const [x, y] = cry, w = 26; ctx.fillStyle = '#1d1221'; ctx.fillRect(x - w / 2 - 1, y - 6, w + 2, 6); ctx.fillStyle = calm || G.t % .4 < .25 ? '#ff5a36' : '#ffd34d'; ctx.fillRect(x - w / 2, y - 5, Math.max(1, w * h.grab / D().save), 4); }
  // Edge warnings for hazards still out of sight
  for (const z of G.z) if (THINGS[z.k]?.bad && z.m > TUNE.see - 6 && !(z.k === 'divider')) { const mine = Math.abs(z.c - G.lane) < .55, half = (land ? H : W) / 2 - 10, [x, y] = pt(TUNE.see * M - 9, Math.max(-half, Math.min(half, (z.c - G.x) * LANE))).map(Math.round); if (!calm && G.t % .4 > .28) continue; ctx.fillStyle = '#1d1221'; ctx.fillRect(x - 7, y - 9, 14, 18); ctx.fillStyle = mine ? '#ff5a36' : '#ffd34d'; ctx.fillRect(x - 6, y - 8, 12, 16); ctx.fillStyle = '#1d1221'; ctx.fillRect(x - 1, y - 6, 3, 7); ctx.fillRect(x - 1, y + 3, 3, 3); }
  if (G.boost > 0 && !calm) { ctx.fillStyle = '#ffffff40'; for (let i = 0; i < 9; i++) { const q = (i * 97 + G.t * 420) % (F + ahead), [x, y] = pt(ahead - q, ((i * 53) % 100 / 50 - 1) * (land ? H : W) / 2); land ? ctx.fillRect(x, y, 26, 1) : ctx.fillRect(x, y, 1, 26); } }
  for (let s = 0; s < 4; s++) { flash[s] -= dt; shake[s] -= dt; }
  fx = fx.filter(p => (p.t -= dt) > 0);
  for (const p of fx) {
    if (p.ring) { ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, p.ring * (1 - p.t / p.T * .8), 0, 7); ctx.stroke(); }
    else if (p.line) { ctx.strokeStyle = '#fff3a8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.line[0], p.line[1]); ctx.lineTo(p.line[2], p.line[3]); ctx.stroke(); }
    else { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; ctx.fillStyle = p.c; ctx.fillRect(p.x | 0, p.y | 0, 2, 2); }
  }
}

// ---------- Card elements and HUD ----------
function buildCards() {
  const n = G.cards.length; if (!n) return $('dcards').replaceChildren();
  const cols = colsFor(n), c = Math.floor(Math.min(bedBox[1] / grid, bedBox[0] / (land ? cols : Math.ceil(n / grid))));
  $('dcards').style.gridTemplateColumns = `repeat(${cols},${c}px)`; $('dcards').style.gridAutoRows = c + 'px';
  els = G.cards.map((card, i) => {
    const b = cardButton(i, () => flip(els.indexOf(b))); b.style.order = i; return b;
  });
  $('dcards').replaceChildren(...els); paintCards();
}
function paintCards() {
  G.cards.forEach((c, i) => {
    const b = els[i]; if (!b) return; const show = c.up || c.gone || c.peek > 0; b.classList.toggle('peek', c.peek > 0 && !c.up); b.classList.toggle('fog', !!c.fog && !show);
    if (show) b.querySelector('img+img').src = faces[c.k]; paintSick(b, c);
    b.classList.toggle('up', show); b.classList.toggle('gone', c.gone); b.disabled = c.gone;
    b.setAttribute('aria-label', show ? c.k : `Card ${i + 1}, face down`);
  });
}
function floatAt(el, text) { const p = $('stage').getBoundingClientRect(), r = el ? el.getBoundingClientRect() : p; floatXY(r.left - p.left + r.width / 2, r.top - p.top - 26, text); } // above the bed, so it never covers a card
function hud() {
  $('gauge').firstChild.style.transform = `scaleX(${G.fuel / TUNE.fuelMax})`; $('rFuel').classList.toggle('low', G.fuel < 22);
  put('ammo', G.ammo); put('crew', G.crew.length); put('scrap', G.scrap); put('lead', G.lead < 1 ? 'On you!' : Math.round(G.lead) + ' m'); $('horde').classList.toggle('near', G.lead < 20);
  G.route.forEach((k, i) => { const el = $('r' + i); el.className = i === G.leg ? 'now' : i < G.leg ? 'past' : ''; put('rn' + i, k ? ROADS[k].name : 'Fork'); el.firstChild.style.transform = `scaleX(${i < G.leg ? 1 : i > G.leg ? 0 : Math.min(1, G.at / legLen(i))})`; });
  for (const i of [0, 1]) { const el = $('s' + i); el.hidden = !G.fork || mode === 'over'; el.classList.toggle('on', G.lane === i * 2); }
  showArrows();
  $('stage').classList.toggle('forked', !!G.fork); if (G.fork && mode === 'play') put('say', `Fork in ${Math.max(1, Math.ceil(left() / Math.max(4, G.speed)))}. ${G.lane === 1 ? 'Pick a lane or hit the divider.' : 'Taking ' + ROADS[G.fork[G.lane ? 1 : 0]].name + '.'}`), G.said = 1; else if (held() && mode === 'play') { const s = held().on; put('say', s === 1 || G.lane === (s === 2 ? 0 : 2) ? `${held().who} is grabbed! Shoot!` : `${held().who} is grabbed! Shoot or steer ${land ? s === 2 ? 'up' : 'down' : s === 2 ? 'left' : 'right'}!`); G.said = 1; } else if (G.said) { G.said = 0; put('say', ''); }
}

// ---------- Input ----------
// aim finds the zombie under a point, strike shoots it. A click on empty road only leaves a puff
const local = (cx, cy) => { const r = field.getBoundingClientRect(); return [(cx - r.left) / S, (cy - r.top) / S]; };
function aim(cx, cy) { const [x, y] = local(cx, cy); let best, near = 20; for (const z of G.z) if (z.hp) { const [a, b] = mid(z), d = Math.hypot(a - x, b - y) - (z.k === 'tank' ? 8 : 0); if (d < near) near = d, best = z; } return best; }
function strike(cx, cy, z) {
  if (z) return G.z.includes(z) && shoot(z); const [x, y] = local(cx, cy);
  burst(x, y, ['#f6ead0', '#d8d2c0'], 5, .5);
}
field.addEventListener('pointerdown', e => { if (live === Drive && mode === 'play' && !e.button) strike(e.clientX, e.clientY, aim(e.clientX, e.clientY)); });
const press = (id, fn) => { $(id).addEventListener('pointerdown', e => { e.preventDefault(); fn(); }); $(id).addEventListener('click', e => { if (e.detail === 0) fn(); }); };
press('bs', () => shoot(target()));
function key(e) {
  const k = e.key.toLowerCase();
  if (['w', 'a', 'arrowup', 'arrowleft'].includes(k)) { e.preventDefault(); if (!e.repeat) steer(-1); }
  else if (['s', 'd', 'arrowdown', 'arrowright'].includes(k)) { e.preventDefault(); if (!e.repeat) steer(1); }
  else if (k === ' ' && !document.activeElement?.closest('button')) { e.preventDefault(); if (!e.repeat) shoot(target()); }
}

$('route').innerHTML = '<span id="rl"></span>' + [0, 1, 2, 3].map(i => `<span id="r${i}"><i></i><b id="rn${i}"></b></span>`).join('');
const result = () => ({ scrap: G.scrap, ammo: G.ammo, fuel: G.fuel, side: [...G.side], crew: G.crew, gone: G.gone, t: G.t, stat: G.stat, by: [ROADS[G.route[1]].name, ROADS[G.route[2]].name] });
function arrive() { mode = 'over'; sfx.clear(); done(result()); }
function over(s) {
  mode = 'over'; sfx.end(); const tot = [0, 1, 2, 3].reduce((a, i) => a + legLen(i), 0);
  failed({ why: ['The front', 'The tailgate', 'The left side', 'The right side'][s], far: Math.round((G.went + G.at) / tot * 100), t: G.t, stat: G.stat });
}
function start(c, ok, bad) { G = fresh(c); done = ok; failed = bad; fx = []; fallen = []; dust = 0; flash.fill(0); shake.fill(0); layout(); deal(); put('rl', c.label); mode = 'play'; banner(c.name, { fog: 'Fog: you cannot turn a card under it', swap: 'Two cards trade places after every match', roll: 'Sliding load: watch the cards move', infect: 'Clear green cards before they spread' }[c.twist] || 'Get everyone there'); }
function restore(g, ok, bad) { G = { plow: 0, deals: 0, ...g }; done = ok; failed = bad; layout(); put('rl', G.label); }
// where the truck is on screen, in CSS pixels
const geom = () => ({ land, w: W * S, h: H * S, nose: F * S, mid: C * S, cab: CAB * S, wide: TW * S, lane: LANE * S });
return { geom, aim, strike, openLanes, inWay, size: () => ({ card: els[0]?.offsetWidth, long: TL / M }), DRIVES, start, restore, update, draw, hud, layout, key, get G() { return G; }, bot: { flip, shoot, steer, target, held, left, TUNE, THINGS, ITEMS } };
})();
