// Monster Maker rules engine. No DOM here: every rule in the design doc lives in this file.
// State is plain JSON, so it can be saved, restored and replayed in tests.

export const STATS = ['strength', 'agility', 'armor', 'damage', 'intelligence', 'grasp'];
export const SLOTS = ['head', 'body', 'arms', 'legs'];
export const PRINCIPLES = ['sulfur', 'mercury', 'salt', 'void', 'star'];

export const BASES = {
  mars: { name: 'Regulus of Mars', short: 'Mars', p: 'sulfur', volatile: false, stats: { strength: 2 } },
  vitriol: { name: 'Oil of Vitriol', short: 'Vitriol', p: 'sulfur', volatile: true, stats: { damage: 2 } },
  cinnabar: { name: 'Cinnabar', short: 'Cinnabar', p: 'mercury', volatile: false, stats: { intelligence: 1, grasp: 1 } },
  quicksilver: { name: 'Quicksilver', short: 'Quicksilver', p: 'mercury', volatile: true, stats: { agility: 2 } },
  lead: { name: 'Sugar of Lead', short: 'Lead', p: 'salt', volatile: false, stats: { armor: 2 } },
  hartshorn: { name: 'Hartshorn', short: 'Hartshorn', p: 'salt', volatile: true, stats: { strength: 1, damage: 1 } },
  ichor: { name: 'Ichor', short: 'Ichor', p: 'void', volatile: true, stats: { damage: 1, intelligence: 1 } },
  starjelly: { name: 'Star Jelly', short: 'Star Jelly', p: 'star', volatile: false, stats: { strength: 1, agility: 1 } },
};
export const BASE_IDS = Object.keys(BASES);
export const EARTHLY = BASE_IDS.filter(k => k !== 'ichor' && k !== 'starjelly');
// Void and Star stay out of every screen until the chapel and the crater give them up.
export const knownBases = s => BASE_IDS.filter(k => (k !== 'ichor' || s.occult) && (k !== 'starjelly' || s.star));
export const realmOpen = (s, x) => (!x.occult || !!s.occult) && (!x.star || !!s.star);

const REACTIONS = {
  'mars+cinnabar': ['Red Lion', { strength: 1, intelligence: 1 }, 'Terrifying'],
  'mars+lead': ['Tincture of Multiplication', { strength: 2, armor: 1, agility: -1 }, 'Huge'],
  'cinnabar+lead': ['Salamander Wool', { armor: 1, grasp: 1 }, 'Fireproof'],
  'mars+quicksilver': ['Spring-Heel Amalgam', { strength: 1, agility: 1 }, 'Leaping'],
  'mars+hartshorn': ['Karkinos Salt', { strength: 1, damage: 1 }, 'Crushing'],
  'vitriol+cinnabar': ['Green Lion', { damage: 1, grasp: 1 }, 'Dissolving'],
  'cinnabar+hartshorn': ['Vespertine', { intelligence: 1, agility: 1 }, 'Echolocating'],
  'vitriol+lead': ['Bezoar Extract', { armor: 1, damage: 1 }, 'Gasproof'],
  'quicksilver+lead': ['Mineral Chameleon', { agility: 1, armor: 1 }, 'Stealthy'],
  'vitriol+quicksilver': ['Fulminate', { damage: 3 }, 'Explosive'],
  'vitriol+hartshorn': ['Myrmidon Acid', { damage: 2, strength: 1 }, 'Devouring'],
  'quicksilver+hartshorn': ['Icarus Salt', { agility: 3 }, 'Winged'],
  'mars+ichor': ['Kraken Gall', { strength: 1, grasp: 2 }, 'Tentacled'],
  'vitriol+ichor': ['Balefire', { damage: 3 }, 'Hexing'],
  'cinnabar+ichor': ['Argus Drops', { intelligence: 2, grasp: 1 }, 'Many-Eyed'],
  'quicksilver+ichor': ['Phantom Spirit', { agility: 3 }, 'Phasing'],
  'lead+ichor': ['Lich Salt', { armor: 2 }, 'Undying'],
  'hartshorn+ichor': ['Black Goat’s Milk', { strength: 1, damage: 2 }, 'Maddening'],
  'mars+starjelly': ['Lodestone Cordial', { strength: 2, grasp: 1 }, 'Magnetic'],
  'vitriol+starjelly': ['Phosphor Mirabilis', { damage: 3 }, 'Irradiating'],
  'cinnabar+starjelly': ['Music of the Spheres', { intelligence: 2, grasp: 1 }, 'Telepathic'],
  'quicksilver+starjelly': ['Comet Wine', { agility: 3 }, 'Levitating'],
  'lead+starjelly': ['Adamant', { armor: 3 }, 'Crystalline'],
  'hartshorn+starjelly': ['Changeling Salt', { strength: 1, damage: 1, agility: 1 }, 'Shapeshifting'],
  'ichor+starjelly': ['The Wrong Colour', { damage: 2, intelligence: 2 }, 'Unearthly'],
};
const ELIXIRS = { 'mars+vitriol': 'Elixir of Sulfur', 'cinnabar+quicksilver': 'Elixir of Mercury', 'lead+hartshorn': 'Elixir of Salt' };

export const pairKey = (a, b) => (BASE_IDS.indexOf(a) <= BASE_IDS.indexOf(b) ? `${a}+${b}` : `${b}+${a}`);

// KINDS: every mutagen that can exist, by id.
export const KINDS = {};
for (const id of BASE_IDS) {
  const b = BASES[id];
  KINDS[id] = { id, name: b.name, type: 'base', from: [id], principles: [b.p], volatile: b.volatile, stats: b.stats, tags: [] };
}
for (let i = 0; i < BASE_IDS.length; i++) for (let j = i + 1; j < BASE_IDS.length; j++) {
  const [a, b] = [BASE_IDS[i], BASE_IDS[j]], id = `${a}+${b}`, A = BASES[a], B = BASES[b];
  const common = { id, from: [a, b], principles: PRINCIPLES.filter(p => p === A.p || p === B.p), volatile: A.volatile && B.volatile };
  if (ELIXIRS[id]) {
    const stats = { ...A.stats };
    for (const k in B.stats) stats[k] = (stats[k] || 0) + B.stats[k];
    KINDS[id] = { ...common, name: ELIXIRS[id], type: 'elixir', stats, tags: [] };
  } else {
    const [name, stats, tag] = REACTIONS[id];
    KINDS[id] = { ...common, name, type: 'reaction', stats, tags: [tag] };
  }
}
export const GREAT = {
  nigredo: { name: 'Nigredo', title: 'the Blackening', from: ['vitriol+cinnabar', 'vitriol+hartshorn'], stats: { damage: 3, grasp: 1, strength: 1 }, tags: ['Dissolving', 'Devouring'], perk: 'Wounds heal free each night' },
  albedo: { name: 'Albedo', title: 'the Whitening', from: ['quicksilver+lead', 'cinnabar+hartshorn'], stats: { agility: 2, armor: 1, intelligence: 1 }, tags: ['Stealthy', 'Echolocating'], perk: 'Missions add half the usual discovery' },
  rubedo: { name: 'Rubedo', title: 'the Reddening', from: ['mars+lead', 'mars+cinnabar'], stats: { strength: 4 }, tags: ['Huge', 'Terrifying'], perk: 'Colossal: Huge and Terrifying at once' },
  citrinitas: { name: 'Citrinitas', title: 'the Yellowing', from: ['lead+ichor', 'hartshorn+ichor'], stats: { armor: 2, intelligence: 2, strength: 2 }, tags: ['Undying', 'Maddening'], perk: 'It wears a crown nobody gave it', occult: true },
  cauda: { name: 'Cauda Pavonis', title: 'the Peacock’s Tail', from: ['mars+starjelly', 'lead+starjelly'], stats: { strength: 3, armor: 3 }, tags: ['Huge', 'Crystalline'], perk: 'Star flesh that never stops growing', star: true },
};
for (const id in GREAT) {
  const g = GREAT[id], ps = new Set(g.from.flatMap(k => KINDS[k].principles));
  KINDS[id] = { id, name: g.name, type: 'great', from: g.from, principles: PRINCIPLES.filter(p => ps.has(p)), volatile: false, stats: g.stats, tags: g.tags, perk: g.perk };
}

export const FLAW = { sulfur: 'Flammable', mercury: 'Skittish', salt: 'Brittle', void: 'Unhallowed', star: 'Luminous' };
export const FLAWS = ['Flammable', 'Skittish', 'Brittle', 'Unhallowed', 'Luminous', 'Shambling'];
export const DREAD_TAGS = ['Terrifying', 'Huge', 'Devouring', 'Maddening', 'Unearthly'];
export const isOccult = kind => KINDS[kind].principles.includes('void');

