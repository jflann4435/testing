// Shared by the yard and the drive: helpers, generated pixel art, sound, messages and panels.
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a);
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- Generated pixel art ----------
function sprite(w, h, draw, outline = '#1d1221') {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const p = {
    r(col, x, y, a = 1, b = 1) { g.fillStyle = col; g.fillRect(x, y, a, b); },
    disk(col, cx, cy, r) { g.fillStyle = col; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r) g.fillRect(x, y, 1, 1); },
    cut(cx, cy, r) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r) g.clearRect(x, y, 1, 1); }
  };
  draw(p);
  if (outline) {
    const d = g.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
    g.fillStyle = outline;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x, y, 1, 1);
  }
  return c;
}
// Every other zombie is one body plan with different proportions
function ghoul(w, h, o) {
  return ['front', 'back', 'side'].map(view => [0, 1].map(f => sprite(w, h, p => {
    const { head, body, torso, leg, sk, dk, shirt, legs, hair = '#3a2c3a', eye = '#fff3a8', arm = 3 } = o, cx = w >> 1, ty = h - 2 - leg - torso, bx = cx - (body >> 1), hx = cx - (head >> 1) + (view === 'side' ? 1 : 0), hy = ty - head + 1, lw = Math.max(2, body * .36 | 0);
    p.r(legs, bx, ty + torso, lw, leg + f); p.r(legs, bx + body - lw, ty + torso, lw, leg + 1 - f);
    if (view !== 'side') for (const [x, k] of [[bx - arm, f], [bx + body, 1 - f]]) { p.r(sk, x, ty + 1 + k, arm, torso * .8 | 0); p.r(dk, x, ty + k + (torso * .8 | 0), arm, 1); }
    p.r(shirt, bx, ty, body, torso); p.r('#00000033', bx, ty + torso - 2, body, 2);
    if (o.belly) { const r = body * .62; p.disk(o.belly, cx, ty + torso * .6, r); p.disk(o.glow, cx - r * .3, ty + torso * .45, r * .3); p.disk(o.glow, cx + r * .4, ty + torso * .8, r * .22); }
    if (o.plate) { p.r('#59636b', bx - 1, ty, body + 2, torso * .55 | 0); p.r('#a9b8c0', bx - 1, ty, body + 2, 1); p.r('#8b98a0', bx - arm, ty - 1, arm + 2, 4); p.r('#8b98a0', bx + body - 2, ty - 1, arm + 2, 4); p.r('#f6ead0', bx + 1, ty + 2); p.r('#f6ead0', bx + body - 2, ty + 2); }
    p.r(sk, hx, hy, head, head); p.r(dk, hx, hy + head - 2, head, 1); p.r(hair, hx, hy, head, view === 'back' ? head * .7 | 0 : Math.max(1, head >> 2));
    const e = Math.max(1, head >> 2), ey = hy + (head * .42 | 0);
    if (view === 'front') { p.r(eye, hx + 1, ey, e, e); p.r(eye, hx + head - 1 - e, ey, e, e); p.r('#b3202a', hx + e, ey); p.r('#b3202a', hx + head - 1 - e, ey); p.r('#2b1d30', hx + 2, hy + head - 2, head - 4, 1); }
    if (view === 'side') { p.r(hair, hx, hy, head >> 1, head >> 1); p.r(eye, hx + head - 1 - e, ey, e, e); p.r('#2b1d30', hx + head - 3, hy + head - 2, 3, 1); const a = Math.min(arm, 5), y = ty + 1 + f; p.r(sk, cx, y, Math.min(w - cx - 1, (body >> 1) + 5), a); p.r(dk, cx, y + a, Math.min(w - cx - 2, (body >> 1) + 4), 1); }
    if (o.horn) { p.r('#f6ead0', hx - 1, hy - 1, 2, 4); p.r('#f6ead0', hx + head - 1, hy - 1, 2, 4); }
    if (o.maw && view !== 'back') { p.r('#2b1d30', hx + 1, hy + head - 4, head - 2, 3); p.r('#d6ff5a', hx + 2, hy + head - 3, head - 4, 2); }
  })));
}
const SHIRTS = ['#3f78b5', '#d9663f', '#e0b23c', '#c45a86'];
function person(p, x, y, shirt, f = 0) {
  p.r('#5a3a28', x + 1, y, 6, 3); p.r('#f0bd90', x + 1, y + 2, 6, 4); p.r('#1d1221', x + 2, y + 3); p.r('#1d1221', x + 5, y + 3);
  p.r(shirt, x, y + 6, 8, 5); p.r('#f0bd90', x, y + 9, 1, 2); p.r('#f0bd90', x + 7, y + 9, 1, 2); p.r('#3b3a55', x + 1, y + 11, 2, f ? 2 : 3); p.r('#3b3a55', x + 5, y + 11, 2, f ? 3 : 2);
}
const ICON = {
  gear: p => { p.r('#9aa3a8', 7, 1, 2, 14); p.r('#9aa3a8', 1, 7, 14, 2); for (const [x, y] of [[3, 3], [11, 3], [3, 11], [11, 11]]) p.r('#9aa3a8', x, y, 2, 2); p.disk('#b9c2c4', 8, 8, 5); p.disk('#7d868d', 8, 8, 3.2); p.cut(8, 8, 2); p.r('#eef3ee', 5, 4, 3, 1); },
  pipe: p => { p.r('#c4703c', 2, 3, 9, 4); p.r('#c4703c', 8, 3, 4, 11); p.r('#e89a5c', 2, 4, 8, 1); p.r('#e89a5c', 9, 5, 1, 8); p.r('#8d4526', 1, 2, 2, 6); p.r('#8d4526', 7, 12, 6, 2); p.r('#8d4526', 11, 7, 1, 5); },
  tyre: p => { p.disk('#3a3640', 8, 8, 7); p.disk('#59535f', 8, 8, 5.6); p.disk('#3a3640', 8, 8, 4.4); p.disk('#d8d2c0', 8, 8, 3); p.disk('#8b8578', 8, 8, 1.4); for (const [x, y] of [[8, 1], [1, 8], [14, 7], [7, 14], [3, 3], [12, 12]]) p.r('#7b7482', x, y); },
  plank: p => { for (let i = 0; i < 3; i++) { p.r(['#b98148', '#d29a5a', '#a26c3a'][i], 1 + i, 2 + i * 4, 12, 3); p.r('#7d4f28', 3 + i, 3 + i * 4, 5, 1); p.r('#eee3c4', 11 + i, 3 + i * 4); } },
  spring: p => { for (let i = 0; i < 5; i++) { p.r('#d5dadb', 4, 2 + i * 3 - (i ? 1 : 0), 8, 1); p.r('#8b959b', 4, 3 + i * 3 - (i ? 1 : 0), 8, 1); p.r('#5f6970', i % 2 ? 3 : 12, 2 + i * 3, 1, 2); } },
  medkit: p => { p.r('#d9d3c3', 5, 2, 6, 3); p.r('#f7f1e1', 1, 4, 14, 10); p.r('#cfc5b4', 1, 12, 14, 2); p.r('#e23b3b', 7, 5, 2, 7); p.r('#e23b3b', 5, 7, 6, 3); },
  bandage: p => { for (let i = 0; i < 11; i++) { p.r('#e9b98c', i + 1, 10 - i + 1, 4, 4); } p.r('#fff0d8', 6, 6, 4, 4); p.r('#b57f55', 4, 11); p.r('#b57f55', 11, 4); p.r('#b57f55', 3, 13); p.r('#b57f55', 13, 3); },
  pills: p => { p.r('#f7f1e1', 4, 1, 8, 3); p.r('#e8792f', 3, 4, 10, 11); p.r('#ffa45e', 4, 5, 1, 9); p.r('#f7f1e1', 3, 7, 10, 5); p.r('#e23b3b', 5, 9, 6, 1); },
  coin: p => { p.disk('#d99b1f', 8, 8, 7); p.disk('#ffd34d', 7.5, 7.5, 5.6); p.r('#a86f10', 7, 4, 2, 8); p.r('#a86f10', 5, 5, 5, 1); p.r('#a86f10', 5, 7, 6, 1); p.r('#a86f10', 6, 10, 5, 1); },
  bills: p => { p.r('#3f7d3c', 3, 3, 12, 7); p.r('#7cc263', 1, 5, 12, 8); p.r('#a7e08a', 2, 6, 10, 1); p.disk('#3f7d3c', 7, 9, 2.3); p.r('#f7f1e1', 1, 8, 2, 2); p.r('#f7f1e1', 11, 8, 2, 2); },
  gem: p => { for (let i = 0; i < 4; i++) p.r('#5fd0ee', 4 - i, 2 + i, 8 + i * 2, 1); for (let i = 0; i < 8; i++) p.r(i % 2 ? '#2f9cd0' : '#3fb3df', 1 + i, 6 + i, Math.max(1, 14 - i * 2), 1); p.r('#d9f7ff', 5, 3, 3, 2); p.r('#d9f7ff', 6, 7, 1, 4); },
  watch: p => { p.r('#7a4a2a', 5, 0, 6, 16); p.disk('#e3b23c', 8, 8, 5.5); p.disk('#fff7df', 8, 8, 4); p.r('#1d1221', 7, 5, 1, 4); p.r('#1d1221', 7, 8, 3, 1); },
  survivor: p => person(p, 4, 1, '#3f78b5'),
  pair: p => { person(p, 0, 1, '#d9663f'); person(p, 8, 1, '#3f78b5'); },
  turret: p => { p.r('#59636b', 7, 3, 9, 3); p.r('#8b98a0', 7, 3, 9, 1); p.r('#3c444b', 3, 2, 6, 6); p.r('#8b98a0', 3, 2, 6, 1); p.r('#59636b', 5, 8, 2, 2); for (const [x, y] of [[1, 10], [6, 10], [11, 10], [3, 13], [8, 13]]) { p.r('#cbb07a', x, y, 4, 3); p.r('#a0854f', x, y + 2, 4, 1); } },
  bow: p => { for (const [x, y] of [[4, 1], [6, 2], [8, 3], [9, 5], [10, 7], [9, 9], [8, 11], [6, 12], [4, 13]]) p.r('#b98148', x, y, 2, 2); p.r('#f6ead0', 4, 3, 1, 10); p.r('#d5dadb', 1, 7, 13, 1); p.r('#d5dadb', 12, 6, 2, 3); },
  gun: p => { p.r('#3c444b', 1, 4, 14, 3); p.r('#8b98a0', 1, 4, 14, 1); p.r('#59636b', 8, 7, 2, 6); p.r('#8d5a30', 1, 6, 4, 5); p.r('#8d5a30', 5, 7, 2, 3); },
  shield: p => { p.r('#7f8f9c', 2, 1, 12, 9); p.r('#7f8f9c', 3, 10, 10, 2); p.r('#7f8f9c', 5, 12, 6, 2); p.r('#b3c1c8', 3, 2, 2, 8); p.r('#d9663f', 7, 2, 2, 11); p.r('#d9663f', 3, 5, 10, 2); },
  upgrade: p => { p.r('#7f8f9c', 1, 7, 14, 8); p.r('#a9b8c0', 1, 7, 14, 1); p.r('#59636b', 5, 8, 1, 7); p.r('#59636b', 10, 8, 1, 7); p.r('#ffd34d', 7, 1, 2, 9); p.r('#ffd34d', 5, 3, 6, 2); p.r('#ffd34d', 4, 4, 8, 1); }
};
Object.assign(ICON, {
  can: p => { p.r('#d23a3a', 2, 4, 11, 11); p.r('#f06a52', 2, 4, 11, 1); p.r('#8f2430', 2, 13, 11, 2); p.r('#d23a3a', 4, 1, 6, 1); p.r('#d23a3a', 4, 2, 1, 2); p.r('#d23a3a', 9, 2, 1, 2); p.r('#ffd34d', 11, 1, 3, 3); for (let i = 0; i < 7; i++) { p.r('#8f2430', 4 + i, 6 + i); p.r('#8f2430', 10 - i, 6 + i); } },
  barrel: p => { p.r('#3f78b5', 3, 1, 10, 14); p.r('#6ba0d6', 4, 1, 2, 14); p.r('#27507f', 3, 5, 10, 1); p.r('#27507f', 3, 10, 10, 1); p.r('#1d1221', 7, 6, 3, 4); p.r('#ffd34d', 8, 7, 1, 2); },
  pump: p => { p.r('#f7f1e1', 2, 2, 8, 13); p.r('#2f8f8b', 2, 1, 8, 2); p.r('#1d1221', 3, 4, 6, 4); p.r('#ffd34d', 4, 5, 4, 1); p.r('#59636b', 1, 14, 10, 1); p.r('#3c444b', 10, 9, 3, 1); p.r('#3c444b', 13, 4, 1, 6); p.r('#3c444b', 11, 3, 3, 2); },
  shells: p => { for (let i = 0; i < 3; i++) { p.r('#d23a3a', 1 + i * 5, 3, 4, 8); p.r('#f06a52', 1 + i * 5, 3, 1, 8); p.r('#e3b23c', 1 + i * 5, 11, 4, 3); } },
  box: p => { p.r('#5f7a45', 1, 5, 14, 10); p.r('#86a562', 1, 5, 14, 1); p.r('#465c32', 1, 9, 14, 1); p.r('#465c32', 5, 2, 6, 1); p.r('#465c32', 5, 3, 1, 2); p.r('#465c32', 10, 3, 1, 2); for (const x of [4, 7, 10]) { p.r('#ffd34d', x, 11, 2, 3); p.r('#d9663f', x, 10, 2, 1); } }
});
ICON.mag = p => { p.r('#3c444b', 5, 1, 6, 13); p.r('#59636b', 5, 1, 1, 13); p.r('#ffd34d', 6, 1, 4, 2); for (let y = 5; y < 13; y += 2) p.r('#8b98a0', 6, y, 4, 1); p.r('#1d1221', 4, 14, 8, 1); };
// Special cards, the photograph and the skills
Object.assign(ICON, {
  magnet: p => { p.r('#d23a3a', 2, 2, 4, 9); p.r('#d23a3a', 10, 2, 4, 9); p.r('#d23a3a', 3, 10, 10, 3); p.r('#d23a3a', 5, 13, 6, 1); p.r('#f7f1e1', 2, 1, 4, 3); p.r('#f7f1e1', 10, 1, 4, 3); p.r('#f06a52', 2, 5, 1, 6); p.r('#1d1221', 6, 4, 4, 6); },
  ammocrate: p => { p.r('#7d4f28', 1, 4, 14, 11); p.r('#d29a5a', 1, 4, 14, 2); p.r('#b98148', 2, 7, 12, 7); p.r('#7d4f28', 2, 10, 12, 1); for (const x of [3, 6, 9, 12]) { p.r('#ffd34d', x, 1, 2, 4); p.r('#d9663f', x, 1, 2, 1); } },
  rack: p => { for (const x of [1, 9]) { p.r('#d23a3a', x, 4, 6, 11); p.r('#f06a52', x, 4, 6, 1); p.r('#8f2430', x, 13, 6, 2); p.r('#ffd34d', x + 2, 2, 2, 2); p.r('#8f2430', x + 2, 7, 2, 4); } },
  fire: p => { p.r('#5f7a45', 5, 6, 6, 9); p.r('#86a562', 5, 6, 1, 9); p.r('#5f7a45', 6, 4, 4, 2); p.r('#f6ead0', 7, 3, 2, 2); p.r('#ff5a36', 6, 0, 4, 3); p.r('#ffd34d', 7, 1, 2, 2); p.r('#ff5a36', 10, 1, 2, 1); p.r('#f6ead0', 6, 9, 4, 3); },
  lantern: p => { p.r('#59636b', 6, 0, 4, 1); p.r('#59636b', 4, 1, 1, 3); p.r('#59636b', 11, 1, 1, 3); p.r('#59636b', 4, 3, 8, 2); p.r('#ffd34d', 4, 5, 8, 7); p.r('#fff7df', 6, 6, 4, 5); p.r('#59636b', 3, 12, 10, 3); },
  welder: p => { p.r('#3f78b5', 1, 8, 7, 5); p.r('#6ba0d6', 1, 8, 7, 1); p.r('#3c444b', 2, 13, 3, 2); p.r('#8b98a0', 8, 9, 3, 2); p.r('#fff7df', 11, 8, 2, 4); p.r('#5fd0ee', 13, 7, 2, 6); p.r('#ffd34d', 12, 3); p.r('#ffd34d', 14, 5); p.r('#ffd34d', 10, 5); },
  siren: p => { p.r('#d23a3a', 5, 4, 6, 7); p.r('#f06a52', 6, 4, 2, 7); p.r('#59636b', 3, 11, 10, 3); p.r('#ffd34d', 1, 4, 2, 1); p.r('#ffd34d', 0, 7, 3, 1); p.r('#ffd34d', 13, 4, 2, 1); p.r('#ffd34d', 13, 7, 3, 1); p.r('#ffd34d', 7, 1, 2, 2); },
  frost: p => { p.r('#5fd0ee', 7, 1, 2, 14); p.r('#5fd0ee', 1, 7, 14, 2); for (let i = 3; i < 13; i++) { p.r('#d9f7ff', i, i); p.r('#d9f7ff', 15 - i, i); } p.disk('#fff', 8, 8, 2); },
  clover: p => { for (const [x, y] of [[5, 5], [11, 5], [5, 10], [11, 10]]) p.disk('#5fae4a', x, y, 3); p.r('#a7e08a', 4, 4, 2, 1); p.r('#a7e08a', 10, 4, 2, 1); p.r('#3f7d3c', 7, 7, 2, 7); p.r('#3f7d3c', 9, 13, 2, 1); },
  photo: p => { p.r('#f7f1e1', 1, 2, 14, 12); p.r('#7f9fb0', 3, 4, 10, 7); p.r('#5a7a45', 3, 9, 10, 2); p.r('#f0bd90', 5, 5, 2, 2); p.r('#d9663f', 5, 7, 2, 3); p.r('#f0bd90', 9, 5, 2, 2); p.r('#3f78b5', 9, 7, 2, 3); },
  eye: p => { p.r('#f7f1e1', 3, 5, 10, 6); p.r('#f7f1e1', 1, 7, 14, 2); p.disk('#2f8f8b', 8, 8, 3); p.r('#1d1221', 7, 7, 2, 2); },
  scout: p => { p.disk('#59636b', 4.5, 10, 4); p.disk('#59636b', 11.5, 10, 4); p.disk('#a9cbe6', 4.5, 10.5, 2.4); p.disk('#a9cbe6', 11.5, 10.5, 2.4); p.r('#3c444b', 3, 2, 4, 5); p.r('#3c444b', 9, 2, 4, 5); p.r('#8b98a0', 6, 6, 4, 3); },
  wheat: p => { p.r('#b98148', 7, 5, 2, 10); for (let i = 0; i < 4; i++) { p.r('#ffd34d', 4, 1 + i * 3, 3, 2); p.r('#ffd34d', 9, 1 + i * 3, 3, 2); } p.r('#ffe88a', 7, 0, 2, 4); },
  book: p => { p.r('#2f8f8b', 1, 3, 14, 11); p.r('#f7f1e1', 2, 2, 6, 10); p.r('#e9e0c8', 8, 2, 6, 10); p.r('#8b8578', 3, 4, 4, 1); p.r('#8b8578', 3, 6, 4, 1); p.r('#8b8578', 9, 4, 4, 1); p.r('#8b8578', 9, 6, 4, 1); },
  star: p => { p.disk('#e3b23c', 8, 8, 5); p.r('#ffd34d', 7, 1, 2, 14); p.r('#ffd34d', 1, 6, 14, 2); p.r('#ffd34d', 3, 12, 2, 2); p.r('#ffd34d', 11, 12, 2, 2); p.disk('#a86f10', 8, 8, 2); },
  bridge: p => { p.r('#8b98a0', 0, 9, 16, 3); p.r('#d9663f', 3, 2, 2, 13); p.r('#d9663f', 11, 2, 2, 13); for (let i = 0; i < 3; i++) { p.r('#d8d2c0', 5 + i, 4 + i * 2); p.r('#d8d2c0', 10 - i, 4 + i * 2); } }
});
const icons = {}; for (const k in ICON) icons[k] = sprite(16, 16, ICON[k]);
const FACE = { scrap: ['#e6b27a', '#a35a2e'], health: ['#f3b3a6', '#a8343a'], ammo: ['#ffe08a', '#a87a1c'], people: ['#a9cbe6', '#335f8c'], turret: ['#d6c2ec', '#6a4f92'], fuel: ['#f6b48a', '#b5402a'], fix: ['#a9cbe6', '#335f8c'], power: ['#bfead9', '#7a2f6a'], photo: ['#c9a878', '#5a3d24'] };
const cardFace = (k, kind) => {
  const c = sprite(24, 24, p => { const [a, b] = FACE[kind]; p.r('#1d1221', 1, 0, 22, 24); p.r('#1d1221', 0, 1, 24, 22); p.r(b, 1, 1, 22, 22); p.r(a, 2, 2, 20, 19); p.r('#ffffff55', 2, 2, 20, 1); }, null);
  c.getContext('2d').drawImage(icons[k], 4, 4); return c.toDataURL();
};
const [cardBack, sickBack] = [['#1f6668', '#2f8f8b', '#4bb3a8'], ['#5a7a14', '#93b822', '#c8f04a']].map(([lo, mid, hi], sick) => sprite(24, 24, p => {
  p.r('#1d1221', 1, 0, 22, 24); p.r('#1d1221', 0, 1, 24, 22); p.r(lo, 1, 1, 22, 22);
  for (let x = 2; x < 22; x += 4) { p.r(mid, x, 2, 3, 19); p.r(hi, x, 2, 1, 19); }
  if (sick) for (const [x, n] of [[2, 7], [6, 4], [16, 5], [20, 9]]) { p.r('#c8f04a', x, 1, 2, n); p.r('#f0ff9a', x, n, 2, 1); }
  for (const [x, y] of [[3, 3], [20, 3], [3, 19], [20, 19]]) p.r('#f6ead0', x, y);
  p.r('#1d1221', 7, 6, 10, 9); p.r('#1d1221', 9, 15, 6, 3); p.r('#f6ead0', 8, 7, 8, 7); p.r('#f6ead0', 10, 14, 4, 3);
  p.r('#1d1221', 9, 9, 2, 3); p.r('#1d1221', 13, 9, 2, 3); p.r('#1d1221', 11, 15, 1, 2); p.r('#b5542f', 17, 17, 4, 2); p.r('#b5542f', 3, 5, 2, 3); if (sick) { p.r('#b3202a', 9, 10, 2, 2); p.r('#b3202a', 13, 10, 2, 2); }
}, null).toDataURL());
// Infection creeps from an infected card to a neighbour. Returns the card it reached, or -1
function creep(cards, cols) {
  const near = i => [i % cols ? i - 1 : -1, (i + 1) % cols ? i + 1 : -1, i - cols, i + cols].filter(j => cards[j] && !cards[j].gone && !cards[j].sick);
  const from = cards.map((c, i) => c.sick && !c.gone && near(i).length ? i : -1).filter(i => i >= 0); if (!from.length) return -1;
  const a = near(from[Math.random() * from.length | 0]), j = a[Math.random() * a.length | 0]; cards[j].sick = true; sfx.spit(); return j;
}
function paintSick(b, c) { if (c.sick && !b.classList.contains('sick')) { b.classList.add('sick'); b.querySelector('img').src = sickBack; } }
// The boards that differ from plain pairs, and how each one is explained
const TWISTS = {
  infect: { name: 'Infected cards', how: 'Green cards are infected, and every few seconds the infection spreads to a neighbour. A pair with an infected card in it pays nothing, so clear them early.' },
  roll: { name: 'Sliding load', how: 'Every few seconds the whole load slides one place towards the tailgate, and the cards at the back come round to the front.' },
  fog: { name: 'Fog', how: 'A bank of fog drifts across the cards. You cannot turn a card over while the fog is on it, so remember what is underneath.' },
  swap: { name: 'Restless cards', how: 'Each time you make a match, two face-down cards trade places. Watch where they go.' },
  triples: { name: 'Three of a kind', how: 'Every card has two twins. Turn over all three in a row to match them. They pay more and hit the boss harder.' }
};

