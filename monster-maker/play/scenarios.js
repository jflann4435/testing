// Ready-made situations for playtesters. Each builds a complete game from a fixed seed, so everyone tests the same thing.
import * as E from './engine.js';

const v = (kind, grade = 1) => ({ kind, grade, muddied: false });
// Fill the first monster's parts: { head: [vials], ... }
function build(s, name, parts, make = null) {
  const m = s.monsters[0];
  m.name = name; m.missions = 5;
  for (const k of E.SLOTS) {
    if (make) E.attach(s, m.id, make(s, k).id);
    E.freshPart(s, m.parts[k]).vials = parts[k] || [];
  }
  return m;
}
const shelf = (s, ...kinds) => { s.vials = []; kinds.forEach(k => (Array.isArray(k) ? E.addVial(s, k[0], k[1]) : E.addVial(s, k))); };
const learn = (s, ...kinds) => kinds.forEach(k => { s.grimoire[k] = 1; });
const alien = (s, slot) => { let p; do { p = E.newStarPart(s); } while (p.slot !== slot); return p; };
const SOLID = { head: [v('mars+cinnabar'), v('lead')], body: [v('mars+lead', 2), v('cinnabar')], arms: [v('mars', 2), v('mars+hartshorn')], legs: [v('quicksilver', 2), v('mars+quicksilver')] };
const STRONG = { head: [v('mars+cinnabar', 2), v('lead', 2)], body: [v('mars+lead', 3), v('cinnabar', 2)], arms: [v('mars', 3), v('vitriol+hartshorn', 2)], legs: [v('quicksilver', 3), v('mars+hartshorn', 2)] };

