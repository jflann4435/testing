// Screens and input. Every change goes through engine.js, then the page redraws from the state.
import * as E from './engine.js';
import { SCENARIOS, TWEAKS } from './scenarios.js';
import { monsterSvg, partSvg, tagSvg, vialSvg, signSvg, buildingSvg, CITY } from './art.js';

const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const cap = t => t[0].toUpperCase() + t.slice(1);
const sign = n => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
const btn = (act, label, { cls = '', off = false, data = '', id = '' } = {}) => `<button type="button" data-act="${act}" ${data} ${id ? `id="${id}"` : ''} class="${cls}" ${off ? 'disabled' : ''}>${label}</button>`;
const SAVE = 'monster-maker-toybox-v1';
const say = (t, show = false) => { const el = $('say'); el.textContent = t; el.classList.toggle('toast', show); clearTimeout(say.t); if (show) say.t = setTimeout(() => el.classList.remove('toast'), 3200); };
const RULE = {
  refine: 'Refining', elixir: 'Elixir', reaction: 'Reaction', fortify: 'Fortifying', foreign: 'Foreign ingredient', great: 'Unlikely pair', clash: 'Unlikely pair',
};
const GOAL = { capture: 'Capture', terrorize: 'Terrorize', raid: 'Raid', distraction: 'Distraction', duel: 'Duel' };
const RESULT = { critical: 'Critical success', success: 'Success', failure: 'Failure', disaster: 'Critical failure' };

const LENGTH = { 3: ['Short game', 'Three districts. About 15 to 30 nights.'], 7: ['Campaign', 'Seven districts. About 30 to 60 nights, with time to find everything.'], 14: ['Everything', 'All fourteen. Expect eighty nights or more.'] };
const OPENED = {
  chapel: ['Candles on the rocks.', 'Fishermen report singing from the drowned chapel. It’s on your map now.'],
  county: ['The roads are open.', 'Six county districts are within reach, and the Airfield has joined the search for you.'],
  crater: ['Something fell.', 'There is a crater beyond the farmland, and it is still glowing. It’s on your map now.'],
};
let S, U, mine = null, remarks = '';   // mine: the player's own game, set aside while a test scenario runs
const freshUi = () => ({ tab: 'lab', wells: [null, null], waste: false, last: null, sure: null, monster: S.monsters[0]?.id ?? null, team: [], where: 'docks', cell: null, modal: null, hint: null, scroll: {}, opener: null, slot: 'head' });

/* ---------- small pieces ---------- */
const statList = (o, joiner = ', ') => Object.entries(o).filter(([, n]) => n).map(([k, n]) => `${cap(k)} ${sign(n)}`).join(joiner);
const tagChip = t => btn('tag', `${tagSvg(t)}${t}`, { cls: `tag ${E.FLAWS.includes(t) ? 'flaw' : ''}`, data: `data-v="${t}"` });
const tagWords = (tags, have = []) => tags.map(t => btn('tag', t, { cls: `word ${have.includes(t) ? 'have' : ''}`, data: `data-v="${t}"` })).join(' ') || 'nothing';
const kindLine = v => [statList(E.vialStats(v)) || 'No stats left', ...E.KINDS[v.kind].tags].join(' · ');
const money = n => `$${n}`;
const loadLabel = (n, verb) => (n.ok ? `${verb}${n.cost ? `, buy ${n.buy.length} for ${money(n.cost)}` : ''}` : `${verb}: ${n.why}`);
const affordable = () => Object.keys(E.UPGRADES).filter(id => E.upgradeCheck(S, id).ok).length;
const principles = k => E.KINDS[k].principles.map(cap).join(', ');
const vialById = id => S.vials.find(v => v.id === id);
const monster = () => S.monsters.find(m => m.id === U.monster) || S.monsters[0] || null;
const slots = m => Object.fromEntries(E.SLOTS.map(k => [k, m && m.parts[k] ? E.freshPart(S, m.parts[k]) : null]));
const figure = (m, opt = {}) => monsterSvg(slots(m), { huge: E.monsterInfo(S, m).tags.includes('Huge'), kaiju: E.monsterInfo(S, m).sympathies.includes('kaiju'), label: `${esc(m.name)}, in silhouette`, ...opt });

const nav = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const NAV = {
  lab: nav('<path d="M9 3H15M10 3V9L4.500 18.500A1.700 1.700 0 0 0 6 21H18A1.700 1.700 0 0 0 19.500 18.500L14 9V3M7 15H17"/>'),
  city: nav('<path d="M3 21H21M5 21V10H10V21M10 21V4H16V21M16 21V13H20V21M12.500 8H13.500M12.500 12H13.500"/>'),
  supplies: nav('<path d="M4 8H20V20H4ZM4 8L7 4H17L20 8M9 12H15"/>'),
  grimoire: nav('<path d="M5 4H17A2 2 0 0 1 19 6V20H7A2 2 0 0 1 5 18ZM5 18A2 2 0 0 1 7 16H19M9 8H15"/>'),
};

/* ---------- top bar ---------- */
function top() {
  const tabs = [['lab', 'Lab'], ['city', 'City'], ['supplies', 'Supplies'], ['grimoire', 'Grimoire']], up = affordable();
  return `<div class="bar"><h1>Monster Maker</h1><div class="figs">
    <span class="fig">Night <b>${S.night}</b></span><span class="fig"><b>$${S.cash}</b></span>
    <span class="fig">Surrendered <b>${E.surrendered(S)}/${S.goal}</b></span>
    <div class="disc"><span>Discovery</span><div class="meter" role="meter" aria-label="Discovery" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${S.discovery}"><i style="transform:scaleX(${S.discovery / 100})"></i><s style="left:25%"></s><s style="left:50%"></s><s style="left:75%"></s></div><b>${S.discovery}</b></div>${btn('testing', 'Testing', { id: 'testing', cls: 'plain' })}</div>
    <nav aria-label="Screens">${tabs.map(([id, n]) => `<button type="button" data-act="tab" data-v="${id}" id="tab-${id}" ${U.tab === id ? 'aria-current="page"' : ''}>${NAV[id]}<span>${n}</span>${id === 'supplies' && up ? `<em class="badge" aria-label="${up} upgrade${up > 1 ? 's' : ''} you can afford">${up}</em>` : ''}</button>`).join('')}</nav></div>`;
}

