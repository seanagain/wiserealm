// English skill practice for Practice at home: spelling, listening, unscrambling and gap-filling.
// Each game only appears for sets it fits (fits(items)). Typed answers are saved as typed, so
// the database grades them the same way as a tapped choice (supabase/schema.sql, save_practice).
// Listening uses the device's own text-to-speech (speechSynthesis): nothing is recorded or sent.
import { CHOICE_STYLE, shuffle } from '../common.js';

const ROUND = 10;
const norm = s => String(s ?? '').trim().toLowerCase();
const words = s => String(s).trim().split(/\s+/).filter(Boolean);
const latin = s => /^[\x20-\x7e\u2019]+$/.test(String(s));
const isWord = a => latin(a) && /^[a-z][a-z'\- ]*[a-z]$/i.test(a.trim()) && words(a).length <= 2 && a.trim().length <= 20;
const BLANK = /_{2,}/;

// ---------- speech (on this device only) ----------
export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
let voice = null;
function pickVoice() {
  if (voice || !canSpeak()) return voice;
  const vs = speechSynthesis.getVoices().filter(v => /^en[-_]/i.test(v.lang));
  voice = vs.find(v => /en[-_]US/i.test(v.lang) && v.localService) || vs.find(v => v.localService) || vs[0] || null;
  return voice;
}
export function say(text, slow) {
  if (!canSpeak()) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(String(text));
  const v = pickVoice(); if (v) u.voice = v;
  u.lang = v ? v.lang : 'en-US'; u.rate = slow ? 0.6 : 0.9;
  speechSynthesis.speak(u);
}
if (canSpeak()) speechSynthesis.addEventListener?.('voiceschanged', () => { voice = null; pickVoice(); });

// ---------- shared frame ----------
// A round of up to 10 cards (weakest first; a miss comes back once). show(i, done) draws one card
// and calls done(answerText, hintsUsed) when the student answers.
function round(ctx, { label, total = ROUND, pool, show }) {
  const { root } = ctx;
  const queue = ctx.order().filter(i => pool.includes(i)).slice(0, total);
  const retried = new Set();
  let n = 0, right = 0, score = 0, streak = 0, count = queue.length;
  root.innerHTML = `<div class="sg-top"><span>${label}</span><span class="sk-prog"></span><span class="sk-score"></span><button class="btn small sk-quit">Finish</button></div>
    <div class="sk-stage"></div><div class="sg-feedback sk-fb"></div>`;
  const $ = s => root.querySelector(s);
  const next = () => {
    if (canSpeak()) speechSynthesis.cancel();
    if (!queue.length) return ctx.finish(score, right === n ? 'Perfect! 💯' : 'Nice practice!');
    const i = queue.shift();
    $('.sk-prog').textContent = `${Math.min(n + 1, count)} / ${count}`;
    $('.sk-score').textContent = `${ctx.fmt(score)} pts`;
    $('.sk-fb').innerHTML = '';
    show(i, $('.sk-stage'), (answer, hints = 0) => {
      const ok = ctx.record(i, answer);
      n++;
      if (ok) {
        right++; streak++; score += Math.max(40, 100 - hints * 30) + Math.min(10, streak) * 10;
        $('.sk-fb').innerHTML = `<b style="color:var(--good)">Correct!</b>${streak >= 3 ? ` 🔥 ${streak}` : ''}`;
        setTimeout(next, 1100);
      } else {
        streak = 0;
        if (!retried.has(i)) { retried.add(i); queue.push(i); count++; }
        $('.sk-fb').innerHTML = `<b style="color:var(--bad)">Not quite.</b> It’s <b>${ctx.esc(ctx.items[i].answer)}</b>. It’ll come back later.
          <div style="margin-top:10px"><button class="btn primary sk-next">Got it ▶</button></div>`;
        $('.sk-next').onclick = next; $('.sk-next').focus();
      }
      return ok;
    });
  };
  $('.sk-quit').onclick = () => { if (canSpeak()) speechSynthesis.cancel(); ctx.answered() ? ctx.finish(score, 'Practice saved!') : ctx.quit(); };
  next();
}

// A text box that answers on Enter or the ✓ button. Turns off phone autocorrect.
function typeBox(placeholder) {
  return `<form class="sk-type" autocomplete="off"><input class="sk-in" placeholder="${placeholder}" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" maxlength="60">
    <button class="btn primary" type="submit">Check ✓</button></form>`;
}
function onType(stage, fn) {
  const form = stage.querySelector('.sk-type'), inp = stage.querySelector('.sk-in');
  let done = false;
  form.onsubmit = e => { e.preventDefault(); if (done || !inp.value.trim()) return; done = true; inp.disabled = true; fn(inp.value.trim()); };
  setTimeout(() => inp.focus({ preventScroll: true }), 50);
  return inp;
}
// Show which letters were right.
function diff(typed, answer, esc) {
  const a = String(answer), t = String(typed);
  return [...a].map((ch, k) => `<span class="${(t[k] || '').toLowerCase() === ch.toLowerCase() ? 'sk-ok' : 'sk-miss'}">${esc(ch)}</span>`).join('');
}

// ---------- 🐝 Spelling Bee ----------
export const spelling = {
  id: 'spell', name: 'Spelling Bee', icon: '🐝',
  blurb: 'Hear the word and read its meaning, then type it. Every letter counts!',
  pool: items => items.map((it, i) => (isWord(it.answer) ? i : -1)).filter(i => i >= 0),
  fits(items) { return this.pool(items).length >= 3; },
  run(ctx) {
    const pool = this.pool(ctx.items);
    round(ctx, {
      label: '🐝 Spelling Bee', pool,
      show(i, stage, done) {
        const it = ctx.items[i], ans = it.answer.trim();
        let hints = 0;
        const hintText = () => [...ans].map((c, k) => (c === ' ' ? '&nbsp;&nbsp;' : k < hints ? ctx.esc(c) : '_')).join(' ');
        stage.innerHTML = `<div class="card sg-card"><div class="sg-stars">${ctx.box(i) < 0 ? 'NEW WORD' : ctx.stars(ctx.box(i))}</div>
            <div class="sg-prompt">${ctx.esc(it.prompt)}</div>
            <div class="sk-hint">${hintText()}</div>
            <div class="flex sk-tools">${canSpeak() ? '<button class="btn sk-say" type="button">🔊 Hear it</button><button class="btn sk-slow" type="button">🐢 Slowly</button>' : ''}<button class="btn sk-help" type="button">💡 Show a letter</button></div></div>
          ${typeBox('Type the word…')}`;
        if (canSpeak()) { say(ans); stage.querySelector('.sk-say').onclick = () => say(ans); stage.querySelector('.sk-slow').onclick = () => say(ans, true); }
        stage.querySelector('.sk-help').onclick = () => { if (hints < ans.length - 1) { hints++; stage.querySelector('.sk-hint').innerHTML = hintText(); } inp.focus(); };
        const inp = onType(stage, typed => {
          const ok = done(typed, hints);
          stage.querySelector('.sk-hint').innerHTML = ok ? ctx.esc(ans) : diff(typed, ans, ctx.esc);
        });
      },
    });
  },
};

// ---------- 🎧 Listen Up ----------
// The question is read aloud (not shown); pick the answer. Questions that aren't in English are
// shown instead, and the answers are read aloud.
export const listening = {
  id: 'listen', name: 'Listen Up', icon: '🎧',
  blurb: 'The question is read out loud. Listen carefully (play it again if you need to) and pick the answer.',
  fits(items) { return canSpeak() && items.length >= 4; },
  run(ctx) {
    round(ctx, {
      label: '🎧 Listen Up', pool: ctx.items.map((_, i) => i),
      show(i, stage, done) {
        const q = ctx.question(i), heard = latin(q.prompt) ? q.prompt : null;
        stage.innerHTML = `<div class="card sg-card"><div class="sg-stars">${heard ? 'LISTEN' : 'LISTEN TO THE ANSWERS'}</div>
            <div class="sg-prompt sk-hidden">${heard ? '🎧 · · ·' : ctx.esc(q.prompt)}</div>
            <div class="flex sk-tools"><button class="btn sk-say" type="button">🔊 Play again</button><button class="btn sk-slow" type="button">🐢 Slowly</button></div></div>
          <div class="p-choices sg-choices">${q.choices.map((c, k) => `<button class="choice ${CHOICE_STYLE[k].cls}" data-c="${k}"><span class="ico">${CHOICE_STYLE[k].icon}</span><span>${heard ? ctx.esc(c) : '🔊 ' + (k + 1)}</span></button>`).join('')}</div>`;
        const play = slow => (heard ? say(heard, slow) : say(q.choices.map((c, k) => `${k + 1}. ${c}.`).join(' '), slow));
        play();
        stage.querySelector('.sk-say').onclick = () => play();
        stage.querySelector('.sk-slow').onclick = () => play(true);
        let locked = false;
        stage.querySelector('.sg-choices').addEventListener('click', e => {
          const b = e.target.closest('.choice'); if (!b) return;
          const k = +b.dataset.c;
          if (!heard && !locked && !b.classList.contains('picked')) { // first tap reads that answer; second tap chooses it
            stage.querySelectorAll('.choice').forEach(x => x.classList.remove('picked')); b.classList.add('picked'); say(q.choices[k]); return;
          }
          if (locked) return; locked = true;
          stage.querySelectorAll('.choice').forEach((el, n) => { el.classList.toggle('right', n === q.correct); el.classList.toggle('dim', n !== q.correct && n !== k); el.lastElementChild.textContent = q.choices[n]; });
          stage.querySelector('.sk-hidden').textContent = q.prompt;
          done(q.choices[k]);
        });
      },
    });
  },
};

// ---------- 🧩 Unscramble ----------
// Sentence answers (3+ words): put the words in order. Single words: put the letters in order.
const tilesFor = ans => (words(ans).length >= 3 ? { parts: words(ans), sep: ' ' } : { parts: [...ans.trim()], sep: '' });
export const unscramble = {
  id: 'unscr', name: 'Unscramble', icon: '🧩',
  blurb: 'The answer is all mixed up! Tap the pieces in the right order.',
  pool: items => items.map((it, i) => { const a = it.answer.trim(); return (words(a).length >= 3 && words(a).length <= 14) || (isWord(a) && !a.includes(' ') && a.length >= 4 && a.length <= 12) ? i : -1; }).filter(i => i >= 0),
  fits(items) { return this.pool(items).length >= 3; },
  run(ctx) {
    round(ctx, {
      label: '🧩 Unscramble', pool: this.pool(ctx.items),
      show(i, stage, done) {
        const it = ctx.items[i], { parts, sep } = tilesFor(it.answer);
        let order = shuffle(parts.map((_, k) => k));
        if (parts.length > 1 && order.every((k, n) => parts[k] === parts[n])) order = order.reverse(); // never already solved
        const built = [];
        stage.innerHTML = `<div class="card sg-card"><div class="sg-stars">${sep ? 'PUT THE WORDS IN ORDER' : 'PUT THE LETTERS IN ORDER'}</div><div class="sg-prompt">${ctx.esc(it.prompt)}</div></div>
          <div class="sk-built ${sep ? 'words' : 'letters'}"></div><div class="sk-tiles"></div>
          <div class="flex" style="justify-content:center"><button class="btn sk-undo" type="button">↩ Undo</button><button class="btn primary sk-check" type="button" disabled>Check ✓</button></div>`;
        const draw = () => {
          stage.querySelector('.sk-built').innerHTML = built.map((k, n) => `<button class="sk-tile placed" data-n="${n}">${ctx.esc(parts[k])}</button>`).join('') || '<span class="muted">Tap the pieces below</span>';
          stage.querySelector('.sk-tiles').innerHTML = order.map(k => (built.includes(k) ? `<span class="sk-tile gone">${ctx.esc(parts[k])}</span>` : `<button class="sk-tile" data-k="${k}">${ctx.esc(parts[k])}</button>`)).join('');
          stage.querySelector('.sk-check').disabled = built.length !== parts.length;
        };
        let over = false;
        stage.querySelector('.sk-tiles').onclick = e => { const b = e.target.closest('[data-k]'); if (!b || over) return; built.push(+b.dataset.k); draw(); };
        stage.querySelector('.sk-built').onclick = e => { const b = e.target.closest('[data-n]'); if (!b || over) return; built.splice(+b.dataset.n); draw(); };
        stage.querySelector('.sk-undo').onclick = () => { if (!over) { built.pop(); draw(); } };
        stage.querySelector('.sk-check').onclick = () => {
          if (over || built.length !== parts.length) return; over = true;
          const ok = done(built.map(k => parts[k]).join(sep));
          stage.querySelector('.sk-built').classList.add(ok ? 'good' : 'bad');
        };
        draw();
      },
    });
  },
};

// ---------- ✏️ Fill the Gap ----------
// For questions written with a blank, like "I ___ to school every day." (answer: walk).
export const cloze = {
  id: 'cloze', name: 'Fill the Gap', icon: '✏️',
  blurb: 'Read the sentence and type the missing word into the gap.',
  pool: items => items.map((it, i) => (BLANK.test(it.prompt) && it.answer.trim().length <= 30 ? i : -1)).filter(i => i >= 0),
  fits(items) { return this.pool(items).length >= 2; },
  run(ctx) {
    round(ctx, {
      label: '✏️ Fill the Gap', pool: this.pool(ctx.items),
      show(i, stage, done) {
        const it = ctx.items[i], ans = it.answer.trim();
        const [before, ...rest] = it.prompt.split(BLANK), after = rest.join(' ___ ');
        let hints = 1;
        const hint = () => [...ans].map((c, k) => (c === ' ' ? ' ' : k < hints ? c : '·')).join('');
        stage.innerHTML = `<div class="card sg-card"><div class="sg-stars">${ctx.box(i) < 0 ? 'NEW' : ctx.stars(ctx.box(i))}</div>
            <div class="sg-prompt sk-cloze">${ctx.esc(before)}<span class="sk-gap">${ctx.esc(hint())}</span>${ctx.esc(after)}</div>
            <div class="flex sk-tools"><button class="btn sk-help" type="button">💡 Another letter</button>${canSpeak() && latin(it.prompt) ? '<button class="btn sk-say" type="button">🔊 Hear the sentence</button>' : ''}</div></div>
          ${typeBox('Type the missing word…')}`;
        const gap = stage.querySelector('.sk-gap');
        stage.querySelector('.sk-help').onclick = () => { if (hints < ans.length - 1) { hints++; gap.textContent = hint(); } inp.focus(); };
        if (stage.querySelector('.sk-say')) stage.querySelector('.sk-say').onclick = () => say(`${before} ... ${after}`);
        const inp = onType(stage, typed => {
          const ok = done(typed, hints - 1);
          gap.textContent = ans; gap.classList.add(ok ? 'good' : 'bad');
          if (ok && canSpeak() && latin(it.prompt)) say(it.prompt.replace(BLANK, ans));
        });
      },
    });
  },
};

export default [spelling, listening, unscramble, cloze];
