// Joins the story to the matching: which fight waits at each stop, what the truck carries into it, and what comes back out.
let live = null; // the fight on screen: Yard, Drive, or nothing
const FIGHT = {
  seats: 5,                        // strangers from the road who can ride with you
  carry: 40, fuelFloor: 45,        // ammo the truck can carry, and the fuel you can always siphon before moving on
  patch: { cost: 5, hp: 20 },      // scrap to mend the worst side of the truck
  box: { scrap: 14, ammo: 7, fuel: 20 }, // what is in a box of supplies, if you open it for the fight
  scout: 10, scoutLess: 3, scoutFloor: 25, // fuel to scout ahead, how much less for each scout, and the least you can be left with
  town: { scrap: 5, ammo: 2 }, rosa: 4,    // what each town you hold on this road sends to every later siege
  settle: 6,                       // this many strangers settling at a stop are worth a supply
  ease: [.15, .5],                 // each failed try thins the horde by this much, up to a limit
  bottles: 5,                      // fuel per ammo, when the last siege turns spare fuel into fire bottles
  setup: 10,                       // Viv's extra seconds
  skipped: { yard: { scrap: 12, ammo: 4 }, drive: { fuel: 10, side: 12 } } // what a skipped fight brings, and costs the truck
};
// ---------- How hard: nine steps, and every road uses five of them ----------
const LADDER = { gap: [.9, .65, .5, .42, .36, .32, .28, .24, .2], hp: [20, 32, 42, 50, 57, 64, 72, 80, 92], timer: [0, .1, .2, .3, .35, .4, .4, .5, .5], room: [8, 8, 9, 9, 10, 10, 10, 11, 12] };
const rung = (road, col) => Math.min(8, col * .95 + (ROADS[road].diff - 2) * .85), along2 = (a, x) => { const i = Math.min(a.length - 2, x | 0); return a[i] + (a[i + 1] - a[i]) * (x - i); };
const DANGER = ['Quiet', 'Risky', 'Deadly'], LOOT = { drive: d => ({ scrap: 8 * d, ammo: 4 * d }), yard: d => ({ scrap: 12 * d }) }; // danger pays
// The sieges: the ground, the boss, the board, and what stands beside the fence
const SIEGES = {
  v0: { yard: 0, boss: 'brute' }, bridge: { yard: 9, boss: 'carrier', board: 'fog' }, ford: { yard: 9, boss: 'spewer', board: 'swap' }, hill: { yard: 2, boss: 'hollow', board: 'triples' },
  van: { yard: 6, boss: 'spewer', board: 'swap' }, wed: { yard: 6, boss: 'brute' }, silo: { yard: 6, boss: 'carrier', board: 'infect' }, barns: { yard: 6, boss: 'brute', board: 'triples' },
  arcade: { yard: 10, boss: 'spewer', board: 'swap' }, gate: { yard: 10, boss: 'brute', board: 'infect' }, harbour: { yard: 10, boss: 'spewer', board: 'fog' },
  base: { yard: 11, boss: 'brute' }, lodge: { yard: 11, boss: 'spewer', board: 'fog' }, pylon: { yard: 11, boss: 'carrier', board: 'swap' }, dam: { yard: 11, boss: 'carrier', board: 'triples' },
  jam: { yard: 12, boss: 'brute', board: 'infect' }, returns: { yard: 12, boss: 'carrier', board: 'swap' }, tube: { yard: 12, boss: 'spewer', board: 'fog' }, army: { yard: 12, boss: 'brute', board: 'infect' }, house: { yard: 3, boss: 'hollow', board: 'triples' }
};
const DRIVING = {
  valley: { look: '', forks: [['highway', 'town'], ['tunnel', 'farm']] }, farm: { look: 'wheat', forks: [['farm', 'town'], ['farm', 'highway']] }, coast: { look: 'beach', forks: [['town', 'highway'], ['farm', 'town']] },
  high: { look: 'snow', forks: [['tunnel', 'farm'], ['tunnel', 'highway']] }, city: { look: 'street', forks: [['town', 'tunnel'], ['highway', 'town']] }
};
const dice = (seed, key) => { let h = seed + 7; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return (h ^ h >>> 13) >>> 0; };
const isFight = id => STOPS[id].k !== 'talk';
// Everything about one fight, before it starts. The same run always gives the same answer, so scouting tells the truth
function about(R, kind, id = R.at) {
  const col = colOf(R.road, id), x = rung(R.road, col), n = dice(R.seed, kind + id), last = STOPS[id].k === 'boss', danger = col ? last && kind === 'yard' ? 1 : n % 3 : 0, plain = G.opts.plain;
  if (kind === 'yard') return { kind, id, col, last, danger, x, twist: plain ? null : SIEGES[id].board || null, loot: last ? {} : LOOT.yard(danger) };
  const pool = col < 2 && R.road === 'valley' ? [null] : x < 3 ? [null, null, 'roll', 'infect'] : [null, 'roll', 'infect', 'fog', 'swap'];
  return { kind, id, col, danger, x, twist: plain ? null : pool[(n >>> 4) % pool.length], loot: LOOT.drive(danger), lvl: Math.max(1, Math.min(6, Math.round(1 + (ROADS[R.road].diff - 2) * .55 + (col - 1) * .3 + danger * .65))) };
}
const lootText = l => listOf(['scrap', 'ammo', 'fuel'].filter(k => l[k]).map(k => `${l[k]} ${k}`));

