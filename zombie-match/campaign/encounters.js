// Encounters: story choices between the fights. Hard ones are settled by a match game with a move limit.
// A choice has either an outcome (out), or a check [pairs, moves] with ok and bad outcomes. cost is paid up front.
// Outcomes can change scrap, ammo, fuel and truck, add people (join), lose one (lose), set a flag that a later
// encounter reads, or give a perk to the next fight: turrets = free turrets, lead = metres ahead of the horde.
// {guest} is the stranger you meet, {who} is one of your own people.
const EVENTS = {
  // After the first yard
  stranger: { slot: 0, face: 'guest', title: 'The stranger at the gate', text: '{guest} is leaning on the gate with a wrapped arm. “It is a dog bite,” {guest} says. {who} does not believe it.', choices: [
    { t: 'Bring {guest} in and clean the wound', check: [5, 9], ok: { say: 'It really was a dog. {guest} is on their feet by morning and wants to help.', join: 1 }, bad: { say: 'You work too slowly. {guest} turns in the night, and it takes a lot of ammo to end it.', ammo: -8 } },
    { t: 'Give {guest} supplies and point out the safe road', cost: { scrap: 12 }, out: { say: '{guest} takes the bag and looks at each of you in turn. “I will remember this.”', flag: 'helped' } },
    { t: 'Keep the gate shut', out: { say: '{guest} waits a while, then walks off down the road you are about to take.', flag: 'refused' } }] },
  store: { slot: 0, face: 'gear', title: 'The hardware store', text: 'The shop next door still has its shutters down. {who} hears something moving two streets over, so noise matters.', choices: [
    { t: 'Pick the lock quietly', check: [5, 9], ok: { say: 'The shutter rolls up without a sound. There is a finished turret mount in the back room.', scrap: 25, perk: { turrets: 1 } }, bad: { say: 'The pick snaps and the alarm goes off. You grab an armful and shoot your way out.', scrap: 8, ammo: -6 } },
    { t: 'Drive the truck through the shutter', out: { say: 'It works, and the truck looks worse for it.', scrap: 25, truck: -18 } },
    { t: 'Leave it alone', out: { say: 'You save your strength for the road.' } }] },
  // After the first drive
  toll: { slot: 1, face: 'guest', title: 'The roadblock', text: 'Two buses are parked across the road to {place}. {guest} is standing on one of them. “Nobody passes for free.” There are tired faces behind the windows.', choices: [
    { t: 'Talk {guest} round', check: [6, 11], ok: { say: '{guest} asks where you are going, and you tell the truth. By the end of it, two of them are climbing onto your truck.', join: 2 }, bad: { say: 'You get a name wrong and it goes badly. They take their toll and dent the truck as you leave.', ammo: -6, truck: -12 } },
    { t: 'Pay the toll', cost: { ammo: 6 }, out: { say: 'They wave you through. {guest} tosses you a can for the road.', fuel: 12 } },
    { t: 'Go the long way round', cost: { fuel: 18 }, out: { say: 'It costs you an hour and a lot of fuel, but you find an open garage on the way.', scrap: 14 } }] },
  bus: { slot: 1, face: 'can', title: 'The stalled coach', text: 'A coach lies on its side in the ditch. Someone inside is knocking. The dead have heard it too, and they are close.', choices: [
    { t: 'Cut the passengers out', risk: 'You could lose {who}', check: [6, 11], ok: { say: 'The roof peels back in time. Three people climb out, blinking.', join: 3 }, bad: { say: 'You free one of them. {who} stays at the roof a moment too long.', join: 1, lose: 1 } },
    { t: 'Drain its tank and go', out: { say: 'The tank is nearly full. The knocking follows you up the road.', fuel: 32, flag: 'bus' } },
    { t: 'Drive on', out: { say: 'Nobody in the truck speaks for a while.', flag: 'bus' } }] },
  // After the second yard
  farm: { slot: 2, face: 'barrel', title: 'The farmhouse', text: '{guest} runs a farm behind {place}, with a full fuel tank and a dead generator. “Fix it and we can talk.”', choices: [
    { t: 'Fix the generator', check: [7, 12], ok: { say: 'The lights come on. {guest} fills your tank and shows you a track that puts the horde well behind you.', fuel: 35, perk: { lead: 25 } }, bad: { say: 'You put it back together with parts left over. {guest} asks you to go.', scrap: -12 } },
    { t: 'Trade ammo for fuel', cost: { ammo: 6 }, out: { say: '{guest} counts the shells twice and fills two cans.', fuel: 28 } },
    { t: 'Take the fuel while {guest} sleeps', out: { say: 'You get all of it. In the morning {who} is gone, and has left a note: “Not like this.”', fuel: 40, lose: 1 } }] },
  thief: { slot: 2, face: 'guest', title: 'The thief', text: '{who} catches {guest} in the stores with an armful of your ammo. {guest} has not eaten in days, and used to fit safes for a living.', choices: [
    { t: 'Have {guest} teach you to open the safe here', check: [7, 12], ok: { say: 'The last tumbler drops. The safe is full of shells, and {guest} asks to stay.', ammo: 18, join: 1 }, bad: { say: 'The safe locks itself for good. {guest} slips away while you are swearing at it.', ammo: -5 } },
    { t: 'Share a meal and offer a place', cost: { scrap: 10 }, out: { say: '{guest} eats, sleeps, and is first on the fence next morning.', join: 1 } },
    { t: 'Send {guest} away', out: { say: '{guest} goes. So does one of your fuel cans.', fuel: -12 } }] },
  // After the second drive, before the last yard
  backway: { slot: 3, face: 'turret', title: 'The back way up', text: 'A service tunnel runs under Radio hill. It comes out in the old army store, if you can work the lock at the far end. {who} offers to lead.', choices: [
    { t: 'Go in with {who}', risk: 'You could lose {who}', check: [8, 14], ok: { say: 'The last door swings open on two turrets, still in their crates.', perk: { turrets: 2 }, ammo: 6 }, bad: { say: 'The wrong door opens. You get out. {who} does not.', lose: 1 } },
    { t: 'Strip the tunnel entrance for parts', out: { say: 'Good steel, and nobody had to go into the dark for it.', scrap: 18 } },
    { t: 'Block it up', cost: { scrap: 8 }, out: { say: 'Behind the rubble you find a dropped ammo box.', ammo: 10 } }] },
  keeper: { slot: 3, face: 'guest', title: 'The keeper of the mast', text: '{guest} has kept the transmitter alive alone for a year, and has stopped trusting voices. The door stays shut.', choices: [
    { t: 'Repeat the call signs back, one by one', check: [8, 14], ok: { say: 'Silence, then bolts sliding back. {guest} has been saving a turret for somebody worth it.', join: 1, perk: { turrets: 1 }, scrap: 15 }, bad: { say: 'Wrong answer. {guest} keeps the door shut, and you waste shells keeping the dead off while you wait.', ammo: -8 } },
    { t: 'Leave ammo at the door as a gift', cost: { ammo: 8 }, out: { say: 'An hour later {guest} comes out holding it, and picks a place on the fence.', join: 1, scrap: 10 } },
    { t: 'Set up without {guest}', out: { say: 'A light stays on behind the door all night.' } }] },
  // Consequences: these replace the random pick when an earlier choice set the flag
  thiefback: { slot: 2, flag: 'refused', from: 'stranger', face: 'guest', title: 'The thief', text: '{who} catches somebody in the stores with an armful of your ammo. It is {guest}, the stranger you left outside the first gate. The bite has healed. It was a dog after all.', choices: [
    { t: 'Apologise, and mean it', check: [7, 12], ok: { say: 'It takes most of the night. {guest} stays, and shows you a stash hidden behind {place}.', join: 1, ammo: 12 }, bad: { say: 'You cannot even remember what you said at the gate. {guest} can, and leaves with the ammo.', ammo: -8 } },
    { t: 'Let {guest} keep the ammo and go', cost: { ammo: 6 }, out: { say: '{guest} nods. It is not forgiveness, but the horde seems slow to find you after that.', perk: { lead: 20 } } },
    { t: 'Throw {guest} out again', out: { say: 'By morning the truck has a hole in its tank.', fuel: -20 } }] },
  busback: { slot: 3, flag: 'bus', from: 'bus', face: 'guest', title: 'The passengers', text: 'There are people on Radio hill already. They got themselves out of a coach in a ditch, and {guest} remembers your truck driving away.', choices: [
    { t: 'Tell them exactly what happened', check: [8, 14], ok: { say: 'You leave nothing out. {guest} is quiet, then says the hill needs every hand it can get.', join: 3 }, bad: { say: 'Your story does not hold together. They take the best scrap and go down the far side.', scrap: -15 } },
    { t: 'Give them supplies for the road', cost: { scrap: 15 }, out: { say: 'They take the bags without a word. One of them stays.', join: 1 } },
    { t: 'Say nothing', out: { say: 'They leave before dark. You hold the hill alone.' } }] },
  friend: { slot: 3, flag: 'helped', from: 'stranger', face: 'guest', title: 'A familiar face', text: 'Headlights on the hill road. It is {guest}, the stranger you gave supplies to at the first gate, with a van full of people. “I said I would remember.”', choices: [
    { t: 'Ask them to stand on the fence with you', out: { say: 'They spread out along the wall as if they had always been there.', join: 3 } },
    { t: 'Ask them for what is in the van', out: { say: 'They unload crate after crate, wish you luck and go to warn the next town.', ammo: 18, scrap: 25 } }] }
};
const CHECK_FACES = [['gear', 'scrap'], ['can', 'fuel'], ['medkit', 'health'], ['gem', 'people'], ['watch', 'turret'], ['shells', 'ammo'], ['tyre', 'scrap'], ['shield', 'fix'], ['bow', 'health'], ['bills', 'ammo']];
const checkFace = CHECK_FACES.map(([k, kind]) => cardFace(k, kind));

