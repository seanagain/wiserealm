// Practice hub: assigned sets, mastery, streak, and the four solo study games.
import { noTapZoom } from './nozoom.js';
import { $, $$, esc, fmt, shuffle } from './common.js';
import { accounts } from './supa.js';
import { questionFor } from './sets.js';
import { avatarSVG, restrictAvatar } from './avatar.js';
import { challengeCard, animateBars, hpLeft } from './challenge.js';
import { pickQuest, runQuest, QUEST_LEN } from './quest.js';
import { TRACKS, weekTrack } from './karttrack.js';
import { mineCard, openEditor } from './studentsets.js';
import training from './solo/training.js';
import blaster from './solo/blaster.js';
import match from './solo/match.js';
import dungeon from './solo/dungeon.js';
import hopper from './solo/hopper.js';
import arcade3d from './solo/arcade3d.js';
import skills from './solo/skills.js';

noTapZoom(); // no zoom on fast taps on iPads

const GAMES = [training, ...skills, blaster, match, dungeon, hopper, ...arcade3d];
const norm = s => String(s ?? '').trim().toLowerCase();
let data = null, prof = null, current = null, challenges = [], quest = null, homework = [], league = [], mySets = [];

function view(id) { ['gate', 'hub', 'pick', 'game', 'result'].forEach(v => ($('#' + v).hidden = v !== id)); window.scrollTo(0, 0); }

function stars(n) { return '★'.repeat(Math.max(0, n)) + '☆'.repeat(3 - Math.max(0, n)); }

function renderTop() {
  $('#streakPill').hidden = false; $('#coinPill').hidden = false;
  $('#streakPill').textContent = `🔥 ${data.streak} day${data.streak === 1 ? '' : 's'}`;
  $('#coinPill').textContent = `🪙 ${data.today_coins}/${data.cap} today`;
  $('#capText').textContent = data.cap;
}

// Class Challenges count right answers on their set, or on any set assigned to their class.
const challengeFor = set => challenges.find(ch => ch.active && (ch.set_ids || []).includes(set.id));

// ---------- Student-made sets ----------
function renderMine() {
  $('#mine').innerHTML = mineCard(mySets);
  $('#ssNew').onclick = () => editSet(null);
}
function editSet(set) {
  view('game');
  openEditor($('#game'), set, async sent => {
    await reload(); renderHub();
    if (sent) $('#mine').insertAdjacentHTML('afterbegin', '<p class="hw-hit">✓ Sent! Your teacher will check it.</p>');
  });
}
$('#mine').addEventListener('click', async e => {
  const ed = e.target.closest('[data-ssedit]'), del = e.target.closest('[data-ssdel]');
  if (ed) editSet(mySets.find(s => s.id === +ed.dataset.ssedit));
  if (del && confirm('Delete this set?')) { await accounts.deleteStudentSet(+del.dataset.ssdel); await reload(); renderHub(); }
});