// ---------- The people, as small figures and as fighters ----------
const PIDS = Object.keys(PEOPLE);
for (const p of PIDS) folk.push(HUMAN.figure(HUMAN.named(p, PEOPLE[p].look)));
{ const said = JSON.stringify([PEOPLE, STOPS, ROADS, NATIONS, LIVES, TOGETHER, RADIO]); for (let i = NAMES.length; i--;) if (new RegExp(`\\b${NAMES[i]}\\b`).test(said)) NAMES.splice(i, 1); } // strangers never share a name with somebody in the story
const fighter = p => ({ n: PEOPLE[p].n, o: SHIRTS.length + PIDS.indexOf(p), k: PEOPLE[p].skill }), plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const pidOf = n => PIDS.find(p => PEOPLE[p].n === n), img = c => `<img alt="" src="${c.toDataURL()}">`;
const twistNote = t => TWISTS[t] ? `<p class="twist"><b>Special board: ${TWISTS[t].name}.</b> ${TWISTS[t].how}</p>` : '';

// ---------- The truck, on the map and before a fight ----------
const loadRow = R => { const T = R.truck; return `<div id="load"><span>${img(icons.can)}${Math.round(T.fuel)} fuel</span><span>${img(icons.shells)}${T.ammo} ammo</span><span>${img(icons.gear)}${T.scrap} scrap</span>${T.folk.length ? `<span>${img(icons.survivor)}${plural(T.folk.length, 'stranger')} aboard</span>` : ''}</div>`; };
const sideBars = T => `<div class="bars">${['Front', 'Tail', 'Left', 'Right'].map((n, i) => `<div class="${T.side[i] < 35 ? 'low' : ''}">${n} ${Math.round(T.side[i])}%<div><i style="transform:scaleX(${T.side[i] / 100})"></i></div></div>`).join('')}</div>`;
// Once at each stop: siphon a little fuel, so nobody is ever stranded
function topUp(R) { if (R.topped === R.at) return; R.topped = R.at; R.truck.fuel = Math.max(FIGHT.fuelFloor, R.truck.fuel); }
const ahead = nx => nx.filter(s => s.drive || isFight(s.id));
const scoutCost = R => R.lead === 'june' && !R.freeScout ? 0 : Math.max(1, FIGHT.scout - FIGHT.scoutLess * countSkills([R.lead, ...R.crew].map(fighter)).scout);
function scoutRow(R, nx) {
  const todo = ahead(nx); if (!todo.length || todo.every(s => R.seen[s.id])) return ''; const c = scoutCost(R), poor = c && R.truck.fuel - c < FIGHT.scoutFloor;
  return `<button class="alt" data-do="scout" ${poor ? 'disabled' : ''}>${poor ? 'Not enough fuel to scout ahead' : `Scout ahead: ${c ? c + ' fuel' : 'free, once'}`}</button>`;
}
function scoutAhead(R, nx) { const c = scoutCost(R); if (c && R.truck.fuel - c < FIGHT.scoutFloor) return; if (!c) R.freeScout = 1; R.truck.fuel -= c; for (const s of ahead(nx)) R.seen[s.id] = 1; sfx.get(); }
function scouted(R, s) {
  if (!R.seen[s.id]) return ''; const one = (a, w) => `${w}: ${DANGER[a.danger].toLowerCase()}, ${a.twist ? TWISTS[a.twist].name.toLowerCase() : 'plain pairs'}${lootText(a.loot) ? `, with ${lootText(a.loot)} to find` : ''}`;
  return `<small class="last">${[s.drive && one(about(R, 'drive', s.id), 'Drive'), isFight(s.id) && one(about(R, 'yard', s.id), 'Siege')].filter(Boolean).join('. ')}</small>`;
}

