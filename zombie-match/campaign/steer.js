// Steering the truck by touch, and the optional arrows beside the hood. The keys are in drive.js.
const ARROW = 44, SWIPE = 24; // pixels: the size of an arrow, and how far a finger moves before it is a swipe

// One arrow on each side of the hood
function placeArrows() {
  labelArrows(); const g = Drive.geom(), long = Math.min(ARROW * 1.2, g.cab);
  [-1, 1].forEach((d, i) => {
    const c = d * Math.min(g.wide / 2 + ARROW / 2 + 14, (g.land ? g.h : g.w) / 2 - ARROW / 2 - 4), a = -g.cab / 2, [x, y, w, h] = g.land ? [g.nose + a, g.mid + c, long, ARROW] : [g.mid + c, g.h - g.nose - a, ARROW, long], el = $('a' + i);
    Object.assign(el.style, { left: x - w / 2 + 'px', top: y - h / 2 + 'px', width: w + 'px', height: h + 'px' });
    el.style.setProperty('--turn', (g.land ? d < 0 ? 0 : 180 : d * 90) + 'deg');
    el.setAttribute('aria-label', g.land ? d < 0 ? 'Steer up' : 'Steer down' : d < 0 ? 'Steer left' : 'Steer right');
  });
}
// An arrow is shown only when they are switched on and there is a lane on that side
function showArrows() { const on = G.opts.arrows && live === Drive, l = Drive.G.lane; $('a0').hidden = !on || l === 0; $('a1').hidden = !on || l === 2; }
function labelArrows() { const on = !!G.opts.arrows; for (const b of document.querySelectorAll('.switch')) { b.textContent = `Steering arrows: ${on ? 'on' : 'off'}`; b.setAttribute('aria-pressed', on); } }
function arrowSwitch() { alt('', () => {}).classList.add('switch'); labelArrows(); } // on the pause screen
document.addEventListener('click', e => { const b = e.target.closest?.('.switch'); if (!b) return; G.opts.arrows = !G.opts.arrows; save(); labelArrows(); showArrows(); if (e.detail) b.blur(); });
[-1, 1].forEach((d, i) => {
  const el = $('a' + i), act = () => { if (mode === 'play' && Drive.bot.steer(d)) { el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 110); } };
  el.addEventListener('pointerdown', e => { e.preventDefault(); if (!e.button) act(); }); el.addEventListener('click', e => { if (!e.detail) act(); });
});
function steerHint() { if (matchMedia('(pointer:coarse)').matches) say(`Swipe ${Drive.geom().land ? 'up or down' : 'left or right'} to change lanes`); }

// Touch: a swipe across the road changes one lane, wherever it starts, and a tap shoots or turns a card.
// A tap acts when the finger lifts, because only then is it certain that it was not a swipe. The mouse is untouched
const fingers = new Map();
$('stage').addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' || live !== Drive || mode !== 'play' || e.target.closest('.arrow')) return; const card = e.target.closest('.card'); if (!card && e.target !== field) return;
  e.stopPropagation(); e.preventDefault(); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, card, z: card ? null : Drive.aim(e.clientX, e.clientY) });
}, true);
document.addEventListener('pointermove', e => {
  const f = fingers.get(e.pointerId); if (!f || f.used || live !== Drive || mode !== 'play') return; const dx = e.clientX - f.x, dy = e.clientY - f.y, land = Drive.geom().land, across = land ? dy : dx, along = land ? dx : dy;
  if (Math.hypot(dx, dy) < SWIPE) return; if (Math.abs(across) <= Math.abs(along)) return; f.used = 1; Drive.bot.steer(Math.sign(across));
});
document.addEventListener('pointerup', e => {
  const f = fingers.get(e.pointerId); fingers.delete(e.pointerId); if (!f || f.used || live !== Drive || mode !== 'play' || Math.hypot(e.clientX - f.x, e.clientY - f.y) >= SWIPE) return;
  f.card ? f.card.isConnected && f.card.dispatchEvent(new MouseEvent('click', { detail: 0 })) : Drive.strike(f.x, f.y, f.z);
});
document.addEventListener('pointercancel', e => fingers.delete(e.pointerId));
