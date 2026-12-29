// Starts drives, listens for the arrows, and runs the clock.
const crew = [['Mara', 'mechanic'], ['Otis', 'gunner'], ['June', null]].map(([n, k], o) => ({ n, o, k }));
// The same middling drive every time ("Open country"), so layouts can be compared
function go() {
  const start = { label: 'Steering test', name: 'Steering test', drive: 0, lvl: 3, look: '', pack: {}, perk: {}, twist: null, skill: countSkills(crew), crew, scrap: 0, ammo: 10, fuel: 85, side: [100, 100, 100, 100] };
  C = { names: [] }; resume(); document.body.classList.remove('idle'); live = Drive; Drive.start(start, r => ended('You made it', r), r => ended(`${r.why} gave out`, r)); seen = 0;
}
C = { names: [] }; // strangers' names already used
let seen = 0; // crashes already counted
function ended(title, r) { setTimeout(() => panel(`<h1>${title}</h1><p>${mmss(r.t)} on the road, ${r.stat.pairs} pairs matched, ${r.stat.crashes} ${r.stat.crashes === 1 ? 'crash' : 'crashes'}.</p>${table()}<h2>Pick a layout for the next drive</h2>${plans()}`, 'Drive again', go, true), window.SIM ? 0 : 900); }
function home() {
  panel(`<h1>Steering test</h1><p>Clicking the road no longer moves the truck. Click zombies to shoot and click cards to match, then steer with the arrows by the hood, <b>W</b> and <b>S</b>, or the arrow keys.</p>${plans()}<p>You can switch layout, size and style while you drive, with the buttons along the bottom.</p>`, 'Drive', go, true);
}
[-1, 1].forEach((d, i) => {
  const el = $('a' + i), act = e => {
    if (mode !== 'play') return; const p = $('stage').getBoundingClientRect();
    if (Drive.bot.steer(d)) { tally('arrows'); if (e.clientX && Drive.under(e.clientX - p.left, e.clientY - p.top)) tally('over'); el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 110); }
  };
  el.addEventListener('pointerdown', e => { e.preventDefault(); if (!e.button) act(e); }); el.addEventListener('click', e => { if (!e.detail) act(e); });
});
$('gLayout').innerHTML = group('layout', LAYOUTS); $('gSize').innerHTML = group('size', SIZES); $('gStyle').innerHTML = group('look', LOOK);
document.addEventListener('click', e => { const b = e.target.closest?.('[data-kind]'); if (b) { choose(b.dataset.kind, b.dataset.k); if (e.detail) b.blur(); } });
$('pause').onclick = pause;
$('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? 'Sound off' : 'Sound on'; $('mute').setAttribute('aria-pressed', muted); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(), pick = Object.keys(LAYOUTS)[+k - 1];
  if (pick && !e.repeat) return choose('layout', pick);
  if (mode === 'paused') { if (k === 'escape' || k === 'p') resume(); return; }
  if (mode !== 'play') return; Drive.key(e); if (k === 'escape' || k === 'p') pause();
});
for (const [id, c] of [['iFuel', icons.can], ['iAmmo', icons.shells], ['iScrap', icons.gear], ['iCrew', icons.survivor], ['iHorde', zombies[0][0][0]]]) $(id).src = c.toDataURL();
let last = 0;
function step(dt) { counts[set.layout].t += dt; Drive.update(dt); const n = Drive.G.stat.crashes; if (n > seen) tally('crashes', n - seen); seen = n; }
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (live) { if (mode === 'play' && !window.SIM) step(dt); Drive.draw(mode === 'paused' ? 0 : dt); Drive.hud(); $('a0').classList.toggle('off', Drive.G.lane === 0); $('a1').classList.toggle('off', Drive.G.lane === 2); }
  requestAnimationFrame(frame);
}
function boot(d) {
  if (d?.counts && LAYOUTS[d.set.layout]) { for (const k in counts) counts[k] = d.counts[k] || counts[k]; for (const k in set) choose(k, d.set[k]); }
  if (d?.drive) { document.body.classList.remove('idle'); live = Drive; seen = d.drive.stat.crashes; Drive.restore(d.drive, r => ended('You made it', r), r => ended(`${r.why} gave out`, r)); mode = 'play'; pause(); } else home();
  new ResizeObserver(() => { if (live) Drive.layout(); }).observe($('stage')); requestAnimationFrame(frame);
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ counts, set, drive: live && (mode === 'play' || mode === 'paused') ? Drive.G : null }));
hot?.ready ? hot.ready(boot) : boot(hot?.data);
