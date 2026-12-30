// The steering test: swipes, the optional arrows, and what gets counted. Loads before drive.js.
let live = null;
const set = { arrows: false, plow: true }; // the arrows start switched off, and the cow catcher card is in the deck
const ARROW = 44, SWIPE = 24;    // pixels: the size of an arrow, and how far a finger moves before it is a swipe
// Counted separately with the arrows off and on, over every drive since the page was opened
const blank = () => ({ t: 0, swipes: 0, arrows: 0, keys: 0, crashes: 0, stray: 0, over: 0 });
let counts = { off: blank(), on: blank() };
const tally = (what, n = 1) => { counts[set.arrows ? 'on' : 'off'][what] += n; };

// One arrow on each side of the hood
function placeArrows() {
  const g = Drive.geom(), long = Math.min(ARROW * 1.2, g.cab);
  [-1, 1].forEach((d, i) => {
    const c = d * Math.min(g.wide / 2 + ARROW / 2 + 14, (g.land ? g.h : g.w) / 2 - ARROW / 2 - 4), a = -g.cab / 2, [x, y, w, h] = g.land ? [g.nose + a, g.mid + c, long, ARROW] : [g.mid + c, g.h - g.nose - a, ARROW, long], el = $('a' + i);
    Object.assign(el.style, { left: x - w / 2 + 'px', top: y - h / 2 + 'px', width: w + 'px', height: h + 'px' });
    el.style.setProperty('--turn', (g.land ? d < 0 ? 0 : 180 : d * 90) + 'deg');
    el.setAttribute('aria-label', g.land ? d < 0 ? 'Steer up' : 'Steer down' : d < 0 ? 'Steer left' : 'Steer right');
  });
}
// An arrow is shown only when it is switched on and there is a lane on that side
function showArrows() { const l = live && Drive.G ? Drive.G.lane : 1, on = set.arrows && live; $('a0').hidden = !on || l === 0; $('a1').hidden = !on || l === 2; }
function setArrows(on) { set.arrows = on; for (const b of document.querySelectorAll('.switch')) { b.textContent = `Steering arrows: ${on ? 'on' : 'off'}`; b.setAttribute('aria-pressed', on); } showArrows(); }

// Touch: a swipe across the road changes one lane, wherever it starts, and a tap shoots or turns a card.
// A tap acts when the finger lifts, because only then is it certain that it was not a swipe. The mouse is untouched
const fingers = new Map();
$('stage').addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' || mode !== 'play' || e.target.closest('.arrow')) return; const card = e.target.closest('.card'); if (!card && e.target !== field) return;
  e.stopPropagation(); e.preventDefault(); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, card, z: card ? null : Drive.aim(e.clientX, e.clientY) });
}, true);
document.addEventListener('pointermove', e => {
  const f = fingers.get(e.pointerId); if (!f || f.used || mode !== 'play') return; const dx = e.clientX - f.x, dy = e.clientY - f.y, land = Drive.geom().land, across = land ? dy : dx, along = land ? dx : dy;
  if (Math.hypot(dx, dy) < SWIPE) return; if (Math.abs(across) <= Math.abs(along)) return; f.used = 1; if (Drive.bot.steer(Math.sign(across))) tally('swipes');
});
document.addEventListener('pointerup', e => {
  const f = fingers.get(e.pointerId); fingers.delete(e.pointerId); if (!f || f.used || mode !== 'play' || Math.hypot(e.clientX - f.x, e.clientY - f.y) >= SWIPE) return;
  f.card ? f.card.isConnected && f.card.dispatchEvent(new MouseEvent('click', { detail: 0 })) : Drive.strike(f.x, f.y, f.z);
});
document.addEventListener('pointercancel', e => fingers.delete(e.pointerId));

const table = () => {
  const rows = Object.entries(counts).filter(([, c]) => c.t > 1), over = counts.on.over; if (!rows.length) return '';
  return `<h2>So far</h2><table id="tally"><tr><th>Arrows<th>Time<th>Crashes<th>Swipes<th>Key steers<th>Arrow presses<th>Stray clicks</tr>${rows.map(([k, c]) => `<tr><td>${k === 'on' ? 'On' : 'Off'}<td>${mmss(c.t)}<td>${c.crashes}<td>${c.swipes}<td>${c.keys}<td>${c.arrows}<td>${c.stray}</tr>`).join('')}</table>
  <p>A stray click or tap hit no zombie, and would have moved the truck under the old controls.${over ? ` ${over} of the arrow presses landed on an arrow with a zombie under it.` : ''}</p>`;
};
const plowText = () => `Cow catcher card: ${set.plow ? 'on' : 'off'}`;
const addSwitch = () => { const p = alt(plowText(), () => { set.plow = !set.plow; p.textContent = plowText(); }); const b = alt('', () => {}); b.classList.add('switch'); setArrows(set.arrows); };
function pauseMenu() { $('box').querySelector('p').insertAdjacentHTML('afterend', table()); $('box').classList.add('wide'); addSwitch(); alt('Start a new drive', go); feedbackButton(); }
function feedbackButton() { alt('Send feedback', () => window.Playtest.open()); }
