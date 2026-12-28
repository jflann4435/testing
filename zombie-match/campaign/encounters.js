// Encounters: story choices between the fights. Hard ones are settled by a match game with a move limit.
// A choice has either an outcome (out), or a check [pairs, moves] with ok and bad outcomes. cost is paid up front.
// Outcomes can change scrap, ammo, fuel and truck, add people (join), lose one (lose), set a flag that a later
// encounter reads, or give a perk to the next fight: turrets = free turrets, lead = metres ahead of the horde.
// {guest} is the stranger you meet, {who} is one of your own people.
const EVENTS = {
  // After the first yard
  stranger: { at: 'first', face: 'guest', title: 'The stranger at the gate', text: '{guest} is leaning on the gate with a wrapped arm. “It is a dog bite,” {guest} says. {who} does not believe it.', choices: [
    { t: 'Bring {guest} in and clean the wound', k: 'medic', check: [5, 9], ok: { say: 'It really was a dog. {guest} is on their feet by morning and wants to help.', join: 1 }, bad: { say: 'You work too slowly. {guest} turns in the night, and it takes a lot of ammo to end it.', ammo: -8 } },
    { t: 'Give {guest} supplies and point out the safe road', cost: { scrap: 12 }, out: { say: '{guest} takes the bag and looks at each of you in turn. “I will remember this.”', flag: 'helped' } },
    { t: 'Keep the gate shut', out: { say: '{guest} waits a while, then walks off down the road you are about to take.', flag: 'refused' } }] },
  store: { at: 'first', face: 'gear', title: 'The hardware store', text: 'The shop next door still has its shutters down. {who} hears something moving two streets over, so noise matters.', choices: [
    { t: 'Pick the lock quietly', k: 'mechanic', check: [5, 9], ok: { say: 'The shutter rolls up without a sound. There is a finished turret mount in the back room.', scrap: 25, perk: { turrets: 1 } }, bad: { say: 'The pick snaps and the alarm goes off. You grab an armful and shoot your way out.', scrap: 8, ammo: -6 } },
    { t: 'Drive the truck through the shutter', out: { say: 'It works, and the truck looks worse for it.', scrap: 25, truck: -18 } },
    { t: 'Leave it alone', out: { say: 'You save your strength for the road.' } }] },
  // After the first drive
  toll: { at: 'road', face: 'guest', title: 'The roadblock', text: 'Two buses are parked across the road to {place}. {guest} is standing on one of them. “Nobody passes for free.” There are tired faces behind the windows.', choices: [
    { t: 'Talk {guest} round', k: 'spotter', check: [6, 11], ok: { say: '{guest} asks where you are going, and you tell the truth. By the end of it, two of them are climbing onto your truck.', join: 2 }, bad: { say: 'You get a name wrong and it goes badly. They take their toll and dent the truck as you leave.', ammo: -6, truck: -12 } },
    { t: 'Pay the toll', cost: { ammo: 6 }, out: { say: 'They wave you through. {guest} tosses you a can for the road.', fuel: 12 } },
    { t: 'Go the long way round', cost: { fuel: 18 }, out: { say: 'It costs you an hour and a lot of fuel, but you find an open garage on the way.', scrap: 14 } }] },
  bus: { at: 'road', face: 'can', title: 'The stalled coach', text: 'A coach lies on its side in the ditch. Someone inside is knocking. The dead have heard it too, and they are close.', choices: [
    { t: 'Cut the passengers out', k: 'mechanic', risk: 'You could lose {who}', check: [6, 11], ok: { say: 'The roof peels back in time. Three people climb out, blinking.', join: 3 }, bad: { say: 'You free one of them. {who} stays at the roof a moment too long.', join: 1, lose: 1 } },
    { t: 'Drain its tank and go', out: { say: 'The tank is nearly full. The knocking follows you up the road.', fuel: 32, flag: 'bus' } },
    { t: 'Drive on', out: { say: 'Nobody in the truck speaks for a while.', flag: 'bus' } }] },
  // After the second yard
  farm: { at: 'yard', face: 'barrel', title: 'The farmhouse', text: '{guest} runs a farm behind {place}, with a full fuel tank and a dead generator. “Fix it and we can talk.”', choices: [
    { t: 'Fix the generator', k: 'mechanic', check: [7, 12], ok: { say: 'The lights come on. {guest} fills your tank and shows you a track that puts the horde well behind you.', fuel: 35, perk: { lead: 25 } }, bad: { say: 'You put it back together with parts left over. {guest} asks you to go.', scrap: -12 } },
    { t: 'Trade ammo for fuel', cost: { ammo: 6 }, out: { say: '{guest} counts the shells twice and fills two cans.', fuel: 28 } },
    { t: 'Take the fuel while {guest} sleeps', out: { say: 'You get all of it. In the morning {who} is gone, and has left a note: “Not like this.”', fuel: 40, lose: 1 } }] },
  thief: { at: 'yard', face: 'guest', title: 'The thief', text: '{who} catches {guest} in the stores with an armful of your ammo. {guest} has not eaten in days, and used to fit safes for a living.', choices: [
    { t: 'Have {guest} teach you to open the safe here', k: 'spotter', check: [7, 12], ok: { say: 'The last tumbler drops. The safe is full of shells, and {guest} asks to stay.', ammo: 18, join: 1 }, bad: { say: 'The safe locks itself for good. {guest} slips away while you are swearing at it.', ammo: -5 } },
    { t: 'Share a meal and offer a place', cost: { scrap: 10 }, out: { say: '{guest} eats, sleeps, and is first on the fence next morning.', join: 1 } },
    { t: 'Send {guest} away', out: { say: '{guest} goes. So does one of your fuel cans.', fuel: -12 } }] },
  // After the second drive, before the last yard
  backway: { at: 'hill', face: 'turret', title: 'The back way up', text: 'A service tunnel runs under Radio hill. It comes out in the old army store, if you can work the lock at the far end. {who} offers to lead.', choices: [
    { t: 'Go in with {who}', k: 'scout', risk: 'You could lose {who}', check: [8, 14], ok: { say: 'The last door swings open on two turrets, still in their crates.', perk: { turrets: 2 }, ammo: 6 }, bad: { say: 'The wrong door opens. You get out. {who} does not.', lose: 1 } },
    { t: 'Strip the tunnel entrance for parts', out: { say: 'Good steel, and nobody had to go into the dark for it.', scrap: 18 } },
    { t: 'Block it up', cost: { scrap: 8 }, out: { say: 'Behind the rubble you find a dropped ammo box.', ammo: 10 } }] },
  keeper: { at: 'hill', face: 'guest', title: 'The keeper of the mast', text: '{guest} has kept the transmitter alive alone for a year, and has stopped trusting voices. The door stays shut.', choices: [
    { t: 'Repeat the call signs back, one by one', k: 'spotter', check: [8, 14], ok: { say: 'Silence, then bolts sliding back. {guest} has been saving a turret for somebody worth it.', join: 1, perk: { turrets: 1 }, scrap: 15 }, bad: { say: 'Wrong answer. {guest} keeps the door shut, and you waste shells keeping the dead off while you wait.', ammo: -8 } },
    { t: 'Leave ammo at the door as a gift', cost: { ammo: 8 }, out: { say: 'An hour later {guest} comes out holding it, and picks a place on the fence.', join: 1, scrap: 10 } },
    { t: 'Set up without {guest}', out: { say: 'A light stays on behind the door all night.' } }] },
  // Along the longer road
  voice: { at: 'road', title: 'The voice on the radio', face: 'watch', text: 'The truck radio wakes up by itself. A calm voice is reading words in twos. “Lamp, lamp. River, river.” {who} reaches for the dial. You find that you know what comes next.', choices: [
    { t: 'Say the pairs along with it', k: 'spotter', check: [6, 11], ok: { say: 'You do not miss one. When it stops, something of yours has come back with it.', memory: 1 }, bad: { say: 'You lose the thread, and a headache takes the rest of the afternoon. You run off the road twice.', truck: -10 } },
    { t: 'Use the signal to find the mast', out: { say: 'The needle points up the valley. {who} marks a stretch of road where the horde has not been.', perk: { lead: 20 } } },
    { t: 'Turn it off', out: { say: '{who} looks relieved. You are not sure why you are angry.' } }] },
  market: { at: 'any', title: 'The tailgate market', face: 'bills', text: 'Six trucks are parked in a ring with their tailgates down. {guest} deals in odd things: “Nothing you need. Only things you will be glad of.”', choices: [
    { t: 'Trade scrap for something odd', cost: { scrap: 22 }, out: { say: '{guest} unwraps it from a towel and will not say where it came from.', card: 1 } },
    { t: 'Trade fuel for something odd', cost: { fuel: 18 }, out: { say: '{guest} pours your fuel into a lemonade bottle and hands you a parcel.', card: 1 } },
    { t: 'Swap stories and go', out: { say: 'You hear which roads are bad. Somebody presses a few shells into your hand.', ammo: 4 } }] },
  bitten: { at: 'yard', title: 'A quiet word', face: 'medkit', text: '{who} has been wearing long sleeves for three days. The bite is small, and it is not from a dog. “Please do not tell the others,” {who} says.', choices: [
    { t: 'Sit up all night playing pairs with {who}', risk: 'You could lose {who}', k: 'medic', check: [7, 12], ok: { say: 'By dawn {who} is beating you. The marks have not spread. You look at your own arm, and say nothing.', memory: 1 }, bad: { say: 'Around four in the morning {who} asks who you are, and walks out of the gate.', lose: 1 } },
    { t: 'Keep the secret', out: { say: 'You shake hands on it. {who} works twice as hard the next day.', scrap: 14, flag: 'secret' } },
    { t: 'Tell everyone', out: { say: 'There is shouting. {who} leaves before breakfast, and takes nothing.', lose: 1 } }] },
  ford: { at: 'road', title: 'The flooded ford', face: 'barrel', text: 'The river is over the road. {who} throws in a stone and does not like the sound it makes. The horde is an hour behind you.', choices: [
    { t: 'Drive across, marker to marker', k: 'driver', check: [6, 11], ok: { say: 'Water comes over the bonnet, and then it does not. The horde will have to walk round.', perk: { lead: 30 } }, bad: { say: 'You lose the line halfway. The river takes a door and half of what was behind it.', truck: -20, scrap: -8 } },
    { t: 'Build a raft of scrap', cost: { scrap: 14 }, out: { say: 'It is ugly and it floats. You collect two fuel drums that were doing the same.', fuel: 24 } },
    { t: 'Go round by the hills', cost: { fuel: 16 }, out: { say: 'There is a family walking the hill road. One of them asks for a lift.', join: 1 } }] },
  convoy: { at: 'road', title: 'The army convoy', face: 'turret', text: 'Eleven army trucks stand nose to tail with their doors open. Nobody is in them. The last one has a locked weapons rack.', choices: [
    { t: 'Work out the rack’s code', k: 'gunner', check: [7, 12], ok: { say: 'It clicks open. {who} whistles.', ammo: 14, perk: { turrets: 1 } }, bad: { say: 'The alarm works better than anything else in the valley. You leave at speed.', ammo: -8 } },
    { t: 'Take the tyres and tools', out: { say: 'You are quick about it, and the truck is better for it.', truck: 25, scrap: 8 } },
    { t: 'Read the driver’s log', out: { say: 'The last page says: “Orders are to turn round at the hill. The voice said not to stop.”', fuel: 10 } }] },
  choir: { at: 'yard', title: 'The choir', face: 'pair', text: 'Nine people have been hiding in {place} since the start. Every evening they sit in a ring and name each other, twice round. {guest} asks if you want to join in.', choices: [
    { t: 'Learn all nine names', k: 'spotter', check: [7, 12], ok: { say: 'You get every one. They have not had a new voice in a year. Three of them pack a bag.', join: 3 }, bad: { say: 'You call one of them by the name of somebody they buried. The ring breaks up early.', ammo: -4 } },
    { t: 'Give them ammo to hold on', cost: { ammo: 8 }, out: { say: '{guest} gives you something in return. It was the choirmaster’s.', card: 1 } },
    { t: 'Listen from the door', out: { say: 'You sleep better than you have in weeks. So does the engine: somebody has mended it.', truck: 20 } }] },
  tape: { at: 'yard', late: 1, title: 'The tape player', face: 'mag', text: '{who} finds a tape player in {place}. There is a cassette in it with a number on the label, in handwriting you would know anywhere, because it is yours.', choices: [
    { t: 'Play it, and answer it', k: 'medic', check: [8, 14], ok: { say: 'You answer every pair a moment before the voice does. Then the voice says your name.', memory: 1, scrap: 10 }, bad: { say: 'It speeds up, or you slow down. The tape snaps. {who} has gone to stand outside.', scrap: -8 } },
    { t: 'Copy the pairs down for the others', out: { say: 'People pass the page around. Somebody pins it to the fence, and the watch goes easier that night.', perk: { turrets: 1 } } },
    { t: 'Burn it', out: { say: 'It takes a long time to catch. Nobody asks.', ammo: 6 } }] },
  orphans: { at: 'any', title: 'The two torches', face: 'guest', text: 'Two torches are flashing from an upstairs window, one after the other. {guest} is up there with a rope that is too short, and there are walkers on the stairs.', choices: [
    { t: 'Time the climb between the walkers', k: 'scout', check: [6, 11], ok: { say: 'Up, across, and down again. {guest} and a friend land on the truck, laughing at nothing.', join: 2 }, bad: { say: 'You get the count wrong. You reach {guest}, but it is a fight all the way out.', join: 1, ammo: -9 } },
    { t: 'Clear the stairs', cost: { ammo: 9 }, out: { say: 'It is loud and it works.', join: 2 } },
    { t: 'Throw up a longer rope', cost: { scrap: 8 }, out: { say: '{guest} climbs down and points at the friend’s window. It is dark. You bring {guest} away.', join: 1 } }] },
  // Consequences: these replace the random pick when an earlier choice set the flag
  thiefback: { at: 'yard', flag: 'refused', from: 'stranger', face: 'guest', title: 'The thief', text: '{who} catches somebody in the stores with an armful of your ammo. It is {guest}, the stranger you left outside the first gate. The bite has healed. It was a dog after all.', choices: [
    { t: 'Apologise, and mean it', k: 'medic', check: [7, 12], ok: { say: 'It takes most of the night. {guest} stays, and shows you a stash hidden behind {place}.', join: 1, ammo: 12 }, bad: { say: 'You cannot even remember what you said at the gate. {guest} can, and leaves with the ammo.', ammo: -8 } },
    { t: 'Let {guest} keep the ammo and go', cost: { ammo: 6 }, out: { say: '{guest} nods. It is not forgiveness, but the horde seems slow to find you after that.', perk: { lead: 20 } } },
    { t: 'Throw {guest} out again', out: { say: 'By morning the truck has a hole in its tank.', fuel: -20 } }] },
  busback: { at: 'hill', flag: 'bus', from: 'bus', face: 'guest', title: 'The passengers', text: 'There are people on Radio hill already. They got themselves out of a coach in a ditch, and {guest} remembers your truck driving away.', choices: [
    { t: 'Tell them exactly what happened', k: 'spotter', check: [8, 14], ok: { say: 'You leave nothing out. {guest} is quiet, then says the hill needs every hand it can get.', join: 3 }, bad: { say: 'Your story does not hold together. They take the best scrap and go down the far side.', scrap: -15 } },
    { t: 'Give them supplies for the road', cost: { scrap: 15 }, out: { say: 'They take the bags without a word. One of them stays.', join: 1 } },
    { t: 'Say nothing', out: { say: 'They leave before dark. You hold the hill alone.' } }] },
  secret: { at: 'yard', flag: 'secret', from: 'bitten', title: 'What you kept quiet', face: 'medkit', text: 'The bite you kept quiet about has reached the shoulder. The person who trusted you has stopped answering to any name. Everyone has worked out that you knew.', choices: [
    { t: 'Read out pairs until something answers', k: 'medic', check: [7, 12], ok: { say: '“River,” says a voice from the corner. “River, river.” They will never be quite well, but nobody has to dig tonight. People saw you try.', memory: 1, ammo: 6 }, bad: { say: 'Nothing answers. One of the others packs up and leaves with half the shells.', lose: 1, ammo: -6 } },
    { t: 'Admit it, and share out your own supplies', cost: { scrap: 16 }, out: { say: 'It does not fix anything. People do start talking to you again.' } },
    { t: 'Say you did not know', out: { say: 'Nobody argues. Somebody has let down two of your tyres.', truck: -15, fuel: -10 } }] },
  friend: { at: 'hill', flag: 'helped', from: 'stranger', face: 'guest', title: 'A familiar face', text: 'Headlights on the hill road. It is {guest}, the stranger you gave supplies to at the first gate, with a van full of people. “I said I would remember.”', choices: [
    { t: 'Ask them to stand on the fence with you', out: { say: 'They spread out along the wall as if they had always been there.', join: 3 } },
    { t: 'Ask them for what is in the van', out: { say: 'They unload crate after crate, wish you luck and go to warn the next town.', ammo: 18, scrap: 25 } }] }
};
const CHECK_FACES = [['gear', 'scrap'], ['can', 'fuel'], ['medkit', 'health'], ['gem', 'people'], ['watch', 'turret'], ['shells', 'ammo'], ['tyre', 'scrap'], ['shield', 'fix'], ['bow', 'health'], ['bills', 'ammo']];
const checkFace = CHECK_FACES.map(([k, kind]) => cardFace(k, kind));

