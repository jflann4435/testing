// Send feedback, and the notes that go with it: a short summary of the campaign so far.
function feedbackButton() { return alt('Send feedback', () => window.Playtest.open()); }
function playtestNotes() {
  const lead = p => p === 'you' ? 'the player' : PEOPLE[p]?.n || p, pct = (a, b) => b ? `${Math.round(a / b * 100)}%` : 'none yet', who = a => a.length ? names(a) : 'nobody', R = G.now, O = G.opts;
  const said = log => log.map(l => `- ${STOPS[l.at].n}: ${l.t}${l.passed == null ? '' : l.passed ? ' (passed)' : ' (failed)'}`);
  const out = ['ZOMBIE MATCH PLAYTEST NOTES', 'Part: the campaign.', `Roads finished: ${G.order.length} of ${ROAD_IDS.length}.${G.name ? ' The country has been founded.' : ''}`];
  const set = [O.skip !== 'play' && `match games skipped (${O.skip})`, O.plain && 'plain boards everywhere', O.quiet && 'reminders to build switched off'].filter(Boolean); if (set.length) out.push(`Testing tools in use: ${set.join(', ')}.`);
  const A = AUDIO.state(); out.push(A.muted ? 'Sound: switched off.' : `Sound: music at ${Math.round(A.set.music * 100)}%, effects at ${Math.round(A.set.fx * 100)}%${A.song ? `. Music playing now: ${A.song}` : ''}.`);
  for (const id of G.order) {
    const r = G.runs[id]; out.push('', `${ROADS[id].n}${r.times > 1 ? `, played ${r.times} times` : ''}`, `- Led by ${lead(r.lead)}. Ending: ${ENDS[ROADS[id].gives][r.end]?.[0] || r.end}.`, `- ${num(r.towns.length, 'town')} held. Left behind: ${who(Object.keys(r.left))}. Lost: ${who(Object.keys(r.lost))}.`, ...said(r.log));
  }
  if (R) {
    const T = R.truck; out.push('', `Now on ${ROADS[R.road].n}, stop ${R.path.length || 1} of 5, ${STOPS[R.at].n}`, `- Led by ${lead(R.lead)}, with ${who(R.crew)}. Lost: ${who(Object.keys(R.lost))}.`,
      `- Supplies ${R.supplies}, scrap ${T.scrap}, ammo ${T.ammo}, fuel ${Math.round(T.fuel)}. Truck sides ${T.side.map(Math.round).join(', ')}.`,
      `- Fights: ${mmss(T.time)} in wins, ${T.pairs} pairs, ${pct(T.pairs, T.tries)} accuracy, best streak ${T.best}, tried again ${T.again} times.`, ...said(R.log));
    if (live && (mode === 'play' || mode === 'paused')) out.push(`- In a fight right now: ${live === Yard ? 'a siege' : 'a drive'}, ${mmss(live.G?.t || 0)} in.`);
  }
  return out.join('\n');
}
window.PLAYTEST = { game: 'Zombie Match', build: 'campaign 4', notes: playtestNotes };
