// The buttons, keys and clock around every scene, and how a saved game starts again.
$('pause').onclick = pause;
$('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? 'Sound off' : 'Sound on'; $('mute').setAttribute('aria-pressed', muted); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (mode === 'paused') { if (e.key === 'Escape' || e.key.toLowerCase() === 'p') resume(); return; }
  if (mode !== 'play' || live?.key(e)) return;
  if (e.key === 'Escape' || e.key.toLowerCase() === 'p') pause();
});
for (const [id, c] of [['iFuel', icons.can], ['iAmmo', icons.shells], ['iScrap', icons.gear], ['iCrew', icons.survivor], ['iHorde', zombies[0][0][0]]]) $(id).src = c.toDataURL();
let last = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (live && !window.SIM) { const s = live; if (mode === 'play') s.update(dt); s.draw(mode === 'paused' ? 0 : dt); s.hud(); }
  requestAnimationFrame(frame);
}
function boot(d) {
  mode = 'over'; G = d?.G?.v === 1 ? d.G : saved() || newGame();
  if (d?.fight && G.now?.fight) { C = d.C; const s = d.kind === 'yard' ? Yard : Drive; if (d.kind === 'yard') landmark(G.now.at); show(s); s.restore(d.fight, won, lost); mode = 'play'; pause(); }
  else G.now ? play() : home();
  new ResizeObserver(() => live?.layout()).observe($('stage')); requestAnimationFrame(frame);
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => live && (mode === 'play' || mode === 'paused') && !live.G.test ? { G, C, fight: live.G, kind: live === Yard ? 'yard' : 'drive' } : { G });
hot?.ready ? hot.ready(boot) : boot(hot?.data);
