// The living: every survivor as small pixel maps in layers, in the same way as the dead in zombies.js. Loaded before shared.js, which has sprite().

// Returns lay(rows, x, y, rim). The rim is an ink edge where a layer overlaps an earlier one, which keeps parts readable
function layer(p, pal) {
  const px = new Set(), key = (a, b) => a + ',' + b;
  return (rows, x, y, rim) => {
    const on = (a, b) => rows[b] && rows[b][a] && rows[b][a] !== '.', w = Math.max(...rows.map(r => r.length));
    if (rim) for (let b = -1; b <= rows.length; b++) for (let a = -1; a <= w; a++) if (!on(a, b) && (on(a - 1, b) || on(a + 1, b) || (rim > 1 && (on(a, b - 1) || on(a, b + 1)))) && px.has(key(x + a, y + b))) p.r(pal.o, x + a, y + b);
    rows.forEach((r, b) => [...r].forEach((c, a) => { if (c !== '.') { px.add(key(x + a, y + b)); p.r(pal[c], x + a, y + b); } }));
  };
}
const HUMAN = (() => {
  const mix = (a, b, t) => '#' + [1, 3, 5].map(i => { const A = parseInt(a.slice(i, i + 2), 16), B = parseInt(b.slice(i, i + 2), 16); return Math.round(A + (B - A) * t).toString(16).padStart(2, '0'); }).join('');
  const lit = (c, t = .3) => mix(c, '#fff3d0', t), dim = (c, t = .32) => mix(c, '#2b1746', t);
  // s S d skin | h H hair | c C v shirt | l L q trousers | b B boots | k K z hat | u U second garment | o ink, w white, m mouth, r red, y yellow
  const paint = L => ({ o: '#1d1221', w: '#f7f1e1', m: '#a8453f', r: '#d23a3a', y: '#ffd34d', g: '#a9cbe6', e: dim(L.hair, .25),
    s: L.skin, S: lit(L.skin), d: dim(L.skin, .28), h: L.hair, H: lit(L.hair, .28), c: L.shirt, C: lit(L.shirt), v: dim(L.shirt),
    l: L.legs || '#4a4a6a', L: lit(L.legs || '#4a4a6a', .22), q: dim(L.legs || '#4a4a6a', .35), b: L.boots || '#5a3d30', B: dim(L.boots || '#5a3d30', .4),
    k: L.hatc || '#d23a3a', K: lit(L.hatc || '#d23a3a', .35), z: dim(L.hatc || '#d23a3a', .35), u: L.two || '#f7f1e1', U: dim(L.two || '#f7f1e1', .22) });

  // ---------- The small figure, 14 x 20. Hair and hats start at x 2, y 1 ----------
  const HAIR = {
    short: { front: ['..hHHhhh..', '.hHHhhhhh.', '.hHhh.hhh.', '.h......h.'], back: ['..hHHhhh..', '.hHHhhhhh.', '.hHhhhhhh.', '.hHhhhhhh.', '.hhhhhhhh.', '..hhhhhh..'], side: ['..hHHhhh..', '.hHHhhhhh.', '.hHhhhh.h.', '.hHhh.....', '.hhh......', '..h.......'] },
    long: { front: ['..hHHhhh..', '.hHHhhhhh.', 'hhHhhhhhhh', 'hhh....hhh', 'hh......hh', 'hh......hh', 'hh......hh', 'hh......hh', '.h......h.'], back: ['..hHHhhh..', '.hHHhhhhh.', 'hhHhhhhhhh', 'hHHhhhhhhh', 'hHHhhhhhhh', 'hHhhhhhhhh', 'hHhhhhhhhh', 'hhhhhhhhhh', '.hhhhhhhh.', '..hh.hhh..'], side: ['..hHHhhh..', '.hHHhhhhh.', 'hhHhhhh.h.', 'hHHhhh....', 'hHhhh.....', 'hHhhh.....', 'hhhh......', 'hhhh......', '.hh.......'] },
    tail: { front: ['..hHHhhh..', '.hHHhhhhh.', '.hHhhhhhhh', '.h......hh', '........hh', '........hh', '.........h'], back: ['..hHHhhh..', '.hHHhhhhh.', '.hHhhhhhh.', '.hHhhhhhh.', '.hhhhhhhh.', '...hHhh...', '...hHhh...', '...hHhh...', '....hh....'], side: ['..hHHhhh..', '.hHHhhhhh.', 'hhHhhhh.h.', 'hhHhh.....', 'hhhh......', 'hh........', 'hh........', '.h........'] },
    bun: { front: ['...hHHh...', '.hHHhhhhh.', '.hHhhhhhh.', '.hh....hh.', '.h......h.'], back: ['...hHHh...', '..hHHhhh..', '.hHhhhhhh.', '.hHhhhhhh.', '.hhhhhhhh.', '..hhhhhh..'], side: ['.hHHhhh...', 'hhHHhhhhh.', 'hhHhhhh.h.', '.hHhh.....', '.hhh......'] },
    bald: { front: ['..sSSSss..', '..........', '..........', '.h......h.', '.h......h.', '.hh....hh.', '.hhhmmhhh.', '..hhhhhh..'], back: ['..sSSSss..', '..........', '..........', '.hh....hh.', '.hhhhhhhh.', '..hhhhhh..'], side: ['..sSSSss..', '..........', '..........', '.hh.......', '.hh.......', '.hhhh..hh.', '...hhhhhh.', '....hhhh..'] },
    beard: { front: ['..hHHhhh..', '.hHHhhhhh.', '.hHhh.hhh.', '.h......h.', '.h......h.', '.hh....hh.', '.hhhmmhhh.', '..hhhhhh..'], back: ['..hHHhhh..', '.hHHhhhhh.', '.hHhhhhhh.', '.hHhhhhhh.', '.hhhhhhhh.', '..hhhhhh..'], side: ['..hHHhhh..', '.hHHhhhhh.', '.hHhhhh.h.', '.hHhh.....', '.hhh......', '.hhhh..hh.', '...hhhhhh.', '....hhhh..'] }
  };
  const HATS = {
    cap: { all: ['..kKKkkk..', '.kKKkkkkk.'], front: '.zzzzzzzz.', back: '.kkkzzkkk.', side: '.kkkkkzzzz' }, peak: { all: ['.kKKkkkkk.', '.kKKyykkk.'], front: '.oooooooo.', back: '.kkkkkkkk.', side: '.kkkkkoooo' },
    paper: { all: ['..KKKKkk..', '..KKKKkk..'], front: '.zzzzzzzz.', back: '.zzzzzzzz.', side: '.zzzzzzzz.' }, straw: { all: ['...KKkk...', '..rrrrrr..'], front: 'KKKkkkkkkz', back: 'KKKkkkkkkz', side: 'KKKkkkkkkz' },
    hard: { all: ['..KKKkkk..', '.KKKKkkkk.'], front: '.zzzzzzzz.', back: '.zzzzzzzz.', side: '.zzzzzzzzz' }, bowler: { all: ['..kKKkkk..', '..kKKkkk..'], front: 'zkkkkkkkkz', back: 'zkkkkkkkkz', side: 'zkkkkkkkkz' }
  };
  // What makes an outfit: drawn over the 8 x 6 shirt, front then back
  const WEAR = {
    plain: [[], []],
    coat: [['...uu...', '...uu...', '...uU...', '...uU...', '...uU...'], ['........', '....v...', '....v...', '....v...', '....v...']],
    overalls: [['.u....U.', '.u....U.', '.uuuuUU.', '.uuyuUU.', '.uuuuUU.', 'uuuuuUUU'], ['..u..U..', '...uU...', '..u..U..', '.uuuuUU.', '.uuuuUU.', 'uuuuuUUU']],
    vest: [['.y....y.', '.y....y.', '.y....y.', 'yyyyyyyy', '........'], ['.y....y.', '.yy..yy.', '...yy...', 'yyyyyyyy', '........']],
    apron: [['..u..u..', '.uuuuuU.', '.ucucuc.', '.ucucuc.', '.ucucuc.', '.ucucuc.'], ['..u..u..', '...uu...', '........', '.uuuuuU.', '...uu...']],
    strap: [['.uu.....', '..uu....', '...uu...', '....uu..', '....uuuu', '....uUUU'], ['.....uu.', '....uu..', '...uu...', '..uu....', 'uuuu....', 'uUUU....']],
    tie: [['..uuuu..', '...rr...', '...rr...', '...rr...', '........'], ['........', '....v...', '....v...', '....v...']],
    scarf: [['.uuuuUU.', '..uuUU..', '.uU.....', '.uU.....'], ['.uuuuUU.', '..uuUU..']],
    check: [['..v..v..', 'vvvvvvvv', '..v..v..', '..v..v..', 'vvvvvvvv', '..v..v..'], ['..v..v..', 'vvvvvvvv', '..v..v..', '..v..v..', 'vvvvvvvv', '..v..v..']],
    paint: [['........', '..y.....', '.....g..', '...w....', '.r....y.', '........'], ['........', '........', '..w.....', '.....y..', '........']]
  };
  const FACE_FRONT = ['sSSSsssd', 'sSSSsssd', 'sSoSsosd', 'sSoSsosd', 'sSSsdssd', '.sSmmsd.', '..dddd..'], FACE_BACK = ['sSSSsssd', 'sSSSsssd', 'sSSSsssd', 'sSSssssd', 'sSSssssd', '.sssssd.', '..dddd..'], FACE_SIDE = ['sSSSssss.', 'sSSSssss.', 'sSSSsoss.', 'dsSssossd', 'dsSssssd.', '.dsssmmd.', '..dddd...'];
  const LEG = [['.lLqlLq.', '.lLq.lq.', '.lLq.lq.', '.bbB.bB.'], ['.lLqlLq.', '.lLq.lq.', '.lLq.bB.', '.bbB....'], ['.lLqlLq.', '.lLq.lq.', '.bB..lq.', '.....bB.']];
  const LEG_SIDE = [['..lLlq..', '..lLlq..', '..lLlq..', '..bbbB..'], ['.lLllLq.', '.lLq.lLq', '.lq...lq', '.bB...bB'], ['..lLlq..', '..lLlq..', '..lLqB..', '..bbbB..']];
  // step: 0 stands, 1 and 2 walk
  function human(L, view = 'front', step = 0) {
    return sprite(14, 20, p => {
      const lay = layer(p, paint(L)), side = view === 'side', back = view === 'back', up = step === 1 ? 1 : 0, dn = step === 2 ? 1 : 0, wear = WEAR[L.wear || 'plain'][back ? 1 : 0], hat = HATS[L.hat];
      if (side) {
        lay(LEG_SIDE[step], 3, 15); lay(['.cCcv..', 'cCCccv.', 'cCCccv.', 'cCcccv.', '.cCccv.', '.cccvv.'], 3, 9);
        if (L.wear === 'overalls') lay(['..u...', '..uu..', '.uuuU.', '.uuuU.'], 4, 11); if (L.wear === 'vest') lay(['yyyyyy'], 3, 12); if (L.wear === 'scarf') lay(['uuuuU', 'uU...'], 4, 9); if (L.wear === 'apron') lay(['.uu', 'uuU', 'cuc', 'cuc', 'cuc'], 6, 10); if (L.wear === 'coat') lay(['u', 'u', 'U', 'U'], 8, 10);
        lay(['Ccv', 'Ccv', 'Ccv', 'sSd'], 4 + up, 10); // the near arm, shaded and not outlined, or the narrow body turns to specks
      } else {
        lay(LEG[step], 3, 15); lay(['cCCccccv', 'cCCccccv', 'cCCcccvv', 'cCCcccvv', 'cCccccvv', '.cccvvv.'], 3, 9); lay(wear, 3, 9);
        lay(['.C', 'Cc', 'Cc', 'cv', 'Ss', 'sd'], 1, 9 + up); lay(['c.', 'cv', 'cv', 'vv', 'Ss', 'sd'], 11, 9 + dn);
      }
      lay(side ? FACE_SIDE : back ? FACE_BACK : FACE_FRONT, 3, 2, 2); lay(HAIR[L.style || 'short'][view], 2, 1);
      if (L.specs && !back) lay(side ? ['gg'] : ['wgw.wgw'], side ? 8 : 3, 4); if (L.specs && !back) lay(side ? ['o'] : ['o...o'], side ? 8 : 5, 5);
      if (L.tache && !back) lay(side ? ['hhh'] : ['hhhh'], side ? 8 : 5, 6);
      if (L.mask && !back) lay(side ? ['wwww', '.www'] : ['wwwwww', '.wwww.'], side ? 7 : 4, 6);
      if (L.phones) lay(side ? ['yy', 'yy'] : ['y........y', 'y........y'], side ? 5 : 2, 4);
      if (hat) { lay(hat.all, 2, 1); lay([hat[view]], 2, 3); }
    });
  }

  // ---------- The portrait, 20 x 22: head and shoulders ----------
  const BIG = {
    short: ['....hHHHhhhh....', '...hHHHhhhhhh...', '..hHHHhhhhhhhh..', '.hhHHhhhhhhhhhh.', '.hhHhhh.hhhhhhh.', '.hh..h....h..hh.', '.hh..........hh.', '..h..........h..'],
    long: ['....hHHHhhhh....', '...hHHHhhhhhh...', '..hHHHhhhhhhhh..', '.hhHHhhhhhhhhhh.', 'hhhHhhhhhhhhhhhh', 'hHhhh......hhhhh', 'hHhh........hhhh', 'hHh..........hhh', 'hHh..........hhh', 'hHh..........hhh', 'hHh..........hhh', 'hHh..........hhh', 'hhh..........hhh', 'hhh..........hhh', 'hhh..........hhh', '.hhh........hhh.'],
    tail: ['....hHHHhhhh....', '...hHHHhhhhhh...', '..hHHHhhhhhhhh..', '.hhHHhhhhhhhhhh.', '.hhHhhhhhhhh.hhh', '.hhhh........hhh', '.hh..........hhh', '..h..........hhh', '.............Hhh', '.............Hhh', '.............Hhh', '.............Hhh', '..............hh'],
    bun: ['.....hHHhh......', '....hHHhhhhh....', '...hHhhhhhhhh...', '..hHHHhhhhhhhh..', '.hhHHhhhhhhhhhh.', '.hhhhh....hhhhh.', '.hhh........hhh.', '.hh..........hh.', '..h..........h..'],
    bald: ['....sSSSssss....', '...sSSSssssss...', '..sSSSssssssss..', '..sSSssssssssd..', '................', '.hh..........hh.', '.hh..........hh.', '.hh..........hh.', '..hh........hh..', '..hhh......hhh..', '..hHhhhhhhhhhh..', '..hHhhmmmmhhhh..', '...hHhhhhhhhh...', '....hhhhhhhh....', '......hhhh......'],
    beard: ['....hHHHhhhh....', '...hHHHhhhhhh...', '..hHHHhhhhhhhh..', '.hhHHhhhhhhhhhh.', '.hhHhhh.hhhhhhh.', '.hh..h....h..hh.', '.hh..........hh.', '.hh..........hh.', '..hh........hh..', '..hhh......hhh..', '..hHhhhhhhhhhh..', '..hHhhmmmmhhhh..', '...hHhhhhhhhh...', '....hhhhhhhh....']
  };
  const BIGHAT = {
    cap: ['....kKKKkkkk....', '...kKKKkkkkkk...', '..kKKKkkkkkkkk..', '..kKKkkkkkkkkk..', '.zzzzzzzzzzzzzz.'], peak: ['..kkKKkkkkkkkk..', '.kkKKKkkkkkkkkk.', '.kkKKkkyykkkkkk.', '..kkkkkyykkkkk..', '..oooooooooooo..'],
    paper: ['...KKKKKKKkkk...', '...KKKKKKKkkk...', '...KKKKrKKkkk...', '...KKKKKKKkkk...', '..zzzzzzzzzzzz..'], straw: ['....KKKKkkkk....', '....KKKkkkkk....', '...KKKkkkkkkk...', '...rrrrrrrrrr...', 'KKKKKkkkkkkkkkkz', '.zzzzzzzzzzzzzz.'],
    hard: ['.....KKKkkk.....', '...KKKKKkkkkk...', '..KKKKKkkkkkkk..', '..KKKKkkkkkkkk..', '.zzzzzzzzzzzzzz.'], bowler: ['....kKKKkkkk....', '...kKKKkkkkkk...', '...kKKKkkkkkk...', '...zzzzzzzzzz...', 'kKKkkkkkkkkkkkkk']
  };
  const BIGWEAR = { plain: ['......dddd......'], coat: ['.....udddUu.....', '......uuUU......', '.......uU.......', '.......uU.......'], overalls: ['...uu.dddd.UU...', '...uu......UU...', '...uuuuuuuUUU...', '...uuuyuuyUUU...'], vest: ['..yy..dddd..yy..', '..yy........yy..', '..yy........yy..', 'yyyyyyyyyyyyyyyy'], apron: ['....u.dddd.u....', '....uuuuuuuU....', '....ucucucuU....', '....ucucucuU....'], strap: ['..uuu.dddd......', '...uuu..........', '.....uuu........', '.......uuu......'], tie: ['....uuuddUuu....', '.....uurrUu.....', '.......rr.......', '.......rr.......'], scarf: ['...uuuuuuUUUU...', '...uuuuuuUUUU...', '....uuU.........', '....uuU.........'], check: ['..v...dddd...v..', 'vvvvvvvvvvvvvvvv', '..v...v..v...v..', '..v...v..v...v..'], paint: ['......dddd......', '..y.........g...', '.....w...r......', '............y...'] };
  const portrait = L => sprite(20, 22, p => {
    const lay = layer(p, paint(L));
    lay(['...cCCccccccccvv..', '.cCCCccccccccccvv.', 'cCCCccccccccccccvv', 'cCCcccccccccccccvv'], 1, 17); lay(['dssd', 'dddd'], 8, 15); lay(BIGWEAR[L.wear || 'plain'], 2, 17);
    lay(['.sSSSSsssss.', 'sSSSSssssssd', 'sSSSSssssssd', 'sSeeeSseeesd', 'sSwoSSswossd', 'sSwoSSswossd', 'sSSSSdsssssd', 'dSSSSddssssd', '.sSSssssssd.', '.dSSmmmmssd.', '..dssssssd..', '...dddddd...'], 4, 4, 2);
    lay(BIG[L.style || 'short'], 2, 1);
    if (L.specs) lay(['ggggg.ggggg', 'gw.gg.gw.gg', 'ggggg.ggggg'], 5, 8); if (L.specs) lay(['o', 'o'], 7, 8), lay(['o', 'o'], 13, 8);
    if (L.tache) lay(['.hHhhhh.', 'hh....hh'], 6, 12);
    if (L.mask) lay(['wwwwwwwwww', 'wwwUwwUwww', '.wwwwwwww.', '..wwwwww..'], 5, 11);
    if (L.phones) lay(['yy', 'yy', 'yy', 'yy'], 2, 8), lay(['yy', 'yy', 'yy', 'yy'], 16, 8);
    if (L.hat) lay(BIGHAT[L.hat], 2, 1);
  });
  // The strangers you match, and the named people. PEOPLE in story.js gives hair, skin, shirt and hat; this adds the rest
  const STRANGERS = [
    { hair: '#5a3a28', skin: '#f0bd90', shirt: '#3f78b5', style: 'short', wear: 'strap', two: '#c9a066' },
    { hair: '#2b2028', skin: '#a86c48', shirt: '#d98a3f', style: 'beard', wear: 'check', legs: '#3f5a52' },
    { hair: '#8d5a30', skin: '#e0aa80', shirt: '#e0b23c', style: 'tail', wear: 'plain', legs: '#5a4a3a' },
    { hair: '#1d1a2a', skin: '#c98d62', shirt: '#c45a86', style: 'long', wear: 'scarf', two: '#a9cbe6' }
  ];
  const KIT = {
    you: { style: 'short', wear: 'scarf', two: '#a8343a', phones: 1 }, mara: { style: 'bun', wear: 'coat', two: '#2f8f8b', legs: '#5a5468' }, otis: { style: 'bald', wear: 'overalls', two: '#4a5a7a', specs: 1, shirt: '#d9a45a', legs: '#4a5a7a' },
    june: { style: 'tail', wear: 'strap', two: '#8d5a30' }, dell: { style: 'short', wear: 'vest', legs: '#27385a' }, priya: { style: 'long', wear: 'coat', two: '#f7e6c8' }, hank: { style: 'short', wear: 'apron', two: '#f7f1e1', tache: 1, legs: '#6a7a94' },
    rosa: { style: 'long', wear: 'overalls', two: '#7a5a3a', legs: '#7a5a3a' }, ines: { style: 'long', wear: 'coat', two: '#a9cbe6', mask: 1 }, noor: { style: 'long', wear: 'vest', shirt: '#d9783c' }, abe: { style: 'short', wear: 'tie', tache: 1, legs: '#3a3048' },
    gus: { style: 'beard', wear: 'paint', legs: '#6a6470' }, viv: { style: 'long', wear: 'scarf', two: '#e0b23c', legs: '#33293f' }
  };
  const HATC = { cap: '#d23a3a', peak: '#27507f', paper: '#f7f1e1', straw: '#e8c050', hard: '#ffd34d', bowler: '#5b4a50' };
  const named = (id, [hair, skin, shirt, h]) => ({ hair, skin, shirt, hat: HATC[h] ? h : '', hatc: HATC[h], ...KIT[id] });
  // One person for the yard and the road: [stand, step, step] facing us, with .back and .side as well
  const figure = L => { const set = v => [0, 1, 2].map(s => human(L, v, s)), f = set('front'); f.back = set('back'); f.side = set('side'); return f; };
  return { figure, portrait, named, human, STRANGERS };
})();
