// All drawings. Every monster is assembled from the same silhouettes, plus growths for each tag.
import { KINDS, partInfo } from './engine.js';

/* Left-side growths, drawn upward from (0,0). Each is mirrored onto the right side. */
const GROWTH = {
  Terrifying: '<path d="M-9 4C-13-20-6-40 14-50C5-31 6-12 9 4Z"/>',
  Huge: '<path d="M-27 8C-32-20-12-36 5-31C24-28 32-8 25 8Z"/><path d="M-30 2C-44-4-42-22-29-24C-20-22-18-8-22 2Z"/>',
  Fireproof: '<path d="M-22 6C-24-12-12-22-2-22C-12-34-4-46 8-46C4-34 16-28 16-18C24-10 20 2 16 6Z"/><path class="cut" d="M-14-2C-12-10-4-12 2-6M-3-24C2-30 8-28 11-22M2-8C6-14 12-12 14-6"/>',
  Leaping: '<path d="M-6 4L-20-40L2-78L10-73L-5-38L8 4Z"/><path d="M2-78L16-84L10-70Z"/>',
  Crushing: '<path d="M-7 6C-12-10-29-24-25-48C-21-66-4-72 5-62C-7-52-7-40-1-31C2-46 13-57 23-52C31-32 18-8 9 6Z"/><path class="cut" d="M-13-28L-7-25M-12-38L-6-36"/>',
  Dissolving: '<path d="M-20 0C-22-14 18-14 18 0C18 8 14 6 13 14C12 24 6 24 6 14C6 6 0 6-1 16C-1 34-10 34-10 18C-10 6-19 10-20 0Z" class="ooze"/>',
  Echolocating: '<path d="M-14 6C-24-22-14-54 8-68C8-44 20-20 13 6Z"/><path class="cut" d="M-4-4C-9-22-4-40 3-50"/>',
  Gasproof: '<path d="M-8 6L-8-16L8-16L8 6Z"/><circle cy="-26" r="17"/><g class="hole"><circle cx="-6" cy="-30" r="3"/><circle cx="6" cy="-30" r="3"/><circle cy="-20" r="3"/></g>',
  Stealthy: '<path d="M-6 6C-26-4-34-22-28-36C-20-30-16-30-14-44C-4-38 0-34 4-50C14-36 14-14 9 6Z"/><g class="hole"><circle cx="-14" cy="-18" r="4"/><circle cx="0" cy="-26" r="3"/><circle cx="-2" cy="-8" r="2.5"/></g>',
  Explosive: '<circle cx="-9" cy="-6" r="13"/><circle cx="8" cy="-14" r="11"/><circle cx="-2" cy="-26" r="9"/><g class="glow"><circle cx="-11" cy="-8" r="7"/><circle cx="8" cy="-15" r="5.5"/><circle cx="-2" cy="-27" r="4"/></g>',
  Devouring: '<path d="M-7 6C-30-6-36-38-10-62C-17-42-13-32-3-27L-8-20L2-17L-4-10L9-6L8 6Z"/>',
  Winged: '<path d="M4 6C-4-46-52-92-112-104C-104-82-106-62-116-42C-94-50-80-44-73-28C-57-40-42-32-37-12C-24-20-10-12-2 8Z"/><path class="cut" d="M-8-14C-36-52-68-78-104-96M-14-14C-36-38-56-46-72-34M-10-10C-22-22-30-22-37-16"/>',
  Tentacled: '<path d="M-9 6C-15-12-36-16-34-40C-32-60-8-62-6-48C-5-40-15-40-17-46C-24-40-14-26-2-18C2-26-2-36 2-50C6-68 28-66 28-50C28-40 18-40 18-47C10-46 14-26 9 6Z"/><path class="cut" d="M-24-34L-20-32M-18-24L-14-23M6-30L10-30M6-42L10-41"/>',
  Hexing: '<path class="hex" d="M-13 6C-28-14-9-26-14-50C2-42 4-30 4-22C10-28 11-36 8-44C25-28 24-6 11 6Z"/>',
  'Many-Eyed': '<circle cx="-14" cy="-10" r="11"/><circle cx="8" cy="-18" r="14"/><circle cx="-8" cy="-34" r="9"/><g class="glow"><ellipse cx="-14" cy="-10" rx="7" ry="5"/><ellipse cx="8" cy="-18" rx="10" ry="7"/><ellipse cx="-8" cy="-34" rx="5.500" ry="4"/></g><circle cx="-14" cy="-10" r="2.500"/><circle cx="8" cy="-18" r="3.500"/><circle cx="-8" cy="-34" r="2"/>',
  Phasing: '<path d="M-22 0H14V-7H-18ZM-12-12H22V-19H-8ZM-24-24H8V-30H-18ZM-6-35H18V-41H-2ZM-16-46H2V-51H-12Z"/>',
  Undying: '<path d="M-12 6L-14-14L-28-34L-16-28L-14-50L-4-30L4-56L9-30L22-42L14-14L12 6Z"/><g class="bone"><path d="M-9-2H9V-8H-9ZM-7-13H8V-18H-7Z"/></g>',
  Maddening: '<path d="M-9 6C-32-6-42-40-18-58C10-74 32-48 18-32C8-20-8-28-4-40C-1-47 8-46 8-40C12-50-4-58-12-46C-22-28-6-10 9 4Z"/>',
  Magnetic: '<path d="M-6 8V-6H6V8ZM-23-50V-24C-23 4 23 4 23-24V-50H10V-24C10-11-10-11-10-24V-50Z"/><path class="cut" d="M-23-39H-10M10-39H23"/>',
  Irradiating: '<path d="M-14 6L-25-34L-15-38L-5 6ZM-5 6L-6-54H6L5 6ZM5 6L15-38L25-34L14 6Z"/><g class="astral"><circle cx="-20" cy="-38" r="8"/><circle cy="-57" r="9"/><circle cx="20" cy="-38" r="8"/></g>',
  Telepathic: '<path d="M-22 5C-40-12-30-40-10-39C0-53 26-46 25-29C38-18 30 5 14 6Z"/><path class="cut" d="M-23-12C-14-24-6-10 2-20M-10-32C-3-24 8-36 14-25M2-4C9-15 18-6 25-14"/>',
  Levitating: '<path d="M-5 6L-3-18H3L5 6Z"/><circle cy="-32" r="13"/><path class="astral" fill-rule="evenodd" d="M-34-32a34 11 0 1 0 68 0a34 11 0 1 0-68 0ZM-27-32a27 6.500 0 1 1 54 0a27 6.500 0 1 1-54 0Z"/>',
  Crystalline: '<path d="M-10 6L-26-30L-15-45L-2 2ZM-6 6L-7-56L4-70L15-52L9 6ZM7 6L21-32L32-24L17 6Z"/><path class="cut" d="M4-68L3-8M-15-43L-8-8M21-30L13 0"/>',
  Shapeshifting: '<path d="M-14 6C-34-18-28-50-4-52C18-54 28-36 21-18C34-15 32 3 20 1C17 10 8 6 6 1C1 11-7 11-8 3Z"/><g class="hole"><ellipse cx="-11" cy="-32" rx="5" ry="7"/><ellipse cx="8" cy="-34" rx="7" ry="4"/><path d="M-10-14C-4-20 6-10 12-16C8-4-4-4-10-14Z"/></g>',
  Unearthly: '<path class="astral" d="M0-78L8-50L34-38L10-28L7 6H-7L-10-28L-34-38L-8-50Z"/><ellipse cy="-38" rx="17" ry="10"/><g class="glow"><ellipse cy="-38" rx="4" ry="8"/></g>',
};
/* Where a growth sits on each part: x, y, rotation, scale. */
const ANCHOR = { head: [174, 78, -30, 0.78], body: [152, 172, -52, 0.95], arms: [92, 332, -168, 0.85], legs: [160, 426, -112, 0.62] };
const WING = { head: [178, 86, -8, 0.42], body: [160, 176, 0, 1], arms: [126, 236, -10, 0.6], legs: [170, 372, -14, 0.42] };
const DRIP = { head: [186, 138, 0, 0.8], body: [174, 292, 0, 0.9], arms: [92, 338, 0, 0.8], legs: [172, 432, 0, 0.6] };