// Zombies: 3 outfits x 3 views (front, back, side) x 2 walk frames
const OUTFITS = [['#8e4fa0', '#4a3a6b'], ['#c9603f', '#3f4a5c'], ['#d8c9a0', '#6b4634']];
const zombies = OUTFITS.map(([shirt, legs]) => ['front', 'back', 'side'].map(view => [0, 1].map(f => sprite(18, 23, p => {
  const sk = '#8fc06a', dk = '#5c8a48';
  p.r(legs, 5, 16, 3, f ? 5 : 4); p.r(legs, 10, 16, 3, f ? 4 : 5); p.r('#2b1d30', 5, f ? 20 : 19, 3, 2); p.r('#2b1d30', 10, f ? 19 : 20, 3, 2);
  p.r(shirt, 5, 10, 8, 7); p.r('#00000033', 5, 15, 8, 2); p.r(sk, 6, 16, 2, 1);
  p.r(sk, 5, 2, 8, 8); p.r(dk, 5, 8, 8, 1); p.r('#3a2c3a', 5, 1, 7, 2);
  if (view === 'front') { p.r('#fff3a8', 6, 5, 2, 2); p.r('#fff3a8', 10, 5, 2, 2); p.r('#b3202a', 7, 6); p.r('#b3202a', 10, 6); p.r('#2b1d30', 7, 8, 4, 1); p.r(sk, 2, 10 + f, 3, 5); p.r(sk, 13, 11 - f, 3, 5); p.r(dk, 2, 14 + f, 3, 1); p.r(dk, 13, 15 - f, 3, 1); p.r('#b3202a', 9, 12, 2, 2); }
  if (view === 'back') { p.r('#3a2c3a', 5, 1, 8, 5); p.r(sk, 3, 6 + f, 2, 6); p.r(sk, 13, 7 - f, 2, 6); p.r('#00000033', 8, 10, 1, 6); }
  if (view === 'side') { p.r('#3a2c3a', 5, 1, 4, 5); p.r('#fff3a8', 11, 5, 2, 2); p.r('#b3202a', 12, 6); p.r('#2b1d30', 10, 8, 3, 1); p.r(sk, 11, 10 + f, 6, 2); p.r(dk, 11, 12 - f + f * 2, 5, 1); }
}))));
const folk = SHIRTS.map(c => [0, 1].map(f => sprite(10, 16, p => person(p, 1, 1, c, f))));
const small = {}; for (const k of ['bow', 'gun', 'shield']) { const c = document.createElement('canvas'); c.width = c.height = 10; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(icons[k], 0, 0, 10, 10); small[k] = c; }
const bags = sprite(16, 9, p => { for (const [x, y] of [[1, 4], [6, 5], [11, 4], [3, 1], [8, 1]]) { p.r('#cbb07a', x, y, 4, 3); p.r('#a0854f', x, y + 2, 4, 1); } });
const white = c => { const d = document.createElement('canvas'); d.width = c.width; d.height = c.height; const g = d.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, d.width, d.height); return d; };
const wreck = sprite(40, 22, p => { p.r('#a8452f', 2, 8, 36, 8); p.r('#a8452f', 10, 2, 18, 7); p.r('#c9603f', 3, 8, 34, 1); p.r('#3b2a40', 12, 3, 6, 5); p.r('#3b2a40', 20, 3, 6, 5); p.r('#7b5a46', 4, 11, 8, 4); p.r('#f6ead0', 35, 10, 3, 2); p.disk('#33272f', 10, 16, 4); p.disk('#33272f', 30, 16, 4); p.disk('#8b8578', 10, 16, 1.6); p.disk('#8b8578', 30, 16, 1.6); });
const shrub = sprite(14, 14, p => { p.r('#5a4228', 6, 4, 2, 9); p.r('#5a4228', 3, 3, 2, 4); p.r('#5a4228', 4, 7, 3, 1); p.r('#5a4228', 10, 1, 1, 5); p.r('#5a4228', 7, 6, 4, 1); });
const rock = sprite(12, 9, p => { p.r('#8d8273', 2, 2, 8, 6); p.r('#8d8273', 1, 4, 10, 4); p.r('#b3a892', 3, 2, 5, 2); });

