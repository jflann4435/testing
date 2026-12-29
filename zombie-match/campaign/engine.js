// Five Roads: the rules. No screens here, so the same code runs in the page and in the automatic tests.
// G is the whole saved game: runs = the finished record of each road, order = the order they were first finished in, now = the run in progress.
if (typeof require !== 'undefined' && typeof ROADS === 'undefined') Object.assign(globalThis, require('./story.js'));

const RULES = {
  supplies: { first: 4, base: 3, perTown: 1, max: 9 },   // what a run starts with: base, plus this much for each town held on earlier roads
  rough: 2,                                              // supplies that a rough fight costs. If you cannot pay, you lose somebody
  helpMoves: 2,                                          // extra moves in a skill check when somebody aboard has the skill
  minutes: { drive: 2.5, siege: 3, boss: 4, check: 1, wpm: 200, choice: .15 }, // the length estimate: fights from the simulated Valley Road runs, reading at 200 words a minute
  shape: { o: 3, m: 4, oMid: 4, mMid: 4 }                // how far doors and memory must lean from the middle before the country takes that shape
};
const ROAD_IDS = Object.keys(ROADS), INSTITUTIONS = { voice: 'valley', table: 'farm', door: 'coast', light: 'high', law: 'city' };
const newGame = () => ({ v: 1, runs: {}, order: [], now: null, met: ['walker'], opts: { skip: 'play', show: true, plain: false, why: true }, name: '' });
const cloned = o => JSON.parse(JSON.stringify(o));

// ---------- What the world remembers ----------
// The roads that count as "earlier" for a road: when you replay one, the world is as it was when you first set out on it
function earlier(G, road) { const i = G.order.indexOf(road); return (i < 0 ? G.order : G.order.slice(0, i)).map(id => G.runs[id]); }
function world(recs, now) {
  const w = { flags: {}, lost: {}, left: {}, known: { mara: 1, otis: 1, june: 1 }, led: {}, ends: {}, done: {}, towns: [], o: 0, m: 0, arcs: {}, joined: {} };
  for (const r of recs) {
    for (const f of r.flags) w.flags[f] = r.road; for (const p of r.met) w.known[p] = 1;
    for (const p in r.lost) w.lost[p] = { road: r.road, where: r.lost[p] }; for (const p in r.left) w.left[p] = { road: r.road, where: r.left[p] };
    Object.assign(w.arcs, r.arcs); w.led[r.lead] = r.road; w.towns.push(...r.towns.map(t => ({ ...t, road: r.road }))); w.o += r.o; w.m += r.m;
    if (r.end) { w.done[r.road] = 1; w.ends[ROADS[r.road].gives] = r.end; }
  }
  for (const p in w.lost) delete w.left[p];
  if (now) { w.now = now; w.mine = {}; for (const f of now.flags) w.mine[f] = 1; }
  return w;
}
const aboard = (R, p) => R.lead === p || R.crew.includes(p);
function test(cond, w) {
  if (!cond) return true; const R = w.now;
  return cond.split('&').every(t => {
    const no = t[0] === '!'; if (no) t = t.slice(1); let v;
    if (t[0] === '@') v = R && aboard(R, t.slice(1)); else if (t[0] === '^') v = R && R.lead === t.slice(1);
    else if (t.startsWith('x:')) v = !!w.lost[t.slice(2)] || !!R?.lost[t.slice(2)]; else if (t.startsWith('done:')) v = !!w.done[t.slice(5)];
    else if (t.includes('=')) { const [k, e] = t.split('='); v = w.ends[k] === e; } else v = !!w.flags[t] || !!w.mine?.[t];
    return no ? !v : !!v;
  });
}
// Which earlier choice made this text appear, for the "why" labels
function because(cond, w) {
  for (const t of (cond || '').split('&')) {
    if (t.startsWith('x:')) { const l = w.lost[t.slice(2)]; if (l) return `${ROADS[l.road].n}: ${PEOPLE[t.slice(2)].n} was lost`; }
    if (t.includes('=')) { const [k, e] = t.split('='); return `${ROADS[INSTITUTIONS[k]].n}: ${ENDS[k][e][1]}`; }
    if (FLAGS[t] && w.flags[t] && !w.mine?.[t]) return `${ROADS[w.flags[t]].n}: ${FLAGS[t][1]}`;
  }
  return '';
}
const worldFor = (G, road = G.now?.road) => world(earlier(G, road), G.now?.road === road ? G.now : null);