// ---------- Before a fight ----------
// One stop can hold a drive and then a siege. R.fight.todo is what is left of them
function fight() {
  const R = G.now, F = R.fight ||= { todo: [R.drove && 'drive', isFight(R.at) && 'yard'].filter(Boolean), late: false, rough: false, fails: 0 };
  if (F.spoil) return spoils(); if (!F.todo.length) { fought(G, F.rough ? false : F.late ? 'late' : true); return play(); }
  const auto = decide(.7); if (auto !== null) { skipFight(auto); return play(); }
  prep(R, F, F.todo[0]);
}
function prep(R, F, kind) {
  const T = R.truck, a = about(R, kind), s = STOPS[R.at], road = kind === 'drive', name = the(s.n), first = !G.order.length && R.path.length === 1;
  if (road) topUp(R); else if (F.fed !== R.at) { F.fed = R.at; const n = R.towns.filter(t => t.by).length; if (n) { const c = { scrap: n * (FIGHT.town.scrap + (R.lead === 'rosa' ? FIGHT.rosa : 0)), ammo: n * FIGHT.town.ammo }; T.scrap += c.scrap; T.ammo += c.ammo; F.sent = `The ${n === 1 ? 'town' : `${n} towns`} you hold on this road sent ${lootText(c)}.`; } if (a.last && !F.bottled) { F.bottled = 1; const b = T.fuel / FIGHT.bottles | 0; T.ammo += b; T.fuel = 0; F.sent = `${F.sent ? F.sent + ' ' : ''}This is the end of the road, so the spare fuel becomes ${b} fire bottles for ammo.`; } }
  if (T.ammo > FIGHT.carry + (road ? 0 : 20)) T.ammo = FIGHT.carry + (road ? 0 : 20);
  const how = !road && guideDue() ? 'A short guide will show you the ropes once you are behind the fence.' : road ? !G.taught?.drive && 'Match cards on the truck bed for fuel, ammo and repairs. Steer around the wrecks, shoot what you cannot avoid, and stay ahead of the horde.' : !G.taught?.yard && 'Match pairs for scrap, ammo and people. Tap the dead to shoot them, tap the fence to mend it, and build with the tools along the bottom. Every match hurts the boss.';
  const steering = road && !G.taught?.steer && `${matchMedia('(pointer:coarse)').matches ? 'Swipe towards the lane you want.' : 'Steer with W and S, or the arrow keys.'} You can also switch on steering arrows, under the road. Match the cow catcher pair to ram the next two things in your way.`;
  const lines = [road && (R.seen[R.at] ? `The road is ${DANGER[a.danger].toLowerCase()}.` : 'You have not scouted this road.'), !road && !first && F.hot && 'You are here, and so are they.', T.folk.length && !road && `${listOf(T.folk.map(p => p.n))} came in on the truck, and will help you hold it.`, !road && F.sent, F.arrived, how, steering, F.fails && 'You have been here before, so the horde is a little thinner this time.'].filter(Boolean);
  const mend = Math.min(...T.side) >= 100 ? 'whole' : T.scrap < FIGHT.patch.cost ? 'poor' : '', box = FIGHT.box;
  run(`${pic(R)}${bar(R)}<h1>${road ? `The drive to ${name}` : a.last ? `The last siege: ${name}` : `Hold ${name}`}</h1>${lines.map(t => `<p>${t}</p>`).join('')}${twistNote(a.twist)}${road ? sideBars(T) : ''}${loadRow(R)}${Object.keys(T.cards).length ? `<div id="deck">${Object.keys(T.cards).map(id => `<button disabled><img alt="" src="${cardFace(id, 'power')}"><span>${cardName(id)}<small>${(road ? SPECIAL[id].road : SPECIAL[id].yard)(power(T.cards[id]))}</small></span></button>`).join('')}</div>` : ''}
  <div class="pair">${road ? `<button data-do="mend" ${mend ? 'disabled' : ''}>Mend the truck<small>${mend === 'whole' ? 'Nothing to mend' : `${FIGHT.patch.cost} scrap: worst side +${FIGHT.patch.hp}%`}</small></button>` : ''}<button data-do="box" ${R.supplies ? '' : 'disabled'}>Open a box of supplies<small>1 supply: ${lootText(road ? box : { scrap: box.scrap, ammo: box.ammo })}</small></button></div>`,
    road ? 'Drive' : `Hold ${name}`, null, {
      mend: () => { const s = T.side.indexOf(Math.min(...T.side)); T.scrap -= FIGHT.patch.cost; T.side[s] = Math.min(100, T.side[s] + FIGHT.patch.hp); sfx.fix(); redo(); },
      box: () => { R.supplies--; T.scrap += box.scrap; T.ammo += box.ammo; if (road) T.fuel = Math.min(100, T.fuel + box.fuel); sfx.place(); redo(); }
    });
  $('go').onclick = () => { if (!early()) startFight(); }; if (G.opts.show) skipButtons();
}
function redo() { const y = $('panel').scrollTop; play(); $('panel').scrollTop = y; }
function skipButtons() {
  const d = document.createElement('div'); d.className = 'pair test'; d.innerHTML = '<button>Skip it: it went well<small>For testing</small></button><button>Skip it: it was rough<small>For testing</small></button>'; $('box').append(d);
  [...d.children].forEach((b, i) => b.onclick = () => { if (early()) return; skipFight(!i); play(); });
}