/* ---------- lab ---------- */
function oddsBar(r) {
  const clean = 1 - r.waste - r.muddied - r.boost;
  return `<div class="odds">${[['waste', r.waste, 'waste'], ['muddied', r.muddied, 'muddied'], ['clean', clean, 'clean'], ['boosted', r.boost, 'grade up']].filter(x => x[1] > 0).map(([c, p, n]) => `<span class="o-${c}" style="width:${p * 100}%">${Math.round(p * 100)}%${p > 0.2 ? ` ${n}` : ''}</span>`).join('')}</div>${r.muddied ? '<p class="small soft">One Volatile vial: a small chance the result is muddied, which halves its stats.</p>' : ''}`;
}
function foretell(a, b, plan) {
  const known = plan.kind && (['refine', 'fortify'].includes(plan.rule) || E.KINDS[plan.kind].type === 'base' || S.grimoire[plan.kind]);
  const triedClash = S.clashes[[a.kind, b.kind].sort().join(' ')];
  const made = plan.kind && { kind: plan.kind, grade: plan.grade, muddied: plan.muddied };
  if (plan.rule === 'clash' || (plan.rule === 'great' && !known)) {
    if (triedClash) return 'You have tried this pair. It makes Caput Mortuum.';
    return 'Two finished mutagens. Nearly all such pairs collapse into waste, but a few are said to become a <b>Great Work</b>.';
  }
  if (plan.rule === 'foreign') return `${E.KINDS[plan.kind].name} doesn’t contain that ingredient, so it will come out <b>muddied</b>: tag kept, stats halved.`;
  if (known) return `Makes <b>${E.vialName(made)}</b>: ${kindLine(made)}.`;
  if (plan.rule === 'elixir') return 'Same principle, different mutagens: an <b>elixir</b> with both sets of stats in one dose.';
  return `${cap(E.BASES[a.kind].p)} meets ${cap(E.BASES[b.kind].p)}. <b>Nobody has written this one down.</b> The result will carry a tag.`;
}
function limbPreview(p, v) {   // what this vial would do to this part
  const c = E.injectCheck(S, p);
  if (!c.ok) return c.why;
  const now = E.partInfo(p), next = E.partInfo({ ...p, vials: [...p.vials, v] });
  const diff = Object.fromEntries(E.STATS.map(x => [x, next.stats[x] - now.stats[x]]));
  const extra = [...next.tags.filter(t => !now.tags.includes(t)), next.state && next.state !== 'settled' && next.state !== now.state ? cap(next.state) : ''];
  return `${[statList(diff) || 'No stat change', ...extra].filter(Boolean).join(' · ')}${c.forced ? '. Over the limit: 50% dissolves' : ''}`;
}
// Mixtures already in the grimoire, one press from the beaker. Missing bases are bought on the way.
function recipes(withKind) {
  const known = Object.keys(S.grimoire).filter(k => !withKind || E.KINDS[k].from.includes(withKind));
  if (!known.length) return '';
  const rows = known.map(k => ({ k, n: E.recipeNeed(S, k) })).sort((x, y) => y.n.ok - x.n.ok || x.n.cost - y.n.cost);
  return `<div><p><b>${withKind ? 'Known mixes with this' : 'Recipes you know'}</b></p><div class="recipes">${rows.map(({ k, n }) => btn('load', `<span>${E.KINDS[k].tags[0] ? tagSvg(E.KINDS[k].tags[0]) : ''}${E.KINDS[k].name}</span><small>${n.ok ? (n.cost ? `Buy ${n.buy.map(b => E.BASES[b].short).join(', ')}, ${money(n.cost)}` : 'Ready') : n.why}</small>`, { data: `data-v="${k}"`, id: `load-${k.replace('+', '-')}`, off: !n.ok })).join('')}</div></div>`;
}
function beaker() {
  const [a, b] = U.wells.map(vialById);
  const well = (v, i) => `<button type="button" class="well ${v ? 'full' : ''}" id="well-${i}" data-act="unwell" data-v="${i}" ${v ? `aria-label="Take ${E.vialName(v)} out of the beaker"` : 'disabled'}>${v ? `${vialSvg(v)}<b>${E.vialName(v)}</b>` : 'Pick a vial'}</button>`;
  let mid = `<p class="soft">Pick one vial to inject it, or two to mix them.</p>${recipes(null)}`;
  if (a && b) {
    const plan = E.planMix(a, b);
    if (!plan.ok) mid = `<p>${plan.why}</p>`;
    else {
      const risk = E.mixRisk(S, a, b, U.waste), sureWaste = plan.rule === 'clash' && S.clashes[[a.kind, b.kind].sort().join(' ')];
      mid = `<p><b>${RULE[plan.rule]}.</b> ${foretell(a, b, plan)}</p>
        ${sureWaste ? '' : oddsBar(risk)}
        ${S.waste && risk.volatile || U.waste ? `<label class="check"><input type="checkbox" id="use-waste" data-act="waste" ${U.waste ? 'checked' : ''}> Add 1 Caput Mortuum to make it safe (you have ${S.waste})</label>` : ''}
        ${btn('mix', 'Mix them', { cls: 'go', id: 'mix' })}`;
    }
  } else if (a || b) mid = `<p class="cue"><b>Now press a limb</b> on ${monster() ? esc(monster().name) : 'a monster'} to inject it, or pick a second vial to mix.</p>` + recipes((a || b).kind);
  const l = U.last;
  const out = l ? `<div class="result ${l.dud ? 'dud' : ''}" role="status"><b>${l.head}</b><br>${l.text}</div>` : '';
  return `<section class="beaker" aria-label="Beaker"><h2>Beaker</h2><div class="wells">${well(a, 0)}<span class="plus">+</span>${well(b, 1)}</div>${out}${mid}</section>`;
}
function vialShelf() {
  const groups = new Map(), left = E.vialsPerNight(S) - S.bought;
  for (const v of S.vials) { const k = `${v.kind}|${v.grade}|${v.muddied}`; (groups.get(k) || groups.set(k, []).get(k)).push(v); }
  for (const k of E.knownBases(S)) if (!groups.has(`${k}|1|false`)) groups.set(`${k}|1|false`, [{ kind: k, grade: 1, muddied: false, none: true }]);
  const order = Object.keys(E.KINDS);
  const rows = [...groups.values()].sort((x, y) => order.indexOf(x[0].kind) - order.indexOf(y[0].kind) || x[0].grade - y[0].grade);
  return `<section class="rack" aria-label="Vials"><h2>Vials</h2><p class="soft small">${left ? `${left} more for sale tonight` : 'Supplier is out until tomorrow'}${S.waste ? `. Caput Mortuum: ${S.waste}` : ''}</p>
    <div class="vials">${rows.map(g => {
      const v = g[0], k = E.KINDS[v.kind], price = E.vialPrice(v.kind), used = g.some(x => U.wells.includes(x.id));
      const shop = k.type === 'base' && v.grade === 1 && !v.muddied ? btn('buyvial', `+1 for ${money(price)}`, { cls: 'buy', data: `data-v="${v.kind}" aria-label="Buy ${k.name} for ${money(price)}"`, id: `shelf-${v.kind}`, off: !left || S.cash < price }) : '';
      return `<div class="vrow ${v.none ? 'none' : ''}"><button type="button" ${v.none ? 'disabled' : ''} data-act="pick" data-v="${g.map(x => x.id).join()}" id="vial-${v.kind.replace('+', '-')}-${v.grade}${v.muddied ? 'm' : ''}" class="${used ? 'in' : ''}" aria-pressed="${used}">${vialSvg(v)}<span><b>${k.type === 'base' ? E.BASES[v.kind].short : E.vialName(v)}</b><small>${kindLine(v)}</small><small class="soft">${principles(v.kind)}${k.volatile ? ', Volatile' : ', Fixed'}</small></span><span class="n">×${v.none ? 0 : g.length}</span></button>${shop}</div>`;
    }).join('')}</div></section>`;
}
function monsterTabs(act, on) {
  return `<div class="team">${S.monsters.map(m => `<button type="button" data-act="${act}" data-v="${m.id}" id="${act}-${m.id}" aria-pressed="${on(m)}">${esc(m.name)}</button>`).join('')}${act === 'monster' && S.monsters.length < E.MAX_MONSTERS ? btn('newmonster', 'New monster', { id: 'newmonster' }) : ''}</div>`;
}
const sheetOfStats = info => `<ul class="stats">${E.STATS.map(k => `<li><span>${cap(k)}</span><b>${info.stats[k]}</b></li>`).join('')}</ul>
  <div class="tags">${info.tags.map(tagChip).join('')}${info.sympathies.map(id => `<span class="tag sym">${E.SYMPATHIES[id].name}</span>`).join('')}</div>`;
const burst = n => `<svg class="burst" viewBox="-50 -50 100 100" role="img" aria-label="${n} missions survived"><path d="${Array.from({ length: 36 }, (_, i) => { const a = i * Math.PI / 18, q = 43 + 3 * Math.sin(i * 1.9) + 2.5 * Math.cos(i * 0.8); return `${i ? 'L' : 'M'}${(Math.sin(a) * q).toFixed(1)} ${(-Math.cos(a) * q).toFixed(1)}`; }).join('')}Z"/><text y="4">${n}</text><text class="u" y="20">${n === 1 ? 'mission' : 'missions'}</text></svg>`;
// The laboratory window. The lightning only shows for a moment, when an injection takes hold.
const conductor = side => `<svg class="conductor ${side}" viewBox="0 0 60 200" aria-hidden="true"><path class="rod" d="M27 40H33V176H27Z"/><path class="coil" d="M20 74H40M18 86H42M18 98H42M18 110H42M18 122H42M18 134H42M18 146H42M20 158H40"/><path class="rod" d="M12 176H48L54 200H6Z"/><circle class="ball" cx="30" cy="26" r="17"/><path class="glint" d="M20 24C21 17 26 13 32 13"/></svg>`;
const tower = inner => `<div class="window ${U.struck ? 'struck' : ''}"><svg class="sky" viewBox="0 0 540 360" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a6b7c"/><stop offset=".55" stop-color="#8fa3a8"/><stop offset="1" stop-color="#cdd3bf"/></linearGradient><clipPath id="arch"><path d="M14 360V168C20 88 140 34 270 6C400 34 520 88 526 168V360Z"/></clipPath></defs>
    <g clip-path="url(#arch)"><rect width="540" height="360" fill="url(#dusk)"/><path class="cloud" d="M0 128C60 100 96 130 150 112C214 92 236 128 300 106C372 84 420 122 540 92V0H0Z"/><path class="cloud" d="M0 196C44 178 90 204 128 188C96 176 40 172 0 176ZM540 214C486 188 446 210 398 196C440 180 500 178 540 186Z"/>
    <path class="roofs" d="M0 360V306L26 290L48 306V282L56 240L64 282V310H92V296L112 276L132 296V326H408V300L424 284L440 300V268H446V246L454 214L462 246V268H468V312L496 292L524 312H540V360Z"/>
    <rect class="flash" width="540" height="360"/><path class="bolt" d="M196 20L172 92L190 96L150 168L168 172L58 262M150 168L112 176L96 214M356 24L372 84L352 92L398 156L382 164L482 262M398 156L436 160L452 196"/></g>
    <path class="lead" d="M14 168H526M108 360V82M432 360V82M108 168L14 262M108 262L14 356M14 168L108 262M14 262L108 356M526 168L432 262M526 262L432 356M432 168L526 262M432 262L526 356"/><path class="frame" d="M14 360V168C20 88 140 34 270 6C400 34 520 88 526 168V360"/></svg>${conductor('l')}${conductor('r')}${inner}</div>`;