// ---------- Unlocking, and who can drive ----------
const isDone = (G, road) => !!G.runs[road];
const isOpen = (G, road) => !ROADS[road].after || isDone(G, ROADS[road].after);
const allDone = G => ROAD_IDS.every(r => isDone(G, r));
// Somebody who has led another road cannot be lost in a replay, because that road has already happened to them
const isSafe = (G, p) => ROAD_IDS.some(r => r !== G.now?.road && G.runs[r]?.lead === p);
function candidates(G, road) {
  const w = world(earlier(G, road)), led = p => ROAD_IDS.some(r => r !== road && G.runs[r]?.lead === p);
  let all = Object.keys(PEOPLE).filter(p => w.known[p] && !w.lost[p] && !PEOPLE[p].stays && !PEOPLE[p].spare && !led(p));
  for (const p of ['gus', 'viv']) if (all.length < 3 && !w.lost[p] && !led(p)) all.push(p); // the people nobody asked
  if (!all.length) all = Object.keys(PEOPLE).filter(p => w.led[p] && !w.lost[p] && !PEOPLE[p].stays); // everybody else is gone, so a past leader sets out again
  const leads = all.filter(p => w.left[p] || PEOPLE[p].spare); return { all, leads: leads.length ? leads : all, w };
}
const startSupplies = (G, road) => road === 'valley' ? RULES.supplies.first : Math.min(RULES.supplies.max, RULES.supplies.base + RULES.supplies.perTown * world(earlier(G, road)).towns.length);
function setOut(G, road, lead, crew) {
  const D = ROADS[road];
  G.now = { road, lead: D.lead || lead, crew: [...(D.crew || crew)], started: [...(D.crew || crew)], at: D.cols[0][0], path: [], supplies: startSupplies(G, road), flags: [], met: [], left: {}, lost: {}, towns: [], arcs: {}, o: 0, m: 0, end: null, truck: newTruck(G, road, D.lead || lead), seen: {}, seed: Math.random() * 1e6 | 0, log: [], minutes: 0, beat: 0, who: null, phase: 'intro' };
  G.now.minutes += read(D.intro.join(' '));
  return G.now;
}
// What the truck carries for the fights. Supplies belong to the story; these belong to the matching
function newTruck(G, road, lead) {
  const n = Math.min(8, world(earlier(G, road)).towns.length), whole = road === 'valley' || lead === 'otis';
  return { scrap: 25 + 3 * n, ammo: 8 + 2 * n + (lead === 'dell' ? 6 : 0), fuel: 45, side: Array(4).fill(whole ? 100 : 80), cards: {}, folk: [], time: 0, pairs: 0, tries: 0, best: 0, again: 0 };
}
const read = t => t.split(/\s+/).length / RULES.minutes.wpm;
const colOf = (road, id) => ROADS[road].cols.findIndex(c => c.includes(id));
const nextStops = R => Object.entries(ROADS[R.road].links[R.at] || {}).map(([id, drive]) => ({ id, drive: !!drive }));