export const SCENARIOS = {
  guided: { name: 'Guided first night', look: 'Follow the prompts as if you had never played. Was anything unclear, or pointing at the wrong thing?', make: () => E.newGame(101, 3, true) },
  mixing: { name: 'Mixing bench', look: 'Every base, some waste, and all five principles. Try pairs, repeats and finished mixtures.', make() {
    const s = E.newGame(102, 7); s.occult = s.star = s.chapel = s.county = s.crater = 1; s.night = 12; s.cash = 2000; s.waste = 3; s.upgrades.supplier = 1;
    shelf(s, ...E.BASE_IDS.flatMap(k => [k, k, k]), 'mars+lead', 'mars+cinnabar'); learn(s, 'mars+lead', 'mars+cinnabar'); return s; } },
  limit: { name: 'Over the limit', look: 'Every part is full. Force another mutagen in. Is the 50/50 warning clear before you commit?', make() {
    const s = E.newGame(103, 3); build(s, 'Overfull', SOLID); shelf(s, 'mars', 'lead', 'vitriol', 'cinnabar+hartshorn'); s.night = 5; return s; } },
  army: { name: 'The army has moved in', where: 'docks', look: 'The Docks are garrisoned. Try waiting, striking elsewhere, or a Distraction in the Suburbs. Then Terrorize three nights running and watch the alarm.', make() {
    const s = E.newGame(104, 7); build(s, 'Big Doris', SOLID); s.night = 8; s.chapel = 6; s.dread.docks = 1; s.dread.oldtown = 1; s.troops = { docks: 10, oldtown: 8 }; s.discovery = 34; s.cash = 300; return s; } },
  push: { name: 'The final push', where: 'oldtown', look: 'Old Town is Abandoned. Make it surrender, and check that a victory in a short game reads well.', make() {
    const s = E.newGame(105, 3); build(s, 'Old Ribs', STRONG); s.night = 13; s.chapel = 6; s.county = 9; s.crater = 12; s.dread.docks = s.dread.suburbs = 3; s.dread.oldtown = 2; s.discovery = 48; s.cash = 450; return s; } },
  chapel: { name: 'The chapel', where: 'chapel', look: 'Candles are lit. Raid it to unlock the Void, then try mixing with Ichor.', make() {
    const s = E.newGame(106, 7); build(s, 'Prudence', { head: [v('cinnabar+hartshorn', 2), v('cinnabar', 2)], body: [v('lead', 3), v('cinnabar+lead', 2)], arms: [v('cinnabar', 2)], legs: [v('quicksilver+lead', 2)] }); s.night = 7; s.chapel = 6; s.cash = 400; return s; } },
  crater: { name: 'The crater', where: 'crater', look: 'Something fell. Raid it to unlock the Star, then attach the alien parts.', make() {
    const s = E.newGame(107, 7); build(s, 'Tolliver', { head: [v('cinnabar', 2)], body: [v('vitriol+lead', 2), v('lead', 3)], arms: [v('cinnabar+lead', 2)], legs: [v('quicksilver', 3), v('quicksilver+lead', 2)] }); s.night = 14; s.chapel = 6; s.county = 10; s.crater = 13; s.dread.docks = 3; s.cash = 500; return s; } },
  rival: { name: 'The rival', where: 'oldtown', look: 'Crake’s creature is in Old Town and you need one more clue. Win the fight, then find the laboratory.', make() {
    const s = E.newGame(108, 7); build(s, 'Mister Tuesday', STRONG); s.night = 18; s.chapel = 6; s.county = 10; s.crater = 13; s.dread.docks = 3; s.dread.oldtown = 1; s.discovery = 30; s.cash = 700;
    s.rival = { since: 9, level: 1, clues: 1, at: 'oldtown', until: 20, next: 0, found: 0, beaten: 0, news: null }; return s; } },
  kaiju: { name: 'Kaiju', where: 'prison', look: 'A monster at full size, and an army that has just brought up siege guns. Is it still worth being this big, and are the Depot and Airfield worth taking first?', make() {
    const s = E.newGame(109, 14); s.occult = 8; s.star = 16; s.chapel = 6; s.county = 9; s.crater = 12; s.night = 30; s.upgrades.tissue = 10;
    build(s, 'Big Doris', { head: [v('cinnabar+starjelly', 2), v('vitriol+starjelly', 2)], body: [v('cauda', 2), v('lead+starjelly', 2)], arms: [v('mars+starjelly', 2), v('hartshorn', 2)], legs: [v('quicksilver+starjelly', 2)] }, alien);
    for (const d of ['docks', 'suburbs', 'hospital', 'farmland']) s.dread[d] = 3; s.dread.prison = 2; s.dread.university = 1; s.troops = { prison: 32, university: 31 }; s.guns = 30; s.alarm = 2; s.discovery = 40; s.cash = 1500; return s; } },
  late: { name: 'Late game, money to spend', where: 'prison', look: 'Plenty of cash. Are the upgrades, reserve stock, favors and Suffusion Bath worth buying?', make() {
    const s = E.newGame(110, 14); build(s, 'Cordelia', STRONG); s.occult = 8; s.star = 16; s.chapel = 6; s.county = 9; s.crater = 12; s.night = 34; s.upgrades.tissue = 10; s.upgrades.supplier = 14; s.cash = 6000; s.discovery = 58;
    for (const d of ['docks', 'suburbs', 'hospital', 'farmland', 'oldtown', 'fairground']) s.dread[d] = 3; s.dread.prison = 1; s.troops = { prison: 36 }; learn(s, 'mars+cinnabar', 'mars+lead', 'lead+starjelly', 'lead+ichor');
    s.rival = { since: 9, level: 3, clues: 3, at: null, until: 0, next: 99, found: 30, beaten: 32, news: null }; return s; } },
  found: { name: 'Almost caught', where: 'suburbs', look: 'Discovery is 92. Lie low or pull it back. Does losing feel fair, and is the ending clear?', make() {
    const s = E.newGame(111, 7); build(s, 'Hush', SOLID); s.night = 16; s.chapel = 6; s.county = 10; s.crater = 13; s.dread.docks = 3; s.dread.hospital = 2; s.discovery = 92; s.cash = 350; return s; } },
};

// Small changes a tester can make to whatever game is running.
export const TWEAKS = {
  cash: { name: 'Add $1,000', run: s => { s.cash += 1000; } },
  calm: { name: 'Discovery −25', run: s => { s.discovery = Math.max(0, s.discovery - 25); } },
  alarm: { name: 'Discovery +25', run: s => { s.discovery = Math.min(99, s.discovery + 25); } },
  vials: { name: 'One of every vial', run: s => { E.knownBases(s).forEach(k => E.addVial(s, k)); } },
  heal: { name: 'Heal everything', run: s => { s.parts.forEach(p => { p.wounded = false; p.unstable = false; }); } },
  open: { name: 'Open the whole map', run: s => { s.chapel ||= s.night; s.county ||= s.night; s.crater ||= s.night; } },
  realms: { name: 'Unlock Void and Star', run: s => { s.occult ||= s.night; s.star ||= s.night; } },
  book: { name: 'Fill the grimoire', run: s => { s.occult ||= s.night; s.star ||= s.night; Object.values(E.KINDS).forEach(k => { if (k.type !== 'base') s.grimoire[k.id] ||= s.night; }); } },
};