function callout(m, k) {
  const p = m && m.parts[k] ? E.freshPart(S, m.parts[k]) : null, [a, b] = U.wells.map(vialById), v = a && b ? null : a || b;
  if (!p) return `<button type="button" class="call c-${k}" data-act="limb" data-v="${k}" id="call-${k}" aria-pressed="${U.slot === k}"><b>No ${k}</b><small>Choose one</small></button>`;
  const sure = U.sure === p.id, info = E.partInfo(p), n = E.capacity(S, p);
  const pips = `<span class="pips">${Array.from({ length: Math.max(n, p.vials.length) }, (_, i) => (p.vials[i] ? `<span class="pip on">${E.KINDS[p.vials[i].kind].principles.map(x => `<i class="p-${x}"></i>`).join('')}</span>` : '<span class="pip"></span>')).join('')}</span>`;
  const text = sure ? 'Half the time it dissolves. Press again to risk it.' : v ? limbPreview(p, v) : Object.entries(info.stats).filter(([, x]) => x).map(([q, x]) => `${cap(q)} ${x}`).join(', ');
  return `<button type="button" class="call c-${k} ${v ? 'target' : ''} ${sure ? 'sure' : ''}" data-act="limb" data-v="${k}" id="call-${k}" aria-pressed="${U.slot === k}"><b>${sure ? 'Force it in?' : v ? `Inject ${k}` : E.SLOT_INFO[k].name}</b>${pips}<small>${text}</small>${p.wounded ? '<small class="warn">Wounded</small>' : ''}${p.unstable ? '<small class="warn">Unstable</small>' : ''}</button>`;
}
// Whole-body suffusion, once the bath is installed.
function bath(m) {
  if (!S.upgrades.bath) return '';
  const held = U.wells.map(vialById).filter(Boolean), v = held.length === 1 ? held[0] : null, c = E.suffuseCheck(S, m);
  return `<div class="bath"><p><b>Suffusion Bath.</b> ${m.suffusion ? `Soaked in ${E.vialName(m.suffusion)}, at double strength. A new soak replaces it.` : 'One mutagen through the whole body, at double strength.'}</p>${btn('suffuse', !c.ok ? c.why : v ? `Soak in ${E.vialName(v)}, ${money(E.SUFFUSE_FEE)}` : 'Pick one vial to soak it in', { id: 'suffuse', off: !c.ok || !v })}</div>`;
}
function stage() {
  const m = monster();
  if (!m) return `<section class="stage" aria-label="Your monster"><div class="hang"><h2>Empty slab</h2></div><div class="blister">${tower(monsterSvg({}, { label: 'Empty outline of a monster' }))}</div>${btn('newmonster', 'Start a new monster', { cls: 'go', id: 'newmonster' })}</section>`;
  const info = E.monsterInfo(S, m), whole = E.isWhole(m);
  return `<section class="stage" aria-label="Your monster"><div class="hang">${monsterTabs('monster', x => x === m)}<input class="name" id="name" maxlength="24" value="${esc(m.name)}" aria-label="Monster’s name" autocomplete="off"></div>
    <div class="blister ${U.wells.filter(Boolean).length === 1 ? 'aim' : ''}">${tower(figure(m, { hot: U.slot }) + burst(m.missions))}${E.SLOTS.map(k => callout(m, k)).join('')}</div>
    <div class="under">${sheetOfStats(info)}${info.sympathies.map(id => `<p class="small"><b>${E.SYMPATHIES[id].name}:</b> ${E.SYMPATHIES[id].text}</p>`).join('')}
    ${bath(m)}<div class="acts">${whole ? btn('sendoff', `Send ${esc(m.name)} into the city`, { cls: 'go', id: 'sendoff' }) : '<p><b>Missing parts.</b> Press an empty spot to attach one.</p>'}${btn('dismantle', 'Take apart', { cls: 'plain', id: 'dismantle' })}</div></div></section>`;
}
const STATE_TEXT = { quintessence: 'Quintessence: all five principles, +3 to every raised stat', communion: 'Communion: four principles, +2 to every raised stat', excess: 'Excess: +2 to its best raised stat', balance: 'Balance: +1 to every raised stat', settled: 'Settled: two principles, no extra effect' };
function partCard(p, controls) {
  const info = E.partInfo(p), n = E.capacity(S, p), stats = Object.fromEntries(Object.entries(info.stats).filter(([, x]) => x));
  const pips = Array.from({ length: Math.max(n, p.vials.length) }, (_, i) => { const v = p.vials[i]; return v ? `<span class="pip on" title="${E.vialName(v)}">${E.KINDS[v.kind].principles.map(x => `<i class="p-${x}"></i>`).join('')}</span>` : '<span class="pip"></span>'; }).join('');
  return `<li class="part ${p.occult ? 'occult' : p.star ? 'astral-part' : ''}">${partSvg(p)}<div><h3>${esc(p.name)}</h3><div class="pips" aria-label="${p.vials.length} of ${n} mutagens">${pips}</div>
    <p>${Object.entries(stats).map(([k, x]) => `${cap(k)} ${x}`).join(', ')}</p>
    <p class="soft">${p.vials.length ? p.vials.map(E.vialName).join(', ') : info.affinity ? `Favors ${cap(info.affinity)}` : 'Will favor its first mutagen'}</p>
    ${info.state ? `<p class="${info.state === 'excess' ? 'warn' : ['balance', 'communion', 'quintessence'].includes(info.state) ? 'ok' : 'soft'}">${STATE_TEXT[info.state]}${info.flaw ? `, but ${info.flaw}` : ''}</p>` : ''}
    ${p.occult ? '<p class="void">Manifested: one extra slot, +1 discovery per mission</p>' : ''}${p.star ? '<p class="star">Star-grown: heals itself every night</p>' : ''}
    ${p.wounded ? '<p class="warn">Wounded: working at half strength</p>' : ''}${p.unstable ? '<p class="warn">Unstable: dissolves if a mission fails</p>' : ''}</div>
    <div class="row">${controls}</div></li>`;
}
function partsBox() {
  const m = monster(), k = U.slot, p = slots(m)[k], spare = E.shelf(S), mine = spare.filter(x => x.slot === k), rest = spare.length - mine.length;
  const healBtn = x => (x.wounded ? btn('heal', `Heal, $${E.PRICES.heal}`, { data: `data-v="${x.id}"`, id: `heal-${x.id}`, off: S.cash < E.PRICES.heal }) : '');
  return `<section class="bench" aria-label="Part bench"><h2>${E.SLOT_INFO[k].name}</h2><ul class="parts">${p ? partCard(p, healBtn(p) + btn('detach', 'Remove', { data: `data-v="${k}"`, id: `detach-${k}` })) : '<li class="soft">Nothing attached.</li>'}</ul>
    <h3>Spare ${k === 'head' ? 'heads' : k === 'body' ? 'bodies' : k}</h3><ul class="parts">${mine.map(x => partCard(x, healBtn(x) + (m ? btn('attach', p ? 'Swap in' : 'Attach', { data: `data-v="${x.id}"`, id: `attach-${x.id}` }) : ''))).join('')}${btn('buypart', `Buy a plain one, $${E.PRICES.part}`, { data: `data-v="${k}"`, id: 'bench-buy', off: S.cash < E.PRICES.part })}</ul>${rest ? `<p class="soft small">${rest} other spare part${rest > 1 ? 's' : ''}. Press another limb to see them.</p>` : ''}</section>`;
}
const lab = () => `<div class="lab">${vialShelf()}${stage()}<div class="side">${beaker()}${partsBox()}</div></div>`;

/* ---------- city ---------- */
function map() {
  return `<div class="mapbox"><svg class="map" viewBox="-74 -190 1100 676" role="group" aria-label="Map of the city and county"><rect class="sea" x="-74" y="-190" width="1100" height="676"/><path class="wave" d="M70 60q10-8 20 0t20 0M66 130q9-7 18 0t18 0M74 420q10-8 20 0t20 0M110 460q10-8 20 0t20 0"/>
    ${E.PLACES.filter(d => E.isDistrict(d) || E.isOpen(S, d)).map(d => {
      const c = CITY[d], D = E.DISTRICTS[d], n = S.dread[d], [x, y] = c.at, pays = S.clients.includes(d), place = !E.isDistrict(d), shut = !E.isOpen(S, d), held = E.troopsIn(S, d);
      const state = d === 'crake' ? 'Hidden lab' : place ? (S[d === 'chapel' ? 'occult' : 'star'] ? 'Open' : d === 'chapel' ? 'Candles lit' : 'Glowing') : shut ? 'Roads closed' : E.DREAD[n];
      return `<g class="${d === 'chapel' ? 'dv' : d === 'crater' ? 'ds' : d === 'crake' ? 'dc' : `d${n}`} ${shut ? 'shut' : ''}" tabindex="0" role="button" id="map-${d}" data-act="where" data-v="${d}" aria-label="${D.name}, ${state}${pays ? ', paying client' : ''}${held ? `, army present for ${held} more night${held > 1 ? 's' : ''}` : ''}${S.rival?.at === d ? ', Crake’s creature is here' : ''}"><polygon class="d" points="${c.poly}"/><g transform="translate(${x} ${y - 14})scale(.92)">${buildingSvg(d)}</g><text x="${x}" y="${y + 6}">${D.name.replace(' District', '').replace('Drowned ', '').replace('The ', '').replace('’s Laboratory', '')}</text><text class="st" x="${x}" y="${y + 23}">${state}</text>${held ? `<g class="troops" transform="translate(${x - 58} ${y - 72})"><path d="M-17-15H17V2C17 12 8 18 0 21C-8 18-17 12-17 2Z"/><text y="7">${held}</text>${E.gunsReady(S) ? '<path class="gun" d="M-15 27L16 14L19 21L-9 33Z"/><circle class="gun" cx="-7" cy="33" r="6"/>' : ''}</g>` : ''}${pays ? `<g class="cash" transform="translate(${x + 56} ${y - 74})"><circle r="15"/><text y="6">$</text></g>` : ''}</g>`;
    }).join('')}<polygon class="edge" points="${CITY[U.where].poly}"/>${S.rival?.at ? `<g class="beast" transform="translate(${CITY[S.rival.at].at[0] - 58} ${CITY[S.rival.at].at[1] - 24})scale(1.35)"><path class="pin" d="M0 26L-9 14A19 19 0 1 1 9 14Z"/><path class="face" d="M-11 6V-8L-14-17L-5-13H5L14-17L11-8V6L6 9H-6Z"/><path class="look" d="M-7-4L-2-1V2H-7ZM7-4L2-1V2H7ZM-6 5H6"/></g>` : ''}</svg></div>`;
}
function missionCard(ms, i) {
  const ids = U.team, ok = E.canSend(S, ms, ids);
  const ready = ids.length && ids.every(id => E.isWhole(S.monsters.find(m => m.id === id)));
  const info = ready ? E.packInfo(S, ids) : null, c = info && E.chanceOf(ms, info);
  const li = (t, p) => `<li><span>${t}</span><b class="${p > 0 ? 'ok' : p < 0 ? 'warn' : ''}">${p === null ? '' : `${sign(p)}%`}</b></li>`;
  const why = [];
  if (ms.step) why.push(`+${ms.step} ${ms.needsDread ? 'the last holdouts' : 'residents resist'}`);
  if (ms.army) why.push(`+${ms.army} the army is here`);
  if (ms.alarm) why.push(`+${ms.alarm} the alarm is up`);
  if (ms.crowd) why.push(`+${ms.crowd} Crake’s creature is in the way`);
  if (S.learned[ms.d] && ms.goal !== 'duel') why.push(`+${S.learned[ms.d]} they remember you`);
  if (E.alertLevel(S)) why.push(`+${E.alertLevel(S) * 2} city on alert`);
  const heat = E.heatOf(ms, info);
  return `<article class="mission"><div class="mhead"><div><h3>${ms.title}</h3><p class="soft">${GOAL[ms.goal]}${ms.pay ? `. A client is paying $${ms.pay}` : ''}</p></div>${c ? `<span class="pct" aria-label="Chance of success">${c.chance}%</span>` : ''}</div>
    <ul class="facts">${c ? li('Every mission starts at', 50).replace('+50', '50').replace('class="ok"', '') + c.factors.map(f => (f.kind === 'stat' ? li(`${f.label.map(cap).join(' + ')}: ${f.value} against ${f.against}`, f.pct) : li(f.label, f.pct))).join('') : `<li><span>${ms.tests.map(cap).join(' + ')} against ${ms.diff}</span></li>`}</ul>
    <p class="small soft">Difficulty ${ms.diff}${why.length ? ` (${ms.base} normally, ${why.join(', ')})` : ''}. Discovery ${heat ? `+${heat}` : 'unchanged'} on success, +${heat + 4} or +${heat + 10} on failure.</p>
    <p class="small words">Helps ${tagWords(ms.helps, info?.tags)}</p><p class="small words">Hurts ${tagWords(ms.hurts, info?.tags)}</p>
    <p><b>Reward:</b> ${(ms.d === 'chapel' && !S.occult) || (ms.d === 'crater' && !S.star) ? 'Unknown' : ms.reward}${ms.grasp ? `. <span class="${info && info.stats.grasp < ms.grasp ? 'warn' : 'soft'}">Needs Grasp ${ms.grasp} to carry it${info ? `; you have ${info.stats.grasp}` : ''}</span>` : ''}</p>
    ${ok.ok ? btn('send', `Send ${U.team.length > 1 ? 'them' : esc(S.monsters.find(m => m.id === U.team[0]).name)}`, { cls: 'go', data: `data-v="${i}"`, id: `send-${i}` }) : `<p class="warn">${ok.why}</p>`}</article>`;
}
function city() {
  U.team = U.team.filter(id => S.monsters.some(m => m.id === id));
  if (!U.team.length) { const m = monster(); const w = m && E.isWhole(m) ? m : S.monsters.find(E.isWhole); if (w) U.team = [w.id]; }
  const d = U.where, D = E.DISTRICTS[d], ms = E.missionsIn(S, d), n = S.dread[d];
  const held = E.troopsIn(S, d), n2 = E.battalions(S), busy = E.garrisons(S).length;
  const army = held ? `<p class="army"><b>The army is here</b> for ${held} more night${held > 1 ? 's' : ''}. Terrorize is ${E.armyForce(S)} points harder, other missions ${E.ARMY.other}. If a mission fails here, two parts are wounded instead of one. A successful Distraction can draw them off.</p>` : '';
  const alarm = `<p class="alarm" role="img" aria-label="Alarm ${S.alarm} of ${E.ALARM.most}"><b>Alarm</b>${Array.from({ length: E.ALARM.most }, (_, i) => `<i class="${i < S.alarm ? 'on' : ''}"></i>`).join('')}</p>`;
  const mood = S.alarm >= E.ALARM.march ? 'Idle battalions are marching to guard the districts closest to surrendering.' : S.alarm > 1 ? 'They are watching for you everywhere.' : 'One Terrorize now and then goes unanswered elsewhere.';
  const big = !E.gunsReady(S) ? (S.guns && S.dread.army < 3 ? ` They have seen your Kaiju. <b>Siege guns arrive on night ${S.guns}.</b>` : '') : ` <b>Siege guns are out:</b> wherever there are soldiers, and at both bases, a Kaiju’s chance stops at ${E.ARMY.gunsCap}%.`;
  const planes = S.guns && E.bombersFly(S) ? ' Bombers from the Airfield burn one mutagen out of a Kaiju each time it terrorizes.' : '';
  const force = n2 ? `${alarm}<p class="small force">${mood}${E.alarmForce(S) ? ` Terrorize is ${E.alarmForce(S)} points harder in every district.` : ''} Each Terrorize raises the alarm. A night without one settles it.</p><p class="small force">The army has ${n2} battalion${n2 > 1 ? 's' : ''}, ${busy ? `${busy} deployed` : 'none deployed'}. Any Terrorize brings one in for ${E.ARMY.nights - (S.upgrades.colonel ? 1 : 0)} nights.${big}${planes}</p>` : '<p class="small force">The army is finished. Nobody is coming to help them.</p>';
  const beast = S.rival?.at === d ? `<p class="army rival"><b>Crake’s creature is here</b> until night ${S.rival.until}. Everything else is ${E.RIVAL.crowd} points harder. Leave it alone and it will ${n ? 'undo one step of your work here' : 'rob your lab on the way home'}.</p>` : '';
  const chase = S.rival && !S.rival.beaten ? `<p class="small force">Crake, your rival: ${S.rival.found ? 'you know where the laboratory is. It’s the island on your map.' : `${S.rival.clues} of ${E.RIVAL.clues} clues to the laboratory. Each creature you beat gives one.`}</p>` : '';
  const note = d === 'crake' ? 'A light in the window at all hours. One good raid would finish this.' : !E.isOpen(S, d) ? 'Roadblocks on every road out of town. Make one district surrender and they come down.' : d === 'crater' ? (S.star ? 'Still warm. There is always a little more of it than there was yesterday.' : 'The soldiers who went in came out humming. Whatever fell is not from any shelf in this world.') : d === 'chapel' ? (S.occult ? 'They know you now. It cannot be terrorized, but it can be robbed.' : 'Someone is holding services out on the rocks. Whatever they keep there is not on any chemist’s list.') : ['', 'People have started locking their doors.', 'The residents have fled. No clients.', 'It’s yours. It pays you $50 a night.'][n];
  return `<div class="city"><section aria-label="Map">${map()}<p class="soft small" style="margin-top:8px">$ marks a paying client tonight. Each Terrorize pushes a district from Calm to Uneasy, Abandoned and finally Surrendered. A shield counts the nights the army will stay.</p>${force}${chase}</section>
    <section class="side" aria-label="Missions"><div><h2>${D.name}</h2><p class="soft">${E.isDistrict(d) && E.isOpen(S, d) ? `${E.DREAD[n]}. ` : ''}${note}</p>${army}${beast}</div>
    ${S.monsters.length ? `<div><p>${S.upgrades.pens ? 'Send up to three:' : 'Sending:'}</p>${monsterTabs('team', m => U.team.includes(m.id))}</div>` : '<p class="warn">You have no monster. Build one in the lab first.</p>'}
    ${ms.map(missionCard).join('')}
    <article class="mission"><h3>Lie low</h3><p class="soft">Do odd jobs tonight. Earn $60, discovery +2.</p>${btn('lie', 'Skip the night', { id: 'lie' })}</article></section></div>`;
}

