// Send feedback, shared by every prototype. The game sets window.PLAYTEST = { game, build, notes } before calling Playtest.open().
// Shows the tester everything it will send. If sending fails, the same text can be copied, so no report is lost.
(() => {
  // The web address of the Google Apps Script that writes to the feedback sheet. Empty means copy only.
  const ENDPOINT = 'https://script.google.com/macros/s/AKfycbzHAawFatCKL6pIum5gpiIQ2Tohc7qlLmteSZuKzoKJyhvIlH0WQE9rOLeMCMHJqGSAYA/exec';
  const P = () => window.PLAYTEST || {};
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const recall = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const keep = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

  // Minutes with the page in view, across visits, for this game and build.
  const clockKey = () => `playtest-seconds-${P().game}-${P().build}`;
  setInterval(() => { if (P().game && !document.hidden) keep(clockKey(), (+recall(clockKey()) || 0) + 10); }, 10000);

  const CSS = `#playtest{color-scheme:light;box-sizing:border-box;width:min(560px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;margin:auto;padding:20px;border:0;border-radius:10px;background:#fff;color:#1c1d22;font:400 16px/1.45 system-ui,sans-serif;text-align:left}
#playtest::backdrop{background:#000a}#playtest *{box-sizing:border-box;font-family:inherit;letter-spacing:normal;text-transform:none}
#playtest h2{font:700 22px/1.2 system-ui,sans-serif;margin:0 0 4px;color:inherit}#playtest p{margin:0 0 12px;color:#4d505c;font-size:15px}
#playtest label,#playtest legend{display:block;font-weight:600;margin:0 0 4px;padding:0;color:#1c1d22;font-size:16px}
#playtest textarea,#playtest input[type=text]{display:block;width:100%;margin:0 0 14px;padding:9px 10px;border:1px solid #868a99;border-radius:6px;background:#fff;color:#1c1d22;font-size:16px;line-height:1.4}
#playtest fieldset{border:0;margin:0 0 14px;padding:0;min-width:0}#playtest fieldset label{display:inline-flex;align-items:center;gap:6px;min-height:44px;margin:0 18px 0 0;font-weight:400}
#playtest input[type=radio]{width:18px;height:18px;margin:0;accent-color:#2447b8}
#playtest details{margin:0 0 14px;padding:0;border:0;background:none;box-shadow:none;color:#1c1d22}#playtest summary{cursor:pointer;min-height:32px;padding:0;background:none;color:#1c1d22;font-size:15px}#playtest pre{margin:6px 0 0;padding:10px;max-height:180px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;background:#f0f1f5;color:#1c1d22;font:13px/1.45 ui-monospace,monospace;border-radius:6px}
#playtest .row{display:flex;flex-wrap:wrap;gap:10px}#playtest button{min-height:44px;margin:0;padding:8px 18px;border:1px solid #868a99;border-radius:6px;background:#fff;color:#1c1d22;font-size:16px;font-weight:600;cursor:pointer;box-shadow:none}
#playtest button.main{background:#2447b8;border-color:#2447b8;color:#fff}#playtest button:disabled{opacity:.6;cursor:default}
#playtest :focus-visible{outline:3px solid #2447b8;outline-offset:2px}#playtest [hidden]{display:none!important}`;

  let box;
  function open() {
    if (box?.open) return;
    box?.remove();
    const p = P(), area = id => el('textarea', { id: `pt-${id}`, rows: 2, maxLength: 3000 });
    if (!document.getElementById('playtest-css')) document.head.append(el('style', { id: 'playtest-css', textContent: CSS }));
    let notes = ''; try { notes = String(p.notes?.() ?? '').slice(0, 12000); } catch (e) { notes = `The game could not write its notes: ${e.message}`; }
    const id = crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`, minutes = Math.round((+recall(clockKey()) || 0) / 60);
    const fun = area('fun'), confusing = area('confusing'), name = el('input', { id: 'pt-name', type: 'text', maxLength: 80, value: recall('playtest-name') || '', autocomplete: 'nickname' });
    const radios = ['Yes', 'Maybe', 'No'].map(v => el('label', {}, el('input', { type: 'radio', name: 'pt-again', value: v }), v));
    const report = () => ({ id, game: p.game, build: p.build, name: name.value.trim(), fun: fun.value.trim(), confusing: confusing.value.trim(),
      again: box.querySelector('[name=pt-again]:checked')?.value || '', minutes, screen: `${innerWidth}x${innerHeight}`, browser: navigator.userAgent.slice(0, 300), notes });
    const asText = () => { const r = report(); return [`${r.game}, build ${r.build}`, `Name: ${r.name || 'not given'}`, `Fun: ${r.fun || '-'}`, `Confusing: ${r.confusing || '-'}`, `Play again: ${r.again || '-'}`, `Minutes: ${r.minutes}`, `Screen: ${r.screen}`, `Browser: ${r.browser}`, '', r.notes || 'No game notes.'].join('\n'); };
    const pre = el('pre', { tabIndex: 0 }), status = el('p'), send = el('button', { type: 'submit', className: 'main', textContent: ENDPOINT ? 'Send' : 'Copy feedback' });
    status.setAttribute('role', 'status');
    const copyBtn = el('button', { type: 'button', textContent: 'Copy instead', hidden: true }), close = el('button', { type: 'button', textContent: 'Cancel' });
    const by = (id, text, input) => [Object.assign(el('label', { textContent: text }), { htmlFor: `pt-${id}` }), input];
    const more = el('details', {}, el('summary', { textContent: 'See everything this sends' }), pre);
    const form = el('form', {}, ...by('fun', 'What was fun?', fun), ...by('confusing', 'What was confusing or frustrating?', confusing),
      el('fieldset', {}, el('legend', { textContent: 'Would you play again?' }), ...radios), ...by('name', 'Your name (optional)', name), more, status, el('div', { className: 'row' }, send, copyBtn, close));
    const heading = el('h2', { id: 'pt-title', textContent: 'Send feedback' });
    box = el('dialog', { id: 'playtest' }, heading, el('p', { textContent: `${p.game}, build ${p.build}. Your game is safe behind this.` }), form);
    box.setAttribute('aria-labelledby', 'pt-title');
    const refresh = () => { pre.textContent = asText(); };
    form.addEventListener('input', refresh);
    for (const t of ['keydown', 'keyup', 'keypress', 'input', 'change', 'click', 'pointerdown']) box.addEventListener(t, e => e.stopPropagation());
    close.onclick = () => box.close();
    const copy = async () => {
      refresh(); more.open = true;
      try { await navigator.clipboard.writeText(asText()); status.textContent = 'Copied. Paste it in a message to whoever sent you the game.'; }
      catch { getSelection().selectAllChildren(pre); status.textContent = 'Your browser blocked copying. The text above is selected, so copy it by hand.'; }
      close.textContent = 'Close';
    };
    copyBtn.onclick = copy;
    form.onsubmit = async e => {
      e.preventDefault();
      if (name.value.trim()) keep('playtest-name', name.value.trim());
      if (!ENDPOINT) return copy();
      send.disabled = true; status.textContent = 'Sending…';
      const stop = new AbortController(), late = setTimeout(() => stop.abort(), 20000);
      try {
        // Plain text keeps this a simple request, which Apps Script can answer without a preflight.
        const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(report()), signal: stop.signal });
        const said = await res.json(); if (!said.ok) throw new Error(said.error || 'refused');
        heading.textContent = 'Thank you'; form.replaceChildren(el('p', { textContent: 'Your feedback was sent.' }), el('div', { className: 'row' }, close)); close.textContent = 'Back to the game'; close.focus();
      } catch { status.textContent = 'That didn’t send. Try again, or copy it and paste it in a message to whoever sent you the game.'; send.disabled = false; copyBtn.hidden = false; }
      finally { clearTimeout(late); }
    };
    document.body.append(box); refresh(); box.showModal(); fun.focus();
  }
  window.Playtest = { open };
})();
