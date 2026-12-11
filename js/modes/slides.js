// Slide Quest: teach from your own Google Slides or Canva deck on the big screen, and send a
// question to the iPads whenever you're ready. You click through the slides as usual; the
// "Ask a question" button pops the next question from the set. Points for right answers, with
// a bonus for answering fast and for streaks.

// Turn a share link into an embed link. Only Google Slides and Canva links are accepted, and only
// the parts we expect are kept, so a pasted link can't point the projector anywhere else.
export function embedURL(raw) {
  let u;
  try { u = new URL(String(raw || '').trim()); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  if (u.hostname === 'docs.google.com') {
    let m = u.pathname.match(/^\/presentation\/d\/e\/([\w-]{20,})\//);
    if (m) return { kind: 'Google Slides', src: `https://docs.google.com/presentation/d/e/${m[1]}/embed?start=false&loop=false&delayms=60000` };
    m = u.pathname.match(/^\/presentation\/d\/([\w-]{20,})(\/|$)/);
    if (m) return { kind: 'Google Slides', src: `https://docs.google.com/presentation/d/${m[1]}/embed?start=false&loop=false&delayms=60000` };
    return null;
  }
  if (u.hostname === 'www.canva.com' || u.hostname === 'canva.com') {
    const m = u.pathname.match(/^\/design\/([\w-]{6,})(?:\/([\w-]{6,}))?\//);
    if (m) return { kind: 'Canva', src: `https://www.canva.com/design/${m[1]}/${m[2] ? m[2] + '/' : ''}view?embed` };
    return null;
  }
  return null;
}

const POINTS = 500, SPEED = 500, STREAK = 100;

function slideHTML(ctx) {
  const e = embedURL(ctx.S.slUrl);
  if (!e) return `<div class="sl-empty"><div style="font-size:3rem">🖼️</div><p>No slides yet.</p><p class="muted">Paste a Google Slides or Canva link in the game settings, or just ask questions from here.</p></div>`;
  return `<iframe class="sl-frame" src="${ctx.esc(e.src)}" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" title="Your slides"></iframe>`;
}
function renderBoard(ctx) {
  const { $, esc, fmt } = ctx, el = $('#slBoard'); if (!el) return;
  el.innerHTML = `<h3>Top scores</h3>` + ctx.ranked().slice(0, 6).map((p, i) => `<div class="brow"><span>${i + 1}. ${esc(p.name)}</span><b>${fmt(p.score)}</b></div>`).join('');
}
function setPresenting(ctx, on) {
  const wrap = ctx.$('#slWrap'); if (wrap) wrap.classList.toggle('asking', !on);
  const btn = ctx.$('#slAsk'); if (btn) btn.hidden = !on;
}
// Wait on the slides until the teacher asks the next question.
function waitForAsk(ctx, label) {
  const btn = ctx.$('#slAsk');
  setPresenting(ctx, true);
  if (btn) btn.textContent = label;
  ctx.setStatus('🖼️ Teaching from your slides. Click <b>' + ctx.esc(label) + '</b> when you’re ready.');
  return new Promise(resolve => {
    const go = () => { setPresenting(ctx, false); ctx.setStatus(''); resolve(); };
    if (!btn) return go();
    btn.onclick = go;
    ctx.G.extra.ask = go; // test bots (and keyboard) can press it too
  });
}

export default {
  id: 'slides',
  rating: { learn: 5, fun: 2, why: 'Questions come right after you teach the slide they’re about, and everyone answers every one. Calm, no game board.' },
  name: 'Slide Quest',
  blurb: 'Teach from your own Google Slides or Canva deck on the big screen. Whenever you’re ready, send a question to the iPads. Points for right answers, with bonuses for speed and streaks.',
  scoreName: 'Points',
  scoreShort: 'pts',
  nextAfterReveal: true, // back to the slides after each answer, not a "Next question" button

  settings(ctx, el, persist) {
    const { S } = ctx;
    S.slUrl = S.slUrl || '';
    el.innerHTML = `<label style="flex:1 1 100%">Slides link <input id="slUrl" type="url" placeholder="Paste a Google Slides or Canva share link" style="width:100%"></label>
      <div class="muted" id="slHint" style="font-size:.8rem;flex:1 1 100%"></div>`;
    const inp = el.querySelector('#slUrl'), hint = el.querySelector('#slHint');
    const check = () => {
      const e = embedURL(inp.value);
      hint.textContent = !inp.value.trim() ? 'Optional. Google Slides: use a deck you can open in this browser. Canva: Share → “Public view link”.'
        : e ? `✓ ${e.kind} link. Your slides show on the big screen.` : '✗ That isn’t a Google Slides or Canva link.';
    };
    inp.value = S.slUrl; check();
    inp.oninput = () => { check(); S.slUrl = embedURL(inp.value) ? inp.value.trim() : ''; persist(); };
  },

  mount(ctx) {
    ctx.stage.innerHTML = `<div class="sl-wrap" id="slWrap"><div class="sl-main">${slideHTML(ctx)}
        <button class="btn primary big sl-ask" id="slAsk">❓ Ask the first question</button></div>
      <div class="card cboard sl-side" id="slBoard"></div></div>`;
    ctx.G.extra = { ask: null };
    renderBoard(ctx);
  },

  async start(ctx) {
    ctx.sfx('start');
    await ctx.intro(`<span style="color:var(--gold)">SLIDE QUEST</span><br><span style="font-size:.5em" class="muted">Watch the slides. Questions pop up on your iPad!</span>`, 2000);
    ctx.broadcast();
    // bots: in a try-out, ask by itself after a moment so the teacher can see how it flows
    if (ctx.players().every(p => p.bot)) ctx.later(() => ctx.G.extra.ask && ctx.G.extra.ask(), 4000);
    await waitForAsk(ctx, '❓ Ask the first question');
  },

  onQuestion(ctx) { setPresenting(ctx, false); },

  reveal(ctx, q, results) {
    const res = {};
    let right = 0;
    for (const r of results) {
      if (!r.correct) { if (!r.p.bot && r.a) res[r.p.id] = [r.a.c, 0, '']; continue; }
      right++;
      const gain = Math.round(POINTS + SPEED * (1 - r.frac) + (r.p.streak >= 2 ? STREAK * Math.min(5, r.p.streak - 1) : 0));
      r.p.score += gain;
      if (!r.p.bot) res[r.p.id] = [r.a.c, gain, `+${ctx.fmt(gain)} points${r.p.streak >= 2 ? ` · 🔥 ${r.p.streak} in a row` : ''}`];
    }
    renderBoard(ctx);
    const n = results.length;
    ctx.setRoundMsg(`<span class="${right * 2 >= n ? 'good' : 'bad'}">${right} of ${n} got it right</span>`);
    return { res, note: 'Watch the big screen for the next slide!', duration: 3000 };
  },

  async afterReveal(ctx) {
    if (ctx.G.qi + 1 >= ctx.G.qs.length) return; // last one: the normal "See results" button
    if (ctx.players().every(p => p.bot)) ctx.later(() => ctx.G.extra.ask && ctx.G.extra.ask(), 3000);
    await waitForAsk(ctx, `❓ Ask question ${ctx.G.qi + 2} of ${ctx.G.qs.length}`);
  },

  renderPlayers(ctx) { renderBoard(ctx); },
  addPlayer(ctx) { renderBoard(ctx); },

  endInfo(ctx) {
    const top = ctx.ranked()[0], total = ctx.G.qs.length, n = ctx.players().length;
    const avg = n ? Math.round((100 * ctx.players().reduce((a, p) => a + p.correct, 0)) / (n * Math.max(1, total))) : 0;
    return { win: null, title: top ? `🏆 ${top.name} wins!` : 'Slide Quest complete!', sub: `The class got ${avg}% of the questions right.` };
  },
};