// ---------- The fight itself ----------
function show(s) { live = s; guideHide(); document.body.dataset.scene = s === Yard ? 'yard' : s === Drive ? 'drive' : 'none'; $('banner').getAnimations().forEach(a => a.cancel()); put('say', ''); }
const landmarks = {};
function landmark(id) { // the picture from the road map, standing beside the fence
  if (landmarks[id]) return id; const c = document.createElement('canvas'), W0 = 100, H0 = 80; c.width = W0; c.height = H0; const g = c.getContext('2d'), { r, T } = MAPKIT.kit(g);
  if (MINI[id]) MINI[id](r, T, 50, 74, ''); else if (id === 'barns') { T.barn(34, 62); T.barn(64, 74, '#a8343a'); } else if (id === 'harbour') { T.crane(40, 74, '#e3b23c', '#a87f2c'); T.crate(60, 74, '#b9423c'); T.crate(74, 74, '#5f8fb8'); } else if (id === 'house') { g.translate(-205, -128); MAPKIT.manor(r, T, false); } else if (id === 'dam') { g.translate(-147, 4); MAPKIT.dam(r, T, false); } else return '';
  const d = g.getImageData(0, 0, W0, H0).data; let a = W0, b = H0, e = 0, f = 0; for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) if (d[(y * W0 + x) * 4 + 3] > 60) { a = Math.min(a, x); e = Math.max(e, x); b = Math.min(b, y); f = Math.max(f, y); }
  const o = document.createElement('canvas'); o.width = e - a + 1; o.height = f - b + 1; o.getContext('2d').drawImage(c, -a, -b); Yard.PROPS[id] = o; landmarks[id] = 1; return id;
}
function startFight() {
  const R = G.now, F = R.fight, T = R.truck, kind = F.todo[0], a = about(R, kind), road = kind === 'drive', named = [R.lead, ...R.crew].map(fighter), skill = countSkills([...named, ...T.folk]), at = x => along2(x, a.x);
  if (R.lead === 'priya') skill.spotter++; C = { names: T.folk.map(p => p.n) }; const guide = !road && guideDue(); (G.taught ||= {})[kind] = 1; const hint = road && !G.taught.steer; if (road) G.taught.steer = 1; if (guide) G.taught.guide = 'on'; save();
  const own = { scrap: T.scrap, ammo: T.ammo, fuel: T.fuel, side: T.side, met: G.met ||= ['walker'], ease: Math.min(FIGHT.ease[1], FIGHT.ease[0] * F.fails), pack: { ...T.cards }, skill, twist: a.twist, name: STOPS[R.at].n, label: `Stop ${R.path.length}/5` };
  own.nudge = !G.opts.quiet;
  const c = road ? { ...own, name: `To ${the(STOPS[R.at].n)}`, drive: 0, lvl: a.lvl, len: .92, forks: DRIVING[R.road].forks, look: DRIVING[R.road].look, perk: { lead: R.lead === 'hank' ? 10 : 0 }, crew: [...R.crew.map(fighter), ...T.folk] }
    : { ...own, yard: SIEGES[R.at].yard, prop: landmark(R.at), boss: SIEGES[R.at].boss, cyc: a.x < .8 ? 1 : a.x < 3.6 ? 2 : 3, gap: at(LADDER.gap), bossHp: at(LADDER.hp), timer: at(LADDER.timer), room: Math.max(named.length + T.folk.length + 3, Math.round(at(LADDER.room))), threat: a.danger, last: a.last ? 1 : 0, perk: {}, free: a.col ? 1 : 0, fence: R.lead === 'gus' && !R.path.slice(0, -1).some(isFight) ? 2 : 1, setup: R.lead === 'viv' ? FIGHT.setup : 0, crew: [...named, ...T.folk] };
  const s = road ? Drive : Yard; resume(); show(s); s.start(c, won, lost); if (hint) steerHint(); if (guide) guideStart();
}
const later = (fn, ms) => { const at = G.now; setTimeout(() => { if (G.now === at && mode === 'over' && live) fn(); }, window.SIM ? 0 : ms); };
function won(r) {
  const R = G.now, F = R.fight, T = R.truck, kind = F.todo[0], a = about(R, kind), names = new Set([R.lead, ...R.crew].map(p => PEOPLE[p].n));
  T.time += r.t; T.pairs += r.stat.pairs; T.tries += r.stat.tries; T.best = Math.max(T.best, r.stat.best); if (r.met) G.met = r.met;
  Object.assign(T, { scrap: r.scrap + (a.loot.scrap || 0), ammo: r.ammo + (a.loot.ammo || 0), fuel: r.fuel }); if (r.side) T.side = r.side.map(v => Math.max(10, v));
  const strangers = r.crew.filter(p => !names.has(p.n)).map(({ n, o, k }) => ({ n, o, k })); if (F.fails) F.late = true;
  if (kind === 'drive') {
    const fresh = strangers.filter(p => !T.folk.some(q => q.n === p.n)), gone = (r.gone || []).filter(n => !pidOf(n)); T.folk = strangers.slice(0, FIGHT.seats);
    F.arrived = [`You came through ${r.by[0].toLowerCase()} and ${r.by[1].toLowerCase()} in ${mmss(r.t)}.`, fresh.length && `${listOf(fresh.map(p => p.n))} climbed aboard on the way.`, gone.length && `You lost ${listOf(gone)}, who had only just stopped being ${gone.length === 1 ? 'a stranger' : 'strangers'}.`, lootText(a.loot) && `There was ${lootText(a.loot)} at the end of the road.`].filter(Boolean).join(' ');
    for (const n of r.gone || []) if (pidOf(n)) thrown(G, pidOf(n)); if (F.todo.length === 1) (R.hurt ||= []).unshift(F.arrived);
  } else settle(R, F, strangers, a);
  nextPart(F); later(play, kind === 'drive' ? 800 : 300);
}
function nextPart(F) { F.todo.shift(); F.fails = 0; F.hot = 1; save(); }
// After a siege the strangers stay behind, and you keep one special card
function settle(R, F, strangers, a) {
  const T = R.truck, n = strangers.length, some = lootText(a.loot), boxes = n >= FIGHT.settle && R.supplies < RULES.supplies.max + 3 ? 1 : 0; T.folk = []; R.supplies += boxes; if (a.last) return;
  const offer = shuffle(Object.keys(SPECIAL).filter(id => !SPECIAL[id].built && (T.cards[id] || 0) < 2)).slice(0, 3);
  F.spoil = { offer, text: [n && `${plural(n, 'stranger')} found you among the cards, and ${n === 1 ? 'settles' : 'settle'} in here.${boxes ? ' They fill a box of supplies for you.' : ''}`, some && `You also find ${some}.`].filter(Boolean).join(' ') };
}
const cardName = id => SPECIAL[id].name + (G.now.truck.cards[id] > 1 ? ' II' : '');
function spoils() {
  const R = G.now, F = R.fight, T = R.truck, S = F.spoil, facts = (id, lv) => { const s = SPECIAL[id], n = power(lv), a = s.yard(n), b = s.road(n); return a === b ? `Yard and road: ${a}` : `Yard: ${a}. Road: ${b}`; };
  run(`${pic(R)}${bar(R)}<h1>The fence held</h1>${S.text ? `<p>${S.text}</p>` : ''}<h2>Take one special card. It turns up on every board from here to the end of the road.</h2><div id="deal">${S.offer.map(id => `<button data-do="card:${id}"><img alt="" src="${cardFace(id, 'power')}"><span><b>${SPECIAL[id].name}${T.cards[id] ? ' II' : ''}</b><small>${facts(id, (T.cards[id] || 0) + 1)}</small></span></button>`).join('')}</div>`, '', null,
    { card: id => { if (early()) return; T.cards[id] = (T.cards[id] || 0) + 1; delete F.spoil; sfx.join(); play(); } });
}
function lost(r) {
  const R = G.now, F = R.fight, road = F.todo[0] === 'drive', T = R.truck, was = Math.min(FIGHT.ease[1], FIGHT.ease[0] * F.fails); F.fails++; T.again++; T.tries += r.stat.tries; T.pairs += r.stat.pairs; save();
  const more = Math.min(FIGHT.ease[1], FIGHT.ease[0] * F.fails) > was, cost = R.lead === 'mara' && !R.patched ? 'Mara can patch everybody up, once' : R.supplies >= RULES.rough ? `Costs ${RULES.rough} supplies` : R.crew.length ? 'You cannot cover it, so you may lose somebody' : 'You have nothing left to lose';
  later(() => {
    show(null); panel(`<h1>${road ? 'Wrecked' : 'Breach'}</h1><p>${road ? `${r.why} gave out ${r.far}% of the way there.` : `The ${r.side} fence came down after ${mmss(r.t)}, during ${r.phase === 'Boss' ? 'the boss fight' : 'the ' + r.phase.toLowerCase()}.`}</p><p>You matched ${plural(r.stat.pairs, 'pair')} with ${r.stat.tries ? Math.round(r.stat.pairs / r.stat.tries * 100) : 0}% accuracy. You can go again with everything you had, and ${more ? 'the horde will be a little thinner' : 'the horde will stay as thin as it was'}. Winning now still costs 1 supply for repairs.</p>`, 'Try this again', startFight);
    const b = alt('', () => { F.rough = true; nextPart(F); play(); }); b.innerHTML = `${road ? 'Limp there on foot' : 'Fall back, and creep in at dawn'}<small>${cost}</small>`; b.classList.add('two'); alt('Prepare first', play); feedbackButton();
  }, 900);
}
// A fight that was skipped for testing gives about what a real one does
function skipFight(ok) {
  const R = G.now, F = R.fight, T = R.truck, kind = F.todo[0], a = about(R, kind), S = FIGHT.skipped;
  if (kind === 'drive') { T.fuel = Math.max(15, T.fuel - S.drive.fuel); T.side = T.side.map(v => Math.max(15, v - S.drive.side * (ok ? 1 : 2))); T.scrap += a.loot.scrap; T.ammo += a.loot.ammo; F.arrived = ''; }
  else if (ok) { T.scrap += S.yard.scrap + (a.loot.scrap || 0); T.ammo += S.yard.ammo; settle(R, F, T.folk, a); if (decide(.7) !== null && F.spoil) { const id = F.spoil.offer[0]; T.cards[id] = (T.cards[id] || 0) + 1; delete F.spoil; } } else T.folk = [];
  if (!ok) F.rough = true; nextPart(F);
}
// A siege for trying things out, such as the reminders to build. It is not part of the story, and changes nothing in it
function testSiege() {
  const c = { yard: 0, prop: landmark('v0'), name: 'Test siege', label: 'Test', boss: 'brute', cyc: 1, gap: .7, bossHp: 30, timer: 0, room: 8, threat: 1, met: ['walker'], pack: {}, skill: countSkills([]), scrap: 5, ammo: 6, fuel: 50, perk: {}, fence: 1, last: 1, crew: [ROADS.valley.lead, ...ROADS.valley.crew].map(fighter), nudge: 1, test: 1 };
  const end = (title, r) => setTimeout(() => {
    if (!live?.G?.test || mode !== 'over') return; const n = r.stat.built, a = r.stat.asks || 0, p = r.stat.pulses || 0, times = x => x === 1 ? 'once' : x === 2 ? 'twice' : x + ' times';
    show(null); panel(`<h1>${title}</h1><p>${n ? `You built ${plural(n, 'thing')}, the first after ${mmss(r.stat.first)}.` : 'You did not build anything.'} ${p ? `The bar pulsed ${times(p)}.` : 'The bar never had to pulse.'} ${a ? `The survivors asked ${times(a)}.` : 'The survivors never had to ask.'}</p>`, 'Play it again', testSiege); alt('Back to the map', home);
  }, window.SIM ? 0 : 700);
  C = { names: [] }; resume(); show(Yard); Yard.start(c, r => end('The fence held', r), r => end('Breach', r));
}
// Extra buttons on the pause screen
function pauseMenu() {
  feedbackButton(); if (!live) return; if (live.G.test) return alt('Leave the test siege', () => { mode = 'over'; document.body.classList.remove('hush'); home(); }); if (live === Drive) arrowSwitch(); alt('Leave this fight and prepare again', () => { mode = 'over'; document.body.classList.remove('hush'); play(); });
  if (G.opts.show) { skipButtons(); const d = $('box').lastChild; [...d.children].forEach((b, i) => b.onclick = () => { mode = 'over'; document.body.classList.remove('hush'); skipFight(!i); play(); }); }
}

