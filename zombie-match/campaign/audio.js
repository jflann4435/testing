// Recorded sound effects, background loops and music. Loaded after shared.js, whose beeps stay as the fallback
// until a file has loaded. The fights call sfx.*() as before. The music follows the scene by itself (see `scene`).
const AUDIO = (() => {
  const KEY = 'zm-sound', DIR = 'audio/', PAD = .15; // every loop has this much of itself repeated at both ends, so that it joins cleanly
  const set = { music: .6, fx: .8, off: false }; try { Object.assign(set, JSON.parse(localStorage.getItem(KEY))); } catch { }
  muted = set.off;
  // ---------- Effects: file, volume, how much the pitch wanders, and the least time between two of them ----------
  const FX = {
    flip: [.3, .06], miss: [.34, .03], shuffle: [.5, .03], clear: [.5, 0], no: [.3, .03], ready: [.26, 0], hey: [.26, .04],
    shot: [.55, .05, .05], arrow: [.2, .1, .06], burst: [.2, .1, .06], bang: [.34, .12, .07], thud: [.26, .14, .05], splat: [.4, .15, .05],
    crash: [.55, .06, .1], boom: [.75, .05, .1], spit: [.4, .1, .08], roar: [.75, 0], fix: [.4, .05], get: [.34, .03], join: [.4, .02],
    rev: [.2, .08, .2], horn: [.3, .02, .3], swerve: [.16, .08, .15], bump: [.5, .08, .1], help: [.4, .08, .5], lost: [.55, 0], end: [.7, 0], drum: [.5, 0], click: [.22, .05, .05],
    place: [.5, .05], match: [.42, 0], groan1: [.4, .12], groan2: [.3, .12], groan3: [.34, .12]
  };
  const DUCK = { roar: 1.8, boom: .5, end: 2.5, lost: 1.8, clear: 1.2 }; // the music drops for this long under the big ones
  const LOOPS = { engine: 5.1, wind: 6.7, fire: 7.8, horde: 7.8 };
  const SONGS = { map: 79.9723, fire: 59.0385, siege: 71.9731, horde: 54.9999, drive: 73.3184, boss: 36.354 };
  const LEVEL = { map: .5, fire: .75, siege: .5, horde: .5, drive: .42, boss: .58 }; // so that no track shouts over the others
  const raw = {}, buf = {}, last = {}, log = {}; let bus, voices = 0;

  // ---------- Loading ----------
  const get = n => raw[n] ||= fetch(DIR + n + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { delete raw[n]; return null; });
  async function load(n) { if (buf[n]) return buf[n]; const a = await get(n); if (!a || !ac) return null; try { return buf[n] ||= await ac.decodeAudioData(a.slice(0)); } catch { return null; } }
  // Decoded music is large, so only the last three tracks are kept
  const recent = []; function keep(t) { const i = recent.indexOf(t); if (i >= 0) recent.splice(i, 1); recent.push(t); while (recent.length > 3) { const o = recent.shift(); if (o !== song?.t) delete buf['m_' + o]; } }

  // ---------- The mixer: effects, loops and music into one master ----------
  const node = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const glide = (p, v, s = .2) => { if (p.goal === v) return; p.goal = v; const t = ac.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, s / 3); };
  function wake() { // browsers only allow sound after a press
    if (window.SIM) return;
    try {
      ac ||= new AudioContext();
      if (!bus) {
        const squeeze = ac.createDynamicsCompressor(); squeeze.threshold.value = -12; squeeze.ratio.value = 6; squeeze.connect(ac.destination);
        bus = { all: node(muted ? 0 : 1, squeeze) }; bus.fx = fxBus = node(set.fx, bus.all); bus.loops = node(set.fx, bus.all);
        bus.tone = ac.createBiquadFilter(); bus.tone.type = 'lowpass'; bus.tone.frequency.value = 18000; bus.music = node(set.music, bus.all); bus.tone.connect(bus.music); bus.duck = node(1, bus.tone);
        for (const n in FX) load(n);
      }
      if (ac.state !== 'running' && !document.hidden) ac.resume();
    } catch { }
  }
  for (const e of ['pointerdown', 'keydown', 'touchend']) document.addEventListener(e, wake, true);
  document.addEventListener('visibilitychange', () => { if (ac && bus) document.hidden ? ac.suspend() : ac.resume(); });

  function play(n, { v = 1, rate = 1, after = 0, pan = 0 } = {}) {
    if (muted || window.SIM || !bus || !buf[n]) return false;
    const [vol, wander, gap = .02] = FX[n], t = ac.currentTime + after; if (t - (last[n] ?? -9) < gap || voices > 28) return true; last[n] = t; log[n] = (log[n] || 0) + 1;
    const s = ac.createBufferSource(), g = node(vol * v, bus.fx); s.buffer = buf[n]; s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * wander);
    if (pan) { const p = ac.createStereoPanner(); p.pan.value = pan; g.disconnect(); g.connect(p).connect(bus.fx); }
    s.connect(g); voices++; s.onended = () => voices--; s.start(t);
    if (DUCK[n]) { const d = bus.duck.gain; d.cancelScheduledValues(t); d.setTargetAtTime(.35, t, .04); d.setTargetAtTime(1, t + DUCK[n], .35); }
    return true;
  }
  // A beep only stands in while its recording is missing
  const SCALE = [0, 2, 4, 7, 9, 12, 14], ROAR = { brute: 1, spewer: 1.15, carrier: .88, hollow: .74 };
  const own = {
    match: n => play('match', { rate: 2 ** (SCALE[Math.min(n, 7) - 1] / 12) }), // climbs with the streak
    place: () => play('place') && (setTimeout(() => play('place', { rate: 1.08 }), 150), true),
    splat: () => play('splat') && (Math.random() < .25 && play('groan3', { v: .5, rate: 1.2 }), true),
    roar: () => play('roar', { rate: ROAR[live === Yard && Yard.G?.boss] || 1 }),
    drum: hi => song && set.music > 0 || play('drum', { rate: hi ? 1.15 : 1 }) // it would fight with the beat of the music
  };
  for (const n of Object.keys(sfx)) { const beeps = sfx[n]; sfx[n] = (...a) => { if (!(own[n] ? own[n](...a) : play(n))) beeps(...a); }; }
  document.addEventListener('click', e => { if (e.target.closest?.('button:not(.card):not(.arrow):not(#bs):not(.snd)')) play('click'); });

  // ---------- Loops that run under a scene ----------
  const loops = {};
  function loop(n, v, rate = 1) {
    let l = loops[n]; if (!l && v < .01) return;
    if (!l) { if (!buf[n]) return void load(n); const s = ac.createBufferSource(), g = node(0, bus.loops); s.buffer = buf[n]; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + LOOPS[n]; s.connect(g); s.start(0, PAD); l = loops[n] = { s, g }; }
    glide(l.g.gain, v, .8); glide(l.s.playbackRate, rate, .5); l.v = v;
    if (v < .01 && (l.quiet = (l.quiet || 0) + 1) > 12) { l.s.stop(); delete loops[n]; } else if (v >= .01) l.quiet = 0;
  }

  // ---------- Music ----------
  let song = null, want = ''; const spot = {}; // where each track had got to, so it carries on from there
  async function music(t, fade = 1.4) {
    if (want === t) return; want = t; const b = await load('m_' + t); if (!b) { if (want === t) want = ''; return; } if (want !== t) return;
    const now = ac.currentTime, old = song; if (old) { spot[old.t] = (old.at + now - old.from) % SONGS[old.t]; old.g.gain.cancelScheduledValues(now); old.g.gain.setTargetAtTime(0, now, fade / 3); old.s.stop(now + fade * 2); }
    const s = ac.createBufferSource(), g = node(0, bus.duck), at = t === 'map' || t === 'fire' ? spot[t] || 0 : 0; s.buffer = b; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + SONGS[t]; s.connect(g);
    g.gain.setTargetAtTime(LEVEL[t], now, old ? fade / 3 : .5); s.start(now, PAD + at); song = { t, s, g, from: now, at }; keep(t);
  }
  const ahead = (...ts) => ts.forEach(t => get('m_' + t)); // fetch early what a fight will need

  // ---------- What is going on, four times a second ----------
  let groan = 2;
  function scene() {
    if (!ac || !bus || ac.state !== 'running' || window.SIM) return;
    const still = mode === 'paused', g = live?.G, L = { wind: 0, horde: 0, engine: 0, fire: 0 }; let rate = 1;
    glide(bus.tone.frequency, still ? 700 : 18000, .4); glide(bus.music.gain, set.music * (still ? .5 : 1), .4);
    if (live === Yard && g) {
      const z = g.z.length, name = Yard.bot.PHASES[g.ph]?.name; ahead('horde', 'boss'); L.wind = .25; L.horde = Math.min(.45, z * .045);
      if (name === 'Boss') music('boss', .5); else if (name === 'Horde') music('horde', 1); else if (name === 'Secured') music('map', 2); else music('siege');
      if (!still && mode === 'play' && z && (groan -= .25) <= 0) { // the more there are and the closer they are, the more you hear
        groan = rnd(2, 5) / Math.sqrt(z); const q = g.z[Math.random() * z | 0], side = q.s >> 1;
        play('groan' + (1 + Math.random() * 3 | 0), { v: 1 - .6 * Math.max(0, Math.min(1, q.d)), rate: q.boss || q.k === 'tank' ? .72 : q.k === 'runner' ? 1.25 : 1, pan: side === 1 ? .6 : side === 3 ? -.6 : 0 });
      }
    } else if (live === Drive && g) {
      const T = Drive.bot.TUNE; music('drive', .8); L.engine = g.fuel ? .35 : .16; rate = .75 + .35 * Math.min(1.5, g.speed / T.speed); L.horde = .9 * Math.max(0, 1 - g.lead / (T.leadMax * .7)) ** 1.5;
    } else if (G?.now && (G.now.phase === 'fire' || G.now.phase === 'fired')) { music('fire', 2); L.fire = .7; }
    else { if (live || !$('soundrow')) trial = null; music(trial || 'map', trial ? .6 : 2); if (G?.now) ahead('siege', 'drive', 'fire'); }
    for (const n in L) loop(n, still || mode === 'over' && live ? 0 : L[n], n === 'engine' ? rate : 1);
  }
  setInterval(scene, 250);

  // ---------- Settings ----------
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...set, off: muted })); } catch { } };
  function mute(v = !muted) { wake(); muted = v; if (bus) glide(bus.all.gain, muted ? 0 : 1, .1); store(); const b = $('mute'); b.textContent = muted ? 'Sound off' : 'Sound on'; b.setAttribute('aria-pressed', muted); document.querySelectorAll('.sound button').forEach(x => x.textContent = b.textContent); }
  function level(k, v) { set[k] = v; if (bus) { if (k === 'fx') { glide(bus.fx.gain, v, .1); glide(bus.loops.gain, v, .1); } else glide(bus.music.gain, v * (mode === 'paused' ? .5 : 1), .1); } store(); }
  // The two sliders and the switch, for the pause screen and the home screen
  function controls() {
    const d = document.createElement('div'); d.className = 'sound';
    for (const [k, name] of [['music', 'Music'], ['fx', 'Effects']]) {
      const l = document.createElement('label'), i = document.createElement('input'); i.type = 'range'; i.min = 0; i.max = 100; i.step = 5; i.value = Math.round(set[k] * 100); i.id = 'vol-' + k; l.append(name, i);
      i.oninput = () => { if (muted) mute(false); level(k, i.value / 100); }; i.onchange = () => { if (k === 'fx') play('match'); }; i.addEventListener('keydown', e => e.stopPropagation()); d.append(l);
    }
    const b = document.createElement('button'); b.type = 'button'; b.textContent = muted ? 'Sound off' : 'Sound on'; b.onclick = () => mute(); d.append(b); return d;
  }
  // For testing: a button for every sound, with its file name, so that you can say which one to change
  let trial = null;
  function board() {
    const d = document.createElement('details'), s = document.createElement('summary'), r = document.createElement('div'); d.className = 'sounds'; s.textContent = 'Listen to every sound'; d.append(s, r);
    const add = (name, act) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'snd'; b.textContent = name; b.onclick = () => { wake(); act(); }; r.append(b); };
    for (const t in SONGS) add('Music: ' + t, () => { trial = trial === t ? null : t; scene(); }); for (const n in LOOPS) add('Background: ' + n, () => play2(n)); for (const n in FX) add(n, () => play(n));
    return d;
  }
  function play2(n) { if (!bus) return; if (!buf[n]) { load(n).then(b => b && play2(n)); return; } const s = ac.createBufferSource(); s.buffer = buf[n]; s.connect(node(.6, bus.loops)); s.start(); s.stop(ac.currentTime + 5); }
  // The effects are small (about 0.5 MB together), so they come down at once. Music waits until it is needed
  for (const n in FX) get(n); get('m_map');
  return { controls, board, mute, play, state: () => ({ ctx: ac?.state, song: song?.t, want, loops: Object.fromEntries(Object.entries(loops).map(([k, l]) => [k, l.v])), ready: Object.keys(buf), log: { ...log }, voices, set: { ...set }, muted }) };
})();
