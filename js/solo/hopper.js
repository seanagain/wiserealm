// Sky Hopper: your hero runs across floating islands. Every island ends at a gap, and a question
// crate waits at the edge: a right answer builds a plank bridge, a wrong one sends you tumbling
// (lose a heart) and you try again with another question. Tap (or Space) to jump over rocks and
// grab stars on the way. The missed card comes back later, like the other study games.
import { CHOICE_STYLE } from '../common.js';

const W = 640, H = 300, GROUND = 228, HERO_X = 150, GAP = 130, GAPS = 12;
const GRAV = 1500, JUMP = 560, RUN = 150, RUN_MAX = 230;

export default {
  id: 'hopper',
  name: 'Sky Hopper',
  icon: '🏝️',
  blurb: 'Run and jump across floating islands. Answer the question crate at each gap to build a bridge!',

  run(ctx) {
    const { root, esc } = ctx;
    root.innerHTML = `<div class="sg-top"><span id="hoHearts"></span><span id="hoProg"></span><span id="hoScore"></span><button class="btn small" id="hoQuit">Finish</button></div>
      <div class="hopper" id="ho"><canvas width="${W}" height="${H}"></canvas><button class="hop-btn" id="hoJump" aria-label="Jump">JUMP</button></div>
      <div class="hop-panel" id="hoPanel"><div class="card sg-q" id="hoQ"></div><div class="p-choices sg-choices" id="hoChoices"></div></div>
      <div class="sg-feedback" id="hoFb"></div>`;
    const $ = s => root.querySelector(s);
    const cv = $('canvas'), g = cv.getContext('2d');

    // The hero picture from the student's own avatar.
    const heroImg = new Image(); let heroReady = false;
    if (ctx.hero) { heroImg.onload = () => (heroReady = true); heroImg.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(ctx.hero); }

    // ----- the world: islands with stars and rocks, a gap after each -----
    const islands = [];
    let x = 0;
    for (let i = 0; i <= GAPS; i++) {
      const len = i === 0 ? 520 : 420 + Math.random() * 260, isl = { x0: x, x1: x + len, stars: [], rocks: [], h: GROUND + (i % 3 === 1 ? -14 : i % 3 === 2 ? 10 : 0) };
      for (let s = isl.x0 + 160; s < isl.x1 - 110; s += 90 + Math.random() * 80) {
        if (Math.random() < 0.4 && s > isl.x0 + 260) isl.rocks.push({ x: s, hit: false });
        else isl.stars.push({ x: s, y: isl.h - 30 - (Math.random() < 0.5 ? 70 : 0), got: false });
      }
      islands.push(isl);
      x += len + GAP;
    }
    const clouds = Array.from({ length: 8 }, (_, i) => ({ x: i * 160 + Math.random() * 80, y: 20 + Math.random() * 90, s: 0.6 + Math.random() * 0.8 }));

    // ----- state -----
    const hero = { x: 40, y: GROUND, vy: 0, onGround: true, trip: 0 };
    let state = 'run', at = 0, score = 0, hearts = 3, streak = 0, q = null, locked = false, over = false, raf = 0, last = 0;
    let plank = 0, plankOk = false, fall = 0, msg = '', msgUntil = 0;
    const island = () => islands[at];

    const hud = () => {
      $('#hoHearts').textContent = '❤'.repeat(hearts) + '·'.repeat(Math.max(0, 3 - hearts));
      $('#hoProg').textContent = `Gap ${Math.min(at + 1, GAPS)} / ${GAPS}`;
      $('#hoScore').textContent = `${ctx.fmt(score)} pts`;
    };
    const say = (t, ms = 1600) => { msg = t; msgUntil = performance.now() + ms; };
    const panel = on => { $('#hoPanel').classList.toggle('waiting', !on); if (!on) { $('#hoQ').textContent = 'Tap the screen or press Space to jump. Grab the ⭐ and hop over rocks!'; $('#hoChoices').innerHTML = ''; } };

    const ask = () => {
      state = 'ask'; locked = false;
      q = ctx.question(ctx.next());
      $('#hoQ').textContent = q.prompt;
      $('#hoChoices').innerHTML = q.choices.map((c, k) =>
        `<button class="choice ${CHOICE_STYLE[k].cls}" data-c="${k}"><span class="ico">${CHOICE_STYLE[k].icon}</span><span>${esc(c)}</span></button>`).join('');
      $('#hoFb').innerHTML = '';
      panel(true);
    };
    const end = headline => { if (over) return; over = true; cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey); setTimeout(() => ctx.finish(score, headline), 900); };

    $('#hoChoices').addEventListener('click', e => {
      const btn = e.target.closest('.choice'); if (!btn || locked || state !== 'ask') return;
      locked = true;
      const k = +btn.dataset.c, ok = ctx.record(q.i, q.choices[k]);
      root.querySelectorAll('#hoChoices .choice').forEach((el, n) => { el.classList.toggle('right', n === q.correct); el.classList.toggle('dim', n !== q.correct && n !== k); });
      if (ok) {
        streak++; const pts = 100 + Math.min(10, streak) * 10; score += pts;
        $('#hoFb').innerHTML = `<b style="color:var(--good)">Correct! +${pts}</b> Building the bridge…`;
        plankOk = true; plank = 0; state = 'build';
      } else {
        streak = 0;
        $('#hoFb').innerHTML = `<b style="color:var(--bad)">Not quite.</b> The answer is <b>${esc(q.choices[q.correct])}</b>. Hold on…`;
        plankOk = false; plank = 0; state = 'build';
      }
      hud();
    });

    const jump = () => { if (state === 'run' && hero.onGround && !over) { hero.vy = -JUMP; hero.onGround = false; } };
    const onKey = e => { if ((e.key === ' ' || e.key === 'ArrowUp') && !e.target.matches('input, textarea')) { e.preventDefault(); jump(); } };
    document.addEventListener('keydown', onKey);
    $('#ho').addEventListener('pointerdown', e => { e.preventDefault(); jump(); });
    $('#hoQuit').onclick = () => { over = true; cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey); ctx.answered() ? ctx.finish(score, 'Adventure saved!') : ctx.quit(); };

    // ----- the game loop -----
    function step(dt, now) {
      const isl = island();
      if (state === 'run') {
        const speed = Math.min(RUN_MAX, RUN + at * 7) * (hero.trip > now ? 0.35 : 1);
        hero.x += speed * dt;
        // the edge of the island: stop at the crate and ask
        if (at < GAPS && hero.x >= isl.x1 - 26 && hero.onGround) { hero.x = isl.x1 - 26; ask(); }
        if (at >= GAPS && hero.x >= isl.x1 - 60) { state = 'done'; say('🏁 You crossed every gap!', 3000); end(hearts === 3 ? 'Flawless hop! 🏆' : 'You made it across! 🏝️'); }
        // rocks and stars
        for (const r of isl.rocks) if (!r.hit && Math.abs(r.x - hero.x) < 16 && hero.y > isl.h - 18) { r.hit = true; hero.trip = now + 700; score = Math.max(0, score - 10); say('Ouch! Jump over rocks.'); hud(); }
        for (const s of isl.stars) if (!s.got && Math.abs(s.x - hero.x) < 22 && Math.abs(s.y - (hero.y - 24)) < 34) { s.got = true; score += 15; hud(); }
      } else if (state === 'build') {
        plank = Math.min(1, plank + dt * 1.6);
        if (plank >= 1) { state = plankOk ? 'cross' : 'tumble'; fall = 0; }
      } else if (state === 'cross') {
        hero.x += RUN * 1.2 * dt;
        if (hero.x >= islands[at + 1].x0 + 30) { at++; state = 'run'; panel(false); $('#hoFb').innerHTML = ''; hud(); }
      } else if (state === 'tumble') {
        hero.x += RUN * dt * (fall < 0.25 ? 1 : 0.2);
        if (fall > 0.25) { hero.vy += GRAV * dt; hero.y += hero.vy * dt; }
        fall += dt;
        if (fall > 1.3) {
          hearts--; hud();
          if (hearts <= 0) { state = 'done'; panel(false); end('Out of hearts! Try again?'); return; }
          hero.x = isl.x1 - 26; hero.y = isl.h; hero.vy = 0; hero.onGround = true;
          say('💔 Fell in! Try another question.', 1400);
          ask();
        }
      }
      // gravity on the island
      if (state === 'run' || state === 'ask') {
        if (!hero.onGround) { hero.vy += GRAV * dt; hero.y += hero.vy * dt; if (hero.y >= isl.h) { hero.y = isl.h; hero.vy = 0; hero.onGround = true; } }
        else hero.y = isl.h;
      }
    }

    function draw(now) {
      const cam = hero.x - HERO_X;
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#6ec3ff'); sky.addColorStop(1, '#cdeeff');
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,255,255,.85)';
      for (const c of clouds) { const cx = ((c.x - cam * 0.25 * c.s) % (W + 200) + W + 200) % (W + 200) - 100; g.fillRect(cx, c.y, 70 * c.s, 16 * c.s); g.fillRect(cx + 14 * c.s, c.y - 10 * c.s, 40 * c.s, 12 * c.s); }
      // islands
      islands.forEach((isl, i) => {
        const a = isl.x0 - cam, b = isl.x1 - cam; if (b < -20 || a > W + 20) return;
        g.fillStyle = '#7a4b2a'; g.beginPath(); g.moveTo(a, isl.h + 10); g.lineTo(b, isl.h + 10); g.lineTo(b - 30, isl.h + 60); g.lineTo((a + b) / 2, isl.h + 95); g.lineTo(a + 30, isl.h + 60); g.fill();
        g.fillStyle = '#5a3a24'; g.fillRect(a + 20, isl.h + 30, b - a - 40, 6);
        g.fillStyle = '#4fbf4f'; g.fillRect(a, isl.h, b - a, 12); g.fillStyle = '#3d9a3d'; g.fillRect(a, isl.h + 10, b - a, 4);
        for (const r of isl.rocks) { const rx = r.x - cam; g.fillStyle = r.hit ? '#9a9aa8' : '#6d6a7a'; g.fillRect(rx - 10, isl.h - 14, 20, 14); g.fillStyle = '#8b889a'; g.fillRect(rx - 6, isl.h - 18, 12, 6); }
        for (const s of isl.stars) if (!s.got) star(s.x - cam, s.y + Math.sin(now / 250 + s.x) * 3);
        // the question crate at the edge
        if (i < GAPS && i >= at && !(i === at && (state === 'cross' || (state === 'build' && plankOk)))) {
          const cx = b - 6; g.fillStyle = '#c98a3c'; g.fillRect(cx - 14, isl.h - 28, 28, 28); g.strokeStyle = '#5a3a24'; g.lineWidth = 3; g.strokeRect(cx - 14, isl.h - 28, 28, 28);
          g.fillStyle = '#fff'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.fillText('?', cx, isl.h - 7);
        }
      });
      // the plank over the current gap
      if (state === 'build' || state === 'cross' || state === 'tumble') {
        const isl = island(), next = islands[at + 1], a = isl.x1 - cam, len = (next.x0 - isl.x1) * plank, y = Math.min(isl.h, next.h);
        g.fillStyle = plankOk ? '#c98a3c' : '#a0522d';
        if (plankOk || state === 'build') g.fillRect(a, y, len, 8);
        else { g.save(); g.translate(a, y); g.rotate(Math.min(1.2, fall * 2)); g.fillRect(0, 0, len * 0.5, 8); g.restore(); }
      }
      // the hero
      const hx = HERO_X, hy = hero.y, bob = state === 'run' && hero.onGround ? ((now >> 7) % 2) * 2 : 0;
      if (heroReady) g.drawImage(heroImg, hx - 22, hy - 48 - bob, 44, 48);
      else { g.fillStyle = '#ffd23f'; g.fillRect(hx - 12, hy - 30 - bob, 24, 30); }
      if (now < msgUntil) { g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(27,20,48,.8)'; const w = g.measureText(msg).width + 24; g.fillRect(W / 2 - w / 2, 14, w, 30); g.fillStyle = '#fff'; g.fillText(msg, W / 2, 35); }
    }
    function star(sx, sy) {
      g.fillStyle = '#ffd23f'; g.beginPath();
      for (let k = 0; k < 10; k++) { const r = k % 2 ? 5 : 11, a = -Math.PI / 2 + (k * Math.PI) / 5; g.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); }
      g.fill(); g.strokeStyle = '#b07d00'; g.lineWidth = 2; g.stroke();
    }

    function loop(t) {
      if (over && state !== 'done') return;
      const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
      if (!over) step(dt, t);
      draw(t);
      if (!over) raf = requestAnimationFrame(loop);
    }
    panel(false); hud();
    raf = requestAnimationFrame(loop);
    return { step, get state() { return state; }, hero, islands, get at() { return at; }, get hearts() { return hearts; }, jump }; // for automated tests
  },
};