// ---------- Choosing ----------
const slotOf = () => C.step - 1; // the gap after stage 1 is slot 0, and so on
function encounter(next) {
  const slot = slotOf();
  if (!C.ev || C.ev.slot !== slot) {
    const all = Object.entries(EVENTS).filter(([, e]) => e.slot === slot), due = all.filter(([, e]) => e.flag && C.flags[e.flag]);
    const pick = (due.length ? due : all.filter(([, e]) => !e.flag))[Math.random() * (due.length || all.filter(([, e]) => !e.flag).length) | 0], e = pick[1], mine = crewNow();
    C.ev = { slot, id: pick[0], guest: e.flag && C.flags[e.flag] !== true ? C.flags[e.flag] : newPerson(), who: mine[Math.random() * mine.length | 0]?.n || 'Someone' };
  }
  C.at = 'event'; store(C); mode = 'over'; show(null); const e = EVENTS[C.ev.id];
  const fill = t => t.replaceAll('{guest}', C.ev.guest.n).replaceAll('{who}', C.ev.who).replaceAll('{place}', stage(2).the), poor = c => Object.entries(c.cost || {}).some(([k, n]) => C[k] < n);
  const note = c => [c.check && `Skill check: ${c.check[0]} pairs in ${c.check[1]} moves`, c.cost && 'Costs ' + list(Object.entries(c.cost).map(([k, n]) => `${n} ${k}`)), c.risk && fill(c.risk)].filter(Boolean).join('. ');
  const pic = e.face === 'guest' ? folk[C.ev.guest.o][0] : icons[e.face];
  panel(`<div id="tale"><img alt="" src="${pic.toDataURL()}"><div><h1>${e.title}</h1><p>${fill(e.text)}</p></div></div><div id="choices">${e.choices.map((c, i) => `<button data-i="${i}" ${poor(c) ? 'disabled' : ''}>${fill(c.t)}${note(c) ? `<small>${note(c)}${poor(c) ? '. You do not have enough' : ''}</small>` : ''}</button>`).join('')}</div>${loadRow(`<span>${img(icons.survivor)}${plural(crewNow().length, 'survivor')}</span>`)}`, '', () => { }, true);
  $('go').remove(); $('box').focus({ preventScroll: true }); const shown = performance.now();
  for (const b of $('choices').children) b.onclick = () => {
    if (performance.now() - shown < 600 && !window.SIM) return; // a stray click left over from the fight
    const c = e.choices[+b.dataset.i]; for (const k in c.cost || {}) C[k] -= c.cost[k];
    if (!c.check) return settle(c.out, null);
    check(fill(c.t), c.check, ok => settle(ok ? c.ok : c.bad, ok));
  };
  function settle(o, passed) {
    const got = [], num = (k, n, w) => { const was = C[k]; C[k] = Math.max(0, k === 'fuel' ? Math.min(100, was + n) : was + n); const d = Math.round(C[k] - was); if (d) got.push(`${d > 0 ? '+' : ''}${d} ${w}`); };
    for (const k of ['scrap', 'ammo', 'fuel']) if (o[k]) num(k, o[k], k);
    if (o.truck) { C.side = C.side.map(v => Math.max(15, Math.min(100, v + o.truck))); got.push(`Truck ${o.truck}%`); }
    if (o.lose) { const p = C.folk.find(p => p.n === C.ev.who && p.at === 'crew'); if (p) { p.at = 'lost'; p.where = e.title; got.push(`${p.n} is gone`); } }
    if (o.join) { const names = []; for (let i = 0; i < o.join; i++) { const p = i || C.folk.some(q => q.n === C.ev.guest.n) ? newPerson() : C.ev.guest; C.folk.push({ n: p.n, o: p.o, at: 'crew' }); names.push(p.n); } got.push(`${list(names)} joined`); }
    if (o.flag) C.flags[o.flag] = o.flag === 'bus' ? true : C.ev.guest;
    if (o.perk) for (const k in o.perk) { C.perk[k] = (C.perk[k] || 0) + o.perk[k]; got.push(k === 'turrets' ? `${plural(o.perk[k], 'free turret')} for the next yard` : `${o.perk[k]} m extra lead on the horde`); }
    C.tale.push(e.title); passed === false ? sfx.lost() : sfx.get(); C.at = 'told'; store(C);
    panel(`<h1>${passed === null ? e.title : passed ? 'You did it' : 'It went wrong'}</h1><p>${fill(o.say)}</p>${got.length ? `<ul class="got">${got.map(g => `<li>${g}</li>`).join('')}</ul>` : ''}`, 'Go on', next);
  }
}

