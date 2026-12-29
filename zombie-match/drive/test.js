// The steering test: where the arrows sit, how they look, and what gets counted. Loads before drive.js.
let live = null;
const LAYOUTS = {
  hood: { name: 'On hood', how: 'Both arrows on the cab. They never cover the road.' },
  sides: { name: 'Beside hood', how: 'One on each side of the cab, where you would move to.' },
  front: { name: 'At bumper', how: 'A pair just ahead of the truck, in your own lane.' },
  wheels: { name: 'Behind wheels', how: 'On each side, just behind the front wheels.' }
};
const SIZES = { small: ['Small', 44], medium: ['Medium', 60], large: ['Large', 80] };
const LOOK = { outline: ['Outline'], solid: ['Solid'], faint: ['Faint'] };
const set = { layout: 'hood', size: 'medium', look: 'outline' };
// Counted separately for each layout, over every drive since the page was opened
const blank = () => ({ t: 0, arrows: 0, keys: 0, crashes: 0, stray: 0, edge: 0, over: 0 });
let counts = Object.fromEntries(Object.keys(LAYOUTS).map(k => [k, blank()]));
const tally = (what, n = 1) => { counts[set.layout][what] += n; };

// Each layout gives the centre of an arrow: a = pixels ahead of the nose, c = pixels to the side (d is -1 or 1), then its length and width
const PLACE = {
  hood: (g, n, d) => { const c = Math.min(n, g.wide / 2 - 12), a = Math.min(n * 1.2, g.cab - 14); return [-g.cab / 2 - 2, d * (c / 2 + 3), a, c]; },
  sides: (g, n, d) => [-g.cab / 2, d * (g.wide / 2 + n / 2 + 20), Math.min(n * 1.2, g.cab), n],
  front: (g, n, d) => [n / 2 + 18, d * (n / 2 + 3), n, n],
  wheels: (g, n, d) => [-g.cab - 8 - n * .6, d * (g.wide / 2 + n / 2 + 16), n * 1.2, n]
};
function placeArrows() {
  const g = Drive.geom(), n = SIZES[set.size][1]; document.body.dataset.look = set.look;
  [-1, 1].forEach((d, i) => {
    let [a, c, long, wide] = PLACE[set.layout](g, n, d); const span = g.land ? g.h : g.w; c = Math.max(-span / 2 + wide / 2 + 4, Math.min(span / 2 - wide / 2 - 4, c));
    const [x, y, w, h] = g.land ? [g.nose + a, g.mid + c, long, wide] : [g.mid + c, g.h - g.nose - a, wide, long], el = $('a' + i);
    Object.assign(el.style, { left: x - w / 2 + 'px', top: y - h / 2 + 'px', width: w + 'px', height: h + 'px' });
    el.style.setProperty('--turn', (g.land ? d < 0 ? 0 : 180 : d * 90) + 'deg');
    el.setAttribute('aria-label', g.land ? d < 0 ? 'Steer up' : 'Steer down' : d < 0 ? 'Steer left' : 'Steer right');
  });
}
function choose(kind, k) {
  set[kind] = k; for (const b of document.querySelectorAll(`[data-kind=${kind}]`)) b.setAttribute('aria-pressed', b.dataset.k === k); if (Drive.G) placeArrows();
}
// Small plans of each layout: three lanes, the truck with its cards, and the two arrows
function plan(k) {
  const box = (x, y, w, h, more) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${more}/>`, line = 'fill="none" stroke="#f6ead0" stroke-width="1.5"', hot = 'fill="#ffd34d"';
  const at = { hood: [[95, 45.5, 0], [95, 58.5, 0]], sides: [[95, 27, 0], [95, 77, 0]], front: [[121, 44, 0], [121, 60, 0]], wheels: [[72, 27, 0], [72, 77, 0]] }[k];
  let s = box(0, 0, 200, 104, 'fill="#2b1d30"') + `<path d="M0 35H200M0 69H200" stroke="#a593a6" stroke-width="1" stroke-dasharray="8 6"/>` + box(20, 38, 62, 28, line) + box(82, 39, 26, 26, line) + box(84, 34, 11, 4, 'fill="#f6ead0"') + box(84, 66, 11, 4, 'fill="#f6ead0"');
  for (let i = 0; i < 8; i++) s += box(23 + (i % 4) * 14.5, 41 + (i / 4 | 0) * 11.5, 12, 10, 'fill="#2f8f8b"');
  at.forEach(([x, y, lean], i) => { s += `<g transform="translate(${x} ${y}) rotate(${i ? 180 - lean : lean})"><path d="M0-5.5 7 5.5H-7Z" ${hot}/></g>`; });
  return `<svg viewBox="0 0 200 104" aria-hidden="true">${s}</svg>`;
}
const group = (kind, all) => Object.entries(all).map(([k, v], i) => `<button data-kind="${kind}" data-k="${k}" aria-pressed="${set[kind] === k}">${v.name || v[0]}${kind === 'layout' ? `<small>${i + 1}</small>` : ''}</button>`).join('');
const plans = () => `<div id="plans">${Object.entries(LAYOUTS).map(([k, v]) => `<button data-kind="layout" data-k="${k}" aria-pressed="${set.layout === k}">${plan(k)}<b>${v.name}</b>${v.how}</button>`).join('')}</div>`;
const table = () => {
  const rows = Object.entries(counts).filter(([, c]) => c.t > 1); if (!rows.length) return '';
  return `<h2>So far, by layout</h2><table id="tally"><tr><th>Layout<th>Time<th>Crashes<th>Arrow clicks<th>Key steers<th>Stray clicks</tr>${rows.map(([k, c]) => `<tr><td>${LAYOUTS[k].name}<td>${mmss(c.t)}<td>${c.crashes}<td>${c.arrows}<td>${c.keys}<td>${c.stray}</tr>`).join('')}</table>
  <p>A stray click hit no zombie, and would have moved the truck under the old controls.${rows.some(([, c]) => c.over) ? ` ${rows.reduce((n, [, c]) => n + c.over, 0)} of the arrow clicks landed on an arrow with a zombie under it.` : ''}</p>`;
};
function pauseMenu() { $('box').querySelector('p').insertAdjacentHTML('afterend', plans() + table()); $('box').classList.add('wide'); alt('Start a new drive', go); }