const mirror = g => g + `<g transform="translate(400)scale(-1 1)">${g}</g>`;
const LIMB = {
  head: '<path d="M170 122C156 98 160 56 201 52C243 54 246 96 230 122C229 142 216 150 200 150C184 150 172 142 170 122Z"/>',
  body: '<path d="M148 156C168 142 186 146 189 130L212 130C216 146 234 142 254 156C272 172 264 214 252 246C250 268 254 286 250 304L152 304C148 286 152 268 148 246C134 214 130 172 148 156Z"/>',
  arms: mirror('<path d="M160 154C130 150 112 184 106 222C100 256 86 278 80 308C74 330 84 348 92 350L95 338L101 351L107 337L114 347C120 336 114 322 116 310C126 278 140 252 146 224C152 198 164 178 160 154Z"/>'),
  legs: mirror('<path d="M154 290L200 290C200 332 190 362 189 402C190 416 200 424 199 436L144 436C142 422 158 414 158 398C152 362 146 326 154 290Z"/>'),
};
/* Manifested parts, from the chapel. */
const OCCULT = {
  head: '<path d="M168 118C146 92 152 62 168 52L160 22L184 42L200 12L216 42L240 22L232 52C250 66 252 94 232 118C236 140 244 152 238 166C230 172 228 160 224 150C222 164 226 176 216 180C208 178 210 162 206 152C202 166 204 186 194 184C186 180 192 164 188 150C184 160 184 174 174 170C164 164 172 142 168 118Z"/>',
  body: '<path fill-rule="evenodd" d="M144 158C166 138 186 146 189 128L212 128C216 146 236 138 258 158C280 176 266 216 254 246L262 306L240 292L222 308L200 292L178 308L160 292L138 306L148 246C132 216 120 176 144 158ZM176 176C164 186 166 200 178 206L192 200V180ZM224 176C236 186 234 200 222 206L208 200V180ZM180 218C172 226 176 236 184 240L193 236V220ZM220 218C228 226 224 236 216 240L207 236V220Z"/>',
  arms: mirror('<path d="M162 152C122 146 94 186 104 230C110 264 96 290 74 286C60 283 60 268 72 266C66 250 42 262 46 284C52 312 98 316 120 284C130 268 130 250 130 236C136 262 132 300 112 320C100 332 108 348 122 340C150 320 156 268 148 226C146 202 164 184 162 152Z"/>'),
  legs: mirror('<path d="M150 286L201 286L201 414C198 440 184 438 186 420C182 404 178 444 162 440C148 436 164 416 160 398C150 420 146 446 124 438C110 430 130 416 138 398C124 404 112 422 98 414C92 400 122 396 134 372C144 344 142 316 150 286Z"/>'),
};
/* Star-grown parts, from the crater. */
const STAR = {
  head: '<path d="M172 122C138 94 144 34 200 24C256 34 262 94 228 122L219 149H181Z"/>',
  body: '<path d="M150 154C168 144 184 146 188 128H212C216 146 232 144 250 154L280 176L259 200L271 220L251 240L260 264L247 276L250 304H150L153 276L140 264L149 240L129 220L141 200L120 176Z"/>',
  arms: mirror('<path d="M160 154C128 148 110 176 103 208L78 214L88 226L66 236L84 246L108 243C108 266 88 296 50 338C96 326 134 288 134 244C138 210 166 188 160 154Z"/>'),
  legs: mirror('<path d="M152 290H200C199 312 190 326 180 334L148 358L160 374L132 438H116L138 376L122 356L160 320C154 310 152 300 152 290ZM184 328L196 382L182 438H167L180 384L166 336Z"/>'),
};
const STAR_DETAIL = {
  head: '<g class="astral"><path d="M158 92C170 76 191 84 195 107C177 113 161 108 158 92ZM242 92C230 76 209 84 205 107C223 113 239 108 242 92Z"/></g><path class="cut" d="M200 30V66M176 40C172 52 178 60 170 70M224 40C228 52 222 60 230 70"/>',
  body: '<path class="cut" d="M138 200C170 216 230 216 262 200M146 240C174 254 226 254 254 240M150 275C176 286 224 286 250 275"/><g class="astral"><circle cx="200" cy="180" r="9"/></g>',
  arms: mirror('<path class="cut" d="M106 240C116 236 126 236 134 240"/>'),
  legs: mirror('<g class="astral"><circle cx="150" cy="357" r="5"/></g>'),
};
const shapeOf = (p, k) => (p?.occult ? OCCULT : p?.star ? STAR : LIMB)[k];
const OCCULT_FACE = '<g class="eye"><ellipse cx="184" cy="92" rx="6" ry="9"/><ellipse cx="217" cy="92" rx="6" ry="9"/><ellipse cx="200" cy="66" rx="10" ry="6"/></g>';
const FACE = '<g class="eye"><ellipse cx="184" cy="98" rx="9" ry="7"/><ellipse cx="219" cy="95" rx="6" ry="8"/></g><path class="cut" d="M182 124L190 128L198 123L207 128L217 122"/><path class="cut" d="M196 56L205 74M194 64L203 60M198 71L208 67"/>';
const SEAM = { head: '', body: '<path class="cut" d="M200 166L198 262M191 180L208 182M190 200L207 202M190 222L206 224M191 244L206 246"/>', arms: mirror('<path class="cut" d="M114 214L144 226M118 206L114 222M128 209L123 227M139 212L134 230"/>'), legs: mirror('<path class="cut" d="M154 350L193 354M162 343L160 359M173 344L171 361M184 346L182 361"/>') };