// ---------- The skill check: no clock, only moves ----------
function check(name, [pairs, moves], done) {
  const ks = shuffle(checkFace.map((_, i) => i)).slice(0, pairs), cards = shuffle([...ks, ...ks]).map(k => ({ k, up: false, gone: false })), cols = pairs === 5 ? 5 : pairs === 7 ? 7 : 4; let up = [], left = moves, found = 0, over = false, wait = 0;
  panel(`<h1>${name}</h1><p>Take your time. Find all ${pairs} pairs before your moves run out. Turning over two cards is one move.</p><div id="moves"><span id="mleft"></span><div id="pips">${'<i></i>'.repeat(moves)}</div></div><div id="ccards" class="cards c${cols}"></div>`, '', () => { }, true); $('go').remove();
  const btn = cards.map((_, i) => cardButton(i, turn)); $('ccards').append(...btn);
  const paint = () => {
    cards.forEach((c, i) => { const show = c.up || c.gone; if (show) btn[i].querySelector('img+img').src = checkFace[c.k]; btn[i].classList.toggle('up', show); btn[i].classList.toggle('done', c.gone); btn[i].setAttribute('aria-label', show ? CHECK_FACES[c.k][0] : `Card ${i + 1}, face down`); });
    $('mleft').textContent = `${plural(left, 'move')} left, ${plural(pairs - found, 'pair')} to find`; $('mleft').className = left - (pairs - found) < 2 ? 'tight' : ''; [...$('pips').children].forEach((p, i) => p.className = i < left ? 'on' : '');
  };
  function clear() { clearTimeout(wait); for (const i of up) if (!cards[i].gone) { cards[i].up = false; btn[i].classList.remove('miss'); } up = []; }
  function turn(i) {
    if (over) return; if (up.length === 2) clear(); const c = cards[i]; if (c.up || c.gone) return paint();
    c.up = true; up.push(i); sfx.flip();
    if (up.length === 2) {
      left--; const [a, b] = up;
      if (cards[a].k === cards[b].k) { cards[a].gone = cards[b].gone = true; up = []; found++; sfx.match(Math.min(6, found)); }
      else { for (const j of up) btn[j].classList.add('miss'); sfx.miss(); wait = setTimeout(() => { if (!btn[0].isConnected) return; clear(); paint(); }, 1100); }
      if (found === pairs || left < pairs - found) { // won, or no longer possible
        over = true; clearTimeout(wait); const ok = found === pairs; ok ? sfx.clear() : sfx.no(); paint(); $('mleft').textContent = ok ? `Done with ${plural(left, 'move')} to spare` : 'Not enough moves left'; const at = C; setTimeout(() => { if (C === at) done(ok); }, window.SIM ? 0 : 1300); return;
      }
    }
    paint();
  }
  paint(); window.SIM && (window.CHECK = { cards, turn });
}