// ---------- The skill check: no clock, only moves ----------
const CHECK_FACES = [['gear', 'scrap'], ['can', 'fuel'], ['medkit', 'health'], ['gem', 'people'], ['watch', 'turret'], ['shells', 'ammo'], ['tyre', 'scrap'], ['shield', 'fix'], ['bow', 'health'], ['bills', 'ammo']];
const checkFace = CHECK_FACES.map(([k, kind]) => cardFace(k, kind));
function playCheck(i, o) {
  const R = G.now, end = ok => { choose(G, i, ok); play(); };
  screen(`${bar(R)}<h1>${o.t}</h1><p>Take your time. Find all ${o.check.pairs} pairs before your moves run out. Turning over two cards is one move.${o.check.helper ? ` ${o.check.helper} is helping, which is worth ${RULES.helpMoves} moves.` : ''}</p><div id="moves"><span id="mleft"></span><div id="pips">${'<i></i>'.repeat(o.check.moves)}</div></div><div id="ccards" class="cards"></div>`, '', null, { home });
  board(o.check, end);
  if (G.opts.show) { skipButtons(); const d = $('box').lastChild; d.innerHTML = '<button>Skip it: you passed<small>For testing</small></button><button>Skip it: you failed<small>For testing</small></button>'; [...d.children].forEach((b, j) => b.onclick = () => { if (!early()) end(!j); }); }
}
function board({ pairs, moves }, done) {
  const ks = shuffle(checkFace.map((_, i) => i)).slice(0, pairs), cards = shuffle([...ks, ...ks]).map(k => ({ k, up: false, gone: false })), cols = pairs === 5 ? 5 : pairs === 7 ? 7 : pairs === 9 ? 6 : 4; let up = [], left = moves, found = 0, over = false, wait = 0;
  $('ccards').classList.add('c' + cols); const btn = cards.map((_, i) => cardButton(i, turn)), here = () => btn[0].isConnected; $('ccards').append(...btn);
  const paint = () => {
    cards.forEach((c, i) => { const show = c.up || c.gone; if (show) btn[i].querySelector('img+img').src = checkFace[c.k]; btn[i].classList.toggle('up', show); btn[i].classList.toggle('done', c.gone); btn[i].setAttribute('aria-label', show ? CHECK_FACES[c.k][0] : `Card ${i + 1}, face down`); });
    $('mleft').textContent = `${plural(left, 'move')} left, ${plural(pairs - found, 'pair')} to find`; $('mleft').className = left - (pairs - found) < 2 ? 'tight' : ''; [...$('pips').children].forEach((p, i) => p.className = i < left ? 'on' : '');
  };
  function clear() { clearTimeout(wait); for (const i of up) if (!cards[i].gone) { cards[i].up = false; btn[i].classList.remove('miss'); } up = []; }
  function turn(i) {
    if (over) return; if (up.length === 2) clear(); const c = cards[i]; if (c.up || c.gone) return paint();
    c.up = true; up.push(i); sfx.flip();
    if (up.length === 2) {
      left--; const [a, b] = up;
      if (cards[a].k === cards[b].k) { cards[a].gone = cards[b].gone = true; up = []; found++; sfx.match(Math.min(6, found)); }
      else { for (const j of up) btn[j].classList.add('miss'); sfx.miss(); wait = setTimeout(() => { if (here()) { clear(); paint(); } }, 1100); }
      if (found === pairs || left < pairs - found) { // won, or no longer possible
        over = true; clearTimeout(wait); const ok = found === pairs; ok ? sfx.clear() : sfx.no(); paint(); $('mleft').textContent = ok ? `Done with ${plural(left, 'move')} to spare` : 'Not enough moves left'; setTimeout(() => { if (here()) done(ok); }, window.SIM ? 0 : 1300); return;
      }
    }
    paint();
  }
  paint(); if (window.SIM) window.CHECK = { cards, turn };
}