function growths(part, info) {
  return info.tags.filter(t => GROWTH[t]).map(t => {
    const [x, y, r, k] = (t === 'Winged' ? WING : t === 'Dissolving' ? DRIP : ANCHOR)[part.slot];
    return mirror(`<g transform="translate(${x} ${y})rotate(${r})scale(${k})">${GROWTH[t]}</g>`);
  }).join('');
}
function limb(part) {
  const shape = part.occult ? OCCULT[part.slot] : part.star ? STAR[part.slot] + STAR_DETAIL[part.slot] : LIMB[part.slot] + SEAM[part.slot] + (part.slot === 'head' ? FACE : '');
  const info = partInfo({ ...part, wounded: false }), s = info.stats;
  const bulk = { head: s.intelligence, body: s.armor + s.strength, arms: s.strength + s.damage, legs: s.agility + s.strength }[part.slot];
  const base = (part.occult ? { head: 4, body: 5, arms: 3, legs: 4 } : part.star ? { head: 3, body: 5, arms: 5, legs: 4 } : { head: 2, body: 3, arms: 2, legs: 2 })[part.slot], k = 1 + Math.min(0.28, Math.max(0, bulk - base) * 0.022);
  const pivot = { head: [200, 146], body: [200, 220], arms: [200, 160], legs: [200, 436] }[part.slot];
  const grow = `translate(${pivot[0]} ${pivot[1]})scale(${k} ${part.slot === 'arms' ? 1 : (1 + (k - 1) / 2)})translate(${-pivot[0]} ${-pivot[1]})`;
  const wounds = part.wounded ? { head: '<path class="wound" d="M168 80L188 70M172 88L190 78"/>', body: '<path class="wound" d="M220 190L246 214M214 200L240 226"/>', arms: '<path class="wound" d="M270 214L290 200M274 224L294 210"/>', legs: '<path class="wound" d="M212 330L236 344M210 342L234 356"/>' }[part.slot] : '';
  return `<g transform="${grow}">${growths(part, info)}${shape}${part.occult && part.slot === 'head' ? OCCULT_FACE : ''}${wounds}</g>`;
}
const layered = (inner, glow) => `<g class="rim ${glow}" transform="translate(-4 -3)">${inner}</g><g class="flesh">${inner}</g>`;

