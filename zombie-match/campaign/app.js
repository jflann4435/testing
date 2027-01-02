// The campaign's screens. The story's rules are in engine.js, and the fights are run by fight.js.
let G = null;
const KEY = 'zm-campaign', save = () => { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch { } };
const saved = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s?.v === 1 && s.runs ? s : null; } catch { return null; } };
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const listOf = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1), names = a => listOf(a.map(p => PEOPLE[p].n)), num = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const the = t => t.replace(/^The /, 'the '), jobOf = p => PEOPLE[p].job.toLowerCase() === PEOPLE[p].skill ? PEOPLE[p].job : `${PEOPLE[p].job} (${PEOPLE[p].skill})`;
const SKILLNAME = { medic: 'medic', mechanic: 'mechanic', scout: 'scout', gunner: 'gunner', spotter: 'spotter', driver: 'driver' };
const dots = d => `<span class="pips" role="img" aria-label="Difficulty ${d} of 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= d ? 'on' : ''}"></i>`).join('')}</span>`;
let shownAt = 0;
// Every screen: html, an optional main button, and click handlers by data-do
function screen(html, main, act, on = {}, cls = 'wide') {
  if (live) show(null); mode = 'over'; save(); panel(html, main || '', act || (() => { }), true); $('box').className = 'wide ' + cls; if (!main) $('go').remove(); shownAt = performance.now(); const box = $('box'); box.focus({ preventScroll: true });
  box.querySelectorAll('[data-do]').forEach(b => b.onclick = () => { const [k, v] = b.dataset.do.split(':'); on[k]?.(v, b); });
}
const early = () => performance.now() - shownAt < 250; // a stray second click from the screen before
const paras = (ps, first = '') => ps.map((p, i) => `<p class="${p.why && G.opts.why ? 're' : ''}">${p.why && G.opts.why ? `<span class="why">${p.why}</span>` : ''}${p.t}</p>`).join('');

// The big map, with a name on a ribbon at the end of each road. A name is a button when that road can be driven
function country(can) {
  const at = ([x, y]) => `left:${x / MW * 100}%;top:${y / MH * 100}%`;
  return `<div id="country"><img alt="Map of the country, with five roads leading out of the scrap yard" src="${drawMap(G)}"><span class="ribbon" style="${at(YARD_SIGN)}">${G.runs.high?.end === 'flood' ? 'The lake' : 'The scrap yard'}</span>${ROAD_IDS.map(id => can(id) ? `<button class="ribbon" style="${at(SIGNS[id])}" data-do="go:${id}" aria-label="${isDone(G, id) ? 'Replay' : 'Drive'} ${ROADS[id].n.replace('The', 'the')} to ${ROADS[id].dest}">${ROADS[id].dest}</button>` : `<span class="ribbon ${isOpen(G, id) ? '' : 'off'}" style="${at(SIGNS[id])}">${ROADS[id].dest}</span>`).join('')}</div>`;
}
// ---------- Home: the country, and the five roads out of the scrap yard ----------
function home() {
  const n = G.order.length, w = world(G.order.map(r => G.runs[r])), R = G.now, all = allDone(G);
const card = id => {
    const D = ROADS[id], r = G.runs[id], open = isOpen(G, id), first = open && !r && !R;
    const state = r ? `${ENDS[D.gives][r.end][0]}. ${id === 'valley' ? '' : `Led by ${PEOPLE[r.lead].n}. `}${r.times > 1 ? `Played ${r.times} times.` : ''}` : open ? D.pitch : `Finish ${ROADS[D.after].n.replace('The', 'the')} to open this.`;
    const btn = R ? (R.road === id ? `<button class="first" data-do="resume">Continue</button>` : '') : open ? `<button class="${first ? 'first' : ''}" data-do="go:${id}">${r ? 'Replay' : 'Set out'}</button>` : '';
    return `<div class="road ${r ? 'done' : open ? '' : 'off'}"><b>${D.n}</b><span>To ${D.dest.replace('The ', 'the ')} ${dots(D.diff)}</span><span>${state}</span>${btn}</div>`;
  };
  const lean = (a, b, v, max) => `<div class="lean"><span>${a}</span><div role="img" aria-label="${v < 0 ? a : v > 0 ? b : 'Balanced'}"><i style="left:${50 + Math.max(-1, Math.min(1, v / max)) * 48}%"></i></div><span>${b}</span></div>`;
  const left = Object.keys(w.left);
  screen(`${country(id => isOpen(G, id) && !R)}
  <h1>${n ? 'Five Roads' : 'Zombie Match'}</h1>${n || R ? '' : '<p>You woke up in a scrap yard with an old bite on your arm and no name. Match pairs to hold the fence and feed the truck, and decide what gets rebuilt. One road takes about 20 minutes, and it saves between fights.</p>'}
  ${all ? `<div class="skip"><p><b>All five roads are finished.</b> The country is ready to be founded. You can also replay any road first, and change what it becomes.</p></div>` : n && !R ? `<p>${RADIO[w.ends.voice]}</p>` : ''}
  <div class="roads">${ROAD_IDS.map(id => ROADS[id]).sort((a, b) => a.row - b.row).map(D => card(ROAD_IDS.find(i => ROADS[i] === D))).join('')}</div>
  ${n ? `<h2>The country so far</h2><div class="facts2">${Object.entries(INSTITUTIONS).map(([k, id]) => w.ends[k] ? `<div><b>${ENDS[k][w.ends[k]][0]}</b>${LIVES[k][w.ends[k]]}</div>` : `<div class="none">Not decided yet: ${ROADS[id].what}</div>`).join('')}
  <div><b>${num(w.towns.length, 'town')} held</b>${w.towns.length ? listOf(w.towns.map(t => the(t.n))).replace(/^./, c => c.toUpperCase()) : 'Nobody has stayed anywhere yet'}</div><div><b>${left.length ? 'Left behind' : 'Nobody left behind'}</b>${left.map(p => `${PEOPLE[p].n} (${the(w.left[p].where)})`).join(', ')}${Object.keys(w.lost).length ? `<br>Lost: ${names(Object.keys(w.lost))}` : ''}</div></div>
  ${lean('Guarded', 'Open', w.o - RULES.shape.oMid * n / 5, 9)}${lean('Moving on', 'Remembering', w.m - RULES.shape.mMid * n / 5, 9)}` : ''}
  <div id="soundrow"></div>
  <details id="lab"><summary>Testing tools</summary><div class="tools">
   <button data-do="skip">${{ play: 'Match games: played', ask: 'Match games: skipped, and you choose the result', win: 'Match games: skipped, and they always go well', dice: 'Match games: skipped, and decided by dice' }[G.opts.skip]}</button><button data-do="show">${G.opts.show ? 'Skip buttons in fights: shown' : 'Skip buttons in fights: hidden'}</button><button data-do="plain">${G.opts.plain ? 'Boards: plain pairs everywhere' : 'Boards: special boards in some places'}</button><button data-do="why">${G.opts.why ? 'Labels showing which past choice caused a scene: on' : 'Labels showing which past choice caused a scene: off'}</button><button data-do="test">Play a test siege</button><button data-do="nudge">${G.opts.quiet ? 'Reminders to build in sieges: off' : 'Reminders to build in sieges: on'}</button><button data-do="guide">${guideDue() ? 'First-time guide: shown in the next siege' : 'First-time guide: already seen'}</button>
   ${R || all ? '' : '<button data-do="auto">Play the next road for me</button><button data-do="rest">Play all the remaining roads for me</button>'}${R ? '<button data-do="quit">Abandon this run</button>' : ''}${n || R ? '<button data-do="wipe">Erase everything</button>' : ''}<p id="labsay"></p></div></details>`,
    all && !R ? (G.name ? 'See the country again' : 'Found the country') : '', found, {
    resume: play, go: chooseLead, skip: () => { const o = ['play', 'ask', 'win', 'dice']; G.opts.skip = o[(o.indexOf(G.opts.skip) + 1) % 4]; lab(); }, show: () => { G.opts.show = !G.opts.show; lab(); }, plain: () => { G.opts.plain = !G.opts.plain; lab(); }, test: testSiege, nudge: () => { G.opts.quiet = !G.opts.quiet; lab(); }, guide: () => { (G.taught ||= {}).guide = guideDue() ? 1 : 'on'; lab(); }, why: () => { G.opts.why = !G.opts.why; lab(); },
    auto: () => { autoplay(G, next()); G.last = null; lab(); }, rest: () => { while (!allDone(G)) autoplay(G, next()); home(); }, quit: () => { G.now = null; home(); },
    wipe: (_, b) => { if (b.dataset.sure) { const o = G.opts; G = newGame(); G.opts = o; home(); } else { b.dataset.sure = 1; b.textContent = 'Really erase every road?'; } }
  }, 'home'); $('soundrow').append(AUDIO.controls()); $('lab').append(AUDIO.board());
  feedbackButton();
}
const next = () => ROAD_IDS.find(r => isOpen(G, r) && !isDone(G, r));
function lab() { const y = $('panel').scrollTop; home(); $('lab').open = true; $('panel').scrollTop = y; }

// ---------- Who drives this time ----------
function chooseLead(road) {
  if (ROADS[road].lead) { setOut(G, road); return play(); }
  const { all, leads, w } = candidates(G, road), old = G.runs[road]; let lead = null, crew = [];
  const card = (p, on, act) => `<button data-do="${act}:${p}" aria-pressed="${on}"><img alt="" src="${facePic(p)}"><span><b>${PEOPLE[p].n}</b>${jobOf(p)}. ${w.left[p] ? `Stayed at ${w.left[p].where.replace(/^The /, 'the ')}.` : PEOPLE[p].spare ? 'Has been at the scrap yard all along.' : 'Came back to the scrap yard.'}${act === 'lead' ? ` ${PEOPLE[p].loss}<em>${PEOPLE[p].perk}</em>` : ''}</span></button>`;
  const paint = () => {
    const rest = all.filter(p => p !== lead);
    screen(`<h1>${ROADS[road].n}</h1>${old ? `<p>You are replaying this road. The world is as it was the first time, and this run will replace the old one${old.lead ? `, which ${PEOPLE[old.lead].n} led` : ''}. Later roads keep their own choices.</p>` : ''}<h2>Who will you play as?</h2><p>These are the people who were left behind. Each has a benefit of their own.</p><div class="who">${leads.map(p => card(p, p === lead, 'lead')).join('')}</div>
    ${lead && rest.length ? `<h2>Who rides with ${PEOPLE[lead].n}? Pick up to two.</h2><div class="who">${rest.map(p => card(p, crew.includes(p), 'crew')).join('')}</div>` : ''}`, lead ? `Set out as ${PEOPLE[lead].n}` : '', () => { setOut(G, road, lead, crew); play(); }, {
      lead: p => { const y = $('panel').scrollTop; lead = p; crew = crew.filter(q => q !== p); paint(); $('panel').scrollTop = y; }, crew: p => { const y = $('panel').scrollTop; crew = crew.includes(p) ? crew.filter(q => q !== p) : [...crew, p].slice(-2); paint(); $('panel').scrollTop = y; } });
    alt('Back', home);
  }; paint();
}

// ---------- A run ----------
const top5 = R => `${ROADS[R.road].n}, stop ${R.path.length || 1} of 5`;
const bar = R => `<div class="bar"><span>${top5(R)}</span><span class="${R.supplies < 2 ? 'low' : ''}"><img alt="" src="${icons.box.toDataURL()}">${num(R.supplies, 'supply').replace('supplys', 'supplies')}</span><button data-do="home">Menu</button><span class="crew">${[R.lead, ...R.crew].map(p => `<img alt="${PEOPLE[p].n}" title="${PEOPLE[p].n}, ${SKILLNAME[PEOPLE[p].skill]}" src="${facePic(p)}">`).join('')}</span></div>`;
const pic = (R, night) => `<img class="pic" alt="" src="${scene(R.road, R.at, [R.lead, ...R.crew], night)}">`;
const mins = m => m % 1 ? `${Math.floor(m)}½ minutes` : num(m, 'minute');
const decide = p => G.opts.skip === 'play' ? null : G.opts.skip === 'win' ? true : G.opts.skip === 'dice' ? Math.random() < p : null;
function play() { const R = G.now; if (!R) return home(); ({ intro, map: roads, skip: fight, scene: tell, told, hold: stay, fire, fired, end })[R.phase](); }
const step = fn => (...a) => { if (early()) return; fn(...a); play(); };
function run(html, main, act, on = {}) { const R = G.now; screen(html, main, act && step(act), { home, ...on }); }

function intro() {
  const R = G.now, D = ROADS[R.road], w = worldFor(G), radio = R.road === 'valley' ? '' : `<p>${RADIO[w.ends.voice]}</p>`;
  run(`${pic(R)}${bar(R)}<h1>${D.n}</h1>${radio}${D.intro.map(t => `<p>${t.replaceAll('{me}', PEOPLE[R.lead].n)}</p>`).join('')}`, 'Begin', () => begin(G));
}
function roads(hl) {
  const R = G.now, D = ROADS[R.road], nx = nextStops(R); topUp(R); const kind = { siege: 'A fight, then a decision', talk: 'People, and a decision', boss: 'The end of this road' };
  const at = id => { const [x, y] = SPOTS[R.road][id]; return `left:${x / RW * 100}%;top:${y / RH * 100}%`; }, lab2 = id => { const [x, y] = SPOTS[R.road][id], can = nx.some(s => s.id === id) || id === R.at; return `<span class="t ${can ? '' : 'dim'}" style="left:${x / RW * 100}%;top:${(y + 7) / RH * 100}%">${STOPS[id].n.replace('The ', '').replace(/^./, c => c.toUpperCase())}</span>`; };
  run(`${bar(R)}<h1>Where next?</h1><div id="rmap"><img alt="Map of ${D.n}" src="${roadMap(G, R)}">${D.cols.flat().map(lab2).join('')}${nx.map(s => `<button style="${at(s.id)}" data-do="to:${s.id}" aria-label="Go to ${STOPS[s.id].n}"></button>`).join('')}</div>
  <div id="choices">${nx.map(s => `<button data-do="to:${s.id}">${STOPS[s.id].n}<small>${kind[STOPS[s.id].k]}. ${s.drive ? 'You have to drive through the dead to get there' : 'The road there is quiet'}</small>${scouted(R, s)}</button>`).join('')}</div>${scoutRow(R, nx)}${loadRow(R)}`, '', null, { to: step(id => drive(G, id)), scout: step(() => scoutAhead(R, nx)) }); $('box').classList.add('home');
}
function tell() {
  const R = G.now, old = G.runs[R.road]?.log.find(l => l.at === R.at && l.beat === R.beat), opts = options(G), news = R.beat ? '' : R.news;
  const small = o => [o.check && `Skill check: ${o.check.pairs} pairs in ${o.check.moves} moves${o.check.helper ? ` (${o.check.helper} is a ${o.check.skill}: +${RULES.helpMoves})` : ` (a ${o.check.skill} would give you ${RULES.helpMoves} more)`}`, o.cost && `Costs ${num(o.cost, 'supply').replace('supplys', 'supplies')}`, o.risk && `You could lose ${o.risk}`, o.who && `Only because ${PEOPLE[o.who].n} is here`, o.off].filter(Boolean).join('. ');
  run(`${pic(R)}${bar(R)}${R.beat ? '' : `<h1>${STOPS[R.at].n}</h1>`}${news ? `<p class="skip">${news}</p>` : ''}${paras(sceneText(G))}<div id="choices">${opts.map(o => `<button class="${o.who || o.why ? 'blue' : ''}" data-do="pick:${o.i}" ${o.off ? 'disabled' : ''}>${o.t}${small(o) ? `<small>${small(o)}</small>` : ''}${o.why && G.opts.why ? `<small class="last">${o.why}</small>` : ''}${old?.i === o.i ? '<small class="last">Your choice last time</small>' : ''}</button>`).join('')}</div>`, '', null, {
    pick: i => { if (early()) return; const o = opts.find(o => o.i === +i); if (!o.check) { choose(G, +i); return play(); } const auto = decide(o.check.helper ? .8 : .6); if (auto !== null) { choose(G, +i, auto); return play(); } G.opts.skip === 'play' ? playCheck(+i, o) : checkSkipped(+i, o); } });
}
function checkSkipped(i, o) {
  const R = G.now; run(`${pic(R)}${bar(R)}<h1>${o.t}</h1><div class="skip"><p><b>Skipped here: a skill check.</b> You would have to find ${o.check.pairs} pairs in ${o.check.moves} moves.</p></div><h2>How did it go?</h2><div class="pair"><button data-do="ok:1">You passed</button><button data-do="ok:">You failed${o.risk ? `<small>${o.risk} is at risk</small>` : ''}</button></div>`, '', null, { ok: step(v => choose(G, i, !!v)) }); alt('Choose something else', tell);
}
function told() {
  const R = G.now, t = R.told, two = STOPS[R.at].then && !R.beat;
  run(`${pic(R)}${bar(R)}<h1>${t.passed === null ? STOPS[R.at].n : t.passed ? 'You did it' : 'It went wrong'}</h1><p>${t.say}</p>${t.extra ? `<p>${t.extra}</p>` : ''}${t.got.length ? `<ul class="got">${t.got.map(g => `<li>${g}</li>`).join('')}</ul>` : ''}`, two || !R.end ? 'Go on' : 'The end of the road', () => onward(G));
}
function stay() {
  const R = G.now, must = mustStay(R), n = STOPS[R.at].n, old = G.runs[R.road], was = old && Object.keys(old.left).find(p => old.left[p] === n);
  run(`${pic(R)}${bar(R)}<h1>${must ? 'Somebody has to hold the gate' : 'Does anybody stay?'}</h1><p>${must ? `You cannot all go. Whoever stays keeps ${n.replace('The ', 'the ')} standing.` : `If somebody stays, ${n.replace('The ', 'the ')} becomes a town, and sends supplies to every later road.`} The people you leave behind are the ones you can play as later.</p><div class="who">${R.crew.map(p => `<button data-do="stay:${p}"><img alt="" src="${facePic(p)}"><span><b>${PEOPLE[p].n}</b>${jobOf(p)}${was === p ? '<em>Stayed here last time</em>' : ''}</span></button>`).join('')}</div>`, must ? '' : 'Everybody rides on', () => hold(G, null), { stay: step(p => hold(G, p)) });
}
function fire() {
  const R = G.now, who = talkers(G);
  run(`${pic(R, 1)}${bar(R)}<h1>The fire</h1><p>${who.length ? 'You stop for the night. The dead are a long way off, and for once there is nothing to match, mend or shoot. Who do you sit with?' : 'You stop for the night. Everybody here has said what they needed to say, some other time, by some other fire. You listen to the wood.'}</p><div class="who">${who.map(p => `<button data-do="sit:${p}"><img alt="" src="${facePic(p)}"><span><b>${p === R.lead ? `${PEOPLE[p].n} (you)` : PEOPLE[p].n}</b>${PEOPLE[p].loss}</span></button>`).join('')}</div>`, who.length ? '' : 'Sleep', () => sleep(G), { sit });
  if (who.length) alt('Say goodnight', step(() => sleep(G)));
}
function sit(p) {
  const P = PEOPLE[p], old = G.runs[G.now.road]?.arcs[p]; run(`${pic(G.now, 1)}${bar(G.now)}<h1>${P.n}</h1><p>${P.fire}</p><div id="choices">${['keep', 'go'].map(k => `<button data-do="say:${k}">${P[k][0]}${old === k ? '<small class="last">Your choice last time</small>' : ''}</button>`).join('')}</div>`, '', null, { say: step(k => talk(G, p, k)) });
}
function fired() { const { p, how } = G.now.fired; run(`${pic(G.now, 1)}${bar(G.now)}<h1>${PEOPLE[p].n}</h1><p>${PEOPLE[p][how][1]}</p>`, 'Sleep', () => sleep(G)); }
function end() {
  const R = G.now, D = ROADS[R.road], s = STOPS[R.at], left = Object.keys(R.left), lost = Object.keys(R.lost), again = isDone(G, R.road);
  const opens = ROAD_IDS.filter(r => ROADS[r].after === R.road && !again);
  run(`${pic(R)}${bar(R)}<h1>${ENDS[D.gives][R.end][0]}</h1><p>${s.after}</p>
  <div class="facts2"><div><b>${num(R.towns.length, 'new town')}</b>${listOf(R.towns.map(t => the(t.n))).replace(/^./, c => c.toUpperCase()) || 'Nobody stayed anywhere'}</div><div><b>Left behind</b>${left.map(p => `${PEOPLE[p].n}, ${R.left[p].replace(/^The /, 'the ')}`).join('; ') || 'Nobody'}</div><div><b>Lost</b>${names(lost) || 'Nobody'}</div><div><b>The fighting</b>${R.truck.time ? `${mmss(R.truck.time)} in fights you won, ${num(R.truck.pairs, 'pair')} matched, ${R.truck.tries ? Math.round(R.truck.pairs / R.truck.tries * 100) : 0}% accuracy, ${R.truck.again ? num(R.truck.again, 'fight') + ' tried again' : 'nothing tried twice'}` : 'Every fight was skipped'}</div></div>
  <details><summary>What you decided</summary><ul class="log">${R.log.map(l => `<li><b>${STOPS[l.at].n}:</b> ${l.t}${l.passed === null ? '' : l.passed ? ' (passed)' : ' (failed)'}</li>`).join('')}</ul></details>
  ${opens.length ? `<div class="skip"><p><b>${opens.length === 1 ? 'A new road is open' : 'Two new roads are open'}.</b> ${listOf(opens.map(r => ROADS[r].n))}. You will play as somebody who was left behind.</p></div>` : ''}`, 'Back to the map', () => { finish(G); }); feedbackButton();
}

// ---------- The founding ----------
function found() {
  const N = nation(G), w = N.w, you = N.people.find(x => x.p === 'you'), others = N.people.filter(x => x.p !== 'you');
  screen(`${country(() => false)}<div class="nation"><p>Two years after the scrap yard, somebody says that it ought to have a name. After a long argument, it does.</p><h1>${N.n}</h1><p class="motto">“${N.motto}”</p><p>${N.text}</p></div>
  <h2>How people live</h2><div class="facts2">${N.lives.map(l => `<div><b>${l.title}</b>${l.t}</div>`).join('')}<div><b>${num(N.towns.length + 5, 'town')} on the map</b>${listOf(N.towns.map(t => t.by ? `${the(t.n)} (${PEOPLE[t.by].n})` : the(t.n))).replace(/^./, c => c.toUpperCase()) || 'Only the five at the ends of the roads'}</div></div>
  ${N.together.length ? `<h2>What it grew into</h2>${N.together.map(t => `<p>${t}</p>`).join('')}` : ''}
  <h2>The people in it</h2><div class="peeps">${others.map(x => `<div><img alt="" src="${facePic(x.p)}"><span><b>${PEOPLE[x.p].n}</b> ${x.t}</span></div>`).join('')}</div>
  ${N.lost.length ? `<h2>The people who are not</h2><div class="gone">${N.lost.map(x => `${PEOPLE[x.p].n}, ${x.where.replace(/^The /, 'the ')}. ${PEOPLE[x.p].n}, ${x.where.replace(/^The /, 'the ')}.`).join('<br>')}</div>` : ''}
  <h2>One more name</h2><p>${w.flags.inesPeace ? 'There is a first page to sign, and a space at the top. On Radio Hill, somebody unfolds a piece of card in a doctor’s handwriting. They read it, and then they read it again. So that was it, all along.' : 'There is a first page to sign, and a space at the top. The person on Radio Hill still does not have a name to put there. Nobody is left who can tell them. “Then pick one,” says the radio, to itself.'}</p>
  <form class="sign2"><input id="sig" maxlength="24" autocomplete="off" aria-label="The name of the Voice" placeholder="The name of the Voice" value="${esc(G.name)}"><button>Sign</button></form><div id="last"></div>`, '', null, {}, 'home');
  const last = () => { $('last').innerHTML = G.name ? `<div class="gone" style="margin-top:14px">“${esc(G.name)},” says the Voice, trying it out. And then again, because that is how it sticks. “${esc(G.name)}.”</div><p><b>${esc(G.name)}</b> ${you.t}</p>` : ''; };
  document.querySelector('.sign2').onsubmit = e => { e.preventDefault(); G.name = $('sig').value.trim(); save(); last(); $('last').scrollIntoView({ block: 'end' }); }; last(); alt('Back to the map', home); feedbackButton();
}