// ---------- A run, one phase at a time: intro, map, skip, scene, told, hold, fire, fired, end ----------
function begin(G) { arrive(G, G.now.at, false); }
function drive(G, id) { const s = nextStops(G.now).find(s => s.id === id); if (!s) throw Error('No road to ' + id); G.now.at = id; arrive(G, id, s.drive); }
function arrive(G, id, drove) {
  const R = G.now, s = STOPS[id], fight = s.k === 'siege' || s.k === 'boss'; R.path.push(id); R.beat = 0; R.drove = drove;
  const best = R.crew.filter(p => !isSafe(G, p)), can = best.length ? best : R.crew; R.who = can.length ? can[(R.path.length * 7 + R.log.length) % can.length] : null; // who is at risk here
  R.minutes += (drove ? RULES.minutes.drive : 0) + (fight ? RULES.minutes[s.k] : 0); R.phase = drove || fight ? 'skip' : 'scene'; if (R.phase === 'scene') R.minutes += read(sceneText(G).map(p => p.t).join(' '));
}
// How the fight went: true is a win at the first try, 'late' is a win after trying again, and false is getting away with what you could carry
function fought(G, clean) {
  const R = G.now, hurt = R.hurt || []; delete R.hurt; delete R.fight; R.news = null;
  if (clean === 'late') { if (R.supplies) { R.supplies--; R.news = 'It took more than one try, and patching everything up cost you 1 supply.'; } }
  else if (!clean && spared(G)) R.news = 'It was a rough one. Mara patches everybody up before they have finished complaining.';
  else if (!clean) { const paid = Math.min(R.supplies, RULES.rough); R.supplies -= paid; R.news = paid === RULES.rough ? `It was a rough one, and cost you ${paid} supplies.` : lose(G, 'There was nothing left to patch the fence with.'); }
  R.news = [...hurt, R.news].filter(Boolean).join(' '); R.phase = 'scene'; R.minutes += read(sceneText(G).map(p => p.t).join(' ')); return R.news;
}
// When Mara leads, the first injury of each run costs nothing
function spared(G) { const R = G.now; if (R.lead !== 'mara' || R.patched) return false; return R.patched = true; }
// Somebody came off the truck: getting them back costs a supply, and without one they are gone
function thrown(G, p) {
  const R = G.now, n = PEOPLE[p].n; if (!R.crew.includes(p)) return; let t;
  if (spared(G)) t = `${n} came off the truck, and walks in an hour later. Mara has them stitched up before they can sit down.`;
  else if (R.supplies) { R.supplies--; t = `${n} came off the truck. You go back for ${n}, and it costs you 1 supply.`; }
  else { const who = R.who; R.who = p; t = lose(G, `${n} came off the truck, and you had nothing left to go back with.`); R.who = R.crew.includes(who) ? who : R.crew[0] || null; }
  (R.hurt ||= []).push(t);
}
function lose(G, lead = '') {
  const R = G.now, p = R.crew.includes(R.who) ? R.who : R.crew[0]; if (!p) return `${lead} You got away with your life and very little else.`.trim();
  const n = PEOPLE[p].n; if (isSafe(G, p)) return `${lead} ${n} should not have come through that. But ${n} has already told you how the rest of this story goes, so ${n} does.`.trim();
  R.crew = R.crew.filter(q => q !== p); R.lost[p] = STOPS[R.at].n; return `${lead} ${n} is gone.`.trim();
}
const beat = R => R.beat ? STOPS[R.at].then : STOPS[R.at];
const fill = (G, t) => { const R = G.now; return t.replaceAll('{me}', PEOPLE[R.lead].n).replaceAll('{who}', R.who ? PEOPLE[R.who].n : 'Somebody'); };
// The words for this stop: the base text, then the first matching line of each group
function sceneText(G) {
  const R = G.now, w = worldFor(G), b = beat(R), out = [{ t: fill(G, b.text) }];
  for (const g of b.vary || []) { const hit = g.find(([c]) => test(c, w)); if (hit && hit[1]) out.push({ t: fill(G, hit[1]), why: because(hit[0], w) }); }
  return out;
}
function options(G) {
  const R = G.now, w = worldFor(G);
  return beat(R).c.map((c, i) => ({ c, i })).filter(({ c }) => test(c.if, w)).map(({ c, i }) => {
    const helper = c.check && [R.lead, ...R.crew].find(p => PEOPLE[p].skill === c.check[0]);
    return { i, t: fill(G, c.t), cost: c.cost || 0, who: c.who, check: c.check && { skill: c.check[0], pairs: c.check[1], moves: c.check[2] + (helper ? RULES.helpMoves : 0), helper: helper && PEOPLE[helper].n }, risk: c.risk && R.crew.length ? PEOPLE[R.who || R.crew[0]].n : '', off: (c.cost || 0) > R.supplies ? 'You do not have enough' : c.risk && !R.crew.length ? 'You need somebody with you' : '', why: because(c.if, w) };
  });
}
function choose(G, i, passed) {
  const R = G.now, c = beat(R).c[i], o = c.out || (passed ? c.ok : c.bad), got = []; R.supplies -= c.cost || 0; R.minutes += RULES.minutes.choice + (c.check ? RULES.minutes.check : 0);
  const say = fill(G, o.say); R.minutes += read(say); let extra = '';
  if (o.s) { const was = R.supplies; R.supplies = Math.max(0, Math.min(RULES.supplies.max + 3, was + o.s)); const d = R.supplies - was; if (d) got.push(`${d > 0 ? '+' : ''}${d} supplies`); }
  for (const f of [].concat(o.f || [])) if (!R.flags.includes(f)) R.flags.push(f);
  if (o.join && !aboard(R, o.join)) { R.crew.push(o.join); R.met.push(o.join); got.push(`${PEOPLE[o.join].n} joins you`); }
  if (o.lose) { const before = R.crew.length; extra = lose(G); if (R.crew.length < before) { got.push(extra); extra = ''; } }
  R.o += o.o || 0; R.m += o.m || 0;
  if (o.held) { R.towns.push({ id: R.at, n: STOPS[R.at].n, by: null }); got.push(`${STOPS[R.at].n} will hold itself`); }
  if (o.end) { R.end = o.end; got.push(ENDS[ROADS[R.road].gives][o.end][0]); }
  R.log.push({ at: R.at, beat: R.beat, i, t: fill(G, c.t), passed: c.check ? !!passed : null });
  R.told = { say, got, extra, passed: c.check ? !!passed : null, title: fill(G, c.t) }; R.phase = 'told';
}
// After an outcome: a second beat, then somebody may stay, then the fire, then the map
function onward(G) {
  const R = G.now, s = STOPS[R.at];
  if (R.phase === 'told') {
    if (s.then && !R.beat) { R.beat = 1; R.phase = 'scene'; R.minutes += read(s.then.text); return; }
    if (R.end) { R.minutes += read(s.after); R.phase = 'end'; return; }
    if (s.town && R.crew.length && !R.towns.some(t => t.id === R.at)) { R.phase = 'hold'; return; }
  }
  if ((R.phase === 'told' || R.phase === 'hold') && colOf(R.road, R.at) === 2) { R.phase = 'fire'; return; }
  R.phase = 'map';
}
const mustStay = R => !!STOPS[R.at].must;
function hold(G, p) {
  const R = G.now; if (!p && mustStay(R)) throw Error('Somebody has to stay here');
  if (p) { R.crew = R.crew.filter(q => q !== p); R.left[p] = STOPS[R.at].n; R.towns.push({ id: R.at, n: STOPS[R.at].n, by: p }); if (R.who === p) R.who = R.crew[0] || null; }
  onward(G);
}
// The fire: once a run, one person says what they have been carrying
const talkers = G => { const w = worldFor(G); return [G.now.lead, ...G.now.crew].filter(p => PEOPLE[p].fire && !w.arcs[p] && !G.now.arcs[p]); };
function talk(G, p, how) { const R = G.now; R.arcs[p] = how; R.m += how === 'keep' ? 1 : -1; R.minutes += read(PEOPLE[p].fire + PEOPLE[p][how].join(' ')); R.fired = { p, how }; R.phase = 'fired'; }
function sleep(G) { G.now.phase = 'map'; }
// The run is over: write its record, replacing any earlier one for this road
function finish(G) {
  const R = G.now, again = isDone(G, R.road), old = G.runs[R.road], news = ROAD_IDS.filter(r => ROADS[r].after === R.road && !again), wasAll = allDone(G);
  const { road, lead, started, path, flags, met, left, lost, towns, arcs, o, m, end, log, minutes, supplies } = R;
  G.runs[road] = cloned({ road, lead, started, path, flags, met, left, lost, towns, arcs, o, m, end, log, minutes, supplies, arrived: R.crew, times: (old?.times || 0) + 1 });
  if (!again) G.order.push(road); G.now = null; return { again, opened: news, founding: allDone(G) && !wasAll };
}