/* A whole monster. `parts` maps slot to part or null; missing parts show as dashed outlines. */
export function monsterSvg(parts, { huge = false, label = 'Monster silhouette', cls = '', hot = null, kaiju = false } = {}) {
  const order = ['legs', 'body', 'arms', 'head'];
  const inner = order.map(k => (parts[k] ? limb(parts[k]) : '')).join('');
  const ghost = order.map(k => (parts[k] ? '' : `<g class="ghost">${LIMB[k]}</g>`)).join('');
  const k = huge ? 1 : 0.84, all = order.map(o => parts[o]).filter(Boolean);
  const glow = all.some(p => p.occult) ? 'void' : all.some(p => p.star) ? 'star' : '';
  // At kaiju size the city comes up to its ankles.
  const town = kaiju ? '<path class="town" d="M6 456V430H22V418H38V436H50L58 410L66 436V444H88V426H108V440H124V456ZM276 456V438H292V422H306V432L320 418L334 432V444H346V406H352V396H358V406H364V440H380V426H396V456Z"/>' : '';
  return `<svg class="figure ${cls}" viewBox="${huge ? '0 0 400 460' : '0 56 400 404'}" role="img" aria-label="${label}"><ellipse class="shade" cx="200" cy="440" rx="${huge ? 150 : 118}" ry="13"/><g transform="translate(200 440)scale(${k})translate(-200 -438)">${ghost}${layered(inner, glow)}${hot ? order.map(o => `<g class="press ${hot === o ? 'on' : ''}" data-act="limb" data-v="${o}">${shapeOf(parts[o], o)}</g>`).join('') : ''}</g>${town}</svg>`;
}
const BOX = { head: '118 20 164 142', body: '84 110 232 212', arms: '50 136 300 262', legs: '112 270 176 184' };
export const partSvg = part => `<svg class="limb" viewBox="${BOX[part.slot]}" aria-hidden="true">${layered(limb(part), part.occult ? 'void' : part.star ? 'star' : '')}</svg>`;