// ---------- Weekly League ----------
const MEDAL = ['🥇', '🥈', '🥉'];
const kclock = ms => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}.${Math.floor((ms % 1000) / 100)}`;
function renderLeague() {
  const now = new Date(), daysLeft = 7 - ((now.getDay() + 6) % 7), track = TRACKS[weekTrack()];
  $('#league').innerHTML = league.filter(l => data.sets.length).map(l => `<div class="card lg-card">
    <div class="flex" style="justify-content:space-between"><h3>🏅 Weekly League · ${esc(l.class_name)}</h3><span class="muted">${daysLeft === 1 ? 'Ends tonight' : `${daysLeft} days left`} · new week every Monday</span></div>
    <div class="lg-cols"><div>
      <div class="muted" style="margin-bottom:6px">Right answers in practice this week</div>
      ${l.top.length ? `<ol class="lg-list">${l.top.map(r => `<li class="${r.me ? 'me' : ''}"><span class="lg-rank">${MEDAL[r.rank - 1] || '#' + r.rank}</span><span class="lg-name">${esc(r.name)}${r.me ? ' (you)' : ''}</span><b>${fmt(r.n)}</b></li>`).join('')}</ol>` : '<p class="muted">Nobody has practiced yet this week. Be the first!</p>'}
      ${l.me_n && !l.top.some(r => r.me) ? `<p class="lg-you">You: <b>#${l.me_rank}</b> of ${l.players} with <b>${fmt(l.me_n)}</b> right answers</p>` : ''}
      ${l.last_top.length ? `<p class="muted" style="font-size:.85rem">Last week’s top: ${l.last_top.map((n, i) => `${MEDAL[i]} ${esc(n)}`).join('  ')}</p>` : ''}
    </div><div>
      <div class="muted" style="margin-bottom:6px">🏎 Fastest on ${esc(track.name)} this week</div>
      ${l.kart.length ? `<ol class="lg-list">${l.kart.map((r, i) => `<li class="${r.me ? 'me' : ''}"><span class="lg-rank">${MEDAL[i]}</span><span class="lg-name">${esc(r.name)}${r.me ? ' (you)' : ''}</span><b>${kclock(r.ms)}</b></li>`).join('')}</ol>` : '<p class="muted">No times yet. Play the Kart Time Trial in any set!</p>'}
    </div></div></div>`).join('');
}

// ---------- Homework ----------
const goalText = h => (h.kind === 'games' ? `Play ${h.target} practice game${h.target === 1 ? '' : 's'}` : h.kind === 'right' ? `Get ${h.target} right answers` : `Master ${h.target}% of the cards ★★★`);
const unit = h => (h.kind === 'mastery' ? '%' : '');
function dueText(h) {
  if (h.done_at) return Date.parse(h.done_at) > Date.parse(h.due_at) ? '<span class="hw-due late">✓ Done (late)</span>' : '<span class="hw-due done">✓ Done</span>';
  const due = new Date(h.due_at), now = new Date();
  if (due < now) return '<span class="hw-due late">Overdue</span>';
  const days = Math.floor((new Date(due.toDateString()) - new Date(now.toDateString())) / 864e5);
  const when = days === 0 ? 'today' : days === 1 ? 'tomorrow' : due.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  return `<span class="hw-due${days <= 1 ? ' soon' : ''}">Due ${when}</span>`;
}
function renderHomework() {
  const list = homework.filter(h => data.sets.some(s => s.id === h.set_id));
  $('#hwBoard').innerHTML = list.length ? `<h2 class="hw-head">📋 Homework</h2><div class="hw-grid">${list.map(h => {
    const pct = Math.min(100, Math.round((100 * h.progress) / h.target));
    return `<div class="card hw-card${h.done_at ? ' done' : ''}"><div class="flex" style="justify-content:space-between"><h3>${esc(h.title)}</h3>${dueText(h)}</div>
      <div class="muted">${esc(h.set_title)} · ${esc(h.class_name)}</div>
      <div>${esc(goalText(h))}</div>
      <div class="flex"><span class="pctbar"><span style="width:${pct}%"></span></span> <b>${Math.min(h.progress, h.kind === 'mastery' ? 100 : 1e9)}${unit(h)} / ${h.target}${unit(h)}</b></div>
      ${h.done_at ? '' : `<div class="row"><button class="btn primary" data-set="${esc(h.set_id)}">Practice ▶</button></div>`}</div>`;
  }).join('')}</div>` : '';
}

function renderHub() {
  renderTop();
  renderHomework();
  $('#dqCard').innerHTML = data.sets.length ? `<div class="card dq-card${quest && quest.done ? ' done' : ''}">
      <div class="dq-icon">${quest && quest.done ? '✅' : '📜'}</div>
      <div class="dq-body"><h3>Daily Quest</h3>
        <div class="muted">${quest && quest.done ? 'Done for today! Come back tomorrow for a new quest.' : `${QUEST_LEN} questions mixed from all your sets, with the cards you need to review first. Finish it for a 🎁 bonus!`}</div>
        <div class="dq-week">${weekDots()}</div></div>
      <button class="btn ${quest && quest.done ? '' : 'primary big'}" id="dqGo">${quest && quest.done ? 'Play again' : 'Start ▶'}</button></div>` : '';
  if ($('#dqGo')) $('#dqGo').onclick = startQuest;
  $('#chBanner').innerHTML = challenges.map(ch => challengeCard(ch)).join('');
  animateBars($('#chBanner'));
  renderLeague();
  renderMine();
  $('#sets').innerHTML = data.sets.length ? data.sets.map(s => {
    const pct = s.cards ? Math.round((100 * s.mastered) / s.cards) : 0;
    return `<div class="card set-card"><h3>${esc(s.title)}</h3><div class="muted">${esc(s.class_name)} · ${s.cards} cards</div>
      <div>Mastered <span class="pctbar"><span style="width:${pct}%"></span></span> <b>${s.mastered}/${s.cards}</b></div>
      ${challengeFor(s) ? '<div class="ch-tag">🏆 Counts for the Class Challenge</div>' : ''}
      <div class="row"><button class="btn primary" data-set="${esc(s.id)}">Practice ▶</button></div></div>`;
  }).join('') : '<div class="card pr-panel">Your teacher hasn’t assigned any sets to your class yet. Make sure you’ve joined your class on <a href="me.html">My profile</a>.</div>';
  view('hub');
}

async function openSet(id) {
  const set = data.sets.find(s => s.id === id); if (!set) return;
  const rows = await accounts.myCards(id);
  const cards = new Map(rows.map(r => [r.card_key, r.box]));
  current = { set, cards };
  $('#pickTitle').textContent = set.title;
  const counts = [0, 0, 0, 0]; let unseen = 0;
  set.items.forEach(it => { const b = cards.get(norm(it.prompt)); if (b === undefined) unseen++; else counts[b]++; });
  $('#pickMastery').innerHTML = `<div class="flex" style="gap:18px">
    <span><b>${counts[3]}</b> ★★★ mastered</span><span><b>${counts[2]}</b> ★★☆</span><span><b>${counts[1]}</b> ★☆☆</span>
    <span><b>${counts[0]}</b> need work</span><span class="muted"><b>${unseen}</b> not tried yet</span></div>`;
  $('#games').innerHTML = GAMES.filter(g => !g.fits || g.fits(set.items)).map(g => `<div class="card game-card"><div class="gicon">${g.icon}</div><h3>${esc(g.name)}</h3>
    <p class="muted">${esc(g.blurb)}</p><button class="btn primary" data-game="${g.id}">Play</button></div>`).join('');
  view('pick');
}

// Everything a game needs: questions (weakest cards first), recording answers, finishing.
function makeCtx(game) {
  const { set, cards } = current;
  const items = set.items;
  const log = [];
  const startedAt = performance.now();
  const box = i => { const b = cards.get(norm(items[i].prompt)); return b === undefined ? -1 : b; };
  const order = n => {
    const idx = shuffle(items.map((_, i) => i)).sort((a, b) => box(a) - box(b));
    return n ? idx.slice(0, n) : idx;
  };
  let pool = [];
  return {
    set, items, root: $('#game'), box, stars, order, esc, fmt,
    onPad: new URLSearchParams(location.search).has('debug') ? pad => (window.__pad = pad.debug) : null,
    kartGhosts: track => accounts.kartGhosts(track).catch(() => []),
    hero: prof ? avatarSVG(restrictAvatar(prof.avatar, prof.owned || [])) : '',
    next() { if (!pool.length) pool = order(); return pool.shift(); },
    question: i => ({ i, ...questionFor(items, i) }),
    // Returns true if right. The database grades it again when the game is saved.
    record(i, answerText) {
      const ok = norm(answerText) === norm(items[i].answer);
      log.push({ q: i, a: String(answerText ?? '') });
      const k = norm(items[i].prompt), b = cards.get(k);
      cards.set(k, ok ? Math.min(3, (b === undefined ? 0 : b) + 1) : 0);
      return ok;
    },
    answered: () => log.length,
    async finish(score, headline) {
      const dur = Math.round((performance.now() - startedAt) / 1000);
      $('#result').innerHTML = '<div class="spinner" style="margin:30px auto"></div>';
      view('result');
      let res = null;
      if (log.length) { try { res = await accounts.savePractice(set.id, game.id, log, Math.round(score), dur); } catch (e) { res = { error: e.message }; } }
      // Kart Time Trial: save the run as a ghost (only kept if it's your best this week)
      if (this.kartRun && res && !res.error) { try { res.kart = await accounts.saveKartRun(this.kartRun.track, this.kartRun.ms, this.kartRun.path); } catch (e) { console.warn(e); } }
      showResult(game, headline, score, res, log.length);
    },
    quit() { openSet(set.id); },
  };
}

function showResult(game, headline, score, res, n) {
  const right = res && !res.error ? res.correct : null;
  $('#result').innerHTML = `<h1 style="margin-top:0">${esc(headline || 'Nice work!')}</h1>
    <div class="tiles" style="margin:16px 0">
      <div class="card tile-stat"><div class="lbl">Score</div><div class="num">${fmt(score)}</div></div>
      <div class="card tile-stat"><div class="lbl">Correct</div><div class="num">${right === null ? '-' : `${right}/${res.answered}`}</div></div>
      <div class="card tile-stat"><div class="lbl">Coins</div><div class="num">${res && !res.error ? '+' + res.coins : '-'}</div><div class="sub">${res && !res.error ? `${res.today_coins}/${res.cap} today` : ''}</div></div>
      <div class="card tile-stat"><div class="lbl">Streak</div><div class="num">${res && !res.error ? '🔥 ' + res.streak : '-'}</div><div class="sub">days in a row</div></div>
    </div>
    ${res && res.error ? `<p style="color:var(--bad)">Couldn’t save this game: ${esc(res.error)}</p>` : ''}
    ${res && !res.error && res.today_coins >= res.cap ? '<p class="muted">You’ve hit today’s practice coin limit. Practicing still builds your stars! ⭐</p>' : ''}
    ${!n ? '<p class="muted">No answers this time, so nothing was saved.</p>' : ''}
    ${res && !res.error && res.homework_done && res.homework_done.length ? `<p class="hw-hit">📋 Homework done: ${res.homework_done.map(t => `<b>${esc(t)}</b>`).join(', ')} ✓</p>` : ''}
    ${res && res.kart && res.kart.improved ? `<p class="hw-hit">👻 New best this week! Your ghost is saved${res.kart.old ? ` (${((res.kart.old - res.kart.best) / 1000).toFixed(1)} s faster than before)` : ''}.</p>` : ''}
    <div id="chResult"></div>
    <div class="flex" style="justify-content:center"><button class="btn primary big" id="again">Play again</button><button class="btn big" id="toSet">Choose another game</button></div>`;
  $('#again').onclick = () => startGame(game.id);
  $('#toSet').onclick = async () => { await reload(); openSet(current.set.id); };
  reload().then(() => {
    renderTop();
    const ch = current && challengeFor(current.set);
    if (ch && right) $('#chResult').innerHTML = `<p class="ch-hit">🏆 Your ${right} right answer${right === 1 ? '' : 's'} hit the boss in <b>${esc(ch.title)}</b>! ${ch.done ? 'The class reached the goal! 🎉' : `${fmt(hpLeft(ch))} to go.`}</p>`;
  }).catch(() => {});
}

// 7 dots: this week's quest days. Every 7th day in a row opens a big chest.
function weekDots() {
  const s = quest ? quest.streak : 0, lit = s ? ((s - 1) % 7) + 1 : 0;
  const dots = Array.from({ length: 7 }, (_, n) => `<span class="dq-dot${n < lit ? ' on' : ''}">${n === 6 ? '🎁' : ''}</span>`).join('');
  return `${dots} <span class="muted">${s ? `🔥 ${s} day${s === 1 ? '' : 's'} in a row` : 'Start a quest streak!'}</span>`;
}

async function startQuest() {
  $('#game').innerHTML = '<div class="spinner" style="margin:30px auto"></div>';
  view('game');
  const cards = {};
  await Promise.all(data.sets.map(async s => { cards[s.id] = await accounts.myCards(s.id).catch(() => []); }));
  const picks = pickQuest(data.sets, cards);
  runQuest({ root: $('#game'), picks, esc, hero: prof ? avatarSVG(restrictAvatar(prof.avatar, prof.owned || [])) : '', onDone: finishQuest });
}

async function finishQuest({ log, right, stopped, seconds }) {
  $('#result').innerHTML = '<div class="spinner" style="margin:30px auto"></div>';
  view('result');
  let err = '', claim = null;
  // save per set (each set is graded on its own); split the time between them
  const bySet = new Map();
  for (const e of log) { if (!bySet.has(e.set)) bySet.set(e.set, []); bySet.get(e.set).push({ q: e.q, a: e.a }); }
  for (const [id, ans] of bySet) {
    try { await accounts.savePractice(id, 'quest', ans, ans.length * 10, Math.max(1, Math.round(seconds * ans.length / log.length))); }
    catch (e) { err = e.message; }
  }
  if (!stopped && !err && log.length >= QUEST_LEN) { try { claim = await accounts.claimDailyQuest(); } catch (e) { err = e.message; } }
  const big = claim && claim.coins > 10;
  $('#result').innerHTML = `<h1 style="margin-top:0">${stopped ? 'Quest paused' : '📜 Quest complete!'}</h1>
    <p>You got <b>${right}</b> of <b>${log.length}</b> right.${stopped ? ' Your answers were saved, but finish all 10 to open the chest.' : ''}</p>
    ${claim ? `<div class="dq-open${big ? ' big' : ''}"><div class="dq-box">${big ? '👑' : '🎁'}</div>
      ${claim.already ? '<p class="muted">You already opened today’s chest. Nice extra practice!</p>'
        : `<p class="dq-prize">+${claim.coins} 🪙${big ? ' 7-day streak bonus!' : ''}</p>`}
      <p>🔥 Quest streak: <b>${claim.streak}</b> day${claim.streak === 1 ? '' : 's'}</p></div>` : ''}
    ${err ? `<p style="color:var(--bad)">Couldn’t save: ${esc(err)}</p>` : ''}
    <div class="flex" style="justify-content:center"><button class="btn primary big" id="toHub">Back to practice</button></div>`;
  $('#toHub').onclick = async () => { await reload(); renderHub(); };
  reload().then(renderTop).catch(() => {});
}

function startGame(id) {
  const game = GAMES.find(g => g.id === id);
  $('#game').innerHTML = '';
  view('game');
  game.run(makeCtx(game));
}

async function reload() {
  const [d, ch, qs, hw, lg, ms] = await Promise.all([accounts.myPractice(), accounts.myChallenges().catch(() => []), accounts.questStatus().catch(() => null), accounts.myHomework().catch(() => []),
    accounts.weeklyLeague(weekTrack()).catch(() => []), accounts.myStudentSets().catch(() => [])]);
  data = d; challenges = ch || []; quest = qs; homework = hw || []; league = lg || []; mySets = ms || []; return data;
}

$('#hwBoard').addEventListener('click', e => { const b = e.target.closest('[data-set]'); if (b) openSet(b.dataset.set); });
$('#sets').addEventListener('click', e => { const b = e.target.closest('[data-set]'); if (b) openSet(b.dataset.set); });
$('#games').addEventListener('click', e => { const b = e.target.closest('[data-game]'); if (b) startGame(b.dataset.game); });
$('#pickBack').onclick = async () => { await reload(); renderHub(); };
$('#signIn').onclick = () => accounts.signIn().catch(err => ($('#gateErr').textContent = err.message));

(async function init() {
  $('#previewBanner').hidden = accounts.mode !== 'demo';
  try {
    const user = await accounts.user();
    if (!user) { view('gate'); return; }
    prof = await accounts.profile();
    await reload();
    renderHub();
  } catch (e) { view('gate'); $('#gateErr').textContent = e.message; }
})();
