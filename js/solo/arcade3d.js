// The 3D class games, playable alone in Practice at home: Quiz Runner, Sky Glider, Treasure Sail and
// a Kart Rally time trial. Each uses the same iPad view as in class (js/runnerpad.js etc.); this file
// stands in for the projector on the student's own device. Nothing is sent over the network while
// playing: answers are saved at the end, like the other practice games, and graded again by the
// database (supabase/schema.sql, save_practice).
import { CHOICE_STYLE } from '../common.js';
import { createRunnerPad } from '../runnerpad.js';
import { createGliderPad } from '../gliderpad.js';
import { createSailPad } from '../sailpad.js';
import { createKartPad } from '../kartpad.js';
import { TRACKS } from '../karttrack.js';
import { heroTag } from '../terview.js';

const CODE = 'home', PID = 'me';
const seedOf = code => [...String(code)].reduce((a, c) => a + c.charCodeAt(0), 0) % 11;
const clock = ms => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`;

// The frame every game uses: a top bar (time + Finish) and the 3D view.
function frame(ctx, label) {
  ctx.root.innerHTML = `<div class="sg-top solo3d-top"><span>${label}</span><span class="s3-time"></span><span class="s3-score"></span><button class="btn small" id="s3Quit">Finish</button></div>
    <div class="solo3d"><div class="s3-pad"></div></div>`;
  requestAnimationFrame(() => ctx.root.scrollIntoView({ block: 'start' }));
  return { pad: ctx.root.querySelector('.s3-pad'), time: ctx.root.querySelector('.s3-time'), score: ctx.root.querySelector('.s3-score'), quit: ctx.root.querySelector('#s3Quit') };
}

// Questions for the pads, with the answer lightly hidden the same way the projector does it.
function packQuestions(ctx) {
  const seed = seedOf(CODE);
  const qs = ctx.items.map((_, i) => { const q = ctx.question(i); return [q.prompt, q.choices, (q.correct + 3 + i * 7 + seed) % 11]; });
  return { qs, seq: ctx.order() };
}
// The pads report [[question, right?], ...]; turn that into practice answers.
function recordAll(ctx, list) {
  for (const e of Array.isArray(list) ? list : []) {
    const i = e[0]; if (!Number.isInteger(i) || !ctx.items[i]) continue;
    ctx.record(i, e[1] === 1 ? ctx.items[i].answer : '✗');
  }
}

// Runner, Glider and Sail work the same way: a timed run, the pad checks its own answers.
function timedGame({ id, name, icon, blurb, minutes, create, msgQ, report, scoreOf, startState, headline, onTick }) {
  return {
    id, name, icon, blurb,
    run(ctx) {
      const f = frame(ctx, `${icon} ${name}`);
      let score = 0, over = false, iv = 0;
      const pad = create({
        root: f.pad, getCode: () => CODE, pid: PID, avatarSVG: () => ctx.hero, choiceStyle: CHOICE_STYLE, esc: ctx.esc,
        toHost(m) { if (m.t === report) { recordAll(ctx, m.r); score = scoreOf(m); f.score.textContent = ctx.fmt(score) + (id === 'sail' ? ' gold' : ' m'); } },
      });
      if (ctx.onPad) ctx.onPad(pad, id);
      const { qs, seq } = packQuestions(ctx);
      pad.reset();
      pad.onMsg({ t: msgQ, v: 1, qs, seq });
      const len = minutes * 60000, t0 = performance.now() + 2200, st = startState();
      pad.state({ ...st, phase: 'intro' }, 'me');
      const go = setTimeout(() => pad.state({ ...st, phase: 'play', left: len }, 'me'), 2200);
      const end = () => {
        if (over) return; over = true; clearInterval(iv); clearTimeout(go);
        pad.stop(); // sends its last report
        setTimeout(() => ctx.finish(score, headline(score)), 300);
      };
      iv = setInterval(() => {
        const left = Math.max(0, t0 + len - performance.now());
        f.time.textContent = '⏱ ' + clock(Math.min(len, left));
        if (onTick) onTick(pad, performance.now() - t0);
        if (left <= 0) end();
      }, 250);
      f.quit.onclick = end;
    },
  };
}

export const runner3d = timedGame({
  id: 'runner', name: 'Quiz Runner', icon: '🏃', minutes: 2,
  blurb: 'Run down a 3D road for 2 minutes. Steer into the lane with the right answer before each gate!',
  create: createRunnerPad, msgQ: 'rq', report: 'rp', scoreOf: m => Math.round(+m.d || 0),
  startState: () => ({ speed: 'normal' }), headline: s => `🏃 You ran ${s} m!`,
});

export const glider3d = timedGame({
  id: 'glider', name: 'Sky Glider', icon: '🪂', minutes: 2,
  blurb: 'Fly a hang glider for 2 minutes. Fly through the ring with the right answer to ride an updraft!',
  create: createGliderPad, msgQ: 'gq', report: 'gp', scoreOf: m => Math.round(+m.h || 0),
  startState: () => ({ gap: 'normal' }), headline: s => `🪂 You flew ${s} m high!`,
});

// Treasure Sail: a new sea every time; the wind turns every minute.
let sailWind = 0;
export const sail3d = timedGame({
  id: 'sail', name: 'Treasure Sail', icon: '🏴‍☠️', minutes: 3,
  blurb: 'Sail a 3D sea for 3 minutes. Reach an island and answer right to dig up its treasure. Watch the wind!',
  create: createSailPad, msgQ: 'sq', report: 'sp', scoreOf: m => Math.round(+m.g || 0),
  startState() { sailWind = Math.random() * Math.PI * 2; return { sea: 1 + Math.floor(Math.random() * 1e6), wind: sailWind, slot: 0 }; },
  headline: s => `🏴‍☠️ You found ${s} gold!`,
  onTick(pad, t) {
    const turns = Math.floor(t / 60000);
    if (t > 0 && turns > (pad._turns || 0)) { pad._turns = turns; sailWind = (sailWind + (Math.random() < 0.5 ? 1 : -1) * (Math.PI / 3 + Math.random() * Math.PI / 3) + 2 * Math.PI) % (2 * Math.PI); pad.state({ wind: sailWind, phase: 'play' }, 'me'); }
  },
});

// Kart Rally time trial: 3 laps against the clock. The quiz gate at each lap and spin-outs ask a
// question (this file asks them, as the projector does in class).
export const kart3d = {
  id: 'kart', name: 'Kart Time Trial', icon: '🏎',
  blurb: 'Race 3 laps against the clock. Each lap starts at a quiz gate: right answers give a turbo boost!',
  run(ctx) {
    const LAPS = 3, f = frame(ctx, '🏎 Kart Time Trial');
    const ids = Object.keys(TRACKS), track = ids[Math.floor(Math.random() * ids.length)];
    let open = null, t0 = 0, over = false, iv = 0, right = 0, laps = 0;
    const path = []; // where the kart was, for ghost races
    const pad = createKartPad({
      root: f.pad, getCode: () => CODE, pid: PID, avatarSVG: () => ctx.hero, choiceStyle: CHOICE_STYLE, esc: ctx.esc,
      toHost(m) {
        if (over) return;
        if (m.t === 'kp' && t0) path.push([Math.round(performance.now() - t0), Math.round(m.x), Math.round(m.y), m.a]);
        else if (m.t === 'kneed') roster();
        else if (m.t === 'klap') {
          if (m.lap >= LAPS) return done(true);
          if (!open && m.lap === laps + 1) ask('lap');
        } else if (m.t === 'khit') { if (!open) ask(m.kind === 'spin' ? 'spin' : 'banana'); }
        else if (m.t === 'mans' && open && m.k === open.k) answer(+m.c);
      },
    });
    if (ctx.onPad) ctx.onPad(pad, 'kart');
    const roster = () => pad.onMsg({ t: 'kr', v: 1, track, laps: LAPS, r: [[heroTag(CODE, PID), 'You', {}]] });
    function ask(kind) {
      const q = ctx.question(ctx.next()); open = { k: Math.random().toString(36).slice(2, 8), kind, q };
      pad.onMsg({ t: 'mq', k: open.k, kind, q: { prompt: q.prompt, choices: q.choices } });
    }
    function answer(c) {
      const { kind, q } = open; open = null;
      const ok = ctx.record(q.i, q.choices[c]), line = `(Answer: ${q.choices[q.correct]})`;
      if (ok) right++;
      if (kind === 'lap') {
        laps++;
        pad.onMsg(ok ? { t: 'mres', ok: true, line: `Correct! ⚡ TURBO! Lap ${laps + 1}!`, boost: true, lap: laps + 1 } : { t: 'mres', ok: false, line: `Not quite ${line}. Wait 3 seconds…`, wait: 3000, lap: laps + 1 });
      } else pad.onMsg(ok ? { t: 'mres', ok: true, line: 'Correct! Back in the race!' } : { t: 'mres', ok: false, line: `Not quite ${line}. Wait 3 seconds…`, wait: 3000 });
    }
    function done(finished = false) {
      if (over) return; over = true; clearInterval(iv);
      const ms = t0 ? performance.now() - t0 : 0;
      pad.stop();
      // faster = more points; right answers count too
      const score = finished ? Math.max(100, Math.round(6000 - ms / 50)) + right * 50 : right * 50;
      ctx.kartRun = finished ? { track, ms: Math.round(ms), path } : null;
      setTimeout(() => ctx.finish(score, finished ? `🏁 3 laps on ${TRACKS[track].name} in ${clock(ms)}!` : 'Race over'), 600);
    }
    roster();
    pad.reset();
    const st = { laps: LAPS, drive: 'pedals', off: 'spin', track };
    pad.state({ ...st, phase: 'intro' });
    const LIMIT = 6 * 60000;
    setTimeout(() => { if (over) return; t0 = performance.now(); pad.state({ ...st, phase: 'play', left: LIMIT }); }, 2500);
    iv = setInterval(() => {
      f.time.textContent = t0 ? '⏱ ' + clock(performance.now() - t0) : TRACKS[track].name;
      f.score.textContent = `Lap ${Math.min(laps + 1, LAPS)}/${LAPS}`;
      if (t0 && performance.now() - t0 > LIMIT) done(false);
    }, 250);
    f.quit.onclick = () => done(false);
  },
};

export default [runner3d, glider3d, sail3d, kart3d];