export const SLOT_INFO = {
  head: { name: 'Head', stats: { intelligence: 2 }, affinity: null },
  body: { name: 'Body', stats: { armor: 2, strength: 1 }, affinity: 'salt' },
  arms: { name: 'Arms', stats: { strength: 1, damage: 1, grasp: 2 }, affinity: 'sulfur' },
  legs: { name: 'Legs', stats: { agility: 2 }, affinity: 'mercury' },
};
// Manifested parts come from the chapel. They favor Void, hold one more mutagen, and are hard to hide.
export const OCCULT_INFO = {
  head: { name: 'Crowned Head', stats: { intelligence: 4, damage: 1 } },
  body: { name: 'Hollow Idol', stats: { armor: 3, strength: 2 } },
  arms: { name: 'Grasping Coils', stats: { strength: 2, damage: 1, grasp: 4 } },
  legs: { name: 'Creeping Mass', stats: { agility: 4 } },
};
// Star-grown parts come from the crater. They favor Star and regrow their own wounds overnight.
export const STAR_INFO = {
  head: { name: 'Lantern Skull', stats: { intelligence: 3, agility: 1 } },
  body: { name: 'Chitin Hull', stats: { armor: 4, strength: 1 } },
  arms: { name: 'Mantis Scythes', stats: { damage: 3, strength: 2, grasp: 2 } },
  legs: { name: 'Strider Stilts', stats: { agility: 3, strength: 1 } },
};
export const originOf = p => (p.occult ? OCCULT_INFO : p.star ? STAR_INFO : SLOT_INFO)[p.slot];
export const ORIGINS = {
  strength: 'Dockhand', agility: 'Dancer', armor: 'Boxer', damage: 'Butcher', intelligence: 'Professor', grasp: 'Surgeon',
};

export const SYMPATHIES = {
  nightterror: { name: 'Night Terror', needs: ['Echolocating', 'Winged'], text: 'Also counts as Terrifying and Stealthy.' },
  boogeyman: { name: 'Boogeyman', needs: ['Stealthy', 'Terrifying'], text: 'Terrorize adds half the usual discovery.' },
  furnace: { name: 'Walking Furnace', needs: ['Fireproof', 'Explosive'], text: 'Damage +3 and ignores Flammable.' },
  glutton: { name: 'Glutton', needs: ['Devouring', 'Gasproof'], text: 'Every success also brings home one part.' },
  ambusher: { name: 'Ambusher', needs: ['Leaping', 'Crushing'], text: 'Strength +3.' },
  toobig: { name: 'Too Big', discord: true, needs: ['Huge', 'Stealthy|Winged'], text: 'Huge cancels Stealthy and Winged.' },
  leaking: { name: 'Leaking', discord: true, needs: ['Explosive', 'Dissolving'], text: 'Takes a wound after every mission.' },
  deafened: { name: 'Deafened', discord: true, needs: ['Echolocating', 'Explosive'], text: 'Loses Echolocating, Intelligence −2.' },
  dreamer: { name: 'The Dreamer', occult: true, needs: ['Many-Eyed', 'Maddening'], text: 'Damage +3 and Intelligence +3.' },
  avatar: { name: 'Avatar', occult: true, needs: ['Four manifested parts'], text: 'Counts as Huge and Maddening.' },
  solid: { name: 'Too Solid', occult: true, discord: true, needs: ['Huge', 'Phasing'], text: 'Huge cancels Phasing.' },
  kaiju: { name: 'Kaiju', star: true, needs: ['Huge', 'Two star-grown parts'], text: 'Strength +5, Damage +5, also Terrifying. Soldiers can’t stop it, until the army builds guns that can. Discovery +3 per mission.' },
  chorus: { name: 'Choir of One', star: true, needs: ['Telepathic', 'Echolocating'], text: 'Intelligence +5.' },
  coilgun: { name: 'Coil Gun', star: true, needs: ['Magnetic', 'Explosive'], text: 'Damage +4.' },
  fracture: { name: 'Fracture', star: true, discord: true, needs: ['Crystalline', 'Crushing'], text: 'Loses Crystalline, Armor −3.' },
};

export const DISTRICTS = {
  docks: { name: 'Docks', goal: 'capture', title: 'The night shift', tests: ['strength', 'agility'], diff: 6, helps: ['Crushing', 'Stealthy'], hurts: ['Shambling'], grasp: 0, pay: 120, reward: '2 body parts' },
  oldtown: { name: 'Old Town', goal: 'terrorize', title: 'Clear the tenants', tests: ['strength', 'damage'], diff: 7, helps: ['Terrifying', 'Devouring', 'Huge'], hurts: ['Flammable'], grasp: 0, pay: 120, reward: 'Dread +1, $40' },
  suburbs: { name: 'Suburbs', goal: 'distraction', title: 'Something on Maple Street', tests: ['agility', 'intelligence'], diff: 7, helps: ['Winged', 'Terrifying'], hurts: ['Shambling', 'Brittle'], grasp: 0, pay: 120, reward: 'Discovery −12' },
  university: { name: 'University', goal: 'raid', title: 'The locked cabinet', tests: ['intelligence', 'grasp'], diff: 9, helps: ['Dissolving', 'Echolocating'], hurts: ['Explosive', 'Skittish'], grasp: 4, pay: 120, reward: '3 vials and a clue' },
  hospital: { name: 'Hospital', goal: 'capture', title: 'Fresh arrivals', tests: ['agility', 'grasp'], diff: 9, helps: ['Stealthy', 'Leaping'], hurts: ['Terrifying', 'Skittish'], grasp: 3, pay: 120, reward: '2 choice body parts' },
  financial: { name: 'Financial District', goal: 'raid', title: 'The bearer bonds', tests: ['agility', 'grasp'], diff: 12, helps: ['Winged', 'Leaping'], hurts: ['Huge', 'Brittle'], grasp: 4, pay: 180, reward: '$150' },
  chemical: { name: 'Chemical Works', goal: 'raid', title: 'Past the flamethrowers', tests: ['armor', 'strength'], diff: 14, helps: ['Fireproof', 'Gasproof'], hurts: ['Flammable'], grasp: 3, pay: 180, reward: '3 grade II vials' },
  army: { name: 'Army Depot', goal: 'terrorize', title: 'Show of force', tests: ['damage', 'armor'], diff: 18, helps: ['Huge', 'Explosive', 'Fireproof'], hurts: ['Flammable', 'Brittle'], grasp: 0, pay: 240, reward: 'Dread +1, $40' },
  fairground: { name: 'Fairground', county: true, goal: 'distraction', title: 'The late show', tests: ['agility', 'intelligence'], diff: 12, helps: ['Leaping', 'Terrifying'], hurts: ['Shambling', 'Skittish'], grasp: 0, pay: 180, reward: 'Discovery −16' },
  farmland: { name: 'Farmland', county: true, goal: 'capture', title: 'Prize livestock', tests: ['strength', 'grasp'], diff: 13, helps: ['Crushing', 'Huge'], hurts: ['Explosive', 'Flammable'], grasp: 4, pay: 180, reward: '2 choice body parts' },
  observatory: { name: 'Observatory', county: true, goal: 'raid', title: 'The last photograph', tests: ['intelligence', 'agility'], diff: 15, helps: ['Echolocating', 'Stealthy'], hurts: ['Huge', 'Explosive'], grasp: 4, pay: 180, reward: '3 grade II vials and a clue' },
  prison: { name: 'Prison', county: true, goal: 'capture', title: 'Volunteers', tests: ['strength', 'armor'], diff: 17, helps: ['Terrifying', 'Dissolving'], hurts: ['Skittish', 'Brittle'], grasp: 3, pay: 240, reward: '3 choice body parts' },
  power: { name: 'Power Station', county: true, goal: 'raid', title: 'Borrowed lightning', tests: ['armor', 'intelligence'], diff: 17, helps: ['Fireproof', 'Leaping'], hurts: ['Flammable', 'Skittish'], grasp: 4, pay: 240, reward: '$300' },
  airfield: { name: 'Airfield', county: true, goal: 'terrorize', title: 'Ground the fleet', tests: ['damage', 'agility'], diff: 22, helps: ['Winged', 'Explosive', 'Huge'], hurts: ['Flammable', 'Brittle'], grasp: 0, pay: 300, reward: 'Dread +1, $40' },
};
export const DISTRICT_IDS = Object.keys(DISTRICTS);
// The chapel and the crater are places on the map but not districts: they cannot be terrorized and never count toward winning.
DISTRICTS.chapel = { name: 'Drowned Chapel', goal: 'raid', title: 'The midnight service', tests: ['intelligence', 'armor'], diff: 10, helps: ['Stealthy', 'Echolocating'], hurts: ['Flammable', 'Skittish'], grasp: 3, pay: 0, reward: '2 Ichor and a manifested part' };
DISTRICTS.crater = { name: 'The Crater', goal: 'raid', title: 'What fell', tests: ['armor', 'agility'], diff: 16, helps: ['Gasproof', 'Fireproof'], hurts: ['Brittle', 'Shambling'], grasp: 4, pay: 0, reward: '2 Star Jelly and a star-grown part' };
DISTRICTS.crake = { name: 'Crake’s Laboratory', goal: 'raid', title: 'Professional courtesy', tests: ['intelligence', 'strength'], diff: 24, helps: ['Stealthy', 'Dissolving', 'Echolocating'], hurts: ['Skittish', 'Flammable'], grasp: 4, pay: 0, reward: 'Everything Crake owns' };
export const PLACES = [...DISTRICT_IDS, 'chapel', 'crater', 'crake'];
export const isDistrict = d => DISTRICT_IDS.includes(d);
// Occult tags and where they matter, added once the player has met the Void.
const OCCULT_AT = {
  docks: [['Tentacled'], []], hospital: [['Tentacled'], ['Unhallowed']], university: [['Many-Eyed'], []], financial: [['Phasing'], []],
  chemical: [['Phasing', 'Hexing'], []], army: [['Hexing', 'Maddening'], []], oldtown: [['Maddening'], ['Unhallowed']], suburbs: [['Many-Eyed'], []],
  chapel: [['Many-Eyed', 'Unhallowed'], []], crater: [['Phasing'], ['Unhallowed']],
  crake: [['Phasing', 'Hexing'], []], fairground: [['Maddening'], []], farmland: [['Tentacled'], []], observatory: [['Many-Eyed'], []], prison: [['Phasing', 'Hexing'], []],
  power: [['Undying'], []], airfield: [['Tentacled', 'Hexing'], []],
};
// The same for Star tags, once something has been carried out of the crater.
const STAR_AT = {
  docks: [['Magnetic'], ['Luminous']], hospital: [['Shapeshifting'], ['Irradiating']], university: [['Telepathic'], []], financial: [['Magnetic', 'Levitating'], ['Luminous']],
  chemical: [['Crystalline'], []], army: [['Magnetic', 'Irradiating'], []], oldtown: [['Irradiating'], []], suburbs: [['Shapeshifting', 'Levitating'], []],
  crake: [['Shapeshifting', 'Telepathic'], ['Luminous']], fairground: [['Shapeshifting', 'Luminous'], []], farmland: [['Levitating'], ['Irradiating']], observatory: [['Telepathic'], ['Luminous']], prison: [['Telepathic'], []],
  power: [['Magnetic', 'Crystalline'], []], airfield: [['Levitating', 'Magnetic'], []], chapel: [['Unearthly'], ['Luminous']], crater: [['Luminous', 'Irradiating'], []],
};
export const DREAD = ['Calm', 'Uneasy', 'Abandoned', 'Surrendered'];
export const TERROR_STEP = [3, 9, 18];
export const HEAT = { terrorize: 8, raid: 5, capture: 4, distraction: 0, duel: 3 };

