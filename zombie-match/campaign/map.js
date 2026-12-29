// The main map, drawn pixel by pixel at twice the detail of the story scenes. Uses the game's palette: dark plum outlines, flat colour, two or three tones each.
// Everything on it is placed by hand below. Roads, stops, towns and a few landmarks change with the saved game.
const MW = 480, MH = 220, INK = '#1d1221';
// Where each road runs, from the scrap yard to its destination, and where the name of the destination sits
const ROUTES = {
  high: [[62, 104], [92, 97], [103, 82], [86, 69], [62, 61], [60, 48], [80, 42], [112, 46], [146, 40]],
  farm: [[62, 106], [100, 99], [140, 87], [175, 82], [208, 87], [234, 83], [246, 73], [262, 61], [292, 54], [350, 54]],
  valley: [[64, 109], [95, 109], [128, 109], [165, 113], [203, 125], [236, 123], [262, 114]],
  coast: [[62, 112], [98, 118], [134, 133], [170, 134], [206, 154], [250, 151], [286, 154], [320, 139], [346, 139], [368, 151], [386, 163]],
  city: [[60, 115], [90, 125], [101, 139], [88, 153], [82, 166], [95, 179], [124, 181], [146, 188], [168, 199], [190, 198]]
};
const SIGNS = { high: [181, 9], farm: [362, 13], valley: [282, 131], coast: [418, 207], city: [218, 211] }, YARD_SIGN = [48, 141];
const curves = {};
// A smooth line through the points, one step per pixel
function curve(id) {
  if (curves[id]) return curves[id]; const P = ROUTES[id], raw = [], out = [];
  for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let t = 0; t < 1; t += .02) raw.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); }
  raw.push(P.at(-1)); let last = raw[0]; out.push(last); for (const p of raw) if (Math.hypot(p[0] - last[0], p[1] - last[1]) >= 1) out.push(last = p); return curves[id] = out;
}
const stopAt = (id, k) => { const c = curve(id); return c[Math.min(c.length - 1, Math.round(c.length * [.04, .3, .54, .77, 1][k]))]; };