// ---------- Choosing ----------
// Encounters fall after these yards, and at the end of the roads into these columns
const MEET = { yard: [0, 1, 4, 6], road: [2, 3, 5, 7, 8] };
function encounter(next) {
  const col = C.step >> 1, road = !(C.step % 2), here = (road ? MEET.road : MEET.yard).includes(col); if (!here) return next();
  if (!C.ev || C.ev.slot !== C.step) {
    const at = !road && !col ? 'first' : road && col === LAST ? 'hill' : road ? 'road' : 'yard', all = Object.entries(EVENTS).filter(([id, e]) => (e.at === at || e.at === 'any' && at !== 'first' && at !== 'hill') && !C.seen.includes(id) && !(e.late && col < 4)), due = all.filter(([, e]) => e.flag && C.flags[e.flag]), open = all.filter(([, e]) => !e.flag);
    const from = due.length ? due : open; if (!from.length) return next(); const [id, e] = from[Math.random() * from.length | 0], mine = crewNow();
    C.seen.push(id); C.ev = { slot: C.step, id, guest: e.flag && C.flags[e.flag] !== true ? C.flags[e.flag] : newPerson(), who: mine[Math.random() * mine.length | 0]?.n || 'Someone' };
  }
  C.at = 'event'; store(C); mode = 'over'; show(null); const e = EVENTS[C.ev.id];
  const fill = t => t.replaceAll('{guest}', C.ev.guest.n).replaceAll('{who}', C.ev.who).replaceAll('{place}', placeHere()), poor = c => Object.entries(c.cost || {}).some(([k, n]) => C[k] < n);
  const note = c => [c.check && `Skill check: ${c.check[0]} pairs in ${moves(c)[0]} moves${moves(c)[1]}`, c.cost && 'Costs ' + list(Object.entries(c.cost).map(([k, n]) => `${n} ${k}`)), c.risk && fill(c.risk)].filter(Boolean).join('. ');
  // Memories you have recovered steady you, and the right person helps
  function moves(c) { const p = c.k && crewNow().find(p => p.k === c.k), m = C.mem >> 1; return [c.check[1] + m + (p ? 2 : 0), p ? ` (${p.n} is a ${SKILLS[c.k].name.toLowerCase()}: +2)` : c.k ? ` (a ${SKILLS[c.k].name.toLowerCase()} would give you 2 more)` : '']; }
  const pic = e.face === 'guest' ? folk[C.ev.guest.o][0] : icons[e.face];
  panel(`<div id="tale"><img alt="" src="${pic.toDataURL()}"><div><h1>${e.title}</h1><p>${fill(e.text)}</p></div></div><div id="choices">${e.choices.map((c, i) => `<button data-i="${i}" ${poor(c) ? 'disabled' : ''}>${fill(c.t)}${note(c) ? `<small>${note(c)}${poor(c) ? '. You do not have enough' : ''}</small>` : ''}</button>`).join('')}</div>${loadRow(`<span>${img(icons.survivor)}${plural(crewNow().length, 'survivor')}</span>`)}`, '', () => { }, true);
  $('go').remove(); $('box').focus({ preventScroll: true }); const shown = performance.now();
  for (const b of $('choices').children) b.onclick = () => {
    if (performance.now() - shown < 600 && !window.SIM) return; // a stray click left over from the fight
    const c = e.choices[+b.dataset.i]; for (const k in c.cost || {}) C[k] -= c.cost[k];
    if (!c.check) return settle(c.out, null);
    check(fill(c.t), [c.check[0], moves(c)[0]], ok => settle(ok ? c.ok : c.bad, ok));
  };
  function settle(o, passed) {
    const got = [], num = (k, n, w) => { const was = C[k]; C[k] = Math.max(0, k === 'fuel' ? Math.min(100, was + n) : was + n); const d = Math.round(C[k] - was); if (d) got.push(`${d > 0 ? '+' : ''}${d} ${w}`); };
    for (const k of ['scrap', 'ammo', 'fuel']) if (o[k]) num(k, o[k], k);
    if (o.truck) { C.side = C.side.map(v => Math.max(15, Math.min(100, v + o.truck))); got.push(`Truck ${o.truck > 0 ? '+' : ''}${o.truck}%`); }
    if (o.lose) { const p = C.folk.find(p => p.n === C.ev.who && p.at === 'crew'); if (p) { p.at = 'lost'; p.where = e.title; got.push(`${p.n} is gone`); } }
    if (o.join) { const names = []; for (let i = 0; i < o.join; i++) { const p = i || C.folk.some(q => q.n === C.ev.guest.n) ? newPerson() : C.ev.guest; C.folk.push({ n: p.n, o: p.o, k: p.k, at: 'crew' }); names.push(`${p.n} (${SKILLS[p.k].name.toLowerCase()})`); } got.push(`${list(names)} joined`); }
    if (o.flag) C.flags[o.flag] = ['bus', 'secret'].includes(o.flag) ? true : C.ev.guest;
    if (o.perk) for (const k in o.perk) { C.perk[k] = (C.perk[k] || 0) + o.perk[k]; got.push(k === 'turrets' ? `${plural(o.perk[k], 'free turret')} for the next yard` : `${o.perk[k]} m extra lead on the horde`); }
    if (o.card) { const id = offers(1)[0]; if (id) { gainCard(id); got.push(`Special card: ${cardName(id)}`); } else { C.scrap += 20; got.push('+20 scrap'); } }
    let back = ''; if (o.memory && C.mem < MEMORIES.length) { back = remember(); }
    C.tale.push(e.title); passed === false ? sfx.lost() : sfx.get(); C.at = 'told'; C.told = C.step; store(C);
    panel(`<h1>${passed === null ? e.title : passed ? 'You did it' : 'It went wrong'}</h1><p>${fill(o.say)}</p>${got.length ? `<ul class="got">${got.map(g => `<li>${g}</li>`).join('')}</ul>` : ''}${back}`, 'Go on', next);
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