// ---------- Sound ----------
let ac, muted = false;
function beep(f, d = .1, type = 'square', to = f, v = .05) {
  if (muted) return;
  try {
    ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
  } catch { }
}
const sfx = {
  flip: () => beep(420, .05, 'square', 560, .03), match: n => { beep(520 + n * 60, .09); setTimeout(() => beep(780 + n * 60, .13), 80); },
  miss: () => beep(180, .18, 'sawtooth', 110), shot: () => beep(900, .12, 'sawtooth', 70, .07), fix: () => { beep(300, .05); setTimeout(() => beep(380, .06), 70); },
  arrow: () => beep(700, .05, 'triangle', 300, .05), burst: () => beep(520, .05, 'sawtooth', 120, .022), place: () => { beep(200, .06); setTimeout(() => beep(300, .06), 60); setTimeout(() => beep(450, .08), 120); }, join: () => { beep(500, .08, 'triangle', 700, .08); }, crash: () => { beep(160, .5, 'sawtooth', 35, .12); beep(60, .5, 'triangle', 30, .16); },
  boom: () => { beep(120, .5, 'sawtooth', 30, .13); beep(60, .6, 'triangle', 30, .16); }, spit: () => beep(500, .16, 'triangle', 160, .05), thud: () => beep(240, .06, 'square', 90, .04), roar: () => { beep(110, .9, 'sawtooth', 45, .12); beep(82, 1, 'square', 40, .06); }, drum: hi => beep(hi ? 74 : 58, .13, 'triangle', 34, .15),
  bang: () => beep(90, .09, 'triangle', 45, .14), no: () => beep(130, .12, 'square', 120), clear: () => [0, 1, 2, 3].forEach(i => setTimeout(() => beep(440 * 1.26 ** i, .12), i * 80)),
  shuffle: () => { for (let i = 0; i < 5; i++) setTimeout(() => beep(rnd(200, 400), .04), i * 45); }, end: () => beep(300, 1.1, 'sawtooth', 40, .1),
  rev: () => beep(70, .5, 'sawtooth', 150, .05), splat: () => beep(200, .1, 'sawtooth', 50, .06), get: () => { beep(500, .07, 'triangle', 700, .08); setTimeout(() => beep(800, .1, 'triangle', 1000, .08), 70); },
  help: () => { beep(620, .09, 'square', 820, .045); setTimeout(() => beep(620, .12, 'square', 820, .045), 120); }, lost: () => { beep(420, .35, 'triangle', 160, .12); setTimeout(() => beep(240, .5, 'triangle', 90, .12), 200); },
  horn: () => { beep(330, .12, 'square', 330, .05); setTimeout(() => beep(330, .16, 'square', 330, .05), 160); }, swerve: () => beep(900, .16, 'triangle', 500, .03), bump: () => beep(120, .14, 'triangle', 50, .16),
};