// ---------- The founding ----------
function nation(G) {
  const recs = G.order.map(r => G.runs[r]), w = world(recs), S = RULES.shape, o = w.o - S.oMid, m = w.m - S.mMid;
  const kind = Math.abs(o) < S.o && Math.abs(m) < S.m ? 'patch' : o >= 0 ? (m >= 0 ? 'names' : 'open') : m >= 0 ? 'watch' : 'slate';
  const known = Object.keys(PEOPLE).filter(p => p === 'you' && w.done.valley || w.known[p] || p === 'ines' && w.done.coast || p === 'noor' && w.done.high || p === 'abe' && w.done.city || w.led[p] || PEOPLE[p].spare && (w.left[p] || w.lost[p]));
  const arc = p => p === 'you' ? { open: 'go', names: 'keep', loop: 'none' }[w.ends.voice] : p === 'ines' ? w.flags.inesPeace ? w.ends.voice === 'names' ? 'keep' : 'go' : 'none' : p === 'noor' ? { all: 'keep', bright: 'none', flood: 'go' }[w.ends.light] : p === 'abe' ? { council: 'keep', warden: 'none', empty: 'go' }[w.ends.law] : w.arcs[p] || 'none';
  const fixed = p => p === 'ines' && w.ends.door === 'sail' ? 'stayed on the quay with the ones the ship left behind. She still runs the desk, the ward and the kettle.' : p === 'noor' && w.ends.light === 'flood' ? 'is building a smaller dam. It has one light on it.' : '';
  return { kind, ...NATIONS[kind], o, m, w, lives: Object.keys(LIVES).map(k => ({ k, title: ENDS[k][w.ends[k]][0], t: LIVES[k][w.ends[k]] })), together: TOGETHER.filter(([c]) => test(c, w)).slice(0, 4).map(x => x[1]),
    people: known.filter(p => !w.lost[p]).map(p => ({ p, arc: arc(p), t: fixed(p) || PEOPLE[p].ep[arc(p)] })), lost: known.filter(p => w.lost[p]).map(p => ({ p, ...w.lost[p] })), towns: w.towns };
}