/* ---------- supplies ---------- */
// The supplier's better stock, and favors: somewhere for late-game money to go.
function reserve(left) {
  if (!S.upgrades.supplier) return '';
  const buy = (k, g) => { const cost = E.vialPrice(k, g); return btn('buyvial', `${E.ROMAN[g]} for ${money(cost)}`, { data: `data-v="${k}:${g}" aria-label="Buy ${E.vialName({ kind: k, grade: g })} for ${money(cost)}"`, id: `buy-${k}-${g}`, off: !left || S.cash < cost }); };
  return `<h2>Reserve stock</h2><p class="soft">Refined vials from your second supplier. They come out of the same nightly limit.</p><div class="shop">${E.knownBases(S).map(k => `<div class="item">${vialSvg({ kind: k, grade: 3 })}<span><b>${E.BASES[k].short}</b>Grade II: ${statList(E.vialStats({ kind: k, grade: 2 }))}<br>Grade III: ${statList(E.vialStats({ kind: k, grade: 3 }))}</span><span class="two">${buy(k, 2)}${buy(k, 3)}</span></div>`).join('')}</div>`;
}
function favors() {
  if (!S.county) return '';
  return `<h2>Favors</h2><p class="soft">Each can be bought once a night, and costs more every time.</p><div class="shop">${Object.entries(E.FAVORS).map(([id, f]) => { const c = E.favorCheck(S, id); return `<div class="item"><span></span><span><b>${f.name}, ${money(E.favorPrice(S, id))}</b>${f.text}</span>${btn('favor', c.ok ? 'Buy' : c.why, { data: `data-v="${id}"`, id: `favor-${id}`, off: !c.ok })}</div>`; }).join('')}</div>`;
}
function supplies() {
  const left = E.vialsPerNight(S) - S.bought;
  return `<h2>Vials</h2><p class="soft">${left ? `Your supplier will sell you ${left} more tonight.` : 'Your supplier is out until tomorrow.'}</p>
    <div class="shop">${E.knownBases(S).map(k => { const v = { kind: k, grade: 1 }, own = S.vials.filter(x => x.kind === k).length; return `<div class="item">${vialSvg(v)}<span><b>${E.KINDS[k].name}</b>${kindLine(v)}<br><span class="soft">${principles(k)}, ${E.KINDS[k].volatile ? 'Volatile' : 'Fixed'}. You have ${own}.</span></span>${btn('buyvial', money(E.vialPrice(k)), { data: `data-v="${k}"`, id: `buy-${k}`, off: !left || S.cash < E.vialPrice(k) })}</div>`; }).join('')}</div>
    ${reserve(left)}
    <h2>Body parts, $${E.PRICES.part}</h2><p class="soft">Plain cadaver parts. Captured ones are better.</p>
    <div class="shop">${E.SLOTS.map(k => `<div class="item">${partSvg({ slot: k, vials: [], bonus: null })}<span><b>${E.SLOT_INFO[k].name}</b>${Object.entries(E.SLOT_INFO[k].stats).map(([a, n]) => `${cap(a)} ${n}`).join(', ')}<br><span class="soft">${E.shelf(S).filter(p => p.slot === k).length} spare</span></span>${btn('buypart', 'Buy', { data: `data-v="${k}"`, id: `buy-${k}`, off: S.cash < E.PRICES.part })}</div>`).join('')}</div>
    <h2>Upgrades</h2><div class="shop">${Object.entries(E.UPGRADES).map(([id, u]) => { const c = E.upgradeCheck(S, id); return `<div class="item"><span></span><span><b>${u.name}, $${u.cost}</b>${u.text}</span>${btn('upgrade', c.ok ? 'Buy' : c.why, { data: `data-v="${id}"`, id: `up-${id}`, off: !c.ok })}</div>`; }).join('')}</div>${favors()}`;
}