export const tagSvg = tag => {
  const box = { Winged: '-124 -112 136 128', Dissolving: '-28 -20 54 58' }[tag] || '-40 -80 72 90';
  return GROWTH[tag] ? `<svg class="tagicon" viewBox="${box}" aria-hidden="true"><g class="flesh">${GROWTH[tag]}</g></svg>` : '';
};

/* ---------- vials ---------- */
export function vialSvg(v) {
  const ps = KINDS[v.kind].principles, id = `f${v.kind.replace(/\W/g, '')}${v.grade}${v.muddied ? 'm' : ''}`;
  const w = 28 / ps.length;
  const fill = ps.map((p, i) => `<rect x="${6 + i * w}" y="20" width="${w + 0.3}" height="26" class="p-${p}"/>`).join('');
  const bubbles = KINDS[v.kind].volatile ? '<g class="bubble"><circle cx="16" cy="30" r="2.4"/><circle cx="24" cy="26" r="1.8"/><circle cx="21" cy="36" r="2.8"/></g>' : '';
  const mud = v.muddied ? '<path class="mud" d="M6 38C12 33 17 41 23 37C28 34 31 38 34 36L34 46L6 46Z"/>' : '';
  return `<svg class="vial" viewBox="0 0 40 50" aria-hidden="true"><defs><clipPath id="${id}"><path d="M15 6H25V18C33 21 35 28 34 35C33 43 28 46 20 46C12 46 7 43 6 35C5 28 7 21 15 18Z"/></clipPath></defs><g clip-path="url(#${id})"><rect width="40" height="50" class="glass"/>${fill}${mud}${bubbles}</g><path class="outline" d="M15 6H25V18C33 21 35 28 34 35C33 43 28 46 20 46C12 46 7 43 6 35C5 28 7 21 15 18Z"/><path class="cork" d="M14 2H26V8H14Z"/></svg>`;
}

/* ---------- symbols for the six bases, after the old chemists' signs ---------- */
const SIGN = {
  mars: '<circle cx="10" cy="14" r="6"/><path d="M14.500 9.500L21 3M15 3H21V9"/>',
  vitriol: '<circle cx="12" cy="12" r="9"/><path d="M3 12H21M12 12V21"/>',
  cinnabar: '<path d="M12 3L21 14H3ZM12 14V22M8 18.500H16"/>',
  quicksilver: '<circle cx="12" cy="11" r="4.500"/><path d="M12 15.500V23M8.500 19.500H15.500M7 2C7 8 17 8 17 2"/>',
  lead: '<path d="M8 2V17M4 6H13M8 11C12 7 18 10 16 15C15 18 13 19 15 22"/>',
  ichor: '<path d="M2 12C6 5 18 5 22 12C18 19 6 19 2 12Z"/><circle cx="12" cy="12" r="3"/><path d="M12 19V23M8 18L6 22M16 18L18 22"/>',
  starjelly: '<path d="M12 2L14.500 9.500L22 12L14.500 14.500L12 22L9.500 14.500L2 12L9.500 9.500ZM5 5L6.500 6.500M19 5L17.500 6.500M5 19L6.500 17.500M19 19L17.500 17.500"/>',
  hartshorn: '<path d="M12 22V13M12 13C5 13 4 8 5 2M12 13C19 13 20 8 19 2M5 8L10 5M19 8L14 5"/>',
};
export const signSvg = id => `<svg class="sign" viewBox="0 0 24 24" aria-hidden="true">${SIGN[id]}</svg>`;