// ---------- Playing by itself: used by the "play this road for me" button and by the tests ----------
function autoplay(G, road, rng = Math.random, pick = {}) {
  const any = a => a[rng() * a.length | 0];
  if (!G.now) { if (ROADS[road].lead) setOut(G, road); else { const c = candidates(G, road), lead = (pick.lead && c.leads.includes(pick.lead)) ? pick.lead : any(c.leads), rest = c.all.filter(p => p !== lead).sort(() => rng() - .5); setOut(G, road, lead, rest.slice(0, 2)); } }
  for (let guard = 0; guard < 200; guard++) {
    const R = G.now;
    if (R.phase === 'intro') begin(G); else if (R.phase === 'skip') fought(G, rng() < .7);
    else if (R.phase === 'scene') { const o = any(options(G).filter(o => !o.off)); choose(G, o.i, rng() < (o.check?.helper ? .8 : .55)); }
    else if (R.phase === 'told') onward(G); else if (R.phase === 'hold') hold(G, mustStay(R) || rng() < .5 ? any(R.crew) : null);
    else if (R.phase === 'fire') { const t = talkers(G); t.length ? talk(G, any(t), any(['keep', 'go'])) : sleep(G); } else if (R.phase === 'fired') sleep(G);
    else if (R.phase === 'map') drive(G, any(nextStops(R)).id); else if (R.phase === 'end') return finish(G);
  }
  throw Error('A run did not end');
}
if (typeof module !== 'undefined') module.exports = { RULES, ROAD_IDS, INSTITUTIONS, newGame, cloned, earlier, world, worldFor, test, because, isDone, isOpen, isSafe, allDone, candidates, setOut, nextStops, begin, drive, fought, thrown, newTruck, choose, onward, hold, talk, sleep, talkers, finish, nation, autoplay, sceneText, options, mustStay };