const { drawMap, MAPKIT } = (() => {
  // ---------- Ground ----------
  const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + s * 982451653 | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y, z, s) => { x /= z; y /= z; const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), m = (a, b, t) => a + (b - a) * t; return m(m(hash(i, j, s), hash(i + 1, j, s), u), m(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v) - .5; };
  const SHORE = [[0, 434], [12, 420], [26, 425], [46, 447], [60, 443], [78, 426], [92, 408], [102, 404], [110, 420], [124, 438], [138, 430], [150, 420], [160, 412], [186, 398], [197, 352], [207, 324], [220, 312]];
  const shore = y => { for (let i = 1; i < SHORE.length; i++) if (y <= SHORE[i][0]) { const [a, b] = [SHORE[i - 1], SHORE[i]]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); } return 312; };
  const RIVER = [[196, 50, 5], [204, 62, 6], [222, 72, 5], [244, 81, 5], [270, 91, 5], [304, 97, 6], [346, 99, 6], [384, 101, 8], [420, 103, 13]];
  // The stream that the Valley Road and the Coast Road cross
  const STREAM = [[244, 84, 3], [233, 98, 3], [224, 112, 3], [220, 126, 3], [226, 142, 3], [236, 154, 3], [258, 168, 3], [284, 184, 4], [312, 200, 4], [330, 214, 6]];
  const along = (R, x, y) => { for (let i = 1; i < R.length; i++) { const [a, b, r] = R[i - 1], [c, d, q] = R[i], t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); if (Math.hypot(x - a - (c - a) * t, y - b - (d - b) * t) < r + (q - r) * t) return true; } return false; };
  const wet = (x, y) => { const n = noise(x, y, 9, 1) * 9 + noise(x, y, 3, 2) * 2.5; return x > shore(y) + n || along(RIVER, x + n * .35, y + n * .35) || along(STREAM, x + n * .3, y + n * .3) || (y < 24 && x > 150 - y * .3 + n * .5 && x < 236 - y * .6 + n * .5); };
  // centre x, y, stretch x, stretch y, then flat colour, dark flecks, light flecks
  const LAND = [
    [40, 20, 1, 1, '#7d8a5a', '#6a774b', '#929e68'], [130, 30, 1, 1, '#7d8a5a', '#6a774b', '#929e68'], [205, 45, 1.2, 1, '#7d8a5a', '#6a774b', '#929e68'],
    [330, 40, .6, .8, '#b9a552', '#a08c42', '#cdb965'], [290, 70, 1, 1, '#b9a552', '#a08c42', '#cdb965'],
    [44, 104, 1.1, 1.6, '#8a7358', '#745f49', '#9d866a'],
    [150, 112, .6, 1.5, '#c9a064', '#b38a50', '#d9b67c'], [235, 112, .6, 1.2, '#c9a064', '#b38a50', '#d9b67c'], [300, 118, 1, 1.3, '#c9a064', '#b38a50', '#d9b67c'],
    [370, 140, .8, .8, '#8b9a58', '#75854a', '#a0ae6c'], [280, 190, .7, .8, '#8b9a58', '#75854a', '#a0ae6c'], [100, 76, 1, 1.4, '#8b9a58', '#75854a', '#a0ae6c'], [18, 136, 1.4, 1.8, '#8b9a58', '#75854a', '#a0ae6c'],
    [205, 196, 1.6, 1.4, '#8b9a58', '#75854a', '#a0ae6c'],
    [60, 190, .7, .9, '#77707f', '#676070', '#878090'], [150, 190, .9, 1.1, '#77707f', '#676070', '#878090']];
  function ground(g, MW, MH, LAND, wet, isSandy) {
    const im = g.createImageData(MW, MH), d = im.data, W2 = new Uint8Array(MW * MH), hx = {}, col = c => hx[c] ||= [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), at = (x, y) => x < 0 || y < 0 || x >= MW || y >= MH ? W2[Math.max(0, Math.min(MH - 1, y)) * MW + Math.max(0, Math.min(MW - 1, x))] : W2[y * MW + x];
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) W2[y * MW + x] = wet(x, y) ? 1 : 0;
    const near = (x, y, r, v) => { for (let i = 1; i <= r; i++) if (at(x - i, y) === v || at(x + i, y) === v || at(x, y - i) === v || at(x, y + i) === v) return i; return 0; };
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      let c; const sandy = isSandy(x, y);
      if (W2[y * MW + x]) {
        const e = near(x, y, 7, 0), n = noise(x, y, 6, 5) * 3; c = e && e < 2 ? '#8fc6cf' : e && e + n < 5 ? '#4f94a8' : '#3d7a94'; if (!at(x, y - 1) || !at(x, y - 2)) c = sandy ? '#8fc6cf' : '#2f5f78';
        const wy = y + (hash(x / 9 | 0, y / 5 | 0, 9) * 3 | 0); if (!e && wy % 5 === 0 && hash(x / 9 | 0, y / 5 | 0, 3) > .82 && x % 9 < 6) c = '#6fb0c0';
      } else {
        let best = 1e9, l; const j = noise(x, y, 14, 3) * 26 + noise(x, y, 5, 4) * 9; for (const q of LAND) { const v = Math.hypot((x - q[0]) * q[2], (y - q[1]) * q[3]) + j * (LAND.indexOf(q) % 3 - 1) * .5; if (v < best) { best = v; l = q; } }
        const f = noise(x, y * 1.8, 4, 6); c = f > .27 ? l[6] : f < -.27 ? l[5] : l[4]; const e = near(x, y, 4, 1);
        if (sandy && e) c = e < 4 ? '#e6d3a0' : '#cdb47a'; else if (at(x, y + 1) === 1 || at(x, y + 2) === 1) c = '#5a4a3c'; else if (!sandy && at(x, y + 3) === 1) c = '#77604a'; else if (e === 1) c = '#6b5a48';
      }
      const k = (y * MW + x) * 4, v = col(c); d[k] = v[0]; d[k + 1] = v[1]; d[k + 2] = v[2]; d[k + 3] = 255;
    }
    g.putImageData(im, 0, 0); return (x, y) => at(x | 0, y | 0) === 1;
  }

  // ---------- Things on the map. Each is drawn from its middle at the ground, x and y ----------
  function kit(g) {
    const r = (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const shade = (x, y, w) => { r('#1d122133', x - w / 2, y - 1, w, 2); r('#1d122133', x - w / 2 + 2, y + 1, w - 2, 1); };
    const T = {
      peak(x, y, w, h, s = 1) { // lit from the left, with a crooked ridge and a snow cap
        for (let i = 0; i <= h; i++) { const f = i / h, L = Math.round(w / 2 * f + noise(i, s * 9, 3, 11) * 5 * f), R = Math.round(w / 2 * f + noise(i, s * 17, 3, 12) * 5 * f), m = Math.round(noise(i, s * 31, 5, 13) * 9 * f + f * 2), Y = y - h + i; r(INK, x - L - 1, Y, L + R + 3, 1); r('#8d8794', x - L, Y, L + m, 1); r('#5b5566', x + m, Y, R - m + 1, 1);
          for (let k = -L; k < R; k++) { const n = hash(x + k >> 1, Y + (k >> 1) >> 1, s); if (k < m && n > .86) r('#a9a3ad', x + k, Y); if (k < m && n < .13) r('#736d7c', x + k, Y); if (k > m && n > .88) r('#6d6778', x + k, Y); if (k > m && n < .12) r('#474152', x + k, Y); }
          const sn = h * .36 + noise(i, s, 2, 14); for (let k = -L; k <= R; k++) if (i < sn - 2 + ((k + 40) % 5 < 2 ? 4 : 0) + hash(k + 60 >> 1, s, 5) * 4) r(k < m ? '#f4f7f8' : '#b9c6d6', x + k, Y); }
      },
      pine(x, y, big = 0) { const h = 10 + big; shade(x, y, 7); r('#4a3324', x, y - 2, 1, 2); for (let i = 0; i < h - 2; i++) { const w = 1 + (i % 4) * .7 + i * .38 | 0; r(INK, x - w - 1, y - h + i, w * 2 + 3, 1); } for (let i = 1; i < h - 2; i++) { const w = 1 + (i % 4) * .7 + i * .38 | 0; r('#2f5a44', x - w, y - h + i, w * 2 + 1, 1); r('#4a7d56', x - w, y - h + i, Math.max(1, w), 1); } r(INK, x - 3, y - 2, 7, 1); r('#4a3324', x, y - 2, 1, 2); },
      tree(x, y, c = '#5f8a45') { shade(x, y, 9); r('#5a4228', x - 1, y - 3, 2, 3); const rows = [2, 3, 4, 5, 5, 5, 4, 3]; rows.forEach((w, i) => r(INK, x - w - 1, y - 12 + i, w * 2 + 2, 2)); rows.forEach((w, i) => { r(c, x - w, y - 11 + i, w * 2, 1); if (i > 3) r('#46693a', x - w + 3, y - 11 + i, w * 2 - 3, 1); }); r('#8bb565', x - 3, y - 10, 4, 2); r('#8bb565', x - 4, y - 8, 2, 1); r('#46693a', x + 2, y - 9, 2, 1); },
      dead(x, y) { r('#5a4228', x, y - 7, 1, 7); r('#5a4228', x - 3, y - 6, 1, 2); r('#5a4228', x - 2, y - 4, 2, 1); r('#5a4228', x + 1, y - 5, 2, 1); r('#5a4228', x + 3, y - 7, 1, 2); },
      mesa(x, y, w, h, s = 1) { // flat top, banded sides
        for (let i = 0; i < h; i++) { const f = i / h, a = Math.round(w / 2 * (.74 + .26 * f) + noise(i, s * 7, 2, 21) * 4), b = Math.round(w / 2 * (.74 + .26 * f) + noise(i, s * 13, 2, 22) * 4), Y = y - h + i; r(INK, x - a - 1, Y, a + b + 2, 1); for (let k = -a; k < b; k++) { const n = hash((x + k) / 3 | 0, 0, s); r(k > b * .35 ? (n > .5 ? '#7a4f38' : '#6a4331') : i % 6 === 5 ? '#8a5a3c' : n > .75 ? '#8a5a3c' : n < .2 ? '#bd8656' : '#a87148', x + k, Y); } }
        const t = Math.max(3, Math.min(8, w / 8 | 0)); for (let i = -t; i <= t / 2; i++) { const q = w * .37 * Math.sqrt(1 - (i / (t + 1)) ** 2) | 0; r(INK, x - q - 1, y - h + i, q * 2 + 2, 1); r(i < -t * .3 ? '#dcb27a' : '#cf9f68', x - q, y - h + i, q * 2, 1); } r(INK, x - w * .2, y - h - t - 1, w * .4, 1); r(INK, x - w / 2 + 1, y, w - 2, 1);
      },
      stone(x, y) { r(INK, x - 3, y - 4, 7, 5); r('#a89a86', x - 2, y - 3, 5, 3); r('#c4b7a0', x - 2, y - 3, 3, 1); r('#7d7264', x + 1, y - 1, 2, 1); },
      // A box seen from the front and one side
      block(x, y, w, h, d, front, side, roof, lit = 0, broken = 0) {
        shade(x + d / 2, y, w + d + 2); r(INK, x - w / 2 - 1, y - h - 1, w + 2, h + 2); for (let i = 0; i < d; i++) { r(INK, x + w / 2 + i, y - h - 2 - (i >> 1), 2, h + 3); r(side, x + w / 2 + i, y - h - (i >> 1), 1, h); } for (let i = 0; i < d >> 1; i++) { r(INK, x - w / 2 + i * 2 - 1, y - h - 2 - i, w + 3, 1); r(roof, x - w / 2 + i * 2 + 1, y - h - 1 - i, w - 1, 1); } r(front, x - w / 2, y - h, w, h);
        for (let a = 2; a < w - 2; a += 4) for (let b = 3; b < h - 4; b += 5) r(hash(x + a, y + b, 7) < lit ? '#ffd98a' : '#3b3348', x - w / 2 + a, y - h + b, 2, 3); for (let b = 4; b < h - 4; b += 5) r('#2e2739', x + w / 2 + (d >> 1), y - h + b - 1, 1, 3);
        if (broken) { for (let k = 0; k < w; k++) { const q = Math.max(0, 5 + noise(k, x, 3, 31) * 14 - k * .2 | 0); if (q) { g.clearRect(0, 0, 0, 0); r('#5d5668', x - w / 2 + k, y - h - 1, 1, q > 6 ? 6 : q); } } r(INK, x - w / 2 + 3, y - h + 5, 4, 1); r('#5d5668', x + 1, y - h + 8, 3, 4); r(INK, x + 1, y - h + 12, 3, 1); }
      },
      rubble(x, y, w) { for (let i = 0; i < w; i++) { const a = x - w / 2 + hash(i, x, 3) * w, b = y - hash(i, y, 4) * 5; r(INK, a - 1, b - 1, 4, 3); r(['#a39aa6', '#8a6f5c', '#6d6676'][i % 3], a, b, 2, 1); } },
      barn(x, y, wall = '#b23b3b') { shade(x + 3, y, 26); r(INK, x - 11, y - 11, 13, 12); for (let i = 0; i < 7; i++) r(INK, x - 11 + i, y - 11 - i, 13 - i * 2, 1); r(wall, x - 10, y - 10, 11, 10); for (let i = 0; i < 5; i++) r(wall, x - 9 + i, y - 11 - i, 9 - i * 2, 1); r(INK, x + 1, y - 8, 13, 9); r('#8a2b33', x + 2, y - 7, 11, 7); for (let i = 0; i < 9; i++) { r(INK, x - 5 + i * .8, y - 18 + i, 14, 1); r(i < 2 ? '#8b7280' : '#5f4a5c', x - 4 + i * .8, y - 17 + i, 13, 1); } r(INK, x + 14, y - 9, 1, 2); r('#f6ead0', x - 8, y - 7, 7, 7); r(wall, x - 7, y - 6, 5, 6); r('#f6ead0', x - 5, y - 6, 1, 6); r('#f6ead0', x - 7, y - 4, 5, 1); r('#f6ead0', x - 6, y - 12, 3, 2); r('#3b2433', x - 5, y - 12, 1, 2); },
      field(x, y, w, h, ripe = 1) { for (let i = 0; i < h; i++) { const o = i * .8 | 0; for (let k = 0; k < w; k++) { const a = (k + i * 2) % 5; r(ripe ? (a < 2 ? '#e8c04a' : a < 4 ? '#d3a53a' : '#a87f2c') : (a < 2 ? '#8a6242' : a < 4 ? '#765238' : '#5c3f2e'), x + k - o + h * .4, y + i); } } const post = (a, b) => { r(INK, a, b - 3, 1, 4); r('#8a6242', a, b - 3, 1, 2); }; r('#6b4a34', x + h * .4, y - 2, w, 1); r('#6b4a34', x - h * .4, y + h - 1, w, 1); for (let k = 0; k <= w; k += 6) { post(x + k + h * .4, y); post(x + k - h * .4, y + h); } },
      bale(x, y) { r(INK, x - 3, y - 5, 7, 6); r('#e8c04a', x - 2, y - 4, 5, 4); r('#b98a30', x - 1, y - 3, 2, 2); },
      car(x, y, c) { r(INK, x - 6, y - 5, 13, 5); r(INK, x - 4, y - 8, 9, 4); r(c, x - 5, y - 4, 11, 3); r(c, x - 3, y - 7, 7, 3); r('#a9cbe6', x - 2, y - 6, 2, 2); r('#a9cbe6', x + 1, y - 6, 2, 2); r('#ffffff44', x - 5, y - 4, 11, 1); r(INK, x - 4, y - 1, 3, 2); r(INK, x + 3, y - 1, 3, 2); },
      line(c, x1, y1, x2, y2, w = 1) { const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)); for (let i = 0; i <= n; i++) r(c, x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, w, w); },
      mast(x, y, h) { for (let i = 0; i < h; i++) { const w = 1 + i * 4 / h | 0; r(INK, x - w - 1, y - h + i, w * 2 + 3, 1); } for (let i = 0; i < h; i++) { const w = 1 + i * 4 / h | 0, c = (i / 6 | 0) % 2 ? '#f6ead0' : '#d23a3a'; r(c, x - w, y - h + i); r(c, x + w, y - h + i); r('#7a4f38', x - w + 1, y - h + i, w * 2 - 1, 1); if (i % 4 === 3) r(c, x - w, y - h + i, w * 2 + 1, 1); } r(INK, x, y - h - 5, 1, 5); r('#ff5a36', x - 1, y - h - 6, 3, 2); },
      crane(x, y, c, dk) { r(INK, x - 6, y - 24, 3, 25); r(INK, x + 4, y - 24, 3, 25); r(c, x - 5, y - 24, 1, 24); r(c, x + 5, y - 24, 1, 24); r(INK, x - 9, y - 27, 30, 4); r(c, x - 8, y - 26, 28, 2); r(dk, x - 8, y - 25, 28, 1); T.line(INK, x, y - 34, x - 8, y - 27); T.line(INK, x, y - 34, x + 18, y - 27); r(INK, x - 1, y - 35, 3, 9); r(c, x, y - 34, 1, 8); r(c, x - 5, y - 13, 11, 1); r(INK, x + 15, y - 23, 1, 10); r('#ffd34d', x + 13, y - 13, 5, 2); },
      crate(x, y, c, w = 13) { r(INK, x - 1, y - 7, w + 2, 8); r(c, x, y - 6, w, 6); for (let i = 1; i < w; i += 2) r('#1d122133', x + i, y - 5, 1, 5); r('#ffffff33', x, y - 6, w, 1); },
      ship(x, y) { r(INK, x - 26, y - 9, 52, 9); r(INK, x - 23, y, 45, 2); r('#f7f1e1', x - 25, y - 8, 50, 4); r('#b23b3b', x - 24, y - 4, 47, 3); r('#8a2b33', x - 22, y - 1, 43, 2); r(INK, x - 18, y - 17, 34, 9); r('#f7f1e1', x - 17, y - 16, 32, 8); r('#cfc5b4', x - 17, y - 12, 32, 1); for (let i = 0; i < 10; i++) { r('#ffcf6a', x - 15 + i * 3, y - 15, 2, 2); r('#ffcf6a', x - 15 + i * 3, y - 10, 2, 1); } for (const k of [-7, 4]) { r(INK, x + k - 1, y - 24, 6, 8); r('#d23a3a', x + k, y - 23, 4, 7); r('#f7f1e1', x + k, y - 21, 4, 1); } r('#d23a3a', x - 21, y - 8, 1, 3); r('#d23a3a', x - 22, y - 7, 3, 1); r('#8fc6cf', x - 28, y + 1, 5, 1); r('#8fc6cf', x + 21, y + 1, 7, 1); },
      boat(x, y, c) { r(INK, x - 7, y - 4, 14, 5); r(c, x - 6, y - 3, 12, 3); r(INK, x - 2, y - 8, 6, 5); r('#f7f1e1', x - 1, y - 7, 4, 3); },
      flag(x, y) { r(INK, x - 1, y - 11, 3, 12); r('#f6ead0', x, y - 10, 1, 10); r(INK, x + 1, y - 11, 8, 6); r('#2f8f8b', x + 1, y - 10, 7, 4); r('#4bb3a8', x + 1, y - 10, 7, 1); }
    };
    return { r, T };
  }

  // The dam, its lake and its falls
  function dam(r, T, dry) {
    for (let i = 0; i < 74; i++) { const x = 160 + i, sag = Math.round(((i - 37) / 37) ** 2 * -5), top = 24 + sag, h = 31 - Math.abs(i - 37) * .33 | 0; r(INK, x, top - 1, 1, h + 3); r(i % 12 === 0 ? '#7f7a88' : i > 48 ? '#948e9b' : '#aca6af', x, top + 3, 1, h - 3); r('#cdc7c9', x, top, 1, 2); r('#6d6778', x, top + 2, 1, 1); }
    for (const x of [178, 191, 204]) { r(INK, x - 1, 22, 11, 9); r('#6d6778', x, 23, 9, 3); if (!dry) for (let y = 26; y < 58; y++) { r('#6fb6c8', x, y, 9, 1); for (let k = 0; k < 9; k++) { const n = hash(x + k, (y + k * 3) / 5 | 0, 41); if (n > .6) r('#e4f4f4', x + k, y); else if (n < .15) r('#4f94a8', x + k, y); } } else r('#4b3b4e', x + 1, 27, 7, 8); }
    if (!dry) for (let i = 0; i < 60; i++) r(i % 3 ? '#e4f4f4' : '#b8dde2', 172 + hash(i, 1, 42) * 46, 55 + hash(i, 2, 42) * 7, 3, 1); for (const x of [173, 187, 200, 214]) { r(INK, x - 1, 14, 5, 12); r('#cdc7c9', x, 15, 3, 10); r('#8b8594', x + 2, 15, 1, 10); }
  }
  const radioHill = (r, T, waves) => { T.mesa(284, 126, 74, 21, 5); r(INK, 262, 97, 45, 9); for (let x = 263; x < 306; x += 6) { r('#a39aa6', x, 98, 5, 7); r('#c7bec4', x, 98, 5, 1); } T.block(300, 98, 12, 8, 5, '#b3a99a', '#857b78', '#6d6676', .6); T.mast(273, 100, 24); T.mast(287, 103, 39); r(INK, 304, 86, 2, 6); for (const [k, w] of [[0, 3], [1, 6], [2, 8], [3, 7], [4, 4]]) { r(INK, 305 - w / 2, 80 + k, w + 2, 2); r('#d8d2c0', 306 - w / 2, 80 + k, w, 1); } r('#d23a3a', 309, 79, 2, 2); if (waves) for (const q of [6, 10]) for (let a = -1; a <= 1; a += .06) for (const s of [-1, 1]) r('#ffd34d', 287 + s * Math.cos(a * .7) * q, 60 + Math.sin(a * .7) * q); };
  const manor = (r, T, flag) => { r('#75854a', 222, 180, 64, 20); for (let x = 222; x < 286; x += 3) r('#8fa75c', x, 183 + x % 7, 2, 1); T.block(252, 192, 34, 16, 10, '#cfbf9c', '#96876c', '#5b5566', .25); r(INK, 244, 168, 16, 9); for (let i = 0; i < 6; i++) r('#5b5566', 246 + i, 175 - i, 12 - i * 2, 1); r('#cfbf9c', 246, 176, 12, 5); r(INK, 249, 183, 6, 9); r('#7a4a2a', 250, 184, 4, 8); r('#f6ead0', 246, 182, 1, 10); r('#f6ead0', 257, 182, 1, 10); r(INK, 262, 166, 5, 9); r('#a35a50', 263, 167, 3, 7); if (flag) { r(INK, 251, 157, 1, 13); r('#2f8f8b', 252, 157, 8, 5); r('#4bb3a8', 252, 157, 8, 1); } for (let x = 224; x < 284; x += 4) { r(INK, x, 196, 1, 6); r('#8d8794', x, 196, 1, 1); } r(INK, 224, 198, 60, 1); r('#d8b98a', 248, 194, 8, 6); };
  // ---------- The whole picture ----------
  const made = {};
  function drawMap(G) {
    const done = id => isDone(G, id), open = id => isOpen(G, id), end = id => G.runs[id]?.end, towns = ROAD_IDS.flatMap(id => (G.runs[id]?.towns || []).map(t => [id, ROADS[id].cols.findIndex(c => c.includes(t.id))])), key = JSON.stringify([ROAD_IDS.map(id => [done(id), open(id), end(id)]), towns, G.runs.valley?.flags]); if (made[key]) return made[key];
    const c = document.createElement('canvas'); c.width = MW; c.height = MH; const g = c.getContext('2d'), { r, T } = kit(g), water = ground(g, MW, MH, LAND, wet, (x, y) => x > shore(y) - 14 && (y < 88 || y > 186)), flood = end('high') === 'flood', lamps = end('high') === 'all' ? .5 : end('high') === 'bright' ? .25 : .05;
    // Streets under the ruins
    for (const [x, y, w, h] of [[0, 172, 150, 6], [0, 203, 176, 5], [34, 152, 6, 68], [74, 170, 6, 50], [122, 160, 6, 60]]) { r('#534c5e', x, y, w, h); for (let i = 3; i < Math.max(w, h) - 3; i += 7) r('#9d95a3', w > h ? x + i : x + 2, w > h ? y + 2 : y + i, w > h ? 3 : 1, w > h ? 1 : 3); }
    // Fields, and the quay
    T.field(284, 25, 46, 15); T.field(326, 10, 34, 9, 0); T.field(396, 44, 38, 13); T.field(294, 62, 30, 11); T.field(318, 78, 34, 9);
    for (let y = 160; y < 192; y++) { const a = 374 + (y > 180 ? (y - 180) * 1.5 : 0), b = 432 - (y < 168 ? (168 - y) * 2 : 0); r(INK, a - 1, y, b - a + 2, 1); r(y % 4 ? '#8f8894' : '#7d7684', a, y, b - a, 1); } r('#5a4228', 391, 191, 42, 4); r(INK, 391, 195, 42, 1); for (let x = 394; x < 432; x += 7) { r(INK, x, 194, 3, 7); r('#5a4228', x, 194, 2, 6); }
    // Roads: overgrown until they open, then a clear track, then gold
    const disc = (col, x, y, q) => { for (let i = -q; i <= q; i++) { const w = Math.sqrt(q * q + q - i * i) | 0; r(col, x - w, y + i, w * 2 + 1, 1); } };
    const ids = ['high', 'city', 'farm', 'coast', 'valley'].sort((a, b) => (open(a) || 0) - (open(b) || 0));
    for (const id of ids) curve(id).forEach(([x, y]) => disc(open(id) ? '#5a4234' : '#1d122144', x, y, open(id) ? 4 : 2)); for (const id of ids) if (open(id)) curve(id).forEach(([x, y]) => disc('#d8b98a', x, y, 3)); 
    for (const id of ids) curve(id).forEach(([x, y], i) => { if (done(id)) { r('#8a5a1c', x - 1, y - 1, 3, 3); } else if (open(id)) { if (i % 8 < 5) disc('#fff6e0', x, y, 1); } else if (i % 7 < 3) r('#c8b9a4', x, y, 2, 1); }); for (const id of ids) if (done(id)) curve(id).forEach(([x, y]) => r('#ffd34d', x, y - 1, 2, 2));
    // Bridge on the Farm Road
    r(INK, 233, 73, 21, 15); r('#b98148', 234, 75, 19, 11); for (let x = 236; x < 253; x += 3) r('#8a5a30', x, 75, 1, 11); r('#e0b076', 234, 74, 19, 1); r('#e0b076', 234, 86, 19, 1); for (const x of [234, 243, 252]) { r(INK, x, 71, 2, 4); r(INK, x, 85, 2, 4); }
    // Everything that stands up, drawn from the back of the map to the front
    const all = [], put = (y, f) => all.push([y, f]), clear = (x, y, q = 7) => !water(x, y) && !water(x + 4, y) && !water(x - 4, y) && !ROAD_IDS.some(id => curve(id).some(p => Math.abs(p[0] - x) < q && p[1] - y < 4 && y - p[1] < q + 5));
    for (const [x, y, w, h] of [[14, 30, 46, 28], [44, 26, 50, 24], [88, 27, 58, 30], [126, 34, 44, 26], [10, 56, 40, 27], [36, 62, 38, 28], [152, 62, 46, 22], [118, 70, 46, 20], [148, 74, 40, 16], [236, 42, 44, 28], [221, 58, 28, 19]]) put(y, () => T.peak(x, y, w, h, x + y));
    put(53, () => dam(r, T, flood));
    for (let i = 0; i < 260; i++) { const x = 4 + hash(i, 1, 51) * 270, y = 34 + hash(i, 2, 51) * 60; if ((y < 86 - x * .03 || x > 236 && y < 74) && !(x > 150 && x < 240 && y < 68) && !(x > 255 && y > 55) && clear(x, y, 8) && !all.some(a => a.p && Math.hypot(a.p[0] - x, a.p[1] - y) < 7)) { all.push([y, () => T.pine(x, y, i % 3)]); all.at(-1).p = [x, y]; } }
    for (const [x, y, w, h] of [[172, 104, 42, 13], [206, 104, 18, 7], [246, 112, 18, 13], [160, 126, 30, 8], [204, 144, 20, 8], [330, 116, 30, 11]]) put(y, () => T.mesa(x, y, w, h, x));
    // Radio Hill
    put(125, () => radioHill(r, T, done('valley')));
    // Five Barns
    for (const [x, y] of [[340, 46], [368, 39], [388, 52], [346, 78], [382, 76]]) put(y, () => T.barn(x, y, y % 2 ? '#a8343a' : '#b9423c')); put(38, () => { r(INK, 384, 20, 9, 19); r('#b3bcc2', 385, 22, 7, 16); r('#8b949c', 390, 22, 2, 16); r('#d5dadb', 386, 20, 5, 2); }); for (const [x, y] of [[300, 32], [318, 30], [360, 88], [370, 86], [372, 64]]) put(y + 1, () => T.bale(x, y)); for (const [x, y] of [[402, 34], [410, 40], [398, 74], [270, 78], [420, 70]]) put(y, () => T.tree(x, y));
    // The scrap yard, or the lake that covers it
    if (!flood) {
      put(82, () => { for (let x = 4; x < 82; x += 5) { r(INK, x, 77 - (x % 3), 5, 8); r(['#8a5a3c', '#a06a48', '#76706e'][x % 3], x, 78 - (x % 3), 4, 6); } });
      put(97, () => { for (let i = 0; i < 90; i++) { const a = hash(i, 1, 61), q = hash(i, 2, 61) * (1 - Math.abs(a - .5) * 1.7) * 17; r(INK, 38 + a * 40, 95 - q, 6, 4); r(['#8d8794', '#a8593c', '#6f6a78', '#c0b7b4', '#5f7a86'][i % 5], 39 + a * 40, 96 - q, 4, 2); } });
      put(98, () => { r(INK, 10, 92, 19, 7); r('#4b4452', 11, 94, 17, 3); r(INK, 12, 84, 14, 9); r('#e3a72c', 13, 85, 12, 7); r('#a9cbe6', 20, 86, 4, 3); r('#b57f1c', 13, 90, 12, 2); T.line(INK, 22, 84, 37, 66, 3); T.line('#ffd34d', 23, 84, 38, 67); T.line(INK, 38, 67, 38, 82); r(INK, 35, 82, 7, 4); r('#8d8794', 36, 83, 5, 2); });
      for (const [x, y, k] of [[12, 110, '#6f9a4a'], [28, 113, '#5f8fb8'], [10, 121, '#a9b6c0'], [30, 124, '#e0b23c'], [18, 131, '#b9423c'], [34, 104, '#c9764a']]) put(y, () => T.car(x, y, k));
      put(133, () => { for (let i = 0; i < 26; i++) { const a = i % 9, b = i / 9 | 0; if (a + b > 8) continue; const x = 54 + a * 4 + b * 2, y = 130 - b * 3; r(INK, x, y - 2, 5, 4); r('#4b4452', x + 1, y - 2, 3, 1); r('#8d8794', x + 2, y - 1, 1, 1); } });
      put(107, () => { r(INK, 42, 99, 18, 17); r('#b5653a', 43, 100, 16, 15); r('#d9874f', 43, 100, 16, 1); g.drawImage(icons.gear, 43, 99); });
    } else put(100, () => { for (let y = 82; y < 136; y++) { const w = Math.sqrt(Math.max(0, 1 - ((y - 109) / 27) ** 2)) * 40 + noise(y, 3, 4, 71) * 5; r('#8fc6cf', 42 - w - 1, y, w * 2 + 2, 1); r('#3d7a94', 42 - w, y, w * 2, 1); if (y % 5 === 0) for (let k = 0; k < 4; k++) r('#6fb0c0', 42 - w + 4 + hash(k, y, 72) * w * 1.6, y, 6, 1); } T.line(INK, 28, 98, 38, 84, 3); T.line('#ffd34d', 29, 98, 39, 85); });
    // The city
    const B = [['#8f8794', '#635c6e', '#aaa2ad'], ['#a35a50', '#733c3f', '#8f8794'], ['#6f7f8f', '#4d5968', '#93a2b0'], ['#a3937c', '#73654f', '#b9aa92']];
    for (const [x, y, w, h, k, b] of [[14, 166, 14, 20, 2], [50, 162, 14, 18, 3, 1], [70, 163, 11, 14, 0], [112, 168, 14, 22, 3], [130, 166, 11, 30, 2], [148, 168, 13, 21, 1], [168, 165, 13, 15, 0, 1], [182, 166, 13, 17, 2], [24, 190, 16, 21, 1, 1], [58, 196, 17, 37, 0, 1], [100, 176, 0, 0, 0], [12, 214, 18, 17, 2], [52, 216, 15, 17, 1], [92, 214, 15, 21, 3], [162, 217, 15, 13, 1]]) if (w) put(y, () => T.block(x, y, w, h, 7, ...B[k], b ? 0 : lamps, b)); put(178, () => T.rubble(68, 181, 9)); put(176, () => T.car(106, 191, '#8f8794')); put(190, () => T.car(46, 178, '#a8593c')); put(212, () => T.car(186, 215, '#5f8fb8'));
    // A broken flyover on the way to the sea
    const slab = (x1, y1, x2, y2) => { for (let i = 0; i <= 60; i++) { const x = x1 + (x2 - x1) * i / 60, y = y1 + (y2 - y1) * i / 60; if (i % 14 === 6) { r(INK, x, y + 6, 4, 9); r('#7d7684', x + 1, y + 6, 2, 8); } r(INK, x - 1, y - 1, 3, 9); r('#6b6474', x - 1, y, 3, 6); r('#a39aa6', x - 1, y, 3, 1); r('#a39aa6', x - 1, y + 5, 3, 1); if (i % 6 < 3) r('#f6ead0', x, y + 3, 1, 1); } };
    put(180, () => { slab(296, 172, 348, 154); r(INK, 294, 170, 3, 3); }); put(134, () => { slab(368, 131, 408, 117); r(INK, 384, 104, 2, 22); r(INK, 397, 101, 2, 20); r(INK, 384, 103, 16, 7); r('#2f7a5a', 385, 104, 14, 5); r('#f6ead0', 387, 106, 8, 1); });
    // The House
    put(199, () => { g.save(); g.translate(-34, 0); manor(r, T, done('city')); g.restore(); });
    for (const [x, y] of [[247, 188], [254, 196], [296, 206], [320, 188], [276, 166], [340, 184], [420, 128], [430, 122], [412, 136], [350, 126], [356, 178], [326, 174], [398, 142]]) put(y, () => T.tree(x, y, y % 3 ? '#5f8a45' : '#7a944c'));
    // The Harbour
    for (const [x, y, k] of [[379, 180, '#5f8fb8'], [382, 188, '#4f7fa8'], [399, 168, '#c9764a'], [414, 168, '#b9423c'], [406, 161, '#d99a3f']]) put(y, () => T.crate(x, y, k)); put(181, () => T.crane(404, 190, '#e3b23c', '#a87f2c')); put(178, () => T.crane(425, 184, '#c23b3b', '#8a2b33')); const sail = end('coast') === 'sail'; if (sail) put(150, () => T.ship(451, 137)); else put(204, () => T.ship(450, 200)); put(205, () => T.boat(356, 212, '#2f8f8b')); put(172, () => T.boat(455, 170, '#e3b23c')); if (end('coast') === 'open') { put(100, () => T.boat(456, 98, '#d9663f')); put(60, () => T.boat(462, 66, '#5f8fb8')); }
    for (const [x, y] of [[132, 100], [198, 118], [186, 142], [138, 145], [320, 128], [250, 138], [120, 120]]) if (clear(x, y, 6)) put(y, () => x % 4 ? T.dead(x, y) : T.stone(x, y)); for (let i = 0; i < 40; i++) { const x = 100 + hash(i, 5, 81) * 240, y = 92 + hash(i, 6, 81) * 60; if (clear(x, y, 6)) put(y - 40, () => { r('#8f6c42', x, y, 2, 1); r('#e6c890', x, y - 1, 1, 1); }); }
    // Landmarks from the road maps. Some of them remember what you did there
    const did = f => ROAD_IDS.some(id => G.runs[id]?.flags.includes(f)), mini = (id, x, y, st) => put(y, () => {
      // Three quarters of the size on the road maps. Edges are rounded one by one, so every pixel stays whole
      const k = .75, sx = v => Math.round(x + (v - x) * k), sy = v => Math.round(y + (v - y) * k);
      const small = (c, a, b, w = 1, h = 1) => { const l = sx(a), t = sy(b); r(c, l, t, Math.max(1, sx(a + w) - l), Math.max(1, sy(b + h) - t)); };
      MINI[id](small, { ...T, line: (c, a, b, d, e, w) => T.line(c, sx(a), sy(b), sx(d), sy(e), w) }, x, y, st);
    });
    mini('bridge', 220, 131, did('bridgeBlown') ? 'blown' : did('bridgeGate') ? 'gate' : did('bridgeMended') ? 'mended' : ''); put(160, () => { r(INK, 228, 148, 15, 13); r('#b98148', 229, 150, 13, 9); for (let x = 231; x < 242; x += 3) r('#8a5a30', x, 150, 1, 9); });
    mini('toll', 204, 82, did('tollBroken') ? 'broken' : ''); mini('orchard', 282, 50, did('orchard') ? 'green' : ''); mini('scare', 338, 97);
    mini('light', 427, 126, did('lighthouse') ? 'lit' : did('lensTaken') ? 'dark' : ''); mini('huts', 352, 197); mini('cable', 108, 45); mini('nine', 124, 209, did('bus9') ? 'lit' : ''); mini('square', 165, 184, did('candles') ? 'lit' : '');
    all.sort((a, b) => a[0] - b[0]).forEach(a => a[1]());
    // Stops, towns and destinations, on top of everything
    for (const id of ids) { for (let k = 1; k < 4; k++) { const [x, y] = stopAt(id, k); if (!open(id)) { disc(INK, x, y, 2); disc('#8b7f8c', x, y, 1); continue; } disc(INK, x, y, 4); disc(done(id) ? '#c98a1c' : '#a8452f', x, y, 3); disc(done(id) ? '#ffd34d' : '#fff6e0', x, y, 2); } const [x, y] = curve(id).at(-1); disc(INK, x, y, 6); disc(open(id) ? '#fff6e0' : '#8b7f8c', x, y, 5); disc(done(id) ? '#2f8f8b' : open(id) ? '#ff5a36' : '#4b3b4e', x, y, 4); if (done(id)) { r('#fff6e0', x - 2, y, 2, 2); r('#fff6e0', x - 1, y + 1, 2, 1); r('#fff6e0', x, y - 1, 2, 2); r('#fff6e0', x + 1, y - 2, 2, 2); } else if (!open(id)) { r('#c8b9a4', x - 2, y, 5, 3); r('#c8b9a4', x - 1, y - 2, 1, 2); r('#c8b9a4', x + 1, y - 2, 1, 2); } else { r('#fff6e0', x - 1, y - 1, 3, 3); } }
    for (const [id, k] of towns) if (k > 0) { const [x, y] = stopAt(id, k); T.flag(x, y - 3); }
    return made[key] = c.toDataURL();
  }
  return { drawMap, MAPKIT: { hash, noise, along, ground, kit, dam, radioHill, manor } };
})();
