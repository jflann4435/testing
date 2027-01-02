// The zombie cast: every zombie as small hand-placed pixel maps, stacked in layers. Needs layer() from people.js and sprite() from shared.js.
// CAST[kind] is a list of looks; each look is [front, back, side], and each view has two walk frames, plus .wind, .strike and .hurt.
const CAST = (() => {
// ---------- Detailed 23 px basic zombie: small hand-placed pixel maps, layered ----------
// s S d D skin mid, light, dark, deep | e E eye, r pupil, o ink | t tooth, m tongue, w wound | h H hair
// c C v shirt mid, light, dark | u U undershirt | l L q trousers | b B shoe
const PAL = {
  Baldy: { s: '#8fc06a', S: '#b9db86', d: '#5f9150', D: '#3d6644', c: '#cdbd92', C: '#ece0bc', v: '#94835f', u: '#8fc06a', U: '#5f9150', l: '#46669a', L: '#6c90c0', q: '#2f4470', b: '#8fc06a', B: '#5f9150', h: '#3a2c3a', H: '#5c4650' },
  Jacket: { s: '#a3b866', S: '#cdd98a', d: '#728a4a', D: '#4c6340', c: '#96602f', C: '#c08a4a', v: '#653c2a', u: '#e3d6b4', U: '#b3a283', l: '#4a5c80', L: '#7186a8', q: '#323e5c', b: '#5a3a30', B: '#3c2830', h: '#3a2c3a', H: '#5f4a4c' },
  Ribs: { s: '#74b59a', S: '#a4d8b8', d: '#4b8478', D: '#335c60', c: '#8e4fa0', C: '#b878c4', v: '#5f3478', u: '#74b59a', U: '#4b8478', l: '#7a5038', L: '#a07050', q: '#523430', b: '#74b59a', B: '#4b8478', h: '#33293f', H: '#54466a' }
};
const INK = { o: '#1d1221', k: '#33202f', e: '#f2c84b', E: '#fff3a8', r: '#b3202a', t: '#f6ead0', m: '#c8434c', w: '#a01f30' };
const HEADS = {
  Baldy: { // bald, dented skull, one drooping eye
    front: ['..sSSSSs..', '.sSSSSdSs.', 'sSSSSdSSsd', 'sDDDssDDDd', 'DoEEoDoeod', 'doErodooDd', '.dssDDssd.', '.dotottod.', '..ommmod..', '...dssd...'],
    back: ['..sSSSss..', '.sSSSSsss.', 'sSSdSSssdd', 'sSSSddssdd', 'DsSSsdssdD', 'dssssssddd', '.sssssddd.', '.ddsssddD.', '..DddddD..'],
    side: ['..sSSSSs..', '.sSSdSSSs.', 'ssSSSdSSSs', 'dsssDDDsDD', 'dDsDoEEsoE', 'dddsoErsoe', '.ddsssssD.', '.ddsottot.', '..dsommmo.', '...dssss..']
  },
  Jacket: { // tufts of hair, heavy brow, long jaw
    front: ['h.hHHhh.h.', '.hHHhhhhh.', 'hhSShSSshh', 'sDDDSSDDDd', 'soEEsdEEod', 'dDErssrEDd', '.dSsDDssd.', '.dsotoosd.', '.dommmmod.', '..dtssod..', '...dss....'],
    back: ['h.hHHhh.h.', '.hHHHhhhh.', 'hhHHhhhhhh', 'hHHhhhhhhh', 'hhhhhhhhho', 'DhhshhhsoD', '.shsshssd.', '.ddsssddD.', '..DddddD..'],
    side: ['h.hHHhh...', '.hHHHhhhh.', 'hhHHhhSSSs', 'hhhhsDDDsD', 'hDshoeEsoE', 'hddhsoossD', '.ddssSSsD.', '..dssotot.', '..dsommmo.', '..Ddsstts.', '....dss...']
  },
  Ribs: { // half a head of hair, bulging eye, torn cheek
    front: ['..hhSSSs..', '.hHhSSSSs.', 'hHhSSSSSsd', 'shDDssDDDd', 'dSoooDEEoD', 'dDoeosErod', '.dssDsoDd.', '.dottotwd.', '..ommmow..', '...dssd...'],
    back: ['..hhhSss..', '.hHHhSsss.', 'hHHhhSsssd', 'hHhhhhsssd', 'hhhhhhhsdD', 'Dhhshhssdd', '.ssshssdd.', '.ddsssddD.', '..DddddD..'],
    side: ['..hhhSSs..', '.hHHhSSSs.', 'hHHhhSSSSs', 'hhhhsDDDsD', 'hDhsEEosoo', 'hddsErosoe', '.ddsoossD.', '.ddwotott.', '..dwommmo.', '...dssss..']
  }
};
const TORSO = {
  Baldy: { front: ['..cCCCCc..', '.cCCCCCcv.', 'cCCCcCCcvv', 'vCCcCCcccv', '.cCCCcccv.', '.vcCcccvv.', '.vvcccsvv.', '.vsvvcvvs.'], back: ['..cCCCCc..', '.cCCCCccv.', 'cCCCCcccvv', 'vCCovccccv', '.cCosvccv.', '.ccCovcvv.', '.vcccccvv.', '.vsvcvvvs.'], side: ['.cCCCc...', 'cCCCCCc..', 'cCCCcCcv.', 'cCCcCccv.', 'vcCCcccv.', 'vvccccvv.', '.vvcccvv.', '.vsvvcvs.'] },
  Jacket: { front: ['..cCuuCc..', '.cCCuuCcv.', 'cCCuUuUCvv', 'vCcuuuUcvv', '.CcuuuUcv.', '.cvuuuUvv.', '.cvUuUUvv.', '.vvqqqqvv.'], back: ['..cCCCCc..', '.cCCCCccv.', 'cCCCvcccvv', 'vCCCvcccvv', '.cCCvccvv.', '.cCcvccvv.', '.ccCvccvv.', '.vvvvvvvv.'], side: ['.cCCCc...', 'cCCCCCu..', 'cCCCCcuU.', 'cCCcCcuU.', 'vcCCccuU.', 'vcCccvuU.', 'vvcccvUU.', '.vvvvvqq.'] },
  Ribs: { front: ['..cCCCCc..', '.cCCCCCcv.', 'cCCCcCCcvv', 'vCcCCCcccv', '.cCCotttv.', '.vcCowwwv.', '.vcccottv.', '.vvcvvvvv.'], back: ['..cCCCCc..', '.cCCCCccv.', 'cCCCCcccvv', 'vCCCccccvv', '.cCCccccv.', '.ccCcccvv.', '.vcccccvv.', '.vvvcvvvv.'], side: ['.cCCCc...', 'cCCCCCc..', 'cCCCcCcv.', 'cCCcCccv.', 'vcCccccv.', 'vvccccvv.', '.vvcccvv.', '.vvvvvvv.'] }
};
// Legs, two steps each
const LEGS = {
  front: [['.lLLqlLlq.', '.lLlo.lLlq', '.lsSo.olsq', '.llq...ob.', '.bbB...Bb.', 'bbBB......'], ['.lLLqlLlq.', 'lLlq.olLq.', 'lLlo.olsq.', '.bo...lLq.', '.Bb...bbB.', '......bbBB']],
  side: [['.lLLqllq..', 'lLlqqlLlq.', 'lsSo.olLlq', 'lLq...olsq', 'llq....llq', 'bbbB...bbb'], ['.lLLqlq...', '.lLlqlq...', '..lsSqq...', '..lLlqb...', '..llqBb...', '..bbbB....']]
};
const ARMS = {
  // left and right are the same shape mirrored; only the shading differs, so the light stays top left
  left: ['...Cc', '..Ccv', '.Ssd.', '.Ssd.', '.sd..', 'Ssd..', 's.d..'],
  right: ['Cc.', 'ccv', '.Ssd', '.sSd', '..sd', '..Ssd', '..s.d'],
  reach: ['cCcv......', 'vccSSSss..', '..vssssSSs', '......dd.s'],
  far: ['ddddds.', '..DDdds', '.....D.']
};
const VIEW = ['front', 'back', 'side'];
function walkerLayers(who, view, f) {
  const H = HEADS[who][view], T = TORSO[who][view], whole = who === 'Ribs' ? r => r.map(q => q.replace(/s/g, 'l').replace(/S/g, 'L')) : r => r; // untorn trousers
  return view === 'side' ? [[ARMS.far, 13, 11 - f], [whole(LEGS.side[f]), 4, 16], [T, 4, 9], [H, 8, 1 + f, 1], [ARMS.reach, 8, 12 + f, 2]]
    : [[whole(LEGS.front[f]), 6, 16], [T, 6, 9], [ARMS.left, 2, 10 + f, 1], [ARMS.right, 15, 11 - f, 1], [H, 6 + (view === 'front' ? f : 0), 1, 2]];
}
// ---------- Runner, bloater and tank at their current game heights ----------
// g G Y glow dark to light | A M N metal light to dark
const PAL2 = {
  runner: { s: '#d8c66a', S: '#f0e294', d: '#a88f40', D: '#75632f', c: '#d23a3a', C: '#f0685a', v: '#96263a', l: '#3b5078', L: '#5c76a4', q: '#28365a', b: '#d8c66a', B: '#a88f40', h: '#4a2a26', H: '#744434' },
  bloater: { s: '#d99a7a', S: '#f2c09a', d: '#ae6c56', D: '#7a4444', c: '#e07a2c', C: '#f6a04e', v: '#a64e22', l: '#6b4632', L: '#8f6244', q: '#4a2e28', b: '#d99a7a', B: '#ae6c56', g: '#e8a020', G: '#ffd34d', Y: '#fff6b8' },
  tank: { s: '#9a7bc0', S: '#c0a4dc', d: '#705498', D: '#4b3870', c: '#5a4880', C: '#7864a0', v: '#3e305c', l: '#453a58', L: '#62547a', q: '#2e2640', b: '#5a4040', B: '#3a2a30', A: '#c4d0d4', M: '#8b98a0', N: '#59636b' }
};
const flip = rows => { const w = Math.max(...rows.map(r => r.length)); return rows.map(r => [...r.padEnd(w, '.')].reverse().join('')); };
// Each pose is a list of layers: [pixel map, x, y, rim]
const POSE = {
  runner: { w: 24, h: 22, front: f => {
    const down = ['..cC', '.csv', '.Ss.', 'Ssd.', 'sd..'], up = ['.Ss.', '.sd.', '.sSc', '..dv'];
    return [[f ? ['lLq.lLl.', 'lLq.lLl.', 'lLq.lsd.', 'llq..bB.', '.sd.....', 'bbB.....'] : ['.lLl.lLq', '.lLl.lLq', '.lsd.lLq', '.bB..llq', '.....sd.', '.....bbB'], 8, 15],
      [['.cCCccv.', '.CCCccv.', '.CCcccv.', '..Cccv..', '..cccv..', '..vcvv..'], 8, 9],
      [f ? up : down, 5, 10, 1], [flip(f ? down : up), 15, 10, 1],
      [['.h.hHh.h', 'hhHHhhhh', 'CCCCCccv', 'DEEDsEED', 'orEssEro', '.sSoosd.', '.dotood.', '.dommod.', '..dssd..'], 8, 1, 2]];
  }, back: f => {
    const down = ['..cC', '.csv', '.Ss.', 'Ssd.', 'sd..'], up = ['..cC', '.sSv', '.sd.'];
    return [[f ? ['lLq.lLl.', 'lLq.lLl.', 'lLq.lsd.', 'llq..bB.', '.sd.....', 'bbB.....'] : ['.lLl.lLq', '.lLl.lLq', '.lsd.lLq', '.bB..llq', '.....sd.', '.....bbB'], 8, 15],
      [['.cCCccv.', '.CCCccv.', '.CCcccv.', '..Cccv..', '..cccv..', '..vcvv..'], 8, 9],
      [f ? up : down, 5, 10, 1], [flip(f ? down : up), 15, 10, 1],
      [['.h.hHh.h', 'hhHHhhhh', 'CCCCCccv', 'hhHhhhhh', 'hhhhhhhD', '.hhshhs.', '.sssssd.', '..ddsD..'], 8, 1, 2]];
  }, side: f => [
    [f ? ['.dd..', 'dd...', 'Dd...'] : ['....d', 'ddddd', '.DDD.'], f ? 9 : 16, 11],
    [f ? ['......lLLlq.......', '......lLllLl......', '.....lLq.lLl......', '...bslq..lsd......', '...bB....sd.......', '.........bbB......'] : ['......lLLllq......', '...llLLqlLLl......', '.bslLq...qlLl.....', 'bbs........lsd....', 'bB.........sd.....', '...........bbbB...'], 3, 15],
    [['.....cCCc', '..cCCCCcv', '.cCCCCccv', '.cCCCccv.', 'cCCcccv..', 'cCcccv...', '.vcvv....'], 7, 9],
    [['....hHhh..', 'h.hHHhhhh.', '.cCCCCCccv', 'Cc.hsEEsEo', '...dsErsro', '...dssSsd.', '...dsotot.', '...dsommo.', '....dsss..'], 12, 1, 1],
    [f ? ['Cc...', 'cvs.S', '.sSSs', '..dd.'] : ['...cC', '..ccv', '.Ss..', '.sSs.', '...ds'], f ? 13 : 9, 11, 1]]
  },
  bloater: { w: 26, h: 25, front: f => { const leg = ['...lLLqqqlLLq...', '...lLlq..llLq...', '...bbbB..bbBB...', '..bbbBB.........'], arm = ['..cC', '.cCv', '.sSd', 'sSd.', 'sSd.', 'ssd.', 's.d.'], armR = ['Cc..', 'ccv.', 'sSd.', '.sSd', '.sSd', '.ssd', '.s.d']; return [[f ? flip(leg) : leg, 5, 20],
    [arm, 1, 10 + f], [armR, 21, 11 - f],
    [['....cCCCCccv....', '..cCCCCCCcccvv..', '.cCCCCCCcccccvv.', 'cCCCCCsssccccccv', 'cCCCsSSSsssdcccv', 'cCCsSgGGgsssdccv', 'cCcsgGYYGgssdccv', 'cccsgGYGGgsSdcvv', 'ccsssgGGgssssdvv', '.cssssggsssssdv.', '.vdssssssssddvv.', '..vddsssssdddv..', '...qqqqqqqqqq...'], 5, 8, 1],
    [['..sSSs..', '.sSSSss.', 'sDDssDDd', 'doEddEod', 'dDrssrDd', 'dssDDssd', 'dsotoosd', '.dommod.', '..dddd..'], 9, 1, 2]]; },
  back: f => { const leg = ['...lLLqqqlLLq...', '...lLlq..llLq...', '...bbbB..bbBB...', '..bbbBB.........'], arm = ['..cC', '.cCv', '.sSd', 'sSd.', 'sSd.', 'ssd.', 's.d.'], armR = ['Cc..', 'ccv.', 'sSd.', '.sSd', '.sSd', '.ssd', '.s.d']; return [[f ? flip(leg) : leg, 5, 20],
    [arm, 1, 10 + f], [armR, 21, 11 - f],
    [['....cCCCCccv....', '..cCCCCCCcccvv..', '.cCCCCCCcccccvv.', 'cCCCCCCccccccccv', 'cCCCCCcvccccccvv', 'cCCCCccvcccccccv', 'cCCCcccvccccccvv', 'ccCccccvcccccvvv', 'cccccccccccccvvv', '.vccvcccccvccvv.', '.dsSSsssssssddD.', '..dsssssssdddD..', '...qqqqqqqqqq...'], 5, 8, 1],
    [['..sSSs..', '.sSSSss.', 'sSSSsssd', 'sSSssssd', 'sssssssd', 'dssssssd', 'dDDDDDDD', '.dssssd.'], 9, 1, 2]]; },
  side: f => [
    [['dds', 'Ddd'], 21, 11 + f],
    [f ? ['...lLLlq....', '...lLLlq....', '...lLlqB....', '...bbbBB....'] : ['..lLlq.lLLq.', '.lLlq...lLlq', '.lLq.....lLq', '.bbbB....bbB'], 5, 20],
    [['...cCCCcv.......', '..cCCCCCccv.....', '.cCCCCCcccccv...', '.cCCCCcccssSSs..', 'cCCCCccssSSGGgs.', 'cCCCcccsSSGYYGgs', 'cCCcccssSgGYYGgs', 'cCcccvsssgGGGggd', 'ccccvvssssgggssd', '.cccvvdsssssssd.', '.vccvvddssssdd..', '..vvvvvdddddd...', '...qqqqqqqq.....'], 4, 8],
    [['..sSSSs..', '.sSSSSSs.', 'ssSsDDDDs', 'dssdoEsoE', 'ddssDrsor', 'dddssssSd', '.ddsotot.', '.dddommo.', '..dddss..'], 9, 1, 1],
    [['cCc..', 'vcSS.', '.sSSd', '.sssd', '..d.d'], 6, 11 + f, 1]]
  },
  tank: { w: 30, h: 28, ...(() => {
    const leg = ['lLLLlqqqlLLllq', 'lLLLlq.qlLLllq', 'lLLllq..lLLllq', 'lLLllq..lLllqq', '.lLllq..lLllq.', '.lLllq..bbBBB.', 'bbbBBB..bbBBB.', 'bbbBBB........'];
    const armL = ['..sSSs', '.sSSsd', 'sSSSsd', 'sSSssd', 'ssddd.', 'sSSsd.', 'sSSSsd', 'AAMMNN', 'sSSssd', 'sSSssd', 'sSsSsd', 'dDdDdD'], armR = ['sSSs..', 'sSSsd.', 'sSSSsd', 'sSSssd', '.sdddD', '.sSssd', 'sSSssd', 'AAMMNN', 'sSSssd', 'sSsssd', 'sSsSsd', 'dDdDdD'];
    const padL = ['..AAMMM.', '.AAAMMMN', 'AAAMMtMN', 'NNNNNNNN'], padR = ['.AAMMM..', 'AAMMMMN.', 'AAtMMMNN', 'NNNNNNNN'];
    const body = (view, f, torso, head) => [[f ? flip(leg) : leg, 8, 19], [torso, 7, 8], [armL, 2, 9 + f, 1], [armR, 22, 10 - f, 1], [padL, 1, 6 + f, 2], [padR, 21, 7 - f, 2], [head, 11, 2 + f, 2]];
    return { front: f => body('front', f, ['..MAAAMMMMNNNN..', '.MAAAMMMMMMNNNN.', 'MAAMMMMMMMMNNNNN', 'MAAMMMMNMMMMMNNN', 'MAMMMMMNMMMMMNNN', '.MtMMMMNMMMMtNN.', '.NNNNNNNNNNNNNN.', '.cCCCCcccccccvv.', '..cCCcccccccvv..', '..cCcccccccvvv..', '..oooooAMoooooo.'], ['.sSSSss.', 'sSSSSssd', 'DDDDDDDD', 'doEddEod', 'ddrDDrdd', 'dsSssssd', 'dtootooD', 'dsttsttD', '.ddddDD.']),
      back: f => body('back', f, ['..sSSSssssdddd..', '.sSSSsssssddddd.', 'NNNNNNNNNNNNNNNN', 'sSSSssdDssssdddd', 'sSSsssdDsssssddd', '.sSsssdDsssdddd.', '.NNNNNNNNNNNNNN.', '.cCCCCcccccccvv.', '..cCCcccccccvv..', '..cCcccccccvvv..', '..ooooooooooooo.'], ['.sSSSss.', 'sSSSSssd', 'sSSssssd', 'ssssssdd', 'dssssddd', 'dDDDDDDD', 'dssssddD', '.dddddD.']),
      side: f => [
        [['dddDD..', 'DddddDd', '..DDddd', '...DDDD'], 20, 14 - f],
        [f ? ['...lLLLllq..', '...lLLLllq..', '...lLLLlqq..', '...lLLllqq..', '...lLLlqbB..', '...lLllqBB..', '...bbbBB....', '...bbbBBB...'] : ['..lLLLlqlLLlq...', '.lLLLlq.lLLLlq..', '.lLLlq...lLLLlq.', 'lLLlq.....lLLlq.', 'lLLlq......lLlq.', 'lLlq.......lLlq.', 'bbbBB......bbbBB', 'bbbBBB.....bbbBB'], 3, 19],
        [['....sSSSssss....', '..sSSSSsssssdd..', '.sSSSSssMAMMMNN.', 'sSSSSsssMAMMMNN.', 'sSSSssssMMMMMNN.', 'sSSsssssMMMMNNN.', 'sSssssddNNNNNNN.', '.cCcccccccvvvv..', '.cCcccccccvvv...', '..cCcccccvvvv...', '..oooooooAMoo...', '..qqqqqqqqqqq...'], 3, 8],
        [['.sSSSss..', 'sSSSSSss.', 'ssSDDDDD.', 'dssoErdEo', 'ddssdsssd', 'ddsotoot.', '.dsttstt.', '..dddDD..'], 16, 4 + f, 1],
        [['sSSSs......', 'sSSSSss....', '.ssSSSsAN..', '..ddsssANsSs', '....dddANsSSs', '.......dsssSs', '........dDdDd'], 11, 13 + f, 1],
        [['..AAMMM.', '.AAAMMMN', 'AAAMMtMN', 'NNNNNNNN'], 8, 9 + f, 2]] };
  })() }
};
// ---------- Spitter, snatcher and the four bosses ----------
Object.assign(PAL2, {
  spitter: { s: '#4fb0a0', S: '#86d4bc', d: '#33807c', D: '#235a60', c: '#3f6c78', C: '#5f909a', v: '#2a4a58', l: '#38505e', L: '#547080', q: '#243642', b: '#4fb0a0', B: '#33807c', g: '#8cbc2c', G: '#c8f04a', Y: '#f2ffb0' },
  snatcher: { s: '#7fe0e6', S: '#c4f8f4', d: '#4aa8b8', D: '#2f7488', c: '#e4d8bc', C: '#fbf3dc', v: '#b09f84', l: '#b8a88c', L: '#d8cab0', q: '#85765f', b: '#7fe0e6', B: '#4aa8b8', h: '#f6ead0', H: '#ffffff' },
  brute: { s: '#b84a48', S: '#de7c66', d: '#8a3040', D: '#5c2034', c: '#5a2a30', C: '#7c4040', v: '#3c1c28', l: '#4a3034', L: '#6a484a', q: '#2f2028', b: '#33262c', B: '#241a22', A: '#c4d0d4', M: '#8b98a0', N: '#59636b', h: '#f6ead0', H: '#ffffff', x: '#bfa988' },
  spewer: { s: '#5fcf9a', S: '#a2ecb8', d: '#379a78', D: '#216658', c: '#2f5a5c', C: '#4a7e7c', v: '#1f3e46', l: '#2c4a50', L: '#466a6e', q: '#1c3036', b: '#5fcf9a', B: '#379a78', g: '#86b82c', G: '#c0ee4c', Y: '#f4ffb4' },
  carrier: { s: '#e0a85a', S: '#f8d08a', d: '#b07a3c', D: '#7a4e2c', c: '#8a4a2a', C: '#b06a3e', v: '#5e3020', l: '#5a3626', L: '#7c5038', q: '#3e2620', b: '#e0a85a', B: '#b07a3c', g: '#a8501f', G: '#e8842c', Y: '#ffd06a', a: '#a8c86a', z: '#6c9048' },
  hollow: { s: '#d8d2e8', S: '#ffffff', d: '#a49abc', D: '#6c6088', c: '#33284c', C: '#53447a', v: '#201833', l: '#2b2140', L: '#43345e', q: '#1a1428', b: '#a49abc', B: '#6c6088', g: '#2a6c9c', G: '#5fd0ee', Y: '#d4f8ff', h: '#8a80a8', H: '#c0b8d4' }
});
// A rounded mass from a list of row widths, lit from the top left. keys = light, mid, dark
const mass = (ws, keys, lean = 0) => { const m = Math.max(...ws), n = ws.length; return ws.map((w, r) => { const off = Math.floor((m - w) / 2) + Math.round(lean * (n - 1 - r)); return '.'.repeat(Math.max(0, off)) + Array.from({ length: w }, (_, i) => { const t = (i + .5) / w + r / n * .35; return keys[t < .34 ? 0 : t < .9 ? 1 : 2]; }).join(''); }); };
const boot = w => [w, w + 1, w + 2, w + 2].map((n, i) => { const t = 'b'.repeat(Math.ceil(n * .6)) + 'B'.repeat(n - Math.ceil(n * .6)); return i < 2 ? '' : t; }).slice(2);
const legRows = (w, h) => [...mass(Array(h - 2).fill(w), 'Llq').map(r => '.' + r), ...boot(w)];
// Two heavy legs. cx = middle, top = where they leave the body, h = length. The raised foot swaps each step
const stomp = (cx, top, w, h, f, side) => side ? (f ? [[legRows(w, h), cx - (w >> 1) + 1, top - 2], [legRows(w, h), cx - (w >> 1) - 2, top, 1]] : [[legRows(w, h), cx + 1, top], [legRows(w, h), cx - w - 2, top, 1]])
  : [[legRows(w, h), cx - w - 2, top - (f ? 2 : 0)], [legRows(w, h), cx, top - (f ? 0 : 2)]];
const three = (w, h, front, back, side) => ({ w, h, front, back, side });
Object.assign(POSE, {
  spitter: (() => {
    const legs = ['.lLl.lLq', '.lLl.lLq', '.lsl.lLq', '.bB..lsq', '.....bbB'], torso = ['cCCCcccv', 'cCCccccv', 'cCcccccv', '.cccccv.', '.vcvccv.'], L = ['..cC', '.ccv', '.sd.', 'Ssd.', 'sd..', 's.d.'], R = ['Cc..', 'ccv.', '.sd.', '.Ssd', '..sd', '.s.d'];
    const base = f => [[f ? flip(legs) : legs, 8, 18], [torso, 8, 13], [L, 4, 13 + f, 1], [R, 16, 14 - f, 1]];
    return three(24, 24, f => [...base(f),
      [['...sSSSSs...', '..sSSSSssd..', '.sSSSssssdd.', '.DDDDssDDDD.', '.DoEEssEEoD.', '.dorEddErod.', 'sdooooooooDd', 'dotGtGGtGtoD', 'dogGYYGGGgoD', '.dogGYGGgod.', '.dDotGtttDD.', '..dsGsssdd..', '....G.......'], 6, 1, 2]],
    f => [...base(f), [['...sSSSSs...', '..sSSSSssd..', '.sSSDDsssdd.', '.sSSssssssd.', '.sSsDDsssdd.', '.sSssssssdd.', 'ssssDDsssddd', 'sssssssssddD', 'ddssDDsssddD', '.ddssssdddD.', '..ddddddDD..'], 6, 1, 2]],
    f => [[f ? ['..lLlq..', '..lLlq..', '..lslBb.', '..lsq...', '..bbbB..'] : ['.lLlqLq..', '.lLq.lLq.', 'lLq...lsq', 'lsq...sd.', 'bbB...bbB'], 6, 18], [['.cCCc....', 'cCCCcc...', 'cCCcccv..', 'vCccccv..', '.vcvccv..'], 6, 13],
      [['..sSSSSs.....', '.sSSSSSSs....', 'sSSSssssss...', 'sSsssDDDDDd..', 'dssssoEEoEo..', 'ddsssorEoEr..', 'ddssdoooooood', 'dddotGtGGtGt.', '.ddogGYYGGGG.', '.Dddogggooo..', '..Ddtotottd..', '...DddsssG...', '.........G...'], 8, 1 + f, 1],
      [['cCc...', 'vcsS..', '..dsSs', '....d.'], 7, 14 + f, 1]]);
  })(),
  snatcher: (() => {
    const legs = ['.lLlqqlLlq', '.lLq..lLlq', '.lsq..olLq', '.lsq...lsq', '.sBb...lsd', '.......sSd', '......bbBB'], torso = ['.cCCCCcccv.', 'cCCCCCccccv', 'cCCCcccccvv', '.cCCvcvcvv.', '.cCCccccvv.', '..cCvcvcv..', '..cCccccv..', '..vcvccvc..'];
    const L = ['..cCc', '.cCcv', '.Ssd.', '.Ssd.', 'Ssd..', 'Ssd..', 'Ssd..', '.Ssd.', '.sSSd', 's.sDd', 's.s.d', 'S.S.S'], R = ['cCc..', 'cccv.', '.Ssd.', '.Ssd.', '..Ssd', '..Ssd', '..Ssd', '.Ssd.', 'sSsd.', 'sSs.d', 's.s.d', 'S.S.S'];
    const base = f => [[f ? flip(legs) : legs, 8, 20], [torso, 7, 12], [L, 2, 12 + f, 1], [R, 18, 13 - f, 1]];
    return three(26, 28, f => [...base(f), [['.HhhHhhh.', 'HhhhhhhhH', 'hhSSSsshh', 'hSSSSsssd', 'hDDDsDDDd', 'soEEsEEod', 'soErsrEod', '.dssDssd.', '.sotttod.', '.dooooDd.', '..dtttd..', '...ddd...'], 8, 1, 2]],
      f => [...base(f), [['.HhhHhhh.', 'HhhhhhhhH', 'HhvHhhvhh', 'hhvHhhvhv', 'hhvhhhvhv', 'hhhhvhhhv', 'hhvhvhvhv', '.hvshvsv.', '.dssssdd.', '..ddddD..'], 8, 1, 2]],
      f => [[['ddddddddd..', '..DDDDDddDd', '.........d.'], 15, 13 - f], [f ? ['...lLlq...', '...lLlq...', '...lLlq...', '...lsqb...', '...lsBB...', '...sSd....', '...bbbB...'] : ['..lLlqlLq..', '.lLlq.lLlq.', '.lLq...lLq.', 'lLq....lsq.', 'lsq....lsd.', 'sSd....sSd.', 'bbbB...bbbB'], 4, 20],
        [['..cCCCc....', '.cCCCCCc...', 'cCCCCcccv..', 'cCCCccccv..', 'vcCCcccvv..', '.vcCcccv...', '.vcccccv...', '..vcvcvv...'], 4, 12],
        [['..HhhHhh..', '.HhhhhhSS.', 'HhhhhSSSSs', 'hhhhsDDDDs', 'hhhssoEEoE', 'hhdssorEoE', '.ddsssSssd', '..dsotttt.', '..dsoooo..', '...dsttt..', '....dds...'], 9, 2 + f, 1],
        [['cCCc.........', 'vcccsSSs.....', '.vvssSSSSSsSs', '....dddssss.s', '........d.s..'], 8, 15 + f, 1]]);
  })(),
  brute: (() => {
    const horn = ['H.......', 'hH......', 'hhH.....', '.hhh....', '..xhh...', '...xx...'];
    const torso = mass([14, 18, 20, 20, 20, 19, 18, 18, 17, 16], 'Ssd'), strap = ['NM..............MN', '.NM............MN.', '..NMM........MMN..', '....NMMAAMMMMN....', '......AMMMMN......', '......MMttMN......', '....NMMMMMNMMN....', '..NMN..NNN...NMN..'];
    const arm = mass([7, 8, 8, 8, 7, 7, 8, 9, 9, 9, 9, 8], 'Ssd'), knuckle = ['DsdDsdDs'], cuff = ['AAMMMNN', 'NtNNtNN'], kilt = ['oooooooAMooooooo', 'cCCccccNNccccccv', '.cCcvccccccvccv.', '.vc.vcv..vcv.vv.'];
    const base = (f, view) => [...stomp(19, 24, 6, 9, f), [torso, 9, 10], ...(view ? [[['DD', 'dD', 'DD', 'dD', 'DD', 'dD', 'DD'], 18, 12]] : [[strap, 10, 11]]), [kilt, 11, 20, 2],
      [arm, 2, 11 + f, 1], [arm, 27, 12 - f, 1], [cuff, 3, 16 + f], [cuff, 28, 17 - f], [knuckle, 2, 21 + f], [knuckle, 27, 22 - f]];
    const horns = f => [[horn, 7, 1 + f], [flip(horn), 23, 1 + f]];
    return three(38, 34, f => [...base(f), ...horns(f), [['...sSSSSs...', '..sSSSSssd..', '.sSSSSssssd.', '.DDDDDDDDDD.', '.doEEDDEEoD.', '.dorEssErod.', 'sdssDooDssdd', 'sdMsssssMsdD', 'dottottotToD', 'dommmmmmmmoD', '.dttottottD.', '..ddsssdDD..'].map(r => r.replace(/T/g, 't')), 13, 2 + f, 2]],
      f => [...base(f, 1), ...horns(f), [['...sSSSSs...', '..sSSSSssd..', '.sSSSSssssd.', '.sSSSsssssd.', 'sSSSssssssdd', 'sSSsssssssdd', 'dssssssssddD', 'dDDDDDDDDDDD', '.dssssssdDD.', '..DDDDDDDD..'], 13, 2 + f, 2]],
      f => [[mass([6, 7, 7, 7, 8, 8, 7], 'ddD'), 22, 17 - f], ...stomp(15, 24, 6, 9, f, 1), [mass([12, 16, 19, 21, 21, 20, 19, 18, 17, 16], 'Ssd', .5), 4, 10], [['..NM..', '...NM.', '....NM', '.....N'], 17, 13], [['ooooooooAMoooo', 'cCCcccccNNcccv', '.cCccvcccvccv.', '.vcv.vcv.vcv..'], 7, 20, 2],
        [horn.map(r => r), 14, 1 + f], [['..sSSSSs.....', '.sSSSSSSs....', 'sSSSSssssd...', 'sSSsDDDDDDd..', 'dssssoEEoEo..', 'dssssorEoEr..', 'ddsssDDsDood.', 'dddMsssssssM.', '.ddottottott.', '.Ddommmmmmm..', '..Ddttottott.', '...DDddddd...'], 18, 4 + f, 1], [['......H', '.....hH', '...xhhh', '..xxhh.'], 20, 2 + f, 1],
        [mass([7, 9, 9, 8, 7, 7, 8, 9, 9, 9, 8], 'Ssd'), 10, 13 + f, 2], [cuff, 11, 18 + f], [['DsdDsdD'], 11, 23 + f]]);
  })(),
  spewer: (() => {
    const torso = mass([12, 15, 17, 18, 18, 18, 18, 17, 15, 12], 'Ccv'), belly = ['...gGGGg....', '.gGGYYGGGg..', 'gGGYYYGGGGg.', 'gGGYGGGGYGg.', 'gGGGGGYGGGg.', 'gGYGGGGGGgg.', '.gGGGGGGgg..', '...ggggg....'];
    const armL = ['..sSd', '.sSsd', '.Ssd.', 'sSsd.', 'Ssd..', 'Ssd..', 'sSsd.', 'sSssd', 's.sDd', 's..d.'], armR = ['sSd..', 'sSsd.', '.Ssd.', '.sSsd', '..Ssd', '..Ssd', '.sSsd', 'sSssd', 'sSd.d', '.s..d'];
    const base = (f, view) => [...stomp(17, 26, 5, 7, f), [torso, 8, 17], ...(view ? [[['g.....g', '..gG...', '..gg..g'], 13, 21]] : [[belly, 11, 18, 2]]), [armL, 3, 17 + f, 1], [armR, 26, 18 - f, 1]];
    return three(34, 34, f => [...base(f), [['..t..............t..', '..tt..sSSSSSs...tt..', '...tsSSSSSSssssst...', '...sSSSSSSsssssdd...', '..sSSSSSSsssssssdd..', '..DDDDDDsssDDDDDDd..', '..DooEEoDsDoEEooDd..', '..doEEErsssrEEEodd..', '.sdooEEodddoEEoosdd.', '.sddooooooooooooddd.', 'sdootGttGttGttGtoodD', 'dootGGYYGGGGGGGGtooD', 'dogGGYYYGGGGYGGGGgoD', 'dogGGGGGGGGGGGGGGgoD', 'dootgGGGGGGGGGGgtooD', '.dDootgtgGgttgtooDD.', '..ddDooooGooooooDD..', '....dddsdGdsdddD....', '.........G..........'], 7, 1, 2]],
      f => [...base(f, 1), [['..t..............t..', '..tt..sSSSSSs...tt..', '...tsSSSSSSssssst...', '...sSSSSSSsssssdd...', '..sSSSSDDssssssddd..', '..sSSSSSSssssssddd..', '..sSSSSDDsssssdddd..', '..sSSSSsssssssdddd..', '.ssSSssDDssssssdddd.', '.sssssssssssssddddd.', 'ssssgsssDDsssssddddD', 'dssgGgsssssssgsddddD', 'dsssgsssDDssgGgdddDD', 'ddsssssssssssgddddDD', '.ddssssssssssddddDD.', '..dddddddddddddDDD..', '....DDDDDDDDDDDD....'], 7, 1, 2]],
      f => [...stomp(15, 26, 5, 7, f, 1), [mass([11, 15, 18, 19, 20, 20, 19, 18, 16, 13], 'Ccv', .3), 5, 17], [['..gGGg.', 'gGYYGGg', 'gGYGGGG', 'gGGGGGG', '.gGGGGg', '..gggg.'], 18, 20, 2],
        [['...t.................', '...tt.sSSSSs.........', '....tSSSSSSSss.......', '...sSSSSSSSssss......', '..sSSSSSssssssss.....', '.sSSSSssssDDDDDDd....', '.sSSSssssDoEEEoEEo...', '.sSssssssdorEEorEE...', '.dssssssssdoooddood..', '.ddsssssooooooooooood', '.ddssoottGttGttGttGt.', '.dddsotGGYYGGGGGGGG..', '.DddsogGYYGGGGGGGGG..', '.DdddootgGGGGGGGGgG..', '..DdddootgttgttgttG..', '...DDddddoooooooo.G..', '....DDDddddddddd..G..'], 9, 1 + f, 1], [['sSSd....', 'sSSssSd.', '.dssSSSs', '...ddsdS'], 8, 20 + f, 1]]);
  })(),
  carrier: (() => {
    // the brood: small green heads pushing out of the belly
    const kid = ['.aaz.', 'aaazz', 'EazEz', 'aoooz', '.zzz.'];
    const torso = mass([14, 18, 21, 23, 24, 25, 25, 25, 25, 25, 24, 23, 22, 20, 17], 'Ccv'), sac = mass([9, 13, 16, 17, 17, 17, 17, 15, 11], 'YGg');
    const armL = ['..sSSd', '.sSSsd', '.sSsd.', 'sSSsd.', 'sSsd..', 'sSsd..', 'sSSsd.', 'sSsssd', 's.s.d.'], armR = ['sSSd..', 'sSSsd.', '.sSsd.', '.sSSsd', '..sSsd', '..sSsd', '.sSSsd', 'sSsssd', '.s.s.d'];
    const base = (f, view) => [...stomp(19, 23, 6, 10, f), [torso, 7, 10], ...(view ? [[mass([5, 7, 7, 6], 'YGg'), 11, 13], [mass([4, 6, 6, 4], 'YGg'), 21, 17], [kid, 20, 11 + f, 2]] : [[sac, 11, 14, 2], [kid, 13, 16 + f, 2], [kid, 21, 17 - f, 2]]), [armL, 1, 13 + f, 1], [armR, 32, 14 - f, 1]];
    const horn = ['H..', 'hh.', '.hh', '..h'].map(r => r.replace(/[hH]/g, 't'));
    return three(39, 34, f => [...base(f), [horn, 12, 1], [flip(horn), 24, 1], [['..sSSSSs..', '.sSSSSssd.', 'sSSSSssssd', 'DDDDssDDDD', 'doEEddEEoD', 'dorEssErod', 'ddssDDssdD', 'dotottotod', '.dommmmoD.', '..dtottd..', '...dddD...'], 14, 1, 2]],
      f => [...base(f, 1), [horn, 12, 1], [flip(horn), 24, 1], [['..sSSSSs..', '.sSSSSssd.', 'sSSSSssssd', 'sSSSsssssd', 'sSSssssssd', 'dssssssssd', 'dssssssddD', 'dDDDDDDDDD', '.dssssddD.', '..DDDDDD..'], 14, 1, 2]],
      f => [...stomp(17, 23, 6, 10, f, 1), [mass([13, 18, 22, 25, 27, 28, 28, 28, 28, 27, 26, 24, 21, 17], 'Ccv'), 3, 10], [mass([6, 9, 11, 12, 12, 12, 11, 9, 6], 'YGg'), 19, 13, 2], [mass([5, 7, 7, 5], 'YGg'), 5, 13], [kid, 6, 9 + f, 2], [kid, 23, 16 - f, 2],
        [horn, 16, 1 + f], [['..sSSSSs...', '.sSSSSSss..', 'sSSSsssssd.', 'sSssDDDDDDd', 'dsssoEEoEEo', 'dsssorEorE.', 'ddssddsDood', '.ddsotottot', '.ddsommmmm.', '..ddsttott.', '...DDdddd..'], 17, 1 + f, 1], [['sSSSd...', 'sSSSsssd', '.dssSSSs', '...dssdS'], 11, 16 + f, 1]]);
  })(),
  hollow: (() => {
    // a cloak around a hole: the memories it has eaten glow inside
    const cloak = mass([12, 16, 19, 21, 22, 22, 22, 23, 23, 24, 24, 25, 25, 26, 26], 'Ccv'), ragged = f => f ? 'vv.cc.vv..vcc.vvv.cc..vv.v' : '.vv.ccv..vv.cc..vvcv.cc.vv', hole = ['...oooo...', '.oogggooo.', 'oogGGGggoo', 'oggGYYGggo', 'oggGYtGggo', 'oogGGGggoo', '.oogggooo.', '...oooo...'];
    const antler = ['h..h....', 'hH.H.h..', '.hHH.H..', '..hHHh..', '...hHH..', '....hH..'], handL = ['.cCc.', 'cCcv.', 'cCcv.', 'ccv..', 'cCv..', '.Ssd.', '.Ssd.', 'sSssd', 's.s.d', 'S.S.S'], handR = ['.cCc.', '.cCcv', '.cCcv', '..ccv', '..cCv', '.Ssd.', '.Ssd.', 'sSssd', 's.s.d', 'S.S.S'];
    const feet = f => [[['sSd', 'sSd', 'bbB'], 13, 33 - f], [['sSd', 'sSd', 'bbB'], 21, 32 + f]];
    const base = (f, view) => [...feet(f), [[...cloak, ragged(f)], 5, 17], ...(view ? [[['v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v', 'v'], 18, 21], [['v', 'v', 'v', 'v', 'v', 'v', 'v'], 12, 24], [['v', 'v', 'v', 'v', 'v', 'v'], 24, 25]] : [[hole, 13, 21]]), [handL, 2, 19 + f, 1], [handR, 29, 20 - f, 1]];
    return three(36, 38, f => [...base(f), [antler, 5, 1], [flip(antler), 23, 1], [['....sSSSSs....', '..sSSSSSSssd..', '.sSSSSSSssssd.', '.sSSSSSssssdd.', 'sSSSSSsssssddd', 'sSoooSssoooddd', 'soooooddooooDd', 'soGYoodoooGYod', 'dooGoosdoooood', '.doooSdDsoood.', '.dsssoDDosdDD.', '..dsooooooDD..', '..dototototD..', '..dooooooooD..', '...dtotoDtD...', '....dssddD....'], 11, 3, 2]],
      f => [...base(f, 1), [antler, 5, 1], [flip(antler), 23, 1], [['....cCCCcc....', '..cCCCCcccvv..', '.cCCCCccccccv.', '.cCCCccccccvv.', 'cCCCCcccccccvv', 'cCCCccccccccvv', 'cCCcccccccccvv', 'cCCccccccccvvv', 'cCcccccccccvvv', '.ccccccccccvv.', '.vccccccccvvv.', '..vcccccccvv..', '..vvccccvvvv..', '...vvvvvvvv...'], 11, 3, 2]],
      f => [...(f ? [[['sSd', 'sSd', 'bbbB'], 15, 33]] : [[['sSd', 'sSd', 'bbbB'], 9, 33], [['sSd', 'sSd', 'bbbB'], 20, 33]]), [['dds.....', '.ddddds.', '....DDdS'], 24, 22 - f], [[...mass([11, 15, 17, 19, 19, 20, 20, 21, 21, 22, 22, 23, 23, 24, 24], 'Ccv'), ragged(f).slice(0, 24)], 4, 17], [['..ooo.', '.oggGo', 'oggGYo', 'oggGYo', '.oggGo', '..ooo.'], 19, 22], [flip(antler).map(r => r), 11, 1 + f],
        [['...cCCCSSs....', '..cCCCSSSSss..', '.cCCCSSSSSSss.', '.cCCSSSSSSssd.', 'cCCcSSSssooosd', 'cCccSSsoooooos', 'cCccSssooGYooG', 'cccsSssdoGoodo', 'vccdsssssoosDo', '.vcddssssssdo.', '.vvcdssoooooo.', '..vvddsototot.', '...vvdsoooooo.', '....vvdtotot..', '......ddddd...'], 12, 3 + f, 1],
        [['cCCc.......', 'cCCCcc.....', '.vccccvSSs.', '...vvvssSSs', '.......d.sS', '........s.s'], 10, 22 + f, 1]]);
  })()
});
// ---------- Attacks and damage ----------
// Three more frames for every view, made from the walking layers: wind (arms up, about to swing), strike (arms out, jaw open)
// and hurt (head knocked back, eyes shut, arms thrown wide). RIG says which layers are the head (h) and the arms; numbers count from the end if negative.
// front and back have arms L and R, side has the near arm N and the far arm X. Swap a pose here if a zombie needs its own.
const RIG = {
  walker: {}, runner: {}, spitter: { side: { h: [-2], N: [-1], X: [] } }, snatcher: {}, bloater: { face: { h: [-1], L: [1], R: [2] }, side: { h: [-2], N: [-1], X: [] } }, tank: { face: { h: [-1], L: [2], R: [3] }, side: { h: [3], N: [4], X: [0] } },
  brute: { face: { h: [11, 12, 13], L: [5, 7, 9], R: [6, 8, 10] }, side: { h: [6, 7, 8], N: [9, 10, 11], X: [0], far: 9 } }, spewer: { side: { h: [-2], N: [-1], X: [] } },
  carrier: { face: { h: [8, 9, 10], L: [6], R: [7] }, side: { h: [-3, -2], N: [-1], X: [] } }, hollow: { face: { h: [-3, -2, -1], L: [-5], R: [-4] }, side: { h: [-3, -2], N: [-1], X: [-6] } }
};
const FACE = { h: [-1], L: [-3], R: [-2] }, SIDE = { h: [-2], N: [-1], X: [0] }, GLOW = { spitter: 1, spewer: 1, bloater: 1 }, PAD = 14; // PAD is room around the frame for swinging arms
const even = rows => { const w = Math.max(...rows.map(r => r.length)); return rows.map(r => r.padEnd(w, '.')); };
const turnL = rows => { const e = even(rows), w = e[0].length; return Array.from({ length: w }, (_, r) => e.map(q => q[w - 1 - r]).join('')); }, turnR = rows => flip(turnL(flip(rows))), upend = rows => [...even(rows)].reverse();
const longer = (rows, n) => even(rows).map(r => { const c = r.length * .6 | 0; return r.slice(0, c) + r[c].repeat(n) + r.slice(c); });
const shut = rows => { const eye = rows.map(r => /[Ee]/.test(r)), last = eye.lastIndexOf(true); return rows.map((r, i) => !eye[i] ? r : i < last ? r.replace(/[Eero]/g, 'd') : r.replace(/[Eer]/g, 'o')); }; // one dark line for each shut eye
const lift = rows => { const e = even(rows), w = e[0].length, n = c => c * .9 | 0, top = n(w - 1); return [Array.from({ length: e.length + top }, (_, r) => Array.from({ length: w }, (_, c) => e[r - top + n(c)]?.[c] || '.').join('')), top]; }; // a level arm, raised to a slant
const gape = rows => { const i = rows.findIndex(r => (r.match(/t/g) || []).length > 1 && /o/.test(r)); return i < 0 ? rows : [...rows.slice(0, i + 1), rows[i].replace(/[tGYgm]/g, 'o'), ...rows.slice(i + 1)]; };
// Several layers as one map, so that an arm with a cuff swings in one piece
const join = ls => { const x0 = Math.min(...ls.map(l => l[1])), y0 = Math.min(...ls.map(l => l[2])), g = []; for (const [m, x, y] of ls) m.forEach((r, b) => [...r].forEach((c, a) => { if (c !== '.') (g[y - y0 + b] ||= [])[x - x0 + a] = c; })); return [even(Array.from(g, r => Array.from(r || [], c => c || '.').join(''))), x0, y0, 1]; };
function act(kind, view, move, ls) {
  const side = view === 'side', rig = { ...(side ? SIDE : FACE), ...RIG[kind][side ? 'side' : 'face'] }, n = ls.length, at = k => (rig[k] || []).map(i => i < 0 ? n + i : i), out = ls.map(l => [l]), head = at('h');
  const arm = (k, fn) => { const ix = at(k); if (!ix.length) return; const [m, x, y] = join(ix.map(i => ls[i])), w = m[0].length, h = m.length; ix.forEach((i, j) => { out[i] = j ? [] : [[...fn(m, x, y, w, h), 1]]; }); };
  const [dx, dy] = side ? { wind: [-2, -1], strike: [2, 1], hurt: [-3, 0] }[move] : view === 'front' ? { wind: [0, -1], strike: [0, 2], hurt: [2, -1] }[move] : { wind: [0, 1], strike: [0, -2], hurt: [-2, 1] }[move];
  for (const i of head) { const [m, x, y, r] = ls[i]; out[i] = [[move === 'wind' ? m : gape(move === 'hurt' ? shut(m) : m), x + dx, y + dy, r]]; }
  const up = (m, x, y, w, h) => [upend(m), x, y + 4 - h];
  if (side) {
    const swing = (m, x, y, w, h) => { const level = w >= h; if (move === 'wind' && level) { const [q, t] = lift(m); return [q, x + 1, y - t]; } return move === 'strike' ? level ? [longer(m, 2), x + 2, y - 1] : [turnL(m), x + (rig.far || 2), y] : level ? [turnL(m), x + (move === 'hurt' ? -1 : 1), y + h - w] : [upend(m), x + (move === 'hurt' ? -2 : 0), y + 4 - h]; };
    arm('N', swing); arm('X', (m, x, y, w, h) => move === 'strike' ? [m, x + 2, y - 1] : w >= h ? [turnL(m), x - 1, y + h - w] : up(m, x, y, w, h));
  } else {
    const o = move === 'hurt', high = move === (view === 'front' ? 'wind' : 'strike');
    arm('L', (m, x, y, w, h) => o ? [turnR(m), x + w - h + 1, y] : high ? up(m, x, y, w, h) : [m, x + (view === 'front' ? 1 : -1), y + (view === 'front' ? 2 : 1)]);
    arm('R', (m, x, y, w, h) => o ? [turnL(m), x - 1, y] : high ? up(m, x, y, w, h) : [m, x - (view === 'front' ? 1 : -1), y + (view === 'front' ? 2 : 1)]);
  }
  const lit = GLOW[kind] && move === 'wind' ? m => m.map(r => r.replace(/G/g, 'Y').replace(/g/g, 'G')) : m => m;
  return out.flat().map(([m, x, y, r]) => [lit(m), x + PAD, y + PAD, r]);
}
const LAYERS = { ...POSE }; // the walkers in the same form as the others
for (const who in PAL) LAYERS[who] = { w: 22, h: 23, ...Object.fromEntries(VIEW.map(v => [v, f => walkerLayers(who, v, f)])) };
const frames = (who, kind, pal) => VIEW.map(v => {
  const o = LAYERS[who], draw = (w, h, ls) => sprite(w, h, p => { const lay = layer(p, { ...pal, ...INK }); for (const l of ls) lay(...l); }), set = [0, 1].map(f => draw(o.w, o.h, o[v](f)));
  for (const m of ['wind', 'strike', 'hurt']) { set[m] = draw(o.w + PAD * 2, o.h + PAD * 2, act(kind, v, m, o[v](0))); set[m].pad = PAD; }
  return set;
});
return { walker: Object.keys(PAL).map(k => frames(k, 'walker', PAL[k])), ...Object.fromEntries(Object.keys(POSE).map(k => [k, [frames(k, k, PAL2[k])]])) };
})();
// Draws one zombie. view is its entry in CAST, x and y the top left of the walking frame. move is '', 'wind', 'strike' or 'hurt'
const ghost = new Map(), whiteOf = im => ghost.get(im) || ghost.set(im, white(im)).get(im);
function drawZombie(c, view, f, x, y, { move = '', back = false, lit = false } = {}) {
  const im = move ? view[move] : view[f], d = im.pad || 0, w = view[0].width, pic = lit ? whiteOf(im) : im;
  if (!back) return c.drawImage(pic, x - d, y - d);
  c.save(); c.translate(x + w, y); c.scale(-1, 1); c.drawImage(pic, -d, -d); c.restore();
}
// How a zombie moves right now. z.a runs down after a bite, z.hu after a hit. wait = seconds to its next bite. [dx, dy] points at what it attacks
function zombieMove(z, wait, still, [dx, dy]) {
  const big = z.boss || z.k === 'tank' ? 1.5 : 1, move = z.a > 0 ? 'strike' : z.hu > 0 ? 'hurt' : wait < .28 * big ? 'wind' : '';
  const n = still ? 0 : move === 'strike' ? 4 * big * Math.min(1, z.a / .1) : move === 'hurt' ? -4 / big * Math.min(1, z.hu / .15) : move === 'wind' ? -2 * big : 0;
  return { move, dx: Math.round(dx * n), dy: Math.round(dy * n) };
}
// The dead stagger, fall over and fade. Only a picture: the game has already forgotten them. e = { view, back, x, y, dx, dy, t, T, big }, x and y at the feet
function drawFallen(c, e, still) {
  const k = 1 - e.t / e.T, im = e.view.hurt, w = e.view[0].width, h = e.view[0].height, out = still ? 0 : Math.min(1, k * 2.5) * (e.big ? 3 : 7), x = Math.round(e.x + e.dx * out), y = Math.round(e.y + e.dy * out);
  c.save(); if (k > .75) c.globalAlpha = still ? (1 - k) * 4 : (k * 40 | 0) % 2 ? .25 : .8;
  if (k < (e.big ? .5 : .3)) { const j = e.big && !still ? (k * 60 | 0) % 2 * 2 - 1 : 0; drawZombie(c, e.view, 0, x - (w >> 1) + j, y - h + 1, { move: 'hurt', back: e.back, lit: e.big && !still && (k * 30 | 0) % 3 === 0 }); }
  else { const lean = e.back ? 1 : -1; c.fillStyle = '#1d122155'; c.fillRect(x - (h >> 1), y - 2, h, 3); c.translate(x, y - (w >> 2)); c.rotate(lean * Math.PI / 2); if (e.back) c.scale(-1, 1); c.scale(.8, 1); c.drawImage(im, -im.width >> 1, -im.height >> 1); }
  c.restore();
}
const zombies = CAST.walker;
const OUTFITS = [['#cdbd92', '#46669a'], ['#96602f', '#4a5c80'], ['#8e4fa0', '#7a5038']]; // shirt and trousers of each walker, for the bits that fly off