/* ---------- grimoire ---------- */
function grimoire() {
  const head = k => `<span class="h-${E.BASES[k].p}" title="${E.BASES[k].name}">${signSvg(k)}</span>`;
  const cell = (a, b) => {
    const kind = a === b ? a : E.pairKey(a, b), K = E.KINDS[kind], known = a === b || S.grimoire[kind];
    return `<button type="button" data-act="cell" data-v="${kind}" id="cell-${a}-${b}" aria-pressed="${U.cell === kind}" class="${known ? 'known' : ''} ${K.type === 'elixir' ? 'elixir' : ''}" aria-label="${E.BASES[a].name} and ${E.BASES[b].name}${known ? `: ${K.name}` : ', unknown'}">${a === b ? signSvg(a) : known ? (K.tags[0] ? tagSvg(K.tags[0]) : 'E') : '?'}${a !== b && E.recipeNeed(S, kind).ids.length === 2 ? '<i class="ready"></i>' : ''}</button>`;
  };
  const loadBtn = (k, verb, id) => { const n = E.recipeNeed(S, k); return btn('load', loadLabel(n, verb), { cls: 'go', data: `data-v="${k}"`, id, off: !n.ok }); };
  const found = Object.keys(S.grimoire).filter(k => E.KINDS[k].type !== 'great').length, bases = E.knownBases(S);
  const K = U.cell && E.KINDS[U.cell];
  let entry = '<p>Choose a square to read its page. Colors along the edges are the principles: yellow Sulfur, blue Mercury, white Salt' + (S.occult ? ', violet Void' : '') + (S.star ? ', green Star' : '') + '. A dot means both ingredients are on your shelf.</p>';
  if (K) {
    const names = K.from.map(k => E.KINDS[k].name).join(' + ');
    entry = K.type === 'base' ? `<h3>${K.name}</h3><p>${kindLine({ kind: K.id, grade: 1 })}. ${principles(K.id)}, ${K.volatile ? 'Volatile' : 'Fixed'}.</p><p class="soft">Mix two of the same grade to refine it. You have ${S.vials.filter(v => v.kind === K.id).length}.</p>${btn('buyvial', `Buy one for ${money(E.vialPrice(K.id))}`, { data: `data-v="${K.id}"`, id: 'entry-act', off: S.cash < E.vialPrice(K.id) || S.bought >= E.vialsPerNight(S) })}`
      : S.grimoire[K.id] ? `<h3>${K.name}</h3><p>${names}</p><p>${kindLine({ kind: K.id, grade: 1 })}. ${principles(K.id)}, ${K.volatile ? 'Volatile' : 'Fixed'}.</p><p class="soft">First made on night ${S.grimoire[K.id]}.</p>${loadBtn(K.id, 'Make another', 'entry-act')}`
      : `<h3>Unwritten</h3><p>${names}</p><p class="soft">${K.type === 'elixir' ? 'They share a principle, so expect an elixir.' : 'Different principles, so expect a reaction.'}</p>${loadBtn(K.id, 'Try this pair', 'entry-act')}`;
  }
  const greats = Object.entries(E.GREAT).filter(([, g]) => E.realmOpen(S, g)).map(([id, g]) => {
    const clue = i => (S.clues.includes(`${id}:${i}`) || S.grimoire[id] ? `<b>${E.KINDS[g.from[i]].name}</b>` : 'something unknown');
    return S.grimoire[id] ? `<li><h3>${g.name}, ${g.title}</h3><p>${clue(0)} + ${clue(1)}</p><p>${kindLine({ kind: id, grade: 1 })}. ${g.perk}.</p>${loadBtn(id, 'Make another', `great-${id}`)}</li>` : `<li><h3>${S.clues.some(c => c.startsWith(id)) ? `${g.name}, ${g.title}` : 'A lost Great Work'}</h3><p class="soft">${clue(0)} + ${clue(1)}</p>${[0, 1].every(i => S.clues.includes(`${id}:${i}`)) ? loadBtn(id, 'Try this pair', `great-${id}`) : ''}</li>`;
  }).join('');
  const syms = Object.entries(E.SYMPATHIES).filter(([, x]) => E.realmOpen(S, x)), got = syms.filter(([id]) => S.sympathies[id]);
  return `<div class="grim"><section><h2>Mixtures, ${found} of ${bases.length * (bases.length - 1) / 2} found</h2><div class="grid" style="--n:${bases.length + 1}"><span></span>${bases.map(head).join('')}${bases.map(a => head(a) + bases.map(b => cell(a, b)).join('')).join('')}</div><div class="entry" aria-live="polite">${entry}</div></section>
    <section><h2>Great Works</h2><p class="soft">Each is two reactions combined. University raids turn up clues${S.occult || S.star ? `, and so do later visits to the ${[S.occult && 'chapel', S.star && 'crater'].filter(Boolean).join(' and the ')}` : ''}.</p><ul class="list">${greats}</ul><br>
    <h2>Whole-body effects, ${got.length} of ${syms.length} found</h2><p class="soft">Some tags affect each other when they sit on different parts of one monster.</p><ul class="list">${got.map(([, x]) => `<li><h3>${x.name}</h3><p>${x.needs.map(n => n.replace('|', ' or ')).join(' + ')}: ${x.text}</p></li>`).join('')}</ul></section></div>`;
}

/* ---------- overlays ---------- */
const COUNT = { 3: 'three', 7: 'seven', 8: 'eight', 14: 'fourteen' };
const HOW = `<h2>How it works</h2><ul class="how">
  <li><b>Goal.</b> Make enough districts surrender before discovery reaches 100. The bar at the top shows how many. The last push into a district needs a monster that is Terrifying, Huge or Devouring.</li>
  <li><b>The army.</b> Any Terrorize, won or lost, moves a battalion into that district for three nights and makes the next one much harder. Failing where soldiers are wounds two parts. Strike elsewhere, wait, or run a Distraction to draw it off. The Army Depot and Airfield supply the battalions, so taking them ends the problem.</li>
  <li><b>Your rival.</b> In longer games another scientist, Crake, starts sending creatures into your districts from about night ${E.RIVAL.night}. Beat two of them to find the laboratory, then raid it to be rid of Crake.</li>
  <li><b>Money.</b> Upgrades come first. Later, a Second Supplier sells refined vials, a Suffusion Bath treats a whole monster at once, and favors calm things down for a night.</li>
  <li><b>The alarm.</b> Terrorizing night after night raises it, which makes Terrorize harder everywhere. At three marks, idle battalions march ahead to guard whatever is about to fall. Any other night settles it, and a successful Distraction settles it faster.</li>
  <li><b>Injecting.</b> Pick a vial, then press the limb you want it in. With no vial picked, pressing a limb shows its spare parts.</li>
  <li><b>Shortcuts.</b> The beaker lists recipes you know. The grimoire can load any pair, buying what you’re missing.</li>
  <li><b>Principles.</b> Every mutagen is made of Sulfur, Mercury or Salt. Two that share a principle blend. Two of different principles react, giving something new with a tag.</li>
  <li><b>Risk.</b> Fixed vials are safe. One Volatile vial has a small chance to muddy the mix. Two Volatile vials might make waste or something stronger.</li>
  <li><b>Same twice.</b> Two identical vials refine into a higher grade. Adding one of a mixture’s own ingredients to it does too.</li>
  <li><b>In a part.</b> If all its mutagens share one principle, the part gets a power spike and a flaw. All three principles together give a clean bonus.</li>
  <li><b>Affinity.</b> Arms favor Sulfur, legs Mercury, body Salt. A matching mutagen gives +1 to each stat it raises.</li>
  <li><b>Missions.</b> The stats start you above or below 50%. Each helpful tag adds 20%, each harmful tag takes 20%. Press any tag to see what it does.</li></ul>`;
const marchText = list => (list?.length ? `Idle battalions have moved into ${list.map(d => E.DISTRICTS[d].name).join(' and ')} before you could.` : '');
const marchNews = list => (list?.length ? `<p class="army"><b>The army is ahead of you.</b> ${marchText(list)}</p>` : '');
const rivalNews = n => { const at = n && E.DISTRICTS[n.d].name; return !n ? null : {
  arrived: ['You have a rival.', `A scientist called Crake has built a creature too, and it has moved into ${at}. Fight it there, or it will undo your work.`],
  came: ['Crake’s creature is back.', `It is in ${at} until night ${S.rival.until}.`],
  undid: ['Crake undid your work.', `${at} has slipped back to ${n.now}.`],
  stole: ['Crake robbed your lab.', `The creature left ${at} and took ${n.item} with it.`],
}[n.what]; };

