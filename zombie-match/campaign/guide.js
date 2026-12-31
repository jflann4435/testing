// The first-time guide: seven short steps inside the first siege a player fights. The fight stands still until it is over.
// Yard.G.guide is the number of the step, so a saved fight comes back to the same one. G.taught.guide is 'on' until it is finished or skipped.
// allow = the one thing the player can do in a step, spot = what is lit, done = when it moves on by itself. A step without done has a button.
const GUIDE = [
  { t: 'Match cards for supplies', p: 'The glowing cards match. Turn them over.', allow: 'flip', spot: () => guideSet().map(i => $('ycards').children[i]), done: () => !guideSet().length },
  { t: 'Spend what you match', p: 'Scrap builds and mends. Ammo shoots. Survivors work the things you build.', spot: () => [$('rAmmo'), $('rScrap'), $('rCrew')], next: 'Next' },
  { t: 'Build along the bottom', p: 'You can build at any time, even in the middle of an attack.', spot: () => [$('tools')], next: 'Next', list: [
    ['upgrade', 'Upgrade', 'Makes one fence section tougher'], ['turret', 'Turret', 'Shoots, and draws the dead to it'], ['bow', 'Bow', 'Shoots slowly, never runs out'], ['gun', 'Gun', 'Shoots fast, for 20 shots'], ['shield', 'Shield', 'Takes the hits for its section']] },
  { t: 'Try it: build a bow', p: 'Tap Bow. This one is free.', allow: 'pick', free: 1, spot: () => [$('t-bow')], done: () => Yard.tool === 'bow' },
  { t: 'Choose where it goes', p: 'Tap any part of the fence. A survivor will run over and use it.', allow: 'place', free: 1, tool: 'bow', mid: 1, spot: () => [Yard.geom.fence()], done: () => Yard.G.gear.some(Boolean) },
  { t: 'Shoot the dead', p: 'Tap the zombie. Each shot costs 1 ammo.', allow: 'shoot', mid: 1, enter: g => { g.ammo = Math.max(1, g.ammo); Yard.geom.walker(g.gear.findIndex(Boolean) >> 1 === 2 ? 0 : 4); }, spot: () => Yard.G.z.map(Yard.geom.zombie), done: () => !Yard.G.z.length },
  { t: 'Keep the fence up', p: 'Tap a damaged section to mend it for 5 scrap. If any section breaks, you lose the yard.', mid: 1, spot: () => [Yard.geom.fence()], next: 'I’m ready' }
];
const guideDue = () => !window.SIM && (G.taught?.guide ? G.taught.guide === 'on' : !G.taught?.yard);
const guideStep = () => GUIDE[Yard.G?.guide];
// True when the guide is running and this is not the thing it is asking for
const guideBars = (act, x) => { const s = guideStep(); return !!s && (s.allow !== act || act === 'flip' && !guideSet().includes(x) || act === 'pick' && x !== 'bow'); };
// The matching cards of the first step: moved to the front, so they are side by side
const guideSet = () => Yard.G.cards.map((c, i) => c.guide && !c.gone ? i : -1).filter(i => i >= 0);

const guideEl = document.createElement('div'); guideEl.id = 'guide'; guideEl.hidden = true;
guideEl.innerHTML = '<div id="spot"></div><section id="tip" aria-label="Guide" aria-live="polite"></section>'; document.body.append(guideEl);
let guideShown = null;

function guideStart() {
  const g = Yard.G, n = g.twist === 'triples' ? 3 : 2, k = g.cards.find(c => Yard.bot.ITEMS[c.k][0] === 'scrap')?.k; if (!k) return guideEnd();
  for (let to = 0; to < n; to++) { const i = g.cards.findIndex((c, i) => i >= to && c.k === k); [g.cards[to], g.cards[i]] = [g.cards[i], g.cards[to]]; Object.assign(g.cards[to], { guide: 1, fog: false, sick: false }); }
  $('banner').getAnimations().forEach(a => a.cancel()); g.guide = 0; guideShown = null; Yard.layout();
}
function guideGo(i) { const g = Yard.G; if (i >= GUIDE.length) return guideEnd(); g.guide = i; GUIDE[i].enter?.(g); }
function guideEnd() { G.taught.guide = 1; save(); guideHide(); Yard.guided(); }
function guideHide() { guideEl.hidden = true; guideShown = null; }
// In place of the fight's own clock
function guideTick() { const s = guideStep(); if (s.done?.()) guideGo(Yard.G.guide + 1); else if (s.tool) Yard.tool = s.tool; }
// Every frame: the right words, and the light on the right thing, whatever the screen size
function guideDraw() {
  const s = guideStep(); if (!s || mode !== 'play') { if (!guideEl.hidden) guideHide(); return; }
  const tip = $('tip'), at = Yard.G.guide;
  if (guideShown !== s) {
    guideShown = s; guideEl.hidden = false; tip.className = s.mid ? 'mid' : s.list ? 'list' : '';
    tip.innerHTML = `<h2>${s.t}</h2><p>${s.p}</p>${s.list ? `<ul>${s.list.map(([k, n, t]) => `<li><img alt="" src="${icons[k].toDataURL()}"><span><b>${n}</b> ${t}</span></li>`).join('')}</ul>` : ''}<div class="row"><span>${at + 1} of ${GUIDE.length}</span>${at < GUIDE.length - 1 ? '<button id="gskip">Skip guide</button>' : ''}${s.next ? `<button id="gnext">${s.next}</button>` : ''}</div>`;
    if ($('gskip')) $('gskip').onclick = guideEnd; if (s.next) { $('gnext').onclick = () => guideGo(at + 1); $('gnext').focus({ preventScroll: true }); }
  }
  const rs = s.spot().filter(Boolean).map(e => e.getBoundingClientRect?.() || e); if (!rs.length) return;
  const pad = 5, l = Math.max(3, Math.min(...rs.map(r => r.left)) - pad), t = Math.max(3, Math.min(...rs.map(r => r.top)) - pad), r = Math.min(innerWidth - 3, Math.max(...rs.map(r => r.right)) + pad), b = Math.min(innerHeight - 3, Math.max(...rs.map(r => r.bottom)) + pad);
  Object.assign($('spot').style, { left: l + 'px', top: t + 'px', width: r - l + 'px', height: b - t + 'px' });
  const f = Yard.geom.fence(), gapY = 18; if (s.mid) tip.style.maxWidth = Math.max(236, f.right - f.left - 100) + 'px'; else tip.style.maxWidth = '';
  const w = tip.offsetWidth, h = tip.offsetHeight; let x = (l + r) / 2 - w / 2, y = b + gapY + h < innerHeight - 8 ? b + gapY : t - gapY - h;
  if (s.mid) { x = (f.left + f.right) / 2 - w / 2; y = f.bottom - f.top > h + 70 ? (f.top + f.bottom) / 2 - h / 2 : t > f.bottom - 40 ? 12 : innerHeight; } // a short screen: beside the fence, not over it
  tip.style.left = Math.max(12, Math.min(innerWidth - w - 12, x)) + 'px'; tip.style.top = Math.max(12, Math.min(innerHeight - h - 12, y)) + 'px';
}
