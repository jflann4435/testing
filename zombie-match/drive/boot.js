// Starts drives, listens for the arrows, and runs the clock.
const crew = [['Mara', 'mechanic'], ['Otis', 'gunner'], ['June', null]].map(([n, k], o) => ({ n, o, k }));
// The same middling drive every time ("Open country"), so layouts can be compared
function go() {
  const start = { label: 'Steering test', name: 'Steering test', drive: 0, lvl: 3, look: '', pack: {}, perk: {}, twist: null, skill: countSkills(crew), crew, scrap: 0, ammo: 10, fuel: 85, side: [100, 100, 100, 100] };
  C = { names: [] }; resume(); document.body.classList.remove('idle'); live = Drive; Drive.start(start, r => ended('You made it', r), r => ended(`${r.why} gave out`, r)); seen = 0;
  if (matchMedia('(pointer:coarse)').matches) say(`Swipe ${Drive.geom().land ? 'up or down' : 'left or right'} to change lanes`);
}
C = { names: [] }; // strangers' names already used
let seen = 0; // crashes already counted
function ended(title, r) { setTimeout(() => { panel(`<h1>${title}</h1><p>${mmss(r.t)} on the road, ${r.stat.pairs} pairs matched, ${r.stat.crashes} ${r.stat.crashes === 1 ? 'crash' : 'crashes'}${r.stat.plowed ? `, ${r.stat.plowed} rammed` : ''}.</p>${table()}`, 'Drive again', go, true); addSwitch(); feedbackButton(); }, window.SIM ? 0 : 900); }
function home() {
  panel(`<h1>Steering test</h1><p>Match cards for fuel, ammo and repairs, and shoot zombies by clicking or tapping them. Clicking the road no longer moves the truck.</p><dl class="how"><dt>Keyboard</dt><dd>W and S, or the arrow keys</dd><dt>Touch screen</dt><dd>Swipe towards the lane you want</dd><dt>Cow catcher</dt><dd>Match the pair to ram the next two things in your way</dd></dl>`, 'Drive', go);
  addSwitch(); feedbackButton();
}
[-1, 1].forEach((d, i) => {
  const el = $('a' + i), act = e => {
    if (mode !== 'play') return;
    const zed = e.clientX && Drive.aim(e.clientX, e.clientY); if (Drive.bot.steer(d)) { tally('arrows'); if (zed) tally('over'); el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 110); }
  };
  el.addEventListener('pointerdown', e => { e.preventDefault(); if (!e.button) act(e); }); el.addEventListener('click', e => { if (!e.detail) act(e); });
});
document.addEventListener('click', e => { const b = e.target.closest?.('.switch'); if (b) { setArrows(!set.arrows); if (e.detail) b.blur(); } });
$('pause').onclick = pause;
$('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? 'Sound off' : 'Sound on'; $('mute').setAttribute('aria-pressed', muted); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
  if (mode === 'paused') { if (k === 'escape' || k === 'p') resume(); return; }
  if (mode !== 'play') return; Drive.key(e); if (k === 'escape' || k === 'p') pause();
});
for (const [id, c] of [['iFuel', icons.can], ['iAmmo', icons.shells], ['iScrap', icons.gear], ['iCrew', icons.survivor], ['iHorde', zombies[0][0][0]]]) $(id).src = c.toDataURL();
let last = 0;
function step(dt) { tally('t', dt); Drive.update(dt); const n = Drive.G.stat.crashes; if (n > seen) tally('crashes', n - seen); seen = n; }
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (live) { if (mode === 'play' && !window.SIM) step(dt); Drive.draw(mode === 'paused' ? 0 : dt); Drive.hud(); showArrows(); }
  requestAnimationFrame(frame);
}
function boot(d) {
  if (d?.v === 2) { counts = d.counts; Object.assign(set, d.set); } showArrows();
  if (d?.drive) { document.body.classList.remove('idle'); live = Drive; seen = d.drive.stat.crashes; Drive.restore(d.drive, r => ended('You made it', r), r => ended(`${r.why} gave out`, r)); mode = 'play'; pause(); } else home();
  new ResizeObserver(() => { if (live) Drive.layout(); }).observe($('stage')); requestAnimationFrame(frame);
}
// What goes with Send feedback
window.PLAYTEST = { game: 'Zombie Match', build: 'drive 1', notes: () => {
  const s = Drive.G?.stat, out = ['ZOMBIE MATCH PLAYTEST NOTES', 'Part: the drive.', `Cow catcher card: ${set.plow ? 'on' : 'off'}. Steering arrows now: ${set.arrows ? 'on' : 'off'}.`];
  for (const [k, c] of Object.entries(counts)) if (c.t > 1) out.push(`- Arrows ${k}: ${mmss(c.t)} driven, ${c.crashes} crashes, ${c.swipes} swipes, ${c.keys} key steers, ${c.arrows} arrow presses, ${c.stray} stray clicks`);
  if (live && s) out.push(`- This drive: ${mmss(Drive.G.t || 0)}, ${s.pairs} pairs from ${s.tries} tries, ${s.crashes} crashes`);
  return out.join('\n');
} };
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ v: 2, counts, set, drive: live && (mode === 'play' || mode === 'paused') ? Drive.G : null }));
hot?.ready ? hot.ready(boot) : boot(hot?.data);
