// Daily Quest: once a day, 10 questions mixed from every set assigned to the student. Cards that
// are due for review come first (spaced review: a missed card is due again right away, ★ after a
// day, ★★ after 3 days, ★★★ after a week), then new cards. Finishing it pays a small bonus once a
// day (claim_daily_quest in supabase/schema.sql), with a bigger chest every 7th day in a row.
import { CHOICE_STYLE, shuffle } from './common.js';
import { questionFor } from './sets.js';

export const QUEST_LEN = 10;
const DAY = 864e5, WAIT = [0, 1, 3, 7]; // days before a card with that many stars is due again
const norm = s => String(s ?? '').trim().toLowerCase();

// sets: [{id, title, items}], cards: {setId: [{card_key, box, last_seen}]}. Returns [{set, i}].
export function pickQuest(sets, cards, now = Date.now(), n = QUEST_LEN) {
  const all = [];
  for (const s of sets) {
    const known = new Map((cards[s.id] || []).map(c => [c.card_key, c]));
    s.items.forEach((it, i) => {
      const c = known.get(norm(it.prompt));
      let rank;
      if (!c) rank = 2;                                       // new card
      else if (c.box <= 0) rank = 0;                          // missed last time
      else {
        const age = (now - Date.parse(c.last_seen || 0)) / DAY;
        rank = age >= WAIT[Math.min(3, c.box)] ? 1 : 3 + c.box; // due for review, or not yet due
      }
      all.push({ set: s, i, rank, r: Math.random() });
    });
  }
  if (!all.length) return [];
  all.sort((a, b) => a.rank - b.rank || a.r - b.r);
  const out = all.slice(0, n);
  while (out.length < n) out.push(all[out.length % all.length]); // small sets: some cards twice
  return shuffle(out).map(({ set, i }) => ({ set, i }));
}

// The quest itself: a path of 10 stones; each right answer moves the hero one stone on.
export function runQuest({ root, picks, hero, esc, onDone }) {
  const log = [], t0 = performance.now();
  let k = 0, right = 0, locked = false, q = null;
  root.innerHTML = `<div class="sg-top"><span>📜 Daily Quest</span><span id="dqProg"></span><button class="btn small" id="dqQuit">Stop</button></div>
    <div class="dq-path" id="dqPath">${picks.map((_, n) => `<span class="dq-stone" data-n="${n}"></span>`).join('')}<span class="dq-chest">🎁</span><span class="dq-hero" id="dqHero">${hero || '🧙'}</span></div>
    <div class="card sg-card"><div class="sg-stars" id="dqSet"></div><div class="sg-prompt" id="dqPrompt"></div></div>
    <div class="p-choices sg-choices" id="dqChoices"></div>
    <div class="sg-feedback" id="dqFb"></div>`;
  const $ = s => root.querySelector(s);
  const moveHero = () => {
    const stones = root.querySelectorAll('.dq-stone'), st = stones[Math.min(k, stones.length - 1)];
    const target = k >= picks.length ? root.querySelector('.dq-chest') : st;
    $('#dqHero').style.left = (target.offsetLeft + target.offsetWidth / 2) + 'px';
  };
  const next = () => {
    if (k >= picks.length) return finish();
    locked = false;
    const p = picks[k];
    q = { ...questionFor(p.set.items, p.i) };
    $('#dqProg').textContent = `Question ${k + 1} / ${picks.length}`;
    $('#dqSet').textContent = p.set.title;
    $('#dqPrompt').textContent = q.prompt;
    $('#dqChoices').innerHTML = q.choices.map((c, n) =>
      `<button class="choice ${CHOICE_STYLE[n].cls}" data-c="${n}"><span class="ico">${CHOICE_STYLE[n].icon}</span><span>${esc(c)}</span></button>`).join('');
    $('#dqFb').innerHTML = '';
    moveHero();
  };
  $('#dqChoices').addEventListener('click', e => {
    const btn = e.target.closest('.choice'); if (!btn || locked) return;
    locked = true;
    const c = +btn.dataset.c, p = picks[k], ok = c === q.correct;
    log.push({ set: p.set.id, q: p.i, a: q.choices[c] });
    root.querySelectorAll('#dqChoices .choice').forEach((el, n) => { el.classList.toggle('right', n === q.correct); el.classList.toggle('dim', n !== q.correct && n !== c); });
    const stone = root.querySelector(`.dq-stone[data-n="${k}"]`);
    stone.classList.add(ok ? 'ok' : 'miss');
    k++; if (ok) right++;
    if (ok) { $('#dqFb').innerHTML = '<b style="color:var(--good)">Correct!</b>'; setTimeout(next, 800); }
    else {
      $('#dqFb').innerHTML = `<b style="color:var(--bad)">Not quite.</b> The answer is <b>${esc(q.choices[q.correct])}</b>.
        <div style="margin-top:10px"><button class="btn primary" id="dqNext">Got it ▶</button></div>`;
      $('#dqNext').onclick = next;
    }
  });
  $('#dqQuit').onclick = () => finish(true);
  function finish(stopped = false) {
    onDone({ log, right, stopped, seconds: Math.round((performance.now() - t0) / 1000) });
  }
  next();
}