// ---------- Shell: one canvas, one message line and one panel for every scene ----------
let mode = 'title'; // title, play, paused, over
const field = $('field'), ctx = field.getContext('2d');
function floatXY(x, y, text) {
  const d = document.createElement('div'), w = $('stage').clientWidth; d.className = 'float'; d.textContent = text; $('stage').append(d);
  const half = d.offsetWidth / 2 + 6; d.style.left = Math.max(half, Math.min(w - half, x)) + 'px'; d.style.top = y + 'px';
  d.animate([{ opacity: 1, marginTop: 0 }, { opacity: 1, offset: .6 }, { opacity: 0, marginTop: calm ? 0 : '-44px' }], { duration: 1100 }).onfinish = () => d.remove();
}
let sayT; function say(t) { $('say').textContent = t; clearTimeout(sayT); sayT = setTimeout(() => $('say').textContent = '', 2200); }
function banner(a, b = '') {
  const el = $('banner'), sm = document.createElement('small'); sm.textContent = b; el.replaceChildren(a, sm);
  el.getAnimations().forEach(x => x.cancel()); el.animate([{ opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: 1, offset: .85 }, { opacity: 0 }], { duration: 3400 });
}
function broke(id, t) { sfx.no(); say(t); $(id).classList.remove('bad'); void $(id).offsetWidth; $(id).classList.add('bad'); }
const mmss = t => `${t / 60 | 0}:${String(t % 60 | 0).padStart(2, '0')}`;
const put = (id, v) => { if ($(id).textContent !== String(v)) $(id).textContent = v; };
function panel(html, label, act, wide) { $('box').className = wide ? 'wide' : ''; $('box').innerHTML = html + `<button id="go">${label}</button>`; $('go').onclick = () => act(); $('panel').hidden = false; $('panel').scrollTop = 0; $('go').focus({ preventScroll: true }); }
function alt(text, act) { const b = document.createElement('button'); b.className = 'alt'; b.textContent = text; b.onclick = act; $('box').append(b); return b; }
function resume() { mode = 'play'; $('panel').hidden = true; document.body.classList.remove('hush'); document.activeElement?.blur(); }
function pause() {
  if (mode !== 'play') return; mode = 'paused'; document.body.classList.add('hush');
  panel('<h1>Paused</h1><p>The cards are hidden until you go back in.</p>', 'Resume', resume);
  const b = alt($('mute').textContent, () => { $('mute').click(); b.textContent = $('mute').textContent; });
}
// One card button: a back, a face, and a flip on press
function cardButton(i, flip) {
  const b = document.createElement('button'), s = document.createElement('span'), back = new Image(), face = new Image();
  b.className = 'card'; back.src = cardBack; back.alt = face.alt = ''; back.draggable = face.draggable = false; s.append(back, face); b.append(s);
  b.addEventListener('pointerdown', e => { if (e.button === 0) { e.preventDefault(); flip(i); } }); b.addEventListener('click', e => { if (e.detail === 0) flip(i); });
  return b;
}
// Survivors have names, so losing one costs you somebody. C is the campaign, in campaign.js
let C = null;
const NAMES = ['Mara', 'Otis', 'June', 'Dell', 'Priya', 'Sol', 'Ines', 'Wade', 'Kit', 'Rosa', 'Hank', 'Noor', 'Bea', 'Cal', 'Lena', 'Abe', 'Tess', 'Omar', 'Fern', 'Gus', 'Ivy', 'Rafe', 'Nell', 'Tao', 'Edie', 'Joss', 'Vera', 'Milo', 'Zadie', 'Hal', 'Uma', 'Reed', 'Pearl', 'Ezra', 'Dot', 'Luis', 'Asha', 'Burt', 'Cleo', 'Finn', 'Greta', 'Hugo', 'Isla', 'Jude', 'Kemi', 'Lars', 'Mina', 'Ned', 'Ola', 'Pia', 'Quin', 'Remy', 'Saul', 'Thea', 'Ugo', 'Viv', 'Walt', 'Yara', 'Zeke', 'Alma', 'Bram', 'Cora', 'Davi', 'Esme', 'Flo', 'Gil', 'Hana', 'Igor', 'Jo', 'Kai', 'Lou', 'Moss', 'Nina', 'Olly', 'Penn', 'Ruth', 'Sid', 'Tova', 'Una', 'Van', 'Wren', 'Yusuf', 'Ada', 'Boyd', 'Cyn', 'Dov', 'Ebba', 'Faye'];
function newPerson(o = Math.random() * SHIRTS.length | 0) {
  const left = NAMES.filter(n => !C.names.includes(n)), n = left.length ? left[Math.random() * left.length | 0] : 'Stranger ' + (C.names.length + 1);
  C.names.push(n); return { n, o, k: SKILL_KEYS[Math.random() * SKILL_KEYS.length | 0] };
}
// ---------- Skills: everyone is good at one thing, on the truck and in the yard you are defending ----------
// ride = what they do with you, each up to max people. send = what they send from a foothold to every later yard. guard = how much they count when it is attacked
const SKILLS = {
  mechanic: { name: 'Mechanic', icon: 'gear', max: 2, ride: 'repairs mend 30% more', send: { scrap: 2 }, guard: 1 },
  gunner: { name: 'Gunner', icon: 'gun', max: 3, ride: 'your crew shoots 15% faster', send: { ammo: 1 }, guard: 2 },
  medic: { name: 'Medic', icon: 'medkit', max: 2, ride: 'health cards mend 30% more, and one person per drive is saved', send: { scrap: 1 }, guard: 1, safe: 1 },
  driver: { name: 'Driver', icon: 'tyre', max: 2, ride: 'you start 10 m further ahead, and steering uses no fuel', send: { fuel: 2 }, guard: 1 },
  scout: { name: 'Scout', icon: 'scout', max: 2, ride: 'scouting costs 3 less fuel', send: { fuel: 1 }, guard: 1 },
  spotter: { name: 'Spotter', icon: 'eye', max: 2, ride: 'shows you one pair as each board is dealt', send: { scrap: 1 }, guard: 1 }
};
const SKILL_KEYS = Object.keys(SKILLS), countSkills = crew => Object.fromEntries(SKILL_KEYS.map(k => [k, Math.min(SKILLS[k].max, crew.filter(p => p.k === k).length)]));
// ---------- Special cards: you pick these up and choose which to pack. for = the plain card each one takes the place of ----------
const SPECIAL = {
  magnet: { name: 'Magnet', for: 'scrap', yard: n => `+${n(18)} scrap`, road: n => `+${n(10)} scrap` },
  ammocrate: { name: 'Ammo crate', for: 'ammo', yard: n => `+${n(7)} ammo`, road: n => `+${n(5)} ammo` },
  rack: { name: 'Fuel rack', for: 'fuel', yard: n => `+${n(10)} fuel`, road: n => `+${n(34)} fuel` },
  fire: { name: 'Fire bottle', for: 'ammo', yard: n => `burns the busiest side for ${n(3)}`, road: n => `burns every zombie in sight for ${n(3)}` },
  lantern: { name: 'Lantern', for: 'scrap', yard: n => `shows ${n(2)} pairs for a moment`, road: n => `shows ${n(2)} pairs for a moment` },
  welder: { name: 'Welder', for: 'health', yard: n => `worst fence section +${n(90)}`, road: n => `worst side +${n(40)}` },
  siren: { name: 'Siren', for: 'fuel', yard: n => `drives the zombies back ${n(30)}%`, road: n => `drives the horde back ${n(12)} m` },
  frost: { name: 'Cold snap', for: 'health', yard: n => `freezes the zombies for ${n(4)} seconds`, road: n => `freezes the horde for ${n(4)} seconds` },
  clover: { name: 'Lucky clover', for: 'scrap', yard: n => `your streak jumps by ${n(2)}`, road: n => `your streak jumps by ${n(2)}` }
};
const power = lv => n => Math.round(n * (lv > 1 ? 1.5 : 1)); // a second copy makes a card half as strong again
// Put the packed cards into a list of plain ones. kindOf names a card's kind; the last card of a kind is never replaced
function slipIn(ks, pack, kindOf, swap = {}) {
  const put = new Set();
  for (const id of pack || []) {
    const want = swap[SPECIAL[id].for] || SPECIAL[id].for, count = k => ks.filter((x, i) => !put.has(i) && kindOf(x) === k).length, at = f => ks.findLastIndex((x, i) => !put.has(i) && f(kindOf(x)) && count(kindOf(x)) > 1);
    let i = at(k => k === want); if (i < 0) i = at(() => true); if (i >= 0) { ks[i] = id; put.add(i); }
  }
  return ks;
}
// Show some pairs for a moment: spotters and lanterns
function peek(cards, pairs, secs) {
  const ks = shuffle([...new Set(cards.filter(c => !c.gone && !c.up && !c.fog).map(c => c.k))]).slice(0, pairs); for (const c of cards) if (ks.includes(c.k) && !c.gone) c.peek = secs;
}
const unpeek = (cards, dt) => { let end = false; for (const c of cards) if (c.peek > 0 && (c.peek -= dt) <= 0) { c.peek = 0; end = true; } return end; };
// Fog covers a third of the columns and drifts along by one
function fogUp(cards, cols, at) { const w = Math.max(1, Math.round(cols / 3)); cards.forEach((c, i) => c.fog = (i % cols - at % cols + cols) % cols < w); }
// Two face-down cards slide into each other's places, in plain sight
function trade(cards, els, n = 1) {
  const free = shuffle(cards.map((c, i) => c.up || c.gone || c.peek ? -1 : i).filter(i => i >= 0)); let done = 0;
  for (; n > 0 && free.length > 1; n--) {
    const a = free.pop(), b = free.pop(); [cards[a].k, cards[b].k] = [cards[b].k, cards[a].k]; done++;
    for (const [i, j] of [[a, b], [b, a]]) { const p = els[i], q = els[j]; if (!p || !q) continue; p.style.zIndex = 2; p.animate([{ transform: `translate(${q.offsetLeft - p.offsetLeft}px,${q.offsetTop - p.offsetTop}px)`, filter: 'brightness(1.7)' }, { transform: 'none', filter: 'brightness(1.3)' }], { duration: 700, easing: 'ease-in-out' }).onfinish = () => p.style.zIndex = ''; }
  }
  return done;
}