/* ---------- first night, tips and testing ---------- */
const WELCOME = () => `<div class="top">${figure(monster())}</div><div class="in"><h2>It’s nearly alive</h2><p>You have a slab, a rack of vials and a body that needs work. Mix mutagens, inject them, and send your monster out until ${COUNT[S.goal]} districts surrender.</p><p>Every mission risks giving you away. If discovery reaches 100, they find the lab.</p><div class="acts">${btn('close', 'Show me the first night', { cls: 'go', id: 'close' })}${btn('skipguide', 'I’ll work it out myself', { id: 'skipwelcome' })}</div></div>`;
// The guided first night. Each step is worked out from the game itself, so wandering off never breaks it.
function guideStep() {
  if (S.guide === 2) return { n: 0, title: 'You survived the night', text: 'New parts are on your bench: press a limb to see its spares. You can buy three more vials tonight. Every pair of different vials makes something, so try the ones you haven’t.', done: 'I’ll take it from here', at: U.tab === 'lab' ? null : 'tab-lab' };
  if (S.guide !== 1) return null;
  const m = S.monsters[0], held = U.wells.map(vialById), kinds = held.filter(Boolean).map(v => v.kind), has = k => S.vials.some(v => v.kind === k);
  const inside = k => m && Object.values(m.parts).some(id => id && E.freshPart(S, id).vials.some(v => v.kind === k));
  const shelfId = k => `vial-${k.replace('+', '-')}-1`, wrong = want => held.findIndex(v => v && !want.includes(v.kind));
  const remove = i => ({ title: 'Take that one out', text: `Press ${E.vialName(held[i])} in the beaker to put it back. You can try it tomorrow.`, at: `well-${i}` });
  if (U.tab === 'city') {
    if (U.where !== 'docks') return { n: 6, title: 'Choose the Docks', text: 'Every district has its own mission. The Docks are the easiest, and a client is paying tonight.', at: 'map-docks' };
    return { n: 7, title: 'Read the odds, then send it', text: 'The big number is your chance. Below it is every reason why: stats first, then tags that help or hurt. Tonight’s mission can’t fail.', at: 'send-0' };
  }
  if (U.tab !== 'lab') return { n: 1, title: 'Back to the lab', text: 'Your monster isn’t finished yet.', at: 'tab-lab' };
  const mixed = 'mars+lead', leave = { n: 5, title: 'Send it out', text: 'Its odds at the Docks have gone from 20% to about 65%. Time to see what it can do.', at: 'sendoff' };
  if (!inside(mixed)) {
    if (has(mixed)) {
      if (!kinds.includes(mixed)) return { n: 3, title: 'Pick up your mixture', text: 'Find Tincture of Multiplication on the shelf and press it.', at: shelfId(mixed) };
      if (kinds.length > 1) return { n: 3, ...remove(wrong([mixed])) };
      return { n: 3, title: 'Now press the body', text: 'The mixture is Huge: it raises Strength and makes the whole monster bigger. Each label shows what would change before you commit.', at: 'call-body' };
    }
    const need = ['mars', 'lead'].filter(k => !kinds.includes(k));
    if (!need.every(has)) return { ...leave, text: 'You’ve gone your own way, which is the right instinct. Send your monster out when you’re ready.' };
    if (wrong(['mars', 'lead']) >= 0) return { n: 1, ...remove(wrong(['mars', 'lead'])) };
    if (need.length) return { n: 1, title: `Pick up ${E.BASES[need[0]].short}`, text: need.length === 2 ? 'Vials are your raw materials. Two different ones make something new.' : 'Now something to mix it with.', at: shelfId(need[0]) };
    return { n: 2, title: 'Mix them', text: 'The bar shows the risk. These two are both Fixed, so nothing can go wrong. Volatile vials are less polite.', at: 'mix' };
  }
  if (!inside('quicksilver') && has('quicksilver')) {
    if (!kinds.includes('quicksilver')) return kinds.length > 1 ? { n: 4, ...remove(0) } : wrong([]) >= 0 ? { n: 4, ...remove(wrong([])) } : { n: 4, title: 'It’s big, but it shambles', text: 'Shambling hurts at the Docks. Pick up Quicksilver, which raises Agility.', at: shelfId('quicksilver') };
    if (kinds.length > 1) return { n: 4, ...remove(wrong(['quicksilver'])) };
    return { n: 4, title: 'Press the legs', text: 'Legs favor Mercury, the principle in Quicksilver, so they get a bonus from it. Unmixed vials can go straight in.', at: 'call-legs' };
  }
  return leave;
}
// One short tip the first time something new matters.
const TIPS = [
  ['rival', () => S.rival?.at, 'Crake is on the map', 'The rival’s creature stays three nights. Beat it for grade II mutagens and a clue. Ignore it and it undoes a step of your work.', 'tab-city'],
  ['crake', () => S.rival?.found && !S.rival.beaten && S.rival.found <= S.night, 'You found the laboratory', 'It’s the island on the west of your map. One successful raid gets rid of Crake for good.', 'tab-city'],
  ['army', () => E.garrisons(S).length, 'The army has moved in', 'Terrorizing a district brings soldiers for three nights. Strike somewhere else, wait, or run a Distraction to draw them off.', 'tab-city'],
  ['guns', () => S.guns && S.dread.army < 3, 'They have seen your Kaiju', 'The army is bringing siege guns, which limit a Kaiju wherever soldiers stand. Bombers burn mutagens out of it when it terrorizes. Taking the Army Depot and the Airfield ends both.', 'tab-city'],
  ['alarm', () => S.alarm >= 2 && E.battalions(S), 'The alarm is up', 'Terrorizing on consecutive nights makes the next one harder everywhere. Spend a night on anything else and it settles.', 'tab-city'],
  ['hot', () => S.discovery >= 60, 'They’re getting close', 'At 100 the game ends. A Distraction in the Suburbs brings discovery down, and quiet missions add less.', 'tab-city'],
  ['alert', () => S.discovery >= 25, 'The city is on alert', 'Each mark on the discovery bar makes every mission a little harder.', null],
  ['push', () => E.DISTRICT_IDS.some(d => S.dread[d] === 2), 'One last push', 'An Abandoned district surrenders to a monster that is Terrifying, Huge or Devouring. Press any tag to see what it does.', 'tab-city'],
  ['void', () => S.occult, 'A fourth principle', 'Ichor mixes with everything you own. Its reactions are strong, but some missions punish them.', 'tab-grimoire'],
  ['star', () => S.star, 'A fifth principle', 'Star Jelly is Fixed, so it is a safe partner for Volatile vials. Star-grown parts heal themselves.', 'tab-grimoire'],
  ['chapel', () => S.chapel && !S.occult, 'Something new on the map', 'The Drowned Chapel is open. It rewards cleverness and armor, and holds something you can’t buy.', 'tab-city'],
  ['wound', () => S.monsters.some(m => Object.values(m.parts).some(id => id && E.freshPart(S, id).wounded)), 'Something is wounded', 'A wounded part works at half strength. Press the limb, then Heal it on the bench.', null],
  ['shop', () => affordable(), 'You can afford an upgrade', 'Stabilized Tissue is the usual first choice: every part holds one more mutagen.', 'tab-supplies'],
  ['parts', () => E.shelf(S).some(p => p.bonus), 'A better part', 'Captured parts carry a bonus. Press the matching limb to compare and swap. Mutagens stay in the part they were injected into.', null],
  ['waste', () => S.waste, 'Keep the waste', 'One unit of Caput Mortuum makes a risky mix safe. Tick the box in the beaker when you need it.', null],
  ['book', () => U.tab === 'grimoire', 'Your grimoire', 'Every mixture you make is written here. Press a question mark to load that pair into the beaker.', null],
  ['client', () => U.tab === 'city' && S.clients.length, 'Paying clients', 'A dollar sign means someone will pay for that district’s own mission tonight. They change every night.', null],
];
const nextTip = () => (S.guide || !S.tips ? null : TIPS.find(([id, when, , , at]) => !S.tips.includes(id) && at !== `tab-${U.tab}` && when()) || TIPS.find(([id, when]) => !S.tips.includes(id) && when()));
function banner() {
  let out = '';
  if (S.test) out += `<div class="intro testbar"><p><b>Testing: ${SCENARIOS[S.test].name}.</b> ${SCENARIOS[S.test].look}</p>${btn('scenario', 'Start it over', { data: `data-v="${S.test}"`, id: 'test-again' })}${btn('leavetest', 'Back to my game', { id: 'leavetest' })}</div>`;
  const g = guideStep(), t = g ? null : nextTip();
  if (g) out += `<div class="intro guide" role="status"><p><b>${g.title}</b>${g.n ? ` <span class="soft">Step ${g.n} of 7</span>` : ''}<br>${g.text}</p>${btn('skipguide', g.done || 'Skip the guide', { id: 'skipguide' })}</div>`;
  if (t) out += `<div class="intro guide" role="status"><p><b>${t[2]}</b><br>${t[3]}</p>${btn('seen', 'Got it', { data: `data-v="${t[0]}"`, id: 'seen' })}${btn('tipsoff', 'Turn tips off', { id: 'tipsoff', cls: 'plain' })}</div>`;
  U.point = g?.at || null;
  return out;
}
// Ring the control the guide is talking about, and bring it into view when the step changes.
function point() {
  const el = U.point && $(U.point);
  if (!el) { U.hint = null; return; }
  el.classList.add('hint');
  if (U.hint === U.point || U.modal) return;
  U.hint = U.point;
  requestAnimationFrame(() => { const x = $(U.point); if (!x) return; const r = x.getBoundingClientRect(), low = innerWidth < 680 ? 90 : 10; if (r.top < 150 || r.bottom > innerHeight - low || r.left < 0 || r.right > innerWidth) x.scrollIntoView({ block: 'center', inline: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
}
function tagHtml(t) {
  const good = new Set(), bad = new Set();
  for (const d of E.PLACES) for (const ms of E.missionsIn(S, d)) { const where = `${E.DISTRICTS[d].name}${ms.type === 'standing' ? '' : ms.goal === 'duel' ? ' (duel)' : ' (Terrorize)'}`; if (ms.helps.includes(t)) good.add(where); if (ms.hurts.includes(t)) bad.add(where); }
  const from = Object.values(E.KINDS).filter(k => k.tags.includes(t) && S.grimoire[k.id]).map(k => k.name), flaw = Object.entries(E.FLAW).find(([, f]) => f === t);
  const why = t === 'Shambling' ? 'A monster shambles when its Agility is too low for its bulk. Put something quick in its legs.' : flaw ? `A flaw. It appears when everything in a part shares ${cap(flaw[0])}. Mix in another principle to lose it.` : from.length ? `You can get it from ${from.join(', ')}.` : 'You haven’t written down a mixture that gives this yet.';
  return `<div class="in"><h2 class="tagname">${tagSvg(t)}${t}</h2><p>${why}</p>${E.DREAD_TAGS.includes(t) ? '<p>Frightening enough to make an Abandoned district surrender.</p>' : ''}<ul class="facts"><li><span><b class="ok">Helps, +20%</b><br>${[...good].join(', ') || 'Nowhere open right now'}</span></li><li><span><b class="warn">Hurts, −20%</b><br>${[...bad].join(', ') || 'Nowhere open right now'}</span></li></ul><div>${btn('close', 'Close', { cls: 'go', id: 'close' })}</div></div>`;
}
const testingHtml = () => `<div class="in"><h2>Testing</h2><p>Each scenario starts the same way every time. Your own game is kept safe while you test.</p>
  <div class="lengths">${Object.entries(SCENARIOS).map(([id, x]) => btn('scenario', `<b>${x.name}</b><small>${x.look}</small>`, { data: `data-v="${id}"`, id: `scene-${id}` })).join('')}</div>
  <h3>Change the game you’re in</h3><p class="soft small">These are recorded in the playtest notes.</p><div class="team">${Object.entries(TWEAKS).map(([id, x]) => btn('tweak', x.name, { data: `data-v="${id}"`, id: `tweak-${id}` })).join('')}</div>
  <label for="remarks"><h3>What did you notice?</h3></label><textarea id="remarks" rows="4" placeholder="Anything confusing, unfair, dull or delightful">${esc(remarks)}</textarea>
  <div class="acts">${btn('copy', 'Copy playtest notes', { cls: 'go', id: 'copy3' })}${S.test ? btn('leavetest', 'Back to my game', { id: 'leavetest2' }) : ''}${btn('close', 'Close', { id: 'close' })}</div></div>`;
function reportHtml(r) {
  const M = r.mission, c = r.chance, seg = [['critical', c / 5], ['success', c * 0.8], ['failure', (100 - c) * 0.7], ['disaster', (100 - c) * 0.3]];
  const line = f => {
    if (f.kind === 'stat') return [`${f.label.map(cap).join(' and ')} ${f.pct >= 0 ? 'were enough' : 'fell short'}: ${f.value} against ${f.against}`, f.pct];
    return [f.kind === 'help' ? `${f.label} made it easier` : `${f.label} got in the way`, f.pct];
  };
  const words = { critical: 'A masterpiece. They will write songs.', success: 'It went to plan.', failure: 'It went wrong, but something limped home.', disaster: 'Nothing came back.' }[r.result];
  return `<div class="top">${r.art}</div><div class="in"><p class="soft">Night ${r.night}, ${E.DISTRICTS[M.d].name}</p><h2>${M.title}</h2>
    <ul class="facts">${r.factors.map(f => { const [t, p] = line(f); return `<li class="beat"><span>${t}</span><b>${sign(p)}%</b></li>`; }).join('')}</ul>
    <div class="beat"><p><b>${c}% chance</b></p><div class="trackbox"><div class="slide" data-to="${r.roll}"><i class="needle"></i></div><div class="track">${seg.map(([k, w]) => `<span class="t-${k}" style="width:${w}%">${w > 17 ? RESULT[k] : ''}</span>`).join('')}</div></div></div>
    <div class="beat"><p class="stamp">${RESULT[r.result]}</p><p>${words}${r.emptyHanded ? ' But it couldn’t hold on to the prize. It needs more Grasp.' : ''}</p>
    ${r.unlocked === 'star' ? '<p class="found astral-found"><b>You have touched a Star.</b> Star Jelly is a new principle. It reacts with everything you own.</p>' : ''}${r.unlocked === 'void' ? '<p class="found"><b>You have met the Void.</b> Ichor is a new principle. It reacts with everything you own.</p>' : ''}${r.crake ? '<p class="found"><b>Crake is finished.</b> The laboratory is yours, and so is everything in it.</p>' : ''}${rivalNews(r.rival) ? `<p class="army rival"><b>${rivalNews(r.rival)[0]}</b> ${rivalNews(r.rival)[1]}</p>` : ''}${(r.opened || []).map(k => `<p class="found"><b>${OPENED[k][0]}</b> ${OPENED[k][1]}</p>`).join('')}${r.army?.to ? `<p class="army"><b>The army moves in.</b> ${E.DISTRICTS[r.army.to].name} is garrisoned through night ${r.army.until}.${r.army.left.length ? ` They left ${r.army.left.map(x => E.DISTRICTS[x].name).join(' and ')} to do it.` : ''}</p>` : ''}
    ${r.guns ? `<p class="army"><b>They saw how big it is.</b> The army is bringing siege guns. They arrive on night ${r.guns}.</p>` : ''}${marchNews(r.marched)}
    <ul class="facts">${r.gains.map(g => `<li><span>${esc(g)}</span></li>`).join('')}${r.losses.map(g => `<li><span><b>${esc(g)}</b></span></li>`).join('')}<li><span>Discovery</span><b>${r.discovery[0]} to ${r.discovery[1]}</b></li></ul></div>
    <div>${btn('close', r.ending ? 'See what happened' : 'Next night', { cls: 'go', id: 'close' })}</div></div>`;
}
function endHtml() {
  const t = S.tally, win = S.over === 'win', next = E.nextGoal(S), m = S.monsters.find(E.isWhole);
  const avg = t.chances.length ? Math.round(t.chances.reduce((a, b) => a + b, 0) / t.chances.length) : 0;
  return `<div class="top">${m ? figure(m) : monsterSvg({}, { label: 'Empty outline' })}</div><div class="in"><h2>${win ? S.goal === 14 ? 'The world is next' : 'The city is yours' : 'They found the lab'}</h2>
    <p>${win ? `${cap(COUNT[S.goal])} districts surrendered by night ${S.night}. They have learned to appreciate your genius.` : `Torches, floodlights and a warrant on night ${S.night}. ${E.surrendered(S)} of ${COUNT[S.goal]} districts had surrendered.`}</p>
    <ul class="facts"><li><span>Missions sent, average chance</span><b>${t.chances.length}, ${avg}%</b></li><li><span>Mixes made, wasted</span><b>${t.mixes}, ${t.waste}</b></li><li><span>Mixtures discovered</span><b>${Object.keys(S.grimoire).length} of ${Object.values(E.KINDS).filter(k => k.type !== 'base' && (S.occult || !k.principles.includes('void')) && (S.star || !k.principles.includes('star'))).length}</b></li><li><span>Monsters lost</span><b>${t.lost}</b></li></ul>
    <p class="soft">Copy the notes and paste them to Claude to help tune the game.</p>${win && next ? `<p><b>Or keep going for ${COUNT[next]}.</b> Your loyal districts will hide you: discovery −40.</p>` : ''}<div class="team">${win && next ? btn('playon', `Go for ${COUNT[next]}`, { cls: 'go', id: 'playon' }) : ''}${btn('restart', 'New game', { cls: win && next ? '' : 'go', id: 'again' })}${btn('copy', 'Copy playtest notes', { id: 'copy2' })}${S.test ? btn('scenario', 'Start the test over', { data: `data-v="${S.test}"`, id: 'retest' }) + btn('leavetest', 'Back to my game', { id: 'leavetest3' }) : ''}</div></div>`;
}
function notes() {
  const t = S.tally;
  return [`Monster Maker gothic playtest, tougher army update, seed ${S.seed}${S.test ? `, scenario: ${SCENARIOS[S.test].name}` : ''}`, `Remarks: ${remarks.trim() || 'none'}`, ...(S.tweaks ? [`Changed while testing: ${S.tweaks.map(([k, n]) => `${TWEAKS[k].name} (n${n})`).join(', ')}`] : []), `Result: ${S.over || 'still playing'}, night ${S.night}, discovery ${S.discovery}, $${S.cash}, surrendered ${E.surrendered(S)}/${S.goal}`, `Chapel seen n${S.chapel || '-'}, Void unlocked n${S.occult || '-'}, manifested parts ${S.parts.filter(p => p.occult).length}`, `County open n${S.county || '-'}, crater seen n${S.crater || '-'}, Star unlocked n${S.star || '-'}, star-grown parts ${S.parts.filter(p => p.star).length}`, `Army: ${E.battalions(S)} battalions, alarm ${S.alarm}, siege guns n${S.guns || '-'}, now in ${E.garrisons(S).map(d => E.DISTRICTS[d].name).join(', ') || 'barracks'}`,
    `Rival: ${S.rival ? `level ${S.rival.level}, clues ${S.rival.clues}, lab found n${S.rival.found || '-'}, beaten n${S.rival.beaten || '-'}` : 'not seen'}. Favors: ${Object.entries(S.favors).map(([k, n]) => `${E.FAVORS[k].name} ×${n}`).join(', ') || 'none'}`,
    `Missions: ${t.critical} critical, ${t.success} success, ${t.failure} failure, ${t.disaster} critical failure; ${t.lost} monsters lost`,
    `Mixing: ${t.mixes} mixes, ${t.waste} wasted; ${t.injections} injections, ${t.forced} forced, ${t.dissolved} dissolved`,
    `Found: ${Object.keys(S.grimoire).map(k => `${E.KINDS[k].name} (n${S.grimoire[k]})`).join(', ') || 'none'}`,
    `Whole-body: ${Object.keys(S.sympathies).map(k => E.SYMPATHIES[k].name).join(', ') || 'none'}`, `Upgrades: ${Object.keys(S.upgrades).map(k => `${E.UPGRADES[k].name} (n${S.upgrades[k]})`).join(', ') || 'none'}`,
    `Districts: ${E.DISTRICT_IDS.map(d => `${E.DISTRICTS[d].name} ${S.dread[d]}`).join(', ')}`, '', ...S.log.map(l => `n${l.night} ${l.where}, ${l.what}${l.chance === null ? '' : `, ${l.chance}%, ${l.result}`}`)].join('\n');
}

/* ---------- drawing ---------- */
let timers = [];
function draw() {
  const focus = document.activeElement?.id;
  const strip = document.querySelector('.vials')?.scrollLeft || 0, pan = document.querySelector('.mapbox')?.scrollLeft;
  $('top').innerHTML = top();
  $('main').innerHTML = banner() + { lab, city, supplies, grimoire }[U.tab]() + `<div class="foot">${btn('how', 'How it works', { id: 'how2' })}${btn('copy', 'Copy playtest notes', { id: 'copy' })}${btn('restart', 'New game', { id: 'restart' })}<span class="soft small">The game saves in this browser as you play.</span></div>`;
  if (strip && U.tab === 'lab') document.querySelector('.vials').scrollLeft = strip;
  const box = document.querySelector('.mapbox');   // on a phone the map scrolls sideways
  if (box) box.scrollLeft = pan ?? box.scrollWidth * 0.12;
  document.body.dataset.tab = U.tab; document.body.classList.toggle('guiding', !!U.point);
  U.struck = false;
  if (focus && !U.modal) $(focus)?.focus({ preventScroll: true });
  point();
  save();
}
function store(key, text) { try { if (text === null) localStorage.removeItem(key); else localStorage.setItem(key, text); } catch { /* private mode: the game still plays */ } }
function recall(key) { try { return localStorage.getItem(key); } catch { return null; } }
const save = () => store(SAVE, JSON.stringify(S));
function overlay(html, label) {
  if (!U.modal) U.opener = document.activeElement?.id;
  U.modal = label;
  $('main').inert = $('top').inert = true;
  $('modal').innerHTML = `<div class="veil"><div class="sheet" role="dialog" aria-modal="true" aria-label="${label}">${html}</div></div>`;
  $('modal').querySelector('button')?.focus({ preventScroll: true });
}
function closeOverlay() {
  timers.forEach(clearTimeout); timers = [];
  U.modal = null; $('modal').innerHTML = ''; $('main').inert = $('top').inert = false;
  if (S.over) overlay(endHtml(), 'End of the game'); else { draw(); ($(U.opener) || $('main')).focus({ preventScroll: true }); }
}
function showReport(r) {
  draw();
  overlay(reportHtml(r), 'Mission report');
  const beats = [...$('modal').querySelectorAll('.beat')], needle = $('modal').querySelector('.slide');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let t = still ? 0 : 350;
  beats.forEach((b, i) => {
    const last = i === beats.length - 1, bar = i === beats.length - 2;
    if (last && !still) t += 900;
    timers.push(setTimeout(() => { b.classList.add('in-view'); if (bar) timers.push(setTimeout(() => { needle.style.transform = `translateX(${needle.dataset.to}%)`; }, 30)); if (last) say(`${RESULT[r.result]}. Discovery ${r.discovery[1]}.`); }, t));
    if (!still) t += 550;
  });
}
// Pressing anywhere on a report finishes the reveal at once.
function skipReveal() {
  const n = $('modal').querySelector('.slide');
  if (!n || !$('modal').querySelector('.beat:not(.in-view)')) return;
  timers.forEach(clearTimeout); timers = [];
  $('modal').querySelectorAll('.beat').forEach(b => b.classList.add('in-view'));
  n.style.transform = `translateX(${n.dataset.to}%)`;
}
const clearWells = () => { U.wells = [null, null]; U.waste = false; U.sure = null; };
function news() {   // whole-body effects found since the last look
  const out = S.fresh.map(id => `${E.SYMPATHIES[id].discord ? 'Discord' : 'Sympathy'} found: <b>${E.SYMPATHIES[id].name}</b>. ${E.SYMPATHIES[id].text}`).join(' ');
  S.fresh = [];
  return out;
}

/* ---------- actions ---------- */
const act = {
  tab(v) { go(v); return true; },
  how() { overlay(`<div class="in">${HOW}<div class="acts">${btn('close', 'Back to work', { cls: 'go', id: 'close' })}${btn('tips', S.tips ? 'Turn tips off' : 'Turn tips on', { id: 'tips' })}</div></div>`, 'How it works'); return true; },
  tag(v) { overlay(tagHtml(v), v); return true; },
  skipguide() { S.guide = 0; if (U.modal) { closeOverlay(); return true; } },
  seen(v) { S.tips.push(v); },
  tipsoff() { S.tips = null; say('Tips are off. How it works can turn them back on.', true); },
  tips() { S.tips = S.tips ? null : []; closeOverlay(); return true; },
  testing() { overlay(testingHtml(), 'Testing'); return true; },
  scenario(v) {
    if (!S.test) { mine = JSON.stringify(S); store(`${SAVE}-mine`, mine); }
    S = SCENARIOS[v].make(); S.test = v; swap(SCENARIOS[v].where);
    if (v === 'guided') { draw(); overlay(WELCOME(), 'Welcome'); return true; }
  },
  leavetest() {
    const kept = mine || recall(`${SAVE}-mine`);
    S = kept ? E.mendSave(JSON.parse(kept)) : E.newGame(undefined, 7);
    mine = null; store(`${SAVE}-mine`, null); swap();
    say(kept ? 'Back in your own game' : 'Your own game couldn’t be found, so this is a new one', true);
  },
  tweak(v) { TWEAKS[v].run(S); (S.tweaks ||= []).push([v, S.night]); say(`Done: ${TWEAKS[v].name}`, true); },
  favor(v) { const t = E.buyFavor(S, v); if (t) say(t, true); },
  suffuse() {
    const v = U.wells.map(vialById).find(Boolean), m = monster(), name = v && E.vialName(v);
    if (!v || !E.suffuse(S, v.id, m.id)) return;
    clearWells(); U.struck = true; U.last = { head: `${esc(m.name)} soaked it all up`, text: `${name} runs through the whole body at double strength. ${news()}` }; say(U.last.head);
  },
  close() { closeOverlay(); return true; },
  pick(v) {
    const ids = v.split(',').map(Number), free = ids.find(id => !U.wells.includes(id));
    U.last = null; U.sure = null;
    if (free === undefined) { U.wells = U.wells.map(w => (ids.includes(w) ? null : w)); if (!U.wells[0]) U.wells = [U.wells[1], null]; return; }
    const spot = U.wells.indexOf(null);
    U.wells[spot < 0 ? 1 : spot] = free;
  },
  unwell(v) { U.wells[v] = null; if (!U.wells[0]) U.wells = [U.wells[1], null]; U.sure = null; U.waste = false; },
  waste() { U.waste = !U.waste; },
  mix() {
    const r = E.mix(S, U.wells[0], U.wells[1], U.waste);
    clearWells();
    if (!r.ok) { U.last = { head: 'Nothing happens', text: r.why, dud: true }; return; }
    if (!r.vial) U.last = { dud: true, head: 'Caput Mortuum', text: r.byChance ? 'It boiled over. One unit of waste, which can make a later mix safe.' : 'These two destroy each other. One unit of waste, which can make a later mix safe.' };
    else {
      U.wells[0] = r.vial.id;
      const K = E.KINDS[r.vial.kind], extra = { boosted: ' It came out a grade stronger!', muddied: ' It came out muddied.' }[r.outcome] || '';
      U.last = { head: `${r.isNew ? 'New discovery: ' : ''}${E.vialName(r.vial)}`, text: `${kindLine(r.vial)}.${extra}${K.perk ? ` ${K.perk}.` : ''}` };
    }
    say(U.last.head);
  },
  inject(v) {
    const vial = U.wells.map(vialById).find(Boolean), part = E.freshPart(S, +v), forced = E.injectCheck(S, part).forced;
    if (forced && U.sure !== part.id) { U.sure = part.id; return; }
    const name = E.vialName(vial), where = part.slot, r = E.inject(S, vial.id, part.id);
    clearWells();
    const extra = news(), st = !r.dissolved && E.partInfo(part);
    U.struck = !r.dissolved;
    U.last = r.dissolved ? { dud: true, head: `The ${where} dissolved`, text: 'You scrape one unit of Caput Mortuum off the slab.' }
      : { head: `${name} took hold`, text: `${cap(where)}: ${st.state && st.state !== 'settled' ? `${STATE_TEXT[st.state]}${st.flaw ? `, but ${st.flaw}` : ''}.` : r.forced ? 'it held, but the part is Unstable.' : 'settling in nicely.'} ${extra}` };
    say(U.last.head);
  },
  limb(v) {
    const held = U.wells.filter(Boolean), id = monster()?.parts[v];
    U.slot = v;
    if (held.length === 1 && id && E.injectCheck(S, E.freshPart(S, id)).ok) act.inject(String(id));
  },
  monster(v) { U.monster = +v; U.sure = null; },
  newmonster() { const m = E.addMonster(S); if (m) U.monster = m.id; },
  dismantle() { const m = monster(); E.dismantle(S, m.id); U.monster = S.monsters[0]?.id ?? null; U.last = { head: `${esc(m.name)} is in pieces`, text: 'The parts are back on the shelf.' }; },
  attach(v) { E.attach(S, monster().id, +v); U.sure = null; const n = news(); if (n) U.last = { head: 'Something stirs', text: n }; },
  detach(v) { E.detach(S, monster().id, v); U.sure = null; },
  heal(v) { E.heal(S, +v); },
  sendoff() { U.team = [monster().id]; clearWells(); U.scroll.city = 0; go('city'); return true; },
  load(v) {
    const n = E.recipeNeed(S, v), ids = E.loadRecipe(S, v);
    if (!ids) return;
    U.wells = ids; U.last = null; U.sure = null; U.waste = false;
    say(n.cost ? `Bought ${n.buy.map(k => E.BASES[k].name).join(' and ')} for ${money(n.cost)}` : 'Both vials are in the beaker', true);
    U.scroll.lab = 0; go('lab'); scrollTo(0, 0);
    return true;
  },
  playon() { E.playOn(S); closeOverlay(); return true; },
  where(v) { U.where = v; },
  team(v) { const id = +v; if (!S.upgrades.pens) U.team = [id]; else U.team = U.team.includes(id) && U.team.length > 1 ? U.team.filter(x => x !== id) : [...new Set([...U.team, id])]; },
  send(v) {
    const ms = E.missionsIn(S, U.where)[+v], art = U.team.map(id => figure(S.monsters.find(m => m.id === id))).join('');
    const r = E.runMission(S, ms, U.team);
    if (!r.ok) return;
    U.last = null; if (!E.isOpen(S, U.where)) U.where = 'docks';
    r.report.art = art; showReport(r.report);
    return true;
  },
  lie() { const r = E.lieLow(S); say(`A quiet night. Discovery ${r.after}.${[...r.opened.map(k => OPENED[k]), rivalNews(r.rival), r.marched.length && ['The army is ahead of you.', marchText(r.marched)]].filter(Boolean).map(x => ` ${x[0]} ${x[1]}`).join('')}`, r.opened.length > 0 || !!r.rival || r.marched.length > 0); if (S.over) { closeOverlay(); return true; } },
  buyvial(v) { const [k, g = 1] = v.split(':'), got = E.buyVial(S, k, +g); if (got) say(`Bought ${E.vialName(got)}`, true); },
  buypart(v) { if (E.buyPart(S, v)) say(`Bought a plain ${v}`, true); },
  upgrade(v) { if (E.buyUpgrade(S, v)) say(`${E.UPGRADES[v].name} installed. ${E.UPGRADES[v].text}`, true); },
  cell(v) { U.cell = v; },
  copy() {
    const done = ok => { const b = $('copy3') || $('copy2') || $('copy'); if (b) b.textContent = ok ? 'Copied' : 'Copy was blocked'; };
    try { navigator.clipboard.writeText(notes()).then(() => done(true), () => done(false)); } catch { done(false); }
    return true;
  },
  restart() {
    overlay(`<div class="in"><h2>New game</h2><p>${S.over ? 'How far do you want to go?' : S.test ? 'This leaves the test and replaces your own saved game. How far do you want to go?' : 'This ends the game you are playing now. How far do you want to go?'}</p><label class="check"><input type="checkbox" id="with-guide"> Start with the guided first night</label><div class="lengths">${E.GOALS.map(g => btn('begin', `<b>${LENGTH[g][0]}</b><small>${LENGTH[g][1]}</small>`, { data: `data-v="${g}"`, id: `begin-${g}` })).join('')}</div><div>${btn('close', 'Go back', { id: 'close' })}</div></div>`, 'New game');
    return true;
  },
  begin(v) {
    S = E.newGame(undefined, +v, !!$('with-guide')?.checked); mine = null; store(`${SAVE}-mine`, null); swap();
  },
};
// A different game has been put on the slab: clear everything that belonged to the last one.
function swap(where = 'docks') {
  timers.forEach(clearTimeout); timers = [];
  U = freshUi(); U.where = where; history.replaceState(null, '', '#lab');
  $('modal').innerHTML = ''; $('main').inert = $('top').inert = false; scrollTo(0, 0);
}
function run(el) {
  const name = el.dataset.act;
  if (!act[name](el.dataset.v)) draw();
}
// Screens are addresses, so Back and shared links work.
function go(tab) {
  U.scroll[U.tab] = scrollY; U.tab = tab; U.last = null;
  if (location.hash !== `#${tab}`) history.pushState(null, '', `#${tab}`);
  draw(); scrollTo(0, U.scroll[tab] || 0);
}
const fromHash = () => (['lab', 'city', 'supplies', 'grimoire'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'lab');
for (const ev of ['popstate', 'hashchange']) addEventListener(ev, () => { if (S && !U.modal && U.tab !== fromHash()) { U.tab = fromHash(); draw(); } });
document.addEventListener('click', e => { if (U.modal) skipReveal(); const el = e.target.closest('[data-act]'); if (el && !el.disabled) run(el); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && U.modal && !S.over) closeOverlay();
  const el = e.target.closest?.('g[data-act]');
  if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); run(el); }
});
document.addEventListener('input', e => { if (e.target.id === 'remarks') { remarks = e.target.value; store(`${SAVE}-remarks`, remarks); } });
document.addEventListener('change', e => { if (e.target.id === 'name') { monster().name = e.target.value.trim() || 'Nameless'; draw(); } });

/* ---------- start ---------- */
const usable = x => x && x.v === 1 && Array.isArray(x.vials) && Array.isArray(x.monsters);
function start(data) {
  let saved = usable(data) ? data : null;
  if (!saved) try { saved = JSON.parse(localStorage.getItem(SAVE)); } catch { /* nothing saved */ }
  const fresh = !usable(saved);
  S = fresh ? E.newGame(undefined, 7, true) : E.mendSave(saved);
  remarks = recall(`${SAVE}-remarks`) || '';
  U = freshUi(); U.tab = fresh ? 'lab' : fromHash();
  draw();
  if (fresh) overlay(WELCOME(), 'Welcome');
  if (S.over) overlay(endHtml(), 'End of the game');
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => S);
if (hot?.ready) hot.ready(start); else start(hot?.data);