/* ---------- the city ---------- */
export const CITY = {
  university: { poly: '262,24 432,16 440,158 310,176 246,128', at: [346, 118] },
  suburbs: { poly: '432,16 748,24 752,150 598,170 440,158', at: [596, 118] },
  hospital: { poly: '246,128 310,176 440,158 428,300 286,300 202,216', at: [340, 258] },
  financial: { poly: '440,158 598,170 588,312 428,300', at: [512, 262] },
  army: { poly: '598,170 752,150 756,470 650,470 588,312', at: [676, 318] },
  oldtown: { poly: '202,216 286,300 428,300 408,452 248,452 146,330', at: [312, 400] },
  chemical: { poly: '428,300 588,312 650,470 408,452', at: [516, 412] },
  docks: { poly: '262,24 246,128 202,216 146,330 248,452 190,470 64,352 78,190 150,58', at: [139, 232] },
};
CITY.chapel = { poly: '-58,424 -38,366 18,350 52,382 62,430 20,460 -34,456', at: [3, 418] };
/* The county, beyond the old city limits. */
Object.assign(CITY, {
  crater: { poly: '-56,-34 -42,-128 34,-164 112,-142 118,-32 56,-4 -22,-2', at: [32, -56] },
  farmland: { poly: '134,-28 252,6 420,-2 410,-152 236,-174 128,-144', at: [274, -58] },
  observatory: { poly: '436,-2 640,0 648,-170 426,-152', at: [538, -52] },
  airfield: { poly: '656,0 768,6 1004,-20 982,-162 664,-170', at: [826, -56] },
  prison: { poly: '766,24 1004,-4 1012,162 768,168', at: [888, 106] },
  power: { poly: '768,184 1012,178 1006,330 772,330', at: [888, 276] },
  fairground: { poly: '772,346 1006,346 982,474 770,474', at: [880, 434] },
});
CITY.crake = { poly: '-62,150 -34,96 26,92 50,150 40,226 -14,246 -56,214', at: [-6, 192] };
/* Buildings are drawn standing on (0,0). Windows go dark once a district empties. */
const win = (list) => `<g class="lit">${list.map(([x, y]) => `<rect x="${x}" y="${y}" width="5" height="6"/>`).join('')}</g>`;
const BUILD = {
  docks: '<path d="M-34 0V-70H-28V-62L30-78V-72L-28-54V0ZM22-74V-46H26V-75Z"/><path d="M-6-14H46L38 0H2Z"/><path d="M8-28H26V-14H8Z"/>' + win([[12, -24], [19, -24], [6, -9], [16, -9], [26, -9]]),
  oldtown: '<path d="M-62 0V-34L-48-50L-34-34V-44L-20-60L-6-44V-32L8-48L22-32V-40L36-56L50-40V0Z"/><path d="M-24-70H-17V-52H-24ZM30-64H36V-48H30Z"/>' + win([[-56, -26], [-46, -26], [-28, -36], [-16, -36], [-28, -18], [0, -24], [12, -24], [28, -32], [40, -32], [40, -14]]),
  suburbs: '<path d="M-86 0V-22L-66-40L-46-22V0ZM-24 0V-24L-2-42L20-24V0ZM44 0V-22L64-40L84-22V0Z"/><path d="M-36 0V-14C-46-16-44-34-35-36C-26-34-24-16-33-14V0ZM30 0V-16C20-18 22-38 31-40C40-38 42-18 33-16V0Z"/>' + win([[-74, -18], [-62, -18], [-12, -20], [2, -20], [55, -18], [67, -18]]),
  university: '<path d="M-54 0V-34H-24V-44C-22-62-8-70-2-72V-82H2V-72C8-70 22-62 24-44V-34H54V0Z"/>' + win([[-46, -26], [-36, -26], [-46, -14], [-36, -14], [-14, -34], [-3, -34], [9, -34], [31, -26], [42, -26], [31, -14], [42, -14]]),
  hospital: '<path d="M-48 0V-40H-20V-70H22V-40H48V0Z"/><path class="cross" d="M-3-64H5V-58H11V-50H5V-44H-3V-50H-9V-58H-3Z"/>' + win([[-42, -32], [-32, -32], [-42, -18], [-32, -18], [-12, -36], [8, -36], [-12, -22], [8, -22], [28, -32], [38, -32], [28, -18], [38, -18]]),
  financial: '<path d="M-52 0V-58H-26V0ZM-22 0V-92L-4-104V0ZM0 0V-74H26V0ZM30 0V-48H52V0Z"/>' + win([[-47, -50], [-37, -50], [-47, -36], [-37, -22], [-18, -84], [-18, -68], [-12, -52], [-18, -30], [5, -66], [15, -66], [5, -50], [15, -34], [35, -40], [44, -40], [35, -20]]),
  chemical: '<path d="M-58 0V-28H-36V-76H-24V-28H-14V-62H-2V-28H14V0Z"/><path d="M18 0V-26C18-40 50-40 50-26V0Z"/>' + win([[-52, -20], [-42, -20], [-28, -20], [-14, -20], [0, -20]]) + '<path class="smoke" d="M-30-80C-40-92-24-96-32-108M-8-66C-18-78 0-84-8-96"/>',
  chapel: '<path d="M-34 0V-22L-16-34L-4-26V-52L6-74L16-52V-26L34-12V0Z"/><g class="lit"><path d="M2 0V-14C2-20 10-20 10-14V0Z"/><circle cx="6" cy="-46" r="4"/></g>',
  farmland: '<path d="M-52 0V-32L-40-48H-16L-4-32V0ZM10 0V-54C10-70 34-70 34-54V0Z"/><path d="M40-16H44V0H40ZM54-16H58V0H54ZM68-16H72V0H68ZM40-13H72V-10H40ZM40-6H72V-3H40Z"/>' + win([[-44, -24], [-18, -24]]) + '<g class="lit"><path d="M-34 0V-16H-22V0Z"/></g>',
  observatory: '<path d="M-38 0V-24H38V0ZM-31-27C-31-70 31-70 31-27Z"/><path d="M2-50L38-82L46-73L14-40Z"/>' + win([[-28, -16], [-14, -16], [9, -16], [23, -16]]),
  airfield: '<path d="M-66 0V-14C-66-44-12-44-12-14V0ZM30 0L34-46H24V-66H56V-46H46L50 0Z"/><path d="M-6-6L18-9L22-20H26L25-6L-2-2Z"/>' + win([[29, -60], [38, -60], [47, -60]]) + '<g class="lit"><path d="M-54 0V-12H-24V0Z"/></g>',
  prison: '<path d="M-62 0V-34H-46V-58H-50V-66H-24V-58H-28V-34H28V-58H24V-66H50V-58H46V-34H62V0Z"/>' + win([[-40, -52], [35, -52], [-54, -24], [-36, -24], [-20, -24], [-3, -24], [14, -24], [31, -24], [49, -24]]),
  power: '<path d="M-58 0C-46-26-46-44-52-68H-16C-22-44-22-26-10 0ZM-2 0C10-26 10-44 4-68H40C34-44 34-26 46 0Z"/><path class="smoke" d="M-40-72C-46-84-28-86-34-98M18-72C12-84 30-86 24-98"/><path class="lit" d="M-32-46L-40-26H-34L-37-10L-26-31H-32Z"/>',
  fairground: '<path fill-rule="evenodd" d="M-40-40a28 28 0 1 0 56 0a28 28 0 1 0-56 0ZM-35-40a23 23 0 1 1 46 0a23 23 0 1 1-46 0Z"/><path d="M-13-66H-10V-14H-13ZM-38-42H14V-38H-38ZM-12-42L-30 0H-24L-11-28L2 0H8ZM26 0V-18L44-40L62-18V0Z"/><g class="lit"><circle cx="-12" cy="-68" r="4"/><circle cx="-40" cy="-40" r="4"/><circle cx="16" cy="-40" r="4"/><path d="M38 0V-14H50V0Z"/></g>',
  crake: '<path d="M-40 0V-26L-22-38V-52H-26V-58H2V-52H-2V-36H18V-66L26-78L34-66V0Z"/><path d="M24-78H28V-96H24ZM16-90H36V-87H16Z"/>' + win([[-32, -20], [-14, -30], [-14, -46], [8, -26], [24, -58], [24, -40]]) + '<path class="smoke" d="M-14-60C-24-70-6-76-14-88"/>',
  crater: '<path d="M-56 0C-48-18-30-12-20-20L-8-8L10-18C24-18 44-16 52 0Z"/><path d="M-8-10L-18-46L4-74L20-38L12-10Z"/><g class="astral"><path d="M-2-16L-10-44L3-60L4-16Z"/></g>',
  army: '<path d="M-58 0V-20C-40-34-10-34 6-20V0ZM22 0L28-58H20V-80H52V-58H44L50 0Z"/><path d="M-32-28L-60-44L-57-49L-24-32Z"/>' + win([[-44, -12], [-30, -12], [-16, -12], [28, -72], [38, -72]]),
};
export const buildingSvg = d => `<g class="bldg">${BUILD[d]}</g>`;