export const PRICES = { vial: 50, ichor: 80, starjelly: 90, part: 30, heal: 30, vialsPerNight: 3 };
export const UPGRADES = {
  tissue: { name: 'Stabilized Tissue', cost: 400, text: 'Parts hold 3 mutagens.' },
  sutures: { name: 'Living Sutures', cost: 900, text: 'Parts hold 4 mutagens. Needs Stabilized Tissue first.', needs: 'tissue' },
  alembic: { name: 'Alembic', cost: 250, text: 'Mixes with one Volatile never come out muddied.' },
  address: { name: 'False Address', cost: 300, text: 'Discovery −25, once per game.' },
  pens: { name: 'Holding Pens', cost: 500, text: 'Send up to three monsters together.' },
  vessels: { name: 'Second Heart', cost: 1600, text: 'Parts hold 5 mutagens. Needs Living Sutures first.', needs: 'sutures' },
  supplier: { name: 'Second Supplier', cost: 350, text: 'Buy up to 6 vials a night, and opens the reserve stock of grade II and III.' },
  bath: { name: 'Suffusion Bath', cost: 1800, text: 'Soak a whole monster in one mutagen. It counts double and uses no slot.', needs: 'tissue' },
  colonel: { name: 'Bribed Colonel', cost: 600, text: 'The army leaves each district a night sooner.' },
};
export const SUFFUSE_FEE = 150;
// Favors that can be bought once a night. Each costs more every time. They open with the county.
export const FAVORS = {
  press: { name: 'A Word with the Press', base: 300, step: 200, text: 'Discovery −10.' },
  orders: { name: 'Forged Orders', base: 350, step: 150, text: 'Sends the battalion with the longest stay home.' },
  collection: { name: 'Private Collection', base: 200, step: 50, text: 'A fine body part, +3 to one stat, for the slot you have fewest of.' },
};
// Crake, the rival. Only in games longer than three districts.
export const RIVAL = { night: 9, stay: 3, rest: 5, clues: 2, crowd: 5, diff: 12, perLevel: 4 };
export const MAX_MONSTERS = 3;
export const WIN_DISTRICTS = 3;
export const GOALS = [3, 7, 14];   // short game, campaign, everything
export const SURRENDER_RELIEF = 20;
// The army answers every Terrorize by moving a battalion in. It has a limited number of them.
// It digs in harder with every district you hold.
export const ARMY = { nights: 3, terrorize: 8, perDistrict: 2, most: 24, other: 4, gunsAfter: 2, gunsCap: 70 };
// The alarm: every Terrorize raises it, every other night lets it settle. It follows you to every district.
export const ALARM = { most: 4, each: 2, kaiju: 2, march: 3, settle: 2 };
export const alarmForce = s => (battalions(s) ? ALARM.each * Math.max(0, s.alarm - 1) : 0);
export const gunsReady = s => !!s.guns && s.guns <= s.night && s.dread.army < 3;   // siege guns, built once the army has seen a Kaiju
export const bombersFly = s => !!s.county && s.dread.airfield < 3;
export const armyForce = s => Math.min(ARMY.most, ARMY.terrorize + ARMY.perDistrict * surrendered(s));
export const TRIBUTE = { each: 50, most: 200 };
export const vialsPerNight = s => (s.upgrades.supplier ? 6 : PRICES.vialsPerNight);
export const CHAPEL_NIGHT = 6;
export const COUNTY_NIGHT = 14;

/* ---------- random numbers, kept in the state so a run can be replayed ---------- */
export function rand(s) {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (s, a) => a[Math.floor(rand(s) * a.length)];
const uid = s => ++s.ids;

/* ---------- vials and mixing ---------- */
export function addVial(s, kind, grade = 1, muddied = false) {
  const v = { id: uid(s), kind, grade, muddied };
  s.vials.push(v);
  return v;
}
const removeVial = (s, id) => s.vials.splice(s.vials.findIndex(v => v.id === id), 1)[0];

// What a mutagen adds before affinity: grade multiplies, muddied halves gains.
export function vialStats(v) {
  const out = {};
  for (const [k, n] of Object.entries(KINDS[v.kind].stats)) {
    let x = n * v.grade;
    if (v.muddied && x > 0) x = Math.floor(x / 2);
    if (x) out[k] = x;
  }
  return out;
}

// The rule a pair falls under, before any dice. `known` results are decided by the caller.
export function planMix(a, b) {
  const A = KINDS[a.kind], B = KINDS[b.kind];
  const muddied = a.muddied || b.muddied;
  if (a.kind === b.kind) {
    if (a.grade !== b.grade) return { ok: false, why: 'Two vials of the same mutagen only mix at the same grade.' };
    if (a.grade === 3) return { ok: false, why: 'Grade III is as strong as it gets.' };
    return { ok: true, rule: 'refine', kind: a.kind, grade: a.grade + 1, muddied };
  }
  if (A.type === 'base' && B.type === 'base') {
    const kind = pairKey(a.kind, b.kind);
    return { ok: true, rule: KINDS[kind].type, kind, grade: Math.min(a.grade, b.grade), muddied };
  }
  if (A.type === 'base' || B.type === 'base') {
    const [big, small] = A.type === 'base' ? [b, a] : [a, b];
    if (KINDS[big.kind].from.includes(small.kind)) {
      if (big.grade === 3) return { ok: false, why: 'Grade III is as strong as it gets.' };
      return { ok: true, rule: 'fortify', kind: big.kind, grade: big.grade + 1, muddied: big.muddied };
    }
    return { ok: true, rule: 'foreign', kind: big.kind, grade: big.grade, muddied: true };
  }
  const great = Object.keys(GREAT).find(g => GREAT[g].from.includes(a.kind) && GREAT[g].from.includes(b.kind));
  if (great) return { ok: true, rule: 'great', kind: great, grade: Math.min(a.grade, b.grade), muddied };
  return { ok: true, rule: 'clash', kind: null };
}

// Odds of each way a mix can turn out.
export function mixRisk(s, a, b, useWaste) {
  const n = (KINDS[a.kind].volatile ? 1 : 0) + (KINDS[b.kind].volatile ? 1 : 0);
  if (useWaste || n === 0 || (s.guide === 1 && !s.tally.mixes && n === 1)) return { waste: 0, muddied: 0, boost: 0, volatile: n };
  if (n === 1) return { waste: 0, muddied: s.upgrades.alembic ? 0 : 0.15, boost: 0, volatile: n };
  return { waste: 0.25, muddied: 0, boost: 0.25, volatile: n };
}

export const discoveryKey = plan => (plan.rule === 'refine' || !plan.kind || KINDS[plan.kind].type === 'base' ? null : plan.kind);

export function mix(s, idA, idB, useWaste = false) {
  const a = s.vials.find(v => v.id === idA), b = s.vials.find(v => v.id === idB);
  if (!a || !b || a === b) return { ok: false, why: 'Pick two vials.' };
  const plan = planMix(a, b);
  if (!plan.ok) return plan;
  if (useWaste && s.waste < 1) return { ok: false, why: 'You have no Caput Mortuum.' };
  const risk = mixRisk(s, a, b, useWaste);
  removeVial(s, idA); removeVial(s, idB);
  if (useWaste) s.waste--;
  s.tally.mixes++;
  const r = rand(s);
  const pair = [a.kind, b.kind].sort().join(' ');
  if (!plan.kind) { s.waste++; s.tally.waste++; s.clashes[pair] = true; return { ok: true, rule: plan.rule, vial: null, outcome: 'waste' }; }
  if (r < risk.waste) { s.waste++; s.tally.waste++; return { ok: true, rule: plan.rule, vial: null, outcome: 'waste', byChance: true }; }
  let { grade, muddied } = plan, outcome = 'clean';
  if (r < risk.waste + risk.muddied) { if (!muddied) outcome = 'muddied'; muddied = true; }
  else if (r >= 1 - risk.boost && grade < 3) { grade++; outcome = 'boosted'; }
  const vial = addVial(s, plan.kind, grade, muddied);
  const isNew = KINDS[plan.kind].type !== 'base' && !s.grimoire[plan.kind];
  if (isNew) s.grimoire[plan.kind] = s.night;
  return { ok: true, rule: plan.rule, vial, outcome, isNew };
}

/* ---------- parts ---------- */
export const capacity = (s, part) => (s.upgrades.vessels ? 5 : s.upgrades.sutures ? 4 : s.upgrades.tissue ? 3 : 2) + (part?.occult ? 1 : 0);

export function newPart(s, slot = pick(s, SLOTS), quality = 0) {
  const p = { id: uid(s), slot, bonus: null, amount: quality, name: `Plain ${slot}`, vials: [], wounded: false, unstable: false };
  if (quality) { p.bonus = pick(s, STATS); p.name = `${ORIGINS[p.bonus]}’s ${slot}`; }
  s.parts.push(p);
  return p;
}

export function newManifest(s, slot = pick(s, SLOTS)) {
  const p = { id: uid(s), slot, bonus: null, amount: 0, name: OCCULT_INFO[slot].name, occult: true, vials: [], wounded: false, unstable: false };
  s.parts.push(p);
  return p;
}

export function newStarPart(s) {   // whichever slot you have fewest of
  const have = k => s.parts.filter(p => p.star && p.slot === k).length, low = Math.min(...SLOTS.map(have));
  const slot = pick(s, SLOTS.filter(k => have(k) === low));
  const p = { id: uid(s), slot, bonus: null, amount: 0, name: STAR_INFO[slot].name, star: true, vials: [], wounded: false, unstable: false };
  s.parts.push(p);
  return p;
}

export function partInfo(p) {
  const stats = {}, tags = new Set(), seen = new Set(), raised = new Set();
  const origin = originOf(p);
  for (const k of STATS) stats[k] = origin.stats[k] || 0;
  if (p.bonus) stats[p.bonus] += p.amount;
  const affinity = p.occult ? 'void' : p.star ? 'star' : SLOT_INFO[p.slot].affinity || (p.vials[0] ? KINDS[p.vials[0].kind].principles[0] : null);
  for (const v of p.vials) {
    const kind = KINDS[v.kind], gains = vialStats(v);
    kind.principles.forEach(x => seen.add(x));
    kind.tags.forEach(t => tags.add(t));
    for (const [k, n] of Object.entries(kind.stats)) {
      stats[k] += gains[k] || 0;
      if (n > 0) { raised.add(k); if (kind.principles.includes(affinity)) stats[k] += 1; }
    }
  }
  let state = null, flaw = null;
  if (p.vials.length > 1) {
    if (seen.size === 1) {
      state = 'excess';
      const top = STATS.filter(k => raised.has(k)).reduce((a, b) => (stats[b] > stats[a] ? b : a));
      stats[top] += 2;
      flaw = FLAW[[...seen][0]];
      tags.add(flaw);
    } else if (seen.size === 3) { state = 'balance'; raised.forEach(k => stats[k]++); }
    else if (seen.size === 4) { state = 'communion'; raised.forEach(k => { stats[k] += 2; }); flaw = FLAW[seen.has('void') ? 'void' : 'star']; tags.add(flaw); }
    else if (seen.size === 5) { state = 'quintessence'; raised.forEach(k => { stats[k] += 3; }); }
    else state = 'settled';
  }
  if (p.wounded) for (const k of STATS) stats[k] = Math.floor(stats[k] / 2);
  return { stats, tags: [...tags], state, flaw, affinity, principles: [...seen] };
}

export const freshPart = (s, id) => s.parts.find(p => p.id === id);

export function injectCheck(s, part) {
  const cap = capacity(s, part), n = part.vials.length;
  if (n < cap) return { ok: true, forced: false };
  if (n === cap && !part.unstable) return { ok: true, forced: true };
  return { ok: false, why: part.unstable ? 'Unstable. It can’t take any more.' : 'Full.' };
}

export function inject(s, vialId, partId) {
  const part = freshPart(s, partId), check = injectCheck(s, part);
  if (!check.ok) return check;
  const vial = removeVial(s, vialId);
  s.tally.injections++;
  if (check.forced) {
    s.tally.forced++;
    if (rand(s) < 0.5) {
      destroyPart(s, partId); s.waste++; s.tally.dissolved++;
      return { ok: true, forced: true, dissolved: true };
    }
    part.unstable = true;
  }
  part.vials.push({ kind: vial.kind, grade: vial.grade, muddied: vial.muddied });
  noteSympathies(s);
  return { ok: true, forced: check.forced, dissolved: false };
}

function destroyPart(s, id) {
  s.parts = s.parts.filter(p => p.id !== id);
  for (const m of s.monsters) for (const k of SLOTS) if (m.parts[k] === id) m.parts[k] = null;
}

export function heal(s, partId) {
  const p = freshPart(s, partId);
  if (!p.wounded || s.cash < PRICES.heal) return false;
  s.cash -= PRICES.heal; p.wounded = false;
  return true;
}

/* ---------- monsters ---------- */
export const NAMES = ['Gerald', 'Mrs. Pocket', 'Big Doris', 'Leftovers', 'Uncle Hem', 'Prudence', 'Mister Tuesday', 'Ambrose', 'Sweet Agnes', 'Lumpkin', 'Cordelia', 'Second Gerald', 'Old Ribs', 'Beatrix', 'Hush', 'Tolliver', 'Marrow', 'Dear Edith'];

export function addMonster(s) {
  if (s.monsters.length >= MAX_MONSTERS) return null;
  const used = new Set(s.monsters.map(m => m.name));
  const m = { id: uid(s), name: pick(s, NAMES.filter(n => !used.has(n))), parts: { head: null, body: null, arms: null, legs: null }, missions: 0 };
  s.monsters.push(m);
  return m;
}
export const shelf = s => { const used = new Set(s.monsters.flatMap(m => Object.values(m.parts))); return s.parts.filter(p => !used.has(p.id)); };
export const isWhole = m => SLOTS.every(k => m.parts[k]);

export function attach(s, monsterId, partId) {
  const m = s.monsters.find(x => x.id === monsterId), p = freshPart(s, partId);
  m.parts[p.slot] = partId;
  noteSympathies(s);
}
export function detach(s, monsterId, slot) { s.monsters.find(x => x.id === monsterId).parts[slot] = null; }
export function dismantle(s, monsterId) { s.monsters = s.monsters.filter(m => m.id !== monsterId); }

export function sympathiesOf(tagsByPart) {
  const holders = t => tagsByPart.map((tags, i) => (t.split('|').some(x => tags.includes(x)) ? i : -1)).filter(i => i >= 0);
  return Object.keys(SYMPATHIES).filter(id => {
    if (id === 'avatar' || id === 'kaiju') return false;   // judged by parts, not tags
    const [a, b] = SYMPATHIES[id].needs.map(holders);
    return a.some(i => b.some(j => j !== i));   // the two tags must sit on different parts
  });
}

export function monsterInfo(s, m) { return infoFromParts(SLOTS.map(k => m.parts[k] && freshPart(s, m.parts[k])).filter(Boolean), m.suffusion); }

export function infoFromParts(parts, bath = null) {
  const stats = Object.fromEntries(STATS.map(k => [k, 0])), infos = parts.map(partInfo), tags = new Set();
  infos.forEach(i => { STATS.forEach(k => { stats[k] += i.stats[k]; }); i.tags.forEach(t => tags.add(t)); });
  const soak = bath ? KINDS[bath.kind].tags : [];
  if (bath) { for (const [k, n] of Object.entries(vialStats(bath))) stats[k] += n * 2; soak.forEach(t => tags.add(t)); }
  const legs = parts.find(p => p.slot === 'legs');
  if (legs && !legs.vials.length) tags.add('Shambling');
  const sym = sympathiesOf([...infos.map(i => i.tags), soak]);
  const occult = parts.filter(p => p.occult).length, star = parts.filter(p => p.star).length;
  if (occult === 4) { sym.push('avatar'); tags.add('Huge'); tags.add('Maddening'); }
  const kinds = new Set([...parts.flatMap(p => p.vials.map(v => v.kind)), bath?.kind]);
  if (sym.includes('nightterror')) { tags.add('Terrifying'); tags.add('Stealthy'); }
  if (sym.includes('furnace')) { stats.damage += 3; tags.delete('Flammable'); }
  if (sym.includes('ambusher')) stats.strength += 3;
  if (sym.includes('deafened')) { tags.delete('Echolocating'); stats.intelligence -= 2; }
  if (sym.includes('dreamer')) { stats.damage += 3; stats.intelligence += 3; }
  if (tags.has('Huge')) { tags.delete('Stealthy'); tags.delete('Winged'); tags.delete('Phasing'); }   // one part or many, Huge is never subtle
  if (sym.includes('chorus')) stats.intelligence += 5;
  if (sym.includes('coilgun')) stats.damage += 4;
  if (sym.includes('fracture')) { tags.delete('Crystalline'); stats.armor -= 3; }
  if (star >= 2 && tags.has('Huge')) { sym.push('kaiju'); tags.add('Terrifying'); stats.strength += 5; stats.damage += 5; }
  for (const k of STATS) stats[k] = Math.max(0, stats[k]);
  return { stats, tags: [...tags], sympathies: sym, regenerates: kinds.has('nigredo'), quiet: kinds.has('albedo'), occult };
}

// Whole-body suffusion: one mutagen for the entire monster. A new soak replaces the old one.
export function suffuseCheck(s, m) {
  if (!s.upgrades.bath) return { ok: false, why: 'Needs a Suffusion Bath' };
  if (!m || !isWhole(m)) return { ok: false, why: 'Needs a whole monster' };
  if (s.cash < SUFFUSE_FEE) return { ok: false, why: `$${SUFFUSE_FEE - s.cash} short` };
  return { ok: true };
}
export function suffuse(s, vialId, monsterId) {
  const m = s.monsters.find(x => x.id === monsterId);
  if (!suffuseCheck(s, m).ok || !s.vials.some(v => v.id === vialId)) return false;
  s.cash -= SUFFUSE_FEE;
  const { kind, grade, muddied } = removeVial(s, vialId);
  m.suffusion = { kind, grade, muddied };
  noteSympathies(s);
  return true;
}

function noteSympathies(s) {
  for (const m of s.monsters) if (isWhole(m)) for (const id of monsterInfo(s, m).sympathies) if (!s.sympathies[id]) { s.sympathies[id] = s.night; s.fresh.push(id); }
}

export function packInfo(s, ids) {
  const infos = ids.map(id => monsterInfo(s, s.monsters.find(m => m.id === id)));
  const stats = {}, tags = new Set();
  for (const k of STATS) stats[k] = Math.max(...infos.map(i => i.stats[k])) + infos.length - 1;
  infos.forEach(i => i.tags.forEach(t => tags.add(t)));
  const sympathies = [...new Set(infos.flatMap(i => i.sympathies))];
  return { stats, tags: [...tags], sympathies, quiet: infos.every(i => i.quiet), occult: infos.reduce((n, i) => n + i.occult, 0), count: ids.length };
}

/* ---------- missions ---------- */
export const alertLevel = s => (s.discovery >= 75 ? 3 : s.discovery >= 50 ? 2 : s.discovery >= 25 ? 1 : 0);

// Which places can be visited. The county opens after the first surrender, or two weeks in.
export const isOpen = (s, d) => (d === 'chapel' ? !!s.chapel : d === 'crater' ? !!s.crater : d === 'crake' ? !!s.rival?.found && s.rival.found <= s.night && !s.rival.beaten : !DISTRICTS[d].county || !!s.county);
export const troopsIn = (s, d) => (s.troops[d] >= s.night ? s.troops[d] - s.night + 1 : 0);
export const battalions = s => [2, 2, 1, 0][s.dread.army] + (s.county && s.dread.airfield < 3 ? 1 : 0);
export const garrisons = s => DISTRICT_IDS.filter(d => troopsIn(s, d)).sort((a, b) => s.troops[a] - s.troops[b]);
const HOME = ['army', 'airfield'];   // the bases themselves are never reinforced
function deploy(s, d) {   // called after a Terrorize, before the night ends
  if (s.dread[d] >= 3) delete s.troops[d];
  const n = battalions(s), left = [];
  if (n && !HOME.includes(d) && s.dread[d] < 3) s.troops[d] = s.night + ARMY.nights - (s.upgrades.colonel ? 1 : 0);
  const out = DISTRICT_IDS.filter(x => s.troops[x] > s.night).sort((a, b) => s.troops[a] - s.troops[b]);
  while (out.length > n) { const x = out.find(y => y !== d) || out[0]; out.splice(out.indexOf(x), 1); delete s.troops[x]; left.push(x); }
  return { to: s.troops[d] > s.night ? d : null, until: s.troops[d], left };
}

// Once the alarm is high, idle battalions stop waiting for you. They guard whatever is closest to surrendering.
function march(s) {
  const moved = [];
  if (s.alarm < ALARM.march) return moved;
  const nights = ARMY.nights - (s.upgrades.colonel ? 1 : 0);
  let idle = battalions(s) - garrisons(s).length;
  const next = DISTRICT_IDS.filter(d => s.dread[d] > 0 && s.dread[d] < 3 && isOpen(s, d) && !HOME.includes(d) && !troopsIn(s, d)).sort((a, b) => s.dread[b] - s.dread[a]);
  for (const d of next) if (idle-- > 0) { s.troops[d] = s.night + nights - 1; moved.push(d); }
  return moved;
}

export function missionsIn(s, d) {
  const D = DISTRICTS[d], dread = s.dread[d], known = s.learned[d] + alertLevel(s) * 2, out = [], held = troopsIn(s, d) > 0;
  if (dread >= 3 || !isOpen(s, d)) return out;
  const more = [s.occult && OCCULT_AT[d], s.star && STAR_AT[d]].filter(Boolean), eh = more.flatMap(x => x[0]), eu = more.flatMap(x => x[1]);
  const crowd = s.rival?.at === d ? RIVAL.crowd : 0;
  const army = goal => (!held ? 0 : goal === 'terrorize' ? armyForce(s) : ARMY.other);
  const alarm = goal => (goal === 'terrorize' ? alarmForce(s) : 0), guns = gunsReady(s) && (held || HOME.includes(d));   // the guns also stand at both bases
  if (D.goal !== 'terrorize' || dread < 2) {
    out.push({ d, type: 'standing', goal: D.goal, title: D.title, tests: D.tests, base: D.diff, step: 0, crowd, guns, alarm: alarm(D.goal), army: army(D.goal), diff: D.diff + known + army(D.goal) + alarm(D.goal) + crowd, helps: [...D.helps, ...eh], hurts: [...D.hurts, ...eu], grasp: D.grasp, reward: D.reward, pay: s.clients.includes(d) ? D.pay : 0 });
  }
  if (isDistrict(d) && (D.goal !== 'terrorize' || dread === 2)) {
    const helps = ['Terrifying', 'Huge', ...(s.occult ? ['Maddening'] : []), ...(s.occult && s.star ? ['Unearthly'] : [])];
    out.push({ d, type: 'own', goal: 'terrorize', title: dread === 2 ? 'Force the surrender' : 'Terrorize the streets', tests: ['strength', 'damage'], base: D.diff, step: TERROR_STEP[dread], crowd, guns, alarm: alarm('terrorize'), army: army('terrorize'), diff: D.diff + TERROR_STEP[dread] + known + army('terrorize') + alarm('terrorize') + crowd, helps, hurts: [...D.hurts, ...eu].filter(t => !helps.includes(t)), grasp: 0, reward: 'Dread +1, $40', pay: 0, needsDread: dread === 2 });
  }
  if (crowd) {
    const base = RIVAL.diff + RIVAL.perLevel * s.rival.level;
    out.unshift({ d, type: 'duel', goal: 'duel', title: 'Fight Crake’s creature', tests: ['damage', 'armor'], base, step: 0, army: 0, crowd: 0, diff: base + alertLevel(s) * 2, helps: ['Crushing', 'Devouring', 'Huge', ...(s.star ? ['Crystalline'] : [])], hurts: ['Brittle', 'Flammable'], grasp: 0, reward: 'Its mutagens, and a clue to where it was made', pay: 0 });
  }
  return out;
}

export function chanceOf(mission, info) {
  const sum = info.stats[mission.tests[0]] + info.stats[mission.tests[1]];
  const factors = [{ kind: 'stat', label: mission.tests, value: sum, against: mission.diff, pct: (sum - mission.diff) * 5 }];
  mission.helps.filter(t => info.tags.includes(t)).forEach(t => factors.push({ kind: 'help', label: t, pct: 20 }));
  mission.hurts.filter(t => info.tags.includes(t)).forEach(t => factors.push({ kind: 'hurt', label: t, pct: -20 }));
  const kaiju = info.sympathies.includes('kaiju'), aimed = kaiju && mission.guns;
  if (mission.army && kaiju && !aimed) factors.push({ kind: 'help', label: 'Kaiju', pct: mission.army * 5 });
  const raw = 50 + factors.reduce((n, f) => n + f.pct, 0);
  if (aimed && raw > ARMY.gunsCap) factors.push({ kind: 'hurt', label: `Siege guns (${ARMY.gunsCap}% at most)`, pct: ARMY.gunsCap - Math.min(95, raw) });
  return { factors, raw, aimed, chance: Math.max(5, Math.min(aimed ? ARMY.gunsCap : 95, raw)) };
}

// Discovery a mission adds when it succeeds. Failures add 4 or 10 on top.
export function heatOf(mission, info) {
  let heat = HEAT[mission.goal];
  if (info?.quiet) heat /= 2;
  if (mission.goal === 'terrorize' && info?.sympathies.includes('boogeyman')) heat /= 2;
  return Math.round(heat) + (info?.occult || 0) + (info?.sympathies.includes('kaiju') ? 3 : 0);   // manifested parts are hard to miss
}

export function canSend(s, mission, ids) {
  if (!ids.length) return { ok: false, why: 'Choose a monster to send.' };
  if (ids.length > (s.upgrades.pens ? 3 : 1)) return { ok: false, why: 'You can only send one monster at a time.' };
  if (!ids.every(id => isWhole(s.monsters.find(m => m.id === id)))) return { ok: false, why: 'This monster is missing a part.' };
  const info = packInfo(s, ids);
  if (mission.needsDread && !info.tags.some(t => DREAD_TAGS.includes(t))) return { ok: false, why: `They won’t surrender to this. Send something Terrifying, Huge${s.occult ? ', Maddening' : ''}${s.occult && s.star ? ', Unearthly' : ''} or Devouring.` };
  return { ok: true };
}

function wound(s, m) {
  const slot = pick(s, SLOTS), p = freshPart(s, m.parts[slot]);
  if (p.wounded) return { slot, destroyed: true };
  p.wounded = true;
  return { slot, destroyed: false };
}
// Soldiers shoot back: a second, different part is wounded when a mission fails in a garrisoned district.
function shotAt(s, m, slot) {
  const p = pick(s, SLOTS.filter(k => k !== slot).map(k => freshPart(s, m.parts[k])).filter(x => !x.wounded));
  if (p) p.wounded = true;
  return p?.slot;
}
// Bombers answer a Kaiju's Terrorize by burning one mutagen out of it.
function bomb(s, m) {
  const p = pick(s, SLOTS.map(k => freshPart(s, m.parts[k])).filter(x => x?.vials.length));
  if (!p) return null;
  return { slot: p.slot, vial: p.vials.splice(Math.floor(rand(s) * p.vials.length), 1)[0] };
}
function loseMonster(s, m) {
  const ids = new Set(Object.values(m.parts));
  s.parts = s.parts.filter(p => !ids.has(p.id));
  s.monsters = s.monsters.filter(x => x !== m);
  s.tally.lost++;
}

export function runMission(s, mission, ids) {
  const check = canSend(s, mission, ids);
  if (!check.ok) return check;
  const D = DISTRICTS[mission.d], info = packInfo(s, ids), { factors, chance } = chanceOf(mission, info);
  const team = ids.map(id => s.monsters.find(m => m.id === id));
  const roll = rand(s) * (s.guide === 1 ? chance : 100);   // the guided first mission always comes home
  const result = roll < chance / 5 ? 'critical' : roll < chance ? 'success' : roll < chance + (100 - chance) * 0.7 ? 'failure' : 'disaster';
  const win = result === 'critical' || result === 'success', times = result === 'critical' ? 2 : 1;
  const gains = [], losses = [], before = s.discovery;
  const report = { night: s.night, mission, names: team.map(m => m.name), factors, chance, roll, result, gains, losses, emptyHanded: false };
  s.tally[result]++; s.tally.chances.push(chance);
  team.forEach(m => m.missions++);

  let heat = heatOf(mission, info);
  if (result === 'critical') heat = 0;
  if (result === 'failure') heat += 4;
  if (result === 'disaster') heat += 10;
  s.discovery += heat;

  if (win) {
    if (mission.goal !== 'duel') s.learned[mission.d]++;
    if (mission.pay) { s.cash += mission.pay * times; gains.push(`$${mission.pay * times} from the client`); }
    if (info.stats.grasp < mission.grasp) report.emptyHanded = true;
    else if (mission.goal === 'duel') {
      const r = s.rival, all = Object.values(KINDS).filter(k => k.type === 'reaction' && (s.occult || !k.principles.includes('void')) && (s.star || !k.principles.includes('star'))), fresh = all.filter(k => !s.grimoire[k.id]);
      for (let i = 0; i < times; i++) { const k = pick(s, fresh.length ? fresh : all); gains.push(`${vialName(addVial(s, k.id, 2))}, taken from the creature`); if (!s.grimoire[k.id]) { s.grimoire[k.id] = s.night; gains.push(`${k.name} is written in your grimoire`); } }
      r.at = null; r.level++; r.next = s.night + 1 + RIVAL.rest; r.clues = Math.min(RIVAL.clues, r.clues + times);
      if (r.clues >= RIVAL.clues && !r.found) { r.found = s.night + 1; gains.push('The last clue: you know where Crake works'); } else if (!r.found) gains.push(`Clue ${r.clues} of ${RIVAL.clues} to Crake’s laboratory`);
    } else if (mission.goal === 'terrorize') {
      const top = s.dread[mission.d] === 2 || info.tags.some(t => DREAD_TAGS.includes(t)) ? 3 : 2;
      s.dread[mission.d] = Math.min(top, s.dread[mission.d] + times);
      s.cash += 40 * times;
      gains.push(`${D.name} is now ${DREAD[s.dread[mission.d]]}`, `$${40 * times} in dropped wallets`);
      report.dread = s.dread[mission.d];
      if (report.dread === 3 && s.goal > WIN_DISTRICTS) { s.discovery -= SURRENDER_RELIEF; gains.push(`Nobody there will talk now: discovery −${SURRENDER_RELIEF}`); }
    } else if (mission.goal === 'distraction') {
      const down = (mission.d === 'fairground' ? 16 : 12) * times, away = garrisons(s).filter(d => s.troops[d] > s.night).pop();
      s.discovery -= down; gains.push(`Discovery −${down}`);
      s.alarm = Math.max(0, s.alarm - 1);
      if (away) { delete s.troops[away]; gains.push(`The army leaves ${DISTRICTS[away].name} to chase it`); }
    }
    else if (mission.goal === 'capture') {
      for (let i = 0; i < (mission.d === 'prison' ? 3 : 2) * times; i++) gains.push(newPart(s, undefined, mission.d === 'docks' ? 1 : 2).name);
    } else if (mission.d === 'chapel') {
      const first = !s.occult;
      if (first) { s.occult = s.night; gains.push('The Void: a fourth principle, and a new column in the grimoire'); report.unlocked = 'void'; }
      for (let i = 0; i < (first ? 3 : 2) * times; i++) addVial(s, 'ichor');
      gains.push(`${(first ? 3 : 2) * times} vials of Ichor`);
      for (let i = 0; i < times; i++) gains.push(`${newManifest(s).name}, a manifested part`);
      if (!first && addClue(s, 'occult')) gains.push('A clue for the grimoire');
    } else if (mission.d === 'crater') {
      const first = !s.star;
      if (first) { s.star = s.night; gains.push('Star: another principle, and a new column in the grimoire'); report.unlocked = 'star'; }
      for (let i = 0; i < (first ? 3 : 2) * times; i++) addVial(s, 'starjelly');
      gains.push(`${(first ? 3 : 2) * times} vials of Star Jelly`);
      for (let i = 0; i < times + (first ? 1 : 0); i++) gains.push(`${newStarPart(s).name}, a star-grown part`);
      if (!first && addClue(s, 'star')) gains.push('A clue for the grimoire');
    } else if (mission.d === 'crake') {
      s.rival.beaten = s.night; s.rival.at = null; s.cash += 1000 * times;
      const slot = pick(s, SLOTS), p = newPart(s, slot, 4); p.name = `Crake’s finest ${slot}`;
      gains.push('Crake has left the country', `$${1000 * times} in research grants`, p.name);
      const unknown = Object.values(KINDS).filter(k => k.type === 'reaction' && !s.grimoire[k.id] && (s.occult || !k.principles.includes('void')) && (s.star || !k.principles.includes('star')));
      for (let i = 0; i < 3 && unknown.length; i++) { const k = unknown.splice(Math.floor(rand(s) * unknown.length), 1)[0]; s.grimoire[k.id] = s.night; gains.push(`From Crake’s notes: ${k.name}`); }
      report.crake = true;
    } else if (mission.d === 'power') { s.cash += 300 * times; gains.push(`$${300 * times} for the copper`); } else if (mission.d === 'financial') { s.cash += 150 * times; gains.push(`$${150 * times} in bearer bonds`); }
    else {
      const grade = mission.d === 'university' ? 1 : 2;
      for (let i = 0; i < 3 * times; i++) { const v = addVial(s, pick(s, EARTHLY), grade); gains.push(vialName(v)); }
      if (mission.d === 'observatory' && !s.crater) { s.crater = s.night + 1; gains.push('A photograph of something falling'); }
      if (mission.d !== 'chemical') { const c = addClue(s); if (c) gains.push('A clue for the grimoire'); }
    }
    if (info.sympathies.includes('glutton')) gains.push(`${newPart(s, undefined, 1).name}, slightly chewed`);
    for (const m of team) if (monsterInfo(s, m).sympathies.includes('leaking')) {
      const w = wound(s, m);
      if (w.destroyed) { losses.push(`${m.name} leaked away to nothing`); loseMonster(s, m); }
      else losses.push(`${m.name} is leaking: ${w.slot} wounded`);
    }
  } else if (result === 'disaster') team.forEach(m => {
    const parts = SLOTS.map(k => freshPart(s, m.parts[k]));
    if (monsterInfo(s, m).tags.includes('Undying') && !parts.every(p => p.wounded)) {
      parts.forEach(p => { p.wounded = true; });
      losses.push(`${m.name} should be dead, and came home anyway: every part wounded`);
      return;
    }
    losses.push(`${m.name} is gone`); loseMonster(s, m); });
  else {
    const hurt = pick(s, team), w = wound(s, hurt);
    if (w.destroyed) { losses.push(`${hurt.name} was hit in the same wounded ${w.slot} and is gone`); loseMonster(s, hurt); }
    else {
      losses.push(`${hurt.name}: ${w.slot} wounded`);
      if (mission.army) {
        const also = shotAt(s, hurt, w.slot);
        if (also) losses.push(`Soldiers shot back: ${also} wounded too`);
      }
    }
    for (const m of team) if (s.monsters.includes(m)) for (const k of SLOTS) {
      const p = freshPart(s, m.parts[k]);
      if (p && p.unstable) { losses.push(`${m.name}’s unstable ${k} dissolved`); destroyPart(s, p.id); }
    }
  }
  const giants = team.filter(m => s.monsters.includes(m) && isWhole(m) && monsterInfo(s, m).sympathies.includes('kaiju')), giant = info.sympathies.includes('kaiju');
  if (mission.goal === 'terrorize') {
    if (bombersFly(s)) for (const m of giants) { const b = bomb(s, m); if (b) losses.push(`Bombers burned ${vialName(b.vial)} out of ${m.name}’s ${b.slot}`); }
    report.army = deploy(s, mission.d);
    s.alarmed = giant ? ALARM.kaiju : 1;
  }
  if (giant && !s.guns && s.dread.army < 3) { s.guns = s.night + 1 + ARMY.gunsAfter; report.guns = s.guns; }
  s.discovery = Math.max(0, s.discovery);
  report.discovery = [before, s.discovery];
  s.log.push({ night: s.night, where: D.name, what: mission.goal, chance, result, who: report.names.join(', ') });
  endNight(s);
  report.ending = s.over;
  if (!s.over) { report.opened = openedTonight(s); report.rival = s.rival?.news; report.marched = s.marched; }
  return { ok: true, report };
}

export function lieLow(s) {
  const before = s.discovery;
  s.cash += 60; s.discovery += 2;
  s.log.push({ night: s.night, where: 'Lab', what: 'lie low', chance: null, result: 'quiet', who: '' });
  endNight(s);
  return { before, after: s.discovery, ending: s.over, opened: s.over ? [] : openedTonight(s), rival: s.over ? null : s.rival?.news, marched: s.over ? [] : s.marched };
}

const openedTonight = s => ['chapel', 'county', 'crater'].filter(k => s[k] === s.night);
export const surrendered = s => DISTRICT_IDS.filter(d => s.dread[d] === 3).length;

// Crake's creature moves into a district for a few nights. Left alone, it undoes your work there.
function rivalTurn(s) {
  if (!s.rival && s.goal > WIN_DISTRICTS && s.night >= RIVAL.night) s.rival = { since: s.night, level: 0, clues: 0, at: null, until: 0, next: s.night, found: 0, beaten: 0, news: null };
  const r = s.rival;
  if (!r) return;
  r.news = null;
  if (r.beaten) return;
  if (r.at && s.dread[r.at] >= 3) { r.at = null; r.next = s.night + RIVAL.rest; }
  if (r.at && s.night > r.until) {
    const d = r.at, best = [...s.vials].sort((a, b) => b.grade - a.grade || KINDS[b.kind].tags.length - KINDS[a.kind].tags.length)[0];
    r.at = null; r.next = s.night + RIVAL.rest;
    if (s.dread[d] > 0) { s.dread[d]--; r.news = { what: 'undid', d, now: DREAD[s.dread[d]] }; }
    else if (best) { removeVial(s, best.id); r.news = { what: 'stole', d, item: vialName(best) }; }
    else { const n = Math.min(100, s.cash); s.cash -= n; r.news = { what: 'stole', d, item: `$${n}` }; }
  } else if (!r.at && s.night >= r.next) {
    const open = DISTRICT_IDS.filter(d => isOpen(s, d) && s.dread[d] < 3 && !HOME.includes(d)), yours = open.filter(d => s.dread[d] > 0);
    if (!open.length) return;
    r.at = pick(s, yours.length && rand(s) < 0.6 ? yours : open); r.until = s.night + RIVAL.stay - 1;
    r.news = { what: r.since === s.night ? 'arrived' : 'came', d: r.at };
  }
}

function endNight(s) {
  if (surrendered(s) >= s.goal) { s.over = 'win'; return; }
  if (s.discovery >= 100) { s.discovery = 100; s.over = 'found'; return; }
  for (const m of s.monsters) {
    const parts = SLOTS.map(k => m.parts[k] && freshPart(s, m.parts[k])).filter(Boolean);
    if (parts.some(p => p.vials.some(v => v.kind === 'nigredo'))) parts.forEach(p => { p.wounded = false; });
  }
  for (const p of s.parts) if (p.star) p.wounded = false;
  s.night++;
  if (!s.chapel && (s.night >= CHAPEL_NIGHT || DISTRICT_IDS.some(d => s.dread[d] >= 2))) s.chapel = s.night;
  if (!s.county && (s.night >= COUNTY_NIGHT || surrendered(s))) s.county = s.night;
  if (!s.crater && s.county && s.night >= s.county + 3) s.crater = s.night;
  s.cash += Math.min(TRIBUTE.most, TRIBUTE.each * surrendered(s));
  s.bought = 0; s.favored = {};
  if (s.guide === 1) s.guide = 2;
  s.alarm = s.alarmed ? Math.min(ALARM.most, s.alarm + s.alarmed) : Math.max(0, s.alarm - ALARM.settle);
  s.alarmed = 0;
  s.marched = march(s);
  rivalTurn(s);
  rollClients(s);
}
// After a win, play on for the next goal. The loyal districts help hide the lab.
export const nextGoal = s => GOALS.find(g => g > s.goal);
export function playOn(s) {
  const next = nextGoal(s);
  if (s.over !== 'win' || !next) return false;
  s.goal = next;
  s.over = null;
  s.discovery = Math.max(0, s.discovery - 40);
  endNight(s);
  return true;
}
function rollClients(s) {
  const open = DISTRICT_IDS.filter(d => s.dread[d] < 2 && isOpen(s, d) && !troopsIn(s, d));
  s.clients = [];
  while (s.clients.length < 3 && open.length) s.clients.push(open.splice(Math.floor(rand(s) * open.length), 1)[0]);
}

/* ---------- clues ---------- */
export function addClue(s, realm = '') {
  const open = Object.keys(GREAT).filter(g => (GREAT[g].occult ? 'occult' : GREAT[g].star ? 'star' : '') === realm).flatMap(g => [0, 1].map(i => `${g}:${i}`)).filter(c => !s.clues.includes(c) && !s.grimoire[c.split(':')[0]]);
  if (!open.length) return null;
  // Finish a half-known Great Work before starting another.
  const half = open.filter(c => s.clues.some(x => x.split(':')[0] === c.split(':')[0]));
  const c = pick(s, half.length ? half : open);
  s.clues.push(c);
  return c;
}

/* ---------- shop ---------- */
export function buyVial(s, kind, grade = 1) {
  if (s.cash < vialPrice(kind, grade) || (grade > 1 && !s.upgrades.supplier) || s.bought >= vialsPerNight(s) || !knownBases(s).includes(kind)) return null;
  s.cash -= vialPrice(kind, grade); s.bought++;
  return addVial(s, kind, grade);
}
export const vialPrice = (kind, grade = 1) => Math.round((PRICES[kind] || PRICES.vial) * [0, 1, 2.6, 6][grade] / 10) * 10;
export const favorPrice = (s, id) => FAVORS[id].base + FAVORS[id].step * (s.favors[id] || 0);
export function favorCheck(s, id) {
  if (!s.county) return { ok: false, why: 'Locked' };
  if (s.favored[id]) return { ok: false, why: 'Tomorrow' };
  if (id === 'orders' && !garrisons(s).length) return { ok: false, why: 'No army out' };
  if (id === 'press' && !s.discovery) return { ok: false, why: 'No need' };
  const short = favorPrice(s, id) - s.cash;
  return short > 0 ? { ok: false, why: `$${short} short` } : { ok: true };
}
export function buyFavor(s, id) {
  if (!favorCheck(s, id).ok) return null;
  s.cash -= favorPrice(s, id); s.favors[id] = (s.favors[id] || 0) + 1; s.favored[id] = true;
  if (id === 'press') { s.discovery = Math.max(0, s.discovery - 10); return 'Discovery −10'; }
  if (id === 'orders') { const d = garrisons(s).pop(); delete s.troops[d]; return `The army leaves ${DISTRICTS[d].name}`; }
  const have = k => s.parts.filter(p => p.slot === k).length, low = Math.min(...SLOTS.map(have));
  return `Bought ${newPart(s, pick(s, SLOTS.filter(k => have(k) === low)), 3).name}`;
}

// What it takes to put a known mixture in the beaker: vials on the shelf, plus any bases to buy.
export function recipeNeed(s, kind) {
  const ids = [], buy = [];
  for (const k of KINDS[kind].from) {
    const have = s.vials.filter(v => v.kind === k).sort((a, b) => a.muddied - b.muddied || a.grade - b.grade)[0];
    if (have) ids.push(have.id); else buy.push(k);
  }
  const cost = buy.reduce((n, k) => n + (KINDS[k].type === 'base' ? vialPrice(k) : 0), 0);
  let why = '';
  const made = buy.filter(k => KINDS[k].type !== 'base');
  if (made.length) why = `Needs ${made.map(k => KINDS[k].name).join(' and ')}`;
  else if (buy.length > vialsPerNight(s) - s.bought) why = 'Supplier is out tonight';
  else if (cost > s.cash) why = `$${cost - s.cash} short`;
  return { ids, buy, cost, ok: !why, why };
}
export function loadRecipe(s, kind) {
  if (!recipeNeed(s, kind).ok) return null;
  return KINDS[kind].from.map(k => (s.vials.filter(v => v.kind === k).sort((a, b) => a.muddied - b.muddied || a.grade - b.grade)[0] || buyVial(s, k)).id);
}
export function buyPart(s, slot) {
  if (s.cash < PRICES.part) return null;
  s.cash -= PRICES.part;
  return newPart(s, slot, 0);
}
export function upgradeCheck(s, id) {
  const u = UPGRADES[id];
  if (s.upgrades[id]) return { ok: false, why: 'Owned' };
  if (u.needs && !s.upgrades[u.needs]) return { ok: false, why: 'Locked' };
  if (s.cash < u.cost) return { ok: false, why: `$${u.cost - s.cash} short` };
  return { ok: true };
}
export function buyUpgrade(s, id) {
  if (!upgradeCheck(s, id).ok) return false;
  s.cash -= UPGRADES[id].cost; s.upgrades[id] = s.night;
  if (id === 'address') s.discovery = Math.max(0, s.discovery - 25);
  return true;
}

/* ---------- words ---------- */
export const ROMAN = ['', 'I', 'II', 'III'];
export const vialName = v => `${v.muddied ? 'Muddied ' : ''}${KINDS[v.kind].name}${v.grade > 1 ? ` ${ROMAN[v.grade]}` : ''}`;

/* ---------- new game ---------- */
export function newGame(seed = Math.floor(Math.random() * 2 ** 31), goal = WIN_DISTRICTS, guided = false) {
  const s = {
    v: 1, seed, rng: seed | 0, ids: 0, night: 1, cash: 200, discovery: 0, waste: 0, bought: 0, over: null,
    vials: [], parts: [], monsters: [], upgrades: {}, grimoire: {}, sympathies: {}, fresh: [], clashes: {}, clues: [], clients: [], log: [],
    dread: Object.fromEntries(PLACES.map(d => [d, 0])), learned: Object.fromEntries(PLACES.map(d => [d, 0])),
    goal, chapel: 0, occult: 0, county: 0, crater: 0, star: 0, troops: {}, alarm: 0, alarmed: 0, marched: [], guns: 0, rival: null, favors: {}, favored: {}, guide: guided ? 1 : 0, tips: guided ? [] : null, test: null,
    tally: { mixes: 0, waste: 0, injections: 0, forced: 0, dissolved: 0, lost: 0, critical: 0, success: 0, failure: 0, disaster: 0, chances: [] },
  };
  EARTHLY.forEach(k => addVial(s, k));
  addVial(s, pick(s, EARTHLY)); addVial(s, pick(s, EARTHLY));
  const m = addMonster(s);
  for (const k of SLOTS) { attach(s, m.id, newPart(s, k, 0).id); newPart(s, k, 0); }
  rollClients(s);
  if (guided && !s.clients.includes('docks')) s.clients[0] = 'docks';
  return s;
}

// Saves from before the occult and county updates lack a few fields.
export function mendSave(s) {
  s.goal ??= WIN_DISTRICTS; s.chapel ??= 0; s.occult ??= 0;
  s.rival ??= null; s.favors ??= {}; s.favored ??= {}; s.guide ??= 0; s.tips ??= null; s.test ??= null;
  s.county ??= 0; s.crater ??= 0; s.star ??= 0; s.troops ??= {}; s.alarm ??= 0; s.alarmed ??= 0; s.marched ??= []; s.guns ??= 0;
  for (const d of PLACES) { s.dread[d] ??= 0; s.learned[d] ??= 0; }
  return s;
}
