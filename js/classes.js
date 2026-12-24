// Teacher dashboard: classes, each student's progress, game history, and what to reteach.
import { $, $$, esc, fmt, show } from './common.js';
import { accounts } from './supa.js';
import { newSet, upsertSet, getSets, isSample } from './sets.js';
import { barChart, sparkline, pctBar, enableTips } from './charts.js';
import { challengeCard, bigScreen, animateBars } from './challenge.js';
import { BOSSES } from './boss.js';

const MODE_NAMES = { raid: 'Boss Raid', corners: 'Four Corners', treasure: 'Treasure Hunt', maze: 'Mr. C’s Maze', territory: 'Territory Battle', kart: 'Quiz Kart Rally', ctf: 'Capture the Flag', garden: 'Potion Garden', slides: 'Slide Quest', runner: 'Quiz Runner', glider: 'Sky Glider', sail: 'Treasure Sail' };
const day = d => (d ? new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '-');
const when = d => (d ? new Date(d).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '-');
const joinUrl = () => new URL('me.html', location.href).href.replace(/^https?:\/\//, '');

let classes = [];
let current = null; // class being viewed
let tab = 'students';
let cache = {};

export async function showClasses() {
  enableTips();
  $('#classesArea').hidden = false;
  $('#classView').hidden = true;
  await renderGrid();
}

async function renderGrid() {
  classes = await accounts.teacherClasses();
  const showArch = $('#showArchived').checked;
  const list = classes.filter(c => showArch || !c.archived);
  $('#classGrid').innerHTML = list.length ? list.map(c => `
    <div class="card class-card">
      <h3>${esc(c.name)}${c.archived ? ' <span class="muted">(archived)</span>' : ''}</h3>
      <div>Class code <span class="code-pill">${esc(c.join_code)}</span></div>
      <div class="muted">${c.members} student${c.members === 1 ? '' : 's'} · ${c.games} game${c.games === 1 ? '' : 's'} played</div>
      <div>${c.accuracy === null || c.accuracy === undefined ? '<span class="muted">No results yet</span>' : `Class accuracy ${pctBar(c.accuracy)}`}</div>
      <div class="flex" style="margin-top:auto">
        <button class="btn primary small" data-open="${esc(c.id)}">Open</button>
        <button class="btn small" data-code="${esc(c.id)}">Show join code</button>
      </div>
    </div>`).join('') : '<p class="muted">No classes yet. Create one above, e.g. “Grade 8 · Period 2”.</p>';
}

// Invite link: students open it, sign in, and are added to the class automatically.
const inviteUrl = c => new URL('me.html?class=' + encodeURIComponent(c.join_code), location.href).href;
function showCode(c) {
  const link = inviteUrl(c);
  $('#codeBody').innerHTML = `<h2 style="margin-top:0">${esc(c.name)}</h2>
    <div class="invite-row">
      <div class="qr" id="inviteQr" hidden></div>
      <div style="text-align:left">
        <p style="font-size:1.15rem;margin-top:0"><b>Easiest:</b> students scan the code or open this link, then sign in. They’re added to the class automatically.</p>
        <div class="flex"><input class="input" id="inviteLink" readonly value="${esc(link)}" style="flex:1;min-width:220px;font-size:.9rem">
          <button class="btn small primary" id="copyInvite">Copy link</button></div>
        <p class="muted" style="margin-bottom:0">Paste it into Google Classroom or your class page.</p>
      </div>
    </div>
    <p style="font-size:1.05rem;margin-bottom:4px">Or: sign in at <b style="color:var(--gold)">${esc(joinUrl())}</b> and enter</p>
    <div class="big-code">${esc(c.join_code)}</div>
    <p class="muted">Also automatic: pick this class in a game lobby, and everyone who plays signed in is added.</p>`;
  $('#copyInvite').onclick = async () => {
    try { await navigator.clipboard.writeText(link); $('#copyInvite').textContent = 'Copied!'; }
    catch { $('#inviteLink').select(); }
  };
  makeQR(link, $('#inviteQr'));
  $('#codeDialog').showModal();
}
function makeQR(text, box) {
  const draw = () => {
    try { const qr = window.qrcode(0, 'M'); qr.addData(text); qr.make(); box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); box.hidden = false; }
    catch { /* no QR, that's fine */ }
  };
  if (window.qrcode) return draw();
  const s = document.createElement('script'); s.src = 'vendor/qrcode.js'; s.onload = draw; document.head.append(s);
}

async function openClass(id) {
  current = classes.find(c => c.id === id);
  if (!current) return;
  cache = {};
  $('#classesArea').hidden = true;
  $('#classView').hidden = false;
  await renderClass();
}

async function renderClass() {
  const c = current;
  const [overview, sessions, hard, practice, assigned, challenge, homework, studentSets] = await Promise.all([
    accounts.classOverview(c.id), accounts.classSessions(c.id), accounts.hardQuestions(c.id),
    accounts.classPractice(c.id).catch(() => []), accounts.classAssignedSets(c.id).catch(() => []),
    accounts.classChallenge(c.id).catch(() => null), accounts.classHomework(c.id).catch(() => []), accounts.classStudentSets(c.id).catch(() => []),
  ]);
  cache = { overview, sessions, hard, practice, assigned, challenge, homework, studentSets };
  const waiting = studentSets.filter(s => s.status === 'pending').length;
  const totalC = overview.reduce((s, r) => s + r.correct, 0), totalQ = overview.reduce((s, r) => s + r.total, 0);
  const active = overview.filter(r => r.games > 0).length;
  const review = hard.filter(q => q.pct !== null && q.pct < 60).length;
  $('#classView').innerHTML = `
    <div class="topbar">
      <button class="btn" id="cvBack">← All classes</button>
      <div class="flex">
        <button class="btn small" id="cvCode">Show join code</button>
        <a class="btn small" id="cvVillage" href="village.html?class=${encodeURIComponent(c.id)}">🏘 Village</a>
        <button class="btn small" id="cvRename">Rename</button>
        <button class="btn small" id="cvArchive">${c.archived ? 'Unarchive' : 'Archive'}</button>
        <button class="btn small" id="cvCsv">⬇ Export CSV</button>
      </div>
    </div>
    <div class="flex"><h2 style="margin:0">${esc(c.name)}</h2><span class="code-pill">${esc(c.join_code)}</span></div>
    <div class="tiles">
      <div class="card tile-stat"><div class="lbl">Students</div><div class="num">${overview.length}</div><div class="sub">${active} have played</div></div>
      <div class="card tile-stat"><div class="lbl">Games played</div><div class="num">${sessions.length}</div><div class="sub">${sessions[0] ? 'last ' + day(sessions[0].played_at) : 'none yet'}</div></div>
      <div class="card tile-stat"><div class="lbl">Class accuracy</div><div class="num">${totalQ ? Math.round((100 * totalC) / totalQ) + '%' : '-'}</div><div class="sub">${fmt(totalC)} of ${fmt(totalQ)} answers right</div></div>
      <div class="card tile-stat"><div class="lbl">Questions to review</div><div class="num">${review}</div><div class="sub">under 60% correct</div></div>
    </div>
    <div class="tabs flex" id="cvTabs">
      <button class="btn ${tab === 'students' ? 'primary' : ''}" data-tab="students">Students</button>
      <button class="btn ${tab === 'games' ? 'primary' : ''}" data-tab="games">Game history</button>
      <button class="btn ${tab === 'review' ? 'primary' : ''}" data-tab="review">What to reteach</button>
      <button class="btn ${tab === 'practice' ? 'primary' : ''}" data-tab="practice">Practice at home</button>
      <button class="btn ${tab === 'homework' ? 'primary' : ''}" data-tab="homework">📋 Homework</button>
      <button class="btn ${tab === 'challenge' ? 'primary' : ''}" data-tab="challenge">🏆 Class Challenge</button>
      <button class="btn ${tab === 'ssets' ? 'primary' : ''}" data-tab="ssets">✏️ Student sets${waiting ? ` <span class="code-pill">${waiting}</span>` : ''}</button>
    </div>
    <div class="card" style="padding:18px" id="cvPanel"></div>`;
  renderTab();
  $('#cvBack').onclick = () => { current = null; showClasses(); };
  $('#cvCode').onclick = () => showCode(c);
  $('#cvRename').onclick = async () => {
    const name = prompt('New class name', c.name); if (!name) return;
    current = await accounts.updateClass(c.id, name, null); Object.assign(c, current); current = c; renderClass();
  };
  $('#cvArchive').onclick = async () => {
    if (!c.archived && !confirm('Archive this class? Students can no longer join it, but all results are kept.')) return;
    const u = await accounts.updateClass(c.id, null, !c.archived); c.archived = u.archived; renderClass();
  };
  $('#cvCsv').onclick = () => exportCsv(c, overview);
  $('#cvTabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (!b) return; tab = b.dataset.tab; $$('#cvTabs .btn').forEach(x => x.classList.toggle('primary', x === b)); renderTab(); };
}

function renderTab() {
  const panel = $('#cvPanel');
  const { overview, sessions, hard } = cache;
  if (tab === 'students') {
    panel.innerHTML = overview.length ? `<div class="table-wrap"><table class="data-table"><thead><tr>
        <th>Student</th><th>Games</th><th>Accuracy</th><th>Last 10 games</th><th>Last played</th><th>Coins</th><th>Give coins</th><th></th></tr></thead><tbody>
      ${overview.map(r => `<tr data-id="${esc(r.user_id)}">
        <td><button class="linkish" data-student="${esc(r.user_id)}">${esc(r.real_name || r.display_name)}</button><br><span class="muted" style="font-size:.8rem">${r.real_name ? 'In games: ' + esc(r.display_name) + ' · ' : ''}${esc(r.email || '')}</span></td>
        <td>${r.games}</td><td>${pctBar(r.accuracy)}</td><td>${sparkline(r.recent, 'Game')}</td><td>${day(r.last_played)}</td>
        <td><span class="coin-pill">🪙 ${fmt(r.coins)}</span></td>
        <td class="flex"><button class="btn small" data-give="10">+10</button><button class="btn small" data-give="50">+50</button></td>
        <td><button class="btn small danger" data-remove="${esc(r.user_id)}" title="Remove from class">✕</button></td></tr>`).join('')}
      </tbody></table></div>
      <p class="muted" style="font-size:.85rem">Click a student’s name to see their progress chart and the questions they miss most.</p>`
      : `<p>No students in this class yet. Show the join code <span class="code-pill">${esc(current.join_code)}</span>, or pick this class in a game lobby and everyone who plays signed in is added.</p>`;
  } else if (tab === 'practice') {
    const { practice, assigned } = cache;
    const mine = getSets().filter(x => !isSample(x.id));
    const on = new Set(assigned.map(a => a.set_id));
    panel.innerHTML = `<h3 style="margin-top:0">Sets this class can practice</h3>
      <p class="muted" style="margin-top:0">Students find these on their <b>Practice</b> page (wiserealm.org/practice.html), with flashcards, English skill games (spelling, listening, unscramble, fill the gap),
        arcade games and the 3D class games, plus a Daily Quest that mixes all their sets. Practice earns up to 50 coins a day.</p>
      ${mine.length ? `<div class="flex" style="flex-direction:column;align-items:flex-start;gap:6px">${mine.map(x =>
        `<label class="flex"><input type="checkbox" class="asg" data-set="${esc(x.id)}" ${on.has(x.id) ? 'checked' : ''}> <b>${esc(x.title)}</b> <span class="muted">(${x.items.length} questions)</span></label>`).join('')}</div>`
        : '<p>You don’t have your own question sets yet. Create one, or <b>Duplicate</b> a sample set, on the main teacher page.</p>'}
      <div id="asgMsg" class="muted" style="min-height:1.2em;margin-top:6px"></div>
      <h3>Who’s practicing</h3>
      ${practice.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Student</th><th>Sessions</th><th>Minutes</th><th>Mastered (★★★)</th><th>Streak</th><th>Last practiced</th></tr></thead><tbody>
        ${practice.map(r => `<tr><td><b>${esc(r.real_name || r.display_name)}</b>${r.real_name ? `<br><span class="muted" style="font-size:.8rem">In games: ${esc(r.display_name)}</span>` : ''}</td><td>${r.sessions}</td><td>${r.minutes}</td>
          <td>${r.total_cards ? pctBar((100 * r.mastered) / r.total_cards) + ` <span class="muted">${r.mastered}/${r.total_cards}</span>` : '<span class="muted">no sets assigned</span>'}</td>
          <td>${r.streak ? '🔥 ' + r.streak : '-'}</td><td>${day(r.last_practiced)}</td></tr>`).join('')}</tbody></table></div>`
        : '<p class="muted">No students in this class yet.</p>'}`;
    panel.querySelectorAll('.asg').forEach(cb => (cb.onchange = async () => {
      const msg = $('#asgMsg');
      try { await accounts.assignSet(current.id, cb.dataset.set, cb.checked); msg.textContent = cb.checked ? 'Assigned! Students can practice it now.' : 'Removed from practice.'; cache.assigned = await accounts.classAssignedSets(current.id); }
      catch (e) { cb.checked = !cb.checked; msg.textContent = e.message; }
    }));
  } else if (tab === 'challenge') {
    renderChallenge(panel);
  } else if (tab === 'homework') {
    renderHomework(panel);
  } else if (tab === 'ssets') {
    renderStudentSets(panel);
  } else if (tab === 'games') {
    panel.innerHTML = sessions.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>When</th><th>Game</th><th>Question set</th><th>Players</th><th>Accuracy</th><th></th></tr></thead><tbody>
      ${sessions.map(s => `<tr class="clickable" data-session="${s.id}"><td>${when(s.played_at)}</td><td>${esc(MODE_NAMES[s.mode] || s.mode)}</td><td>${esc(s.set_title || '')}</td>
        <td>${s.players}</td><td>${pctBar(s.accuracy)}</td><td><button class="btn small" data-session="${s.id}">Details</button></td></tr>`).join('')}
      </tbody></table></div>` : '<p class="muted">No games saved for this class yet. Pick this class in the lobby (with coins on) and results are saved automatically.</p>';
  } else {
    panel.innerHTML = hard.length ? `<p class="muted" style="margin-top:0">Questions this class gets wrong most often, across all games. Tick some and make a review set to play again.</p>
      <div class="table-wrap"><table class="data-table"><thead><tr><th></th><th>Question</th><th>Correct answer</th><th>% correct</th><th>Times answered</th></tr></thead><tbody>
      ${hard.map((q, i) => `<tr><td><input type="checkbox" class="rv" data-i="${i}" ${q.pct !== null && q.pct < 60 ? 'checked' : ''}></td>
        <td>${esc(q.prompt)}</td><td>${esc(q.answer || '')}</td><td>${pctBar(q.pct)}</td><td>${q.asked}</td></tr>`).join('')}
      </tbody></table></div>
      <div class="flex" style="margin-top:12px"><button class="btn primary" id="makeReview">Make a review set from ticked questions</button><span id="reviewMsg" class="muted"></span></div>`
      : '<p class="muted">Once this class has played some games, the hardest questions will show up here.</p>';
    const mk = $('#makeReview');
    if (mk) mk.onclick = () => {
      const picked = $$('.rv:checked').map(cb => hard[+cb.dataset.i]).filter(q => q && q.prompt && q.answer);
      if (picked.length < 2) return alert('Tick at least 2 questions.');
      const set = newSet(`Review: ${current.name} (${day(new Date())})`);
      set.items = picked.map(q => ({ prompt: q.prompt, answer: q.answer, wrong: [] }));
      upsertSet(set);
      $('#reviewMsg').innerHTML = `Created <b>${esc(set.title)}</b> with ${picked.length} questions. Find it under <b>All sets</b>.`;
    };
  }
}

// ---------- Student-made sets ----------
const SS_LABEL = { pending: '⏳ Waiting for you', returned: '↩ Sent back', approved: '✅ Approved' };
function renderStudentSets(panel) {
  const list = cache.studentSets, pending = list.filter(s => s.status === 'pending'), rest = list.filter(s => s.status !== 'pending');
  const qrow = (it, n) => `<div class="ss-q"><span class="ss-n">${n + 1}</span>
    <input class="input" data-f="prompt" value="${esc(it.prompt)}" maxlength="200"><input class="input" data-f="answer" value="${esc(it.answer)}" maxlength="100">
    <input class="input" data-f="w0" value="${esc((it.wrong || [])[0] || '')}" placeholder="—" maxlength="100"><input class="input" data-f="w1" value="${esc((it.wrong || [])[1] || '')}" placeholder="—" maxlength="100"></div>`;
  panel.innerHTML = `<h3 style="margin-top:0">Question sets made by students</h3>
    <p class="muted" style="margin-top:0">Students can write sets on their Practice page. Classmates only see a set after you approve it. You can fix the questions first (clear a row to remove it).
      Approving copies it into your own sets (named “… (by game name)”), assigns it to this class for practice, and gives the author 🪙 20.</p>
    ${pending.length ? pending.map(s => `<div class="card ss-rev pending" data-ss="${s.id}">
        <div class="flex" style="justify-content:space-between"><label class="flex">Name <input class="input ss-title" value="${esc(s.title)}" maxlength="60" style="min-width:260px"></label>
          <span class="muted">by <b>${esc(s.author)}</b>${s.author_game_name && s.author_game_name !== s.author ? ` (in games: ${esc(s.author_game_name)})` : ''} · ${when(s.updated_at)}</span></div>
        <div class="muted" style="margin:10px 0 4px;font-size:.85rem">Question · Right answer · Wrong answers (optional)</div>
        ${s.items.map(qrow).join('')}
        <label style="display:block;margin-top:10px">Note to the student (optional) <input class="input ss-note-in" maxlength="300" placeholder="e.g. Great job! / Please check question 3" style="width:100%"></label>
        <div class="flex" style="margin-top:10px"><button class="btn primary" data-ssok="${s.id}">✅ Approve (+20 coins)</button><button class="btn" data-ssback="${s.id}">↩ Send back to fix</button><span class="ss-msg" style="color:var(--bad)"></span></div></div>`).join('')
      : '<p class="muted">No sets waiting for review.</p>'}
    ${rest.length ? `<h3>Recent (last 30 days)</h3><div class="table-wrap"><table class="data-table"><thead><tr><th>Set</th><th>By</th><th>Questions</th><th>Status</th><th>Note</th></tr></thead><tbody>
      ${rest.map(s => `<tr><td>${esc(s.title)}</td><td>${esc(s.author)}</td><td>${s.items.length}</td><td>${SS_LABEL[s.status]}</td><td>${esc(s.note || '')}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
  const act = async (b, approve) => {
    const card = b.closest('[data-ss]'), id = +card.dataset.ss;
    const items = [...card.querySelectorAll('.ss-q')].map(q => { const v = f => q.querySelector(`[data-f="${f}"]`).value.trim(); return { prompt: v('prompt'), answer: v('answer'), wrong: [v('w0'), v('w1')].filter(Boolean) }; })
      .filter(it => it.prompt || it.answer);
    const note = card.querySelector('.ss-note-in').value;
    if (!approve && !note.trim() && !confirm('Send it back without a note? A short note helps the student fix it.')) return;
    card.querySelectorAll('button').forEach(x => (x.disabled = true));
    try {
      await accounts.reviewStudentSet(id, approve, note, card.querySelector('.ss-title').value, approve ? items : null);
      cache.studentSets = await accounts.classStudentSets(current.id);
      if (approve) cache.assigned = await accounts.classAssignedSets(current.id).catch(() => cache.assigned);
      renderStudentSets(panel);
      panel.insertAdjacentHTML('afterbegin', `<p class="hw-hit">${approve ? '✅ Approved! It’s in your sets and assigned to this class.' : '↩ Sent back.'}</p>`);
    } catch (e) { card.querySelectorAll('button').forEach(x => (x.disabled = false)); card.querySelector('.ss-msg').textContent = e.message; }
  };
  panel.querySelectorAll('[data-ssok]').forEach(b => (b.onclick = () => act(b, true)));
  panel.querySelectorAll('[data-ssback]').forEach(b => (b.onclick = () => act(b, false)));
}

// ---------- Homework ----------
const HW_KINDS = { games: 'practice games (5+ answers each)', right: 'right answers', mastery: '% of cards mastered ★★★' };
const hwGoal = h => (h.kind === 'games' ? `Play ${h.target} practice game${h.target === 1 ? '' : 's'}` : h.kind === 'right' ? `Get ${h.target} right answers` : `Master ${h.target}% of the cards`);
function renderHomework(panel) {
  const { homework, assigned } = cache;
  const inAWeek = new Date(Date.now() + 7 * 864e5).toLocaleDateString('en-CA');
  const form = assigned.length ? `<div class="hw-form">
      <label>Question set <select class="input" id="hwSet">${assigned.map(a => `<option value="${esc(a.set_id)}">${esc(a.title)}</option>`).join('')}</select></label>
      <label>Goal <span class="hw-goal"><input class="input" id="hwTarget" type="number" min="1" max="1000" value="3">
        <select class="input" id="hwKind">${Object.entries(HW_KINDS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></span></label>
      <label>Due <input class="input" id="hwDue" type="date" value="${inAWeek}" min="${new Date().toLocaleDateString('en-CA')}"></label>
      <label>Name <input class="input" id="hwTitle" maxlength="60" placeholder="(the set's name)"></label>
      <button class="btn primary" id="hwAdd">Give homework</button></div>
      <p class="muted" style="font-size:.85rem">Due at the end of that day. Only practice after you give it counts (mastery counts the cards as they are). Games answered impossibly fast don't count.</p>`
    : '<p>First tick a set under <b>Practice at home</b>, so students have something to practice.</p>';
  const list = homework.map(h => {
    const done = h.students.filter(s => s.done_at), late = done.filter(s => Date.parse(s.done_at) > Date.parse(h.due_at));
    const open = Date.parse(h.due_at) > Date.now();
    return `<div class="card hw-teacher"><div class="flex" style="justify-content:space-between">
        <div><h3>${esc(h.title)}</h3><div class="muted">${esc(h.set_title || '')} · ${esc(hwGoal(h))} · due ${when(h.due_at)}${open ? '' : ' (closed)'}</div></div>
        <div class="flex"><b>${done.length}/${h.students.length} done</b>${late.length ? ` <span class="muted">(${late.length} late)</span>` : ''}<button class="btn small danger" data-hwdel="${h.id}" title="Delete this homework">✕</button></div></div>
      <div class="hw-kids">${h.students.map(s => {
        const isLate = s.done_at && Date.parse(s.done_at) > Date.parse(h.due_at);
        return `<span class="hw-kid ${s.done_at ? (isLate ? 'late' : 'ok') : 'no'}" title="${s.done_at ? 'Done ' + when(s.done_at) : 'Not done yet'}">${s.done_at ? (isLate ? '⏰' : '✓') : '✗'} ${esc(s.name)} <span class="muted">${s.progress}${h.kind === 'mastery' ? '%' : ''}/${h.target}${h.kind === 'mastery' ? '%' : ''}</span></span>`;
      }).join('') || '<span class="muted">No students yet.</span>'}</div></div>`;
  }).join('');
  panel.innerHTML = `<h3 style="margin-top:0">Give homework</h3>
    <p class="muted" style="margin-top:0">Students see it at the top of their Practice page with their progress and the due date. It's marked done automatically when they reach the goal.</p>
    ${form}<div id="hwMsg" class="muted" style="min-height:1.2em"></div>
    <h3>Homework (last 30 days)</h3>${list || '<p class="muted">No homework yet.</p>'}`;
  const kind = $('#hwKind');
  if (kind) kind.onchange = () => { $('#hwTarget').value = { games: 3, right: 30, mastery: 80 }[kind.value]; $('#hwTarget').max = kind.value === 'mastery' ? 100 : 1000; };
  const add = $('#hwAdd');
  if (add) add.onclick = async () => {
    const setId = $('#hwSet').value, title = $('#hwTitle').value.trim() || (assigned.find(a => a.set_id === setId) || {}).title || 'Homework';
    const due = new Date($('#hwDue').value + 'T23:59:00');
    if (isNaN(due)) return ($('#hwMsg').textContent = 'Pick a due date.');
    add.disabled = true;
    try {
      await accounts.addHomework(current.id, setId, title.slice(0, 60), kind.value, +$('#hwTarget').value, due.toISOString());
      cache.homework = await accounts.classHomework(current.id); renderHomework(panel); $('#hwMsg').textContent = 'Homework given! ✓';
    } catch (e) { add.disabled = false; $('#hwMsg').textContent = e.message; }
  };
  panel.querySelectorAll('[data-hwdel]').forEach(b => (b.onclick = async () => {
    if (!confirm('Delete this homework? Students will no longer see it.')) return;
    try { await accounts.deleteHomework(+b.dataset.hwdel); cache.homework = await accounts.classHomework(current.id); renderHomework(panel); } catch (e) { alert(e.message); }
  }));
}

// ---------- Class Challenge ----------
function renderChallenge(panel) {
  const { challenge: ch, assigned } = cache;
  const running = ch && ch.active;
  const form = `<h3 style="margin-top:${running ? '18px' : '0'}">${ch ? 'Start a new challenge' : 'Start a Class Challenge'}</h3>
    <p class="muted" style="margin-top:0">Set a goal of right answers. Every right answer your students get in Practice at home, on the set you pick, wears down the boss's health.
      Students see the class total on their Practice page. Only one challenge runs at a time${running ? ', so starting a new one ends the current one' : ''}.</p>
    ${assigned.length ? `<div class="ch-form">
      <label>Name <input class="input" id="chTitle" maxlength="60" value="${esc(current.name)} vs. the boss"></label>
      <label>Question set <select class="input" id="chSet"><option value="">Any set assigned to this class</option>
        ${assigned.map(a => `<option value="${esc(a.set_id)}">${esc(a.title)}</option>`).join('')}</select></label>
      <label>Goal (right answers) <input class="input" id="chGoal" type="number" min="10" max="100000" step="10" value="${Math.max(50, (cache.overview.length || 20) * 25)}"></label>
      <label>Days <input class="input" id="chDays" type="number" min="1" max="30" value="7"></label>
      <label>Boss <select class="input" id="chBoss">${BOSSES.map((b, i) => `<option value="${i}">${esc(b.name)}</option>`).join('')}</select></label>
      <button class="btn primary" id="chStart">${running ? 'Start new challenge' : 'Start challenge'}</button>
    </div><p class="muted" style="font-size:.85rem">About 25 right answers per student makes a good week. Sessions answered impossibly fast don't count.</p>`
      : '<p>First tick a set under <b>Practice at home</b>, so students have something to practice.</p>'}
    <div id="chMsg" class="muted" style="min-height:1.2em"></div>`;
  const helpers = ch && ch.top.length ? `<h3>Helpers</h3><div class="table-wrap"><table class="data-table"><thead><tr><th>#</th><th>Student</th><th>Right answers</th></tr></thead><tbody>
      ${ch.top.map((h, i) => `<tr><td>${i + 1}</td><td>${esc(h.name)}</td><td>${fmt(h.n)}</td></tr>`).join('')}</tbody></table></div>` : '';
  panel.innerHTML = ch ? `${challengeCard(ch, { teacher: true })}
      <div class="flex" style="margin-top:12px">
        <button class="btn primary" id="chBigBtn">📺 Show on big screen</button>
        ${ch.active ? '<button class="btn" id="chStop">End challenge now</button>' : ''}
        ${ch.done && !ch.rewarded ? `<span class="flex"><button class="btn" id="chReward">🪙 Give each helper</button>
          <input class="input" id="chCoins" type="number" min="1" max="100" value="20" style="width:80px"> coins</span>` : ''}
      </div>
      ${helpers}${ch.active ? '' : form}${ch.active ? `<details style="margin-top:14px"><summary style="cursor:pointer">Start a different challenge instead</summary>${form}</details>` : ''}`
    : form;
  const msg = t => { const m = $('#chMsg'); if (m) m.textContent = t; else alert(t); };
  const redo = async v => { cache.challenge = v === undefined ? await accounts.classChallenge(current.id) : v; renderChallenge(panel); };
  const start = $('#chStart');
  if (start) start.onclick = async () => {
    start.disabled = true;
    try {
      await redo(await accounts.startChallenge(current.id, $('#chSet').value || null, $('#chTitle').value, +$('#chGoal').value, +$('#chDays').value, +$('#chBoss').value));
    } catch (e) { start.disabled = false; msg(e.message); }
  };
  const stop = $('#chStop');
  if (stop) stop.onclick = async () => {
    if (!confirm('End this challenge now? Right answers after this won’t count.')) return;
    try { await redo(await accounts.stopChallenge(ch.id)); } catch (e) { alert(e.message); }
  };
  const rw = $('#chReward');
  if (rw) rw.onclick = async () => {
    const n = +$('#chCoins').value;
    if (!confirm(`Give ${n} coins to each of the ${ch.helpers} student${ch.helpers === 1 ? '' : 's'} who helped?`)) return;
    try { const k = await accounts.rewardChallenge(ch.id, n); await redo(); alert(`Done. ${k} student${k === 1 ? '' : 's'} got ${n} coins.`); } catch (e) { alert(e.message); }
  };
  const big = $('#chBigBtn');
  if (big) big.onclick = () => openBigScreen(ch);
}

function openBigScreen(ch) {
  const o = $('#chBig');
  $('#chBigBody').innerHTML = bigScreen(ch);
  o.classList.add('on');
  animateBars(o);
  if (o.requestFullscreen) o.requestFullscreen().catch(() => {});
}
function closeBigScreen() {
  $('#chBig').classList.remove('on');
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
$('#chBigClose').onclick = closeBigScreen;
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#chBig').classList.contains('on')) closeBigScreen(); });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) $('#chBig').classList.remove('on'); });

async function openStudent(uid) {
  const d = await accounts.studentDetail(current.id, uid);
  const g = d.games;
  const acc = x => (x.total ? Math.round((100 * x.correct) / x.total) : 0);
  const totalC = g.reduce((s, x) => s + x.correct, 0), totalQ = g.reduce((s, x) => s + x.total, 0);
  const firstHalf = g.slice(0, Math.floor(g.length / 2)), secondHalf = g.slice(Math.floor(g.length / 2));
  const avg = l => { const t = l.reduce((s, x) => s + x.total, 0); return t ? Math.round((100 * l.reduce((s, x) => s + x.correct, 0)) / t) : null; };
  const trend = g.length >= 4 ? avg(secondHalf) - avg(firstHalf) : null;
  $('#detailBody').innerHTML = `
    <div class="flex"><div><h2 style="margin:0">${esc(d.profile.real_name || d.profile.name)}</h2>
        <span class="muted" style="font-size:.9rem">${d.profile.real_name ? 'In games: <b>' + esc(d.profile.name) + '</b> · ' : ''}${esc(d.profile.email || '')}</span></div>
      <span class="spacer"></span><button class="btn small" id="renameStudent" data-uid="${esc(uid)}" data-name="${esc(d.profile.name)}">✏️ Rename (in-game name)</button>
      <button class="btn small" id="resetHouse" data-uid="${esc(uid)}" data-name="${esc(d.profile.real_name || d.profile.name)}">🏠 Reset house</button>
      <button class="btn small danger" id="deleteStudent" data-uid="${esc(uid)}" data-name="${esc(d.profile.real_name || d.profile.name)}">🗑 Delete data</button></div>
    <div class="tiles">
      <div class="card tile-stat"><div class="lbl">Games</div><div class="num">${g.length}</div></div>
      <div class="card tile-stat"><div class="lbl">Accuracy</div><div class="num">${totalQ ? Math.round((100 * totalC) / totalQ) + '%' : '-'}</div><div class="sub">${totalC} of ${totalQ} right</div></div>
      <div class="card tile-stat"><div class="lbl">Trend</div><div class="num">${trend === null ? '-' : (trend >= 0 ? '▲ +' : '▼ ') + trend + '%'}</div><div class="sub">recent games vs earlier</div></div>
      <div class="card tile-stat"><div class="lbl">Coins</div><div class="num">${fmt(d.profile.coins)}</div></div>
    </div>
    <h3>Accuracy per game</h3>
    ${barChart(g.slice(-20).map(x => ({ value: acc(x), label: day(x.played_at), tip: `${when(x.played_at)} · ${MODE_NAMES[x.mode] || x.mode} · ${x.set_title || ''}: ${x.correct}/${x.total} (${acc(x)}%)` })), { title: 'Accuracy per game' })}
    <h3>Questions missed most</h3>
    ${d.missed.length ? `<table class="data-table"><thead><tr><th>Question</th><th>Correct answer</th><th>Missed</th></tr></thead><tbody>
      ${d.missed.slice(0, 15).map(m => `<tr><td>${esc(m.prompt)}</td><td>${esc(m.answer || '')}</td><td>${m.times}×</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Nothing missed yet. 🎉</p>'}
    <h3>Recent games</h3>
    ${g.length ? `<table class="data-table"><thead><tr><th>When</th><th>Game</th><th>Set</th><th>Correct</th><th>Place</th></tr></thead><tbody>
      ${g.slice().reverse().slice(0, 15).map(x => `<tr><td>${when(x.played_at)}</td><td>${esc(MODE_NAMES[x.mode] || x.mode)}</td><td>${esc(x.set_title || '')}</td>
        <td>${x.correct}/${x.total} (${acc(x)}%)</td><td>${x.rank ? `#${x.rank} of ${x.players}` : '-'}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">No games yet.</p>'}`;
  $('#detail').showModal();
}

async function openSession(id) {
  const s = await accounts.sessionDetail(id);
  const qs = s.questions.map((q, i) => ({ ...q, i, pct: q.n ? Math.round((100 * q.r) / q.n) : null }));
  $('#detailBody').innerHTML = `
    <h2 style="margin-top:0">${esc(MODE_NAMES[s.mode] || s.mode)} · ${esc(s.set_title || '')}</h2>
    <p class="muted">${when(s.played_at)} · ${s.results.length} signed-in players</p>
    <h3>How each question went</h3>
    <table class="data-table"><thead><tr><th>#</th><th>Question</th><th>Answer</th><th>% correct</th></tr></thead><tbody>
      ${qs.map(q => `<tr><td>${q.i + 1}</td><td>${esc(q.p)}</td><td>${esc(q.a)}</td><td>${q.n ? pctBar(q.pct) + ` <span class="muted">(${q.r}/${q.n})</span>` : '<span class="muted">no answers</span>'}</td></tr>`).join('')}
    </tbody></table>
    <h3>Players</h3>
    <table class="data-table"><thead><tr><th>Place</th><th>Student</th><th>Correct</th><th>Score</th><th>Missed questions</th></tr></thead><tbody>
      ${s.results.map(r => `<tr><td>${r.rank ? '#' + r.rank : '-'}</td><td>${esc(r.real_name || r.name)}</td><td>${r.correct}/${r.total}</td><td>${fmt(r.score)}</td>
        <td class="muted">${(r.missed || []).map(i => '#' + (i + 1)).join(', ') || '-'}</td></tr>`).join('')}
    </tbody></table>`;
  $('#detail').showModal();
}

function exportCsv(c, rows) {
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [['Student', 'In-game name', 'Email', 'Games played', 'Correct', 'Questions answered', 'Accuracy %', 'Last played', 'Coins'].map(q).join(',')]
    .concat(rows.map(r => [r.real_name || r.display_name, r.display_name, r.email, r.games, r.correct, r.total, r.accuracy ?? '', r.last_played ? new Date(r.last_played).toLocaleDateString() : '', r.coins].map(q).join(',')));
  const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${c.name.replace(/[^\w\- ]+/g, '').trim() || 'class'} progress ${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------------- events ----------------
$('#createClass').onclick = async () => {
  const name = $('#newClassName').value.trim();
  if (!name) return $('#newClassName').focus();
  try { const c = await accounts.createClass(name); $('#newClassName').value = ''; await renderGrid(); showCode(c); }
  catch (e) { alert(e.message); }
};
$('#newClassName').addEventListener('keydown', e => { if (e.key === 'Enter') $('#createClass').click(); });
$('#showArchived').onchange = renderGrid;
$('#classGrid').addEventListener('click', e => {
  const o = e.target.closest('[data-open]'); if (o) return openClass(o.dataset.open);
  const c = e.target.closest('[data-code]'); if (c) return showCode(classes.find(x => x.id === c.dataset.code));
});
$('#classView').addEventListener('click', async e => {
  const st = e.target.closest('[data-student]'); if (st) return openStudent(st.dataset.student);
  const se = e.target.closest('[data-session]'); if (se) return openSession(+se.dataset.session);
  const give = e.target.closest('[data-give]');
  if (give) {
    const tr = give.closest('tr'); give.disabled = true;
    try { await accounts.giveCoins(tr.dataset.id, +give.dataset.give, 'From your teacher'); await renderClass(); } catch (err) { alert(err.message); give.disabled = false; }
    return;
  }
  const rm = e.target.closest('[data-remove]');
  if (rm) {
    if (!confirm('Remove this student from the class? Their past results stay saved.')) return;
    await accounts.removeMember(current.id, rm.dataset.remove); await renderClass();
  }
});
$('#detailClose').onclick = () => $('#detail').close();
$('#detailBody').addEventListener('click', async e => {
  const rh = e.target.closest('#resetHouse');
  if (rh) {
    if (!confirm(`Reset ${rh.dataset.name}'s house to the starter room? Their furniture stays theirs; only the decorating is cleared.`)) return;
    try { await accounts.resetHouse(rh.dataset.uid); alert('Done. Their house is back to the starter room.'); } catch (err) { alert(err.message); }
    return;
  }
  const del = e.target.closest('#deleteStudent');
  if (del) {
    // For when a family asks for their child's data to be deleted.
    const typed = prompt(`Delete ${del.dataset.name}'s WiseRealm data?\n\nIf they are only in your classes, their whole account is deleted (coins, items, results, practice). If another teacher also has them, only your classes' records are removed.\n\nThis can't be undone. Type DELETE to confirm.`);
    if ((typed || '').trim().toUpperCase() !== 'DELETE') return;
    try {
      const r = await accounts.deleteStudentData(del.dataset.uid);
      alert(r === 'deleted' ? 'Done. Their account and all its data were deleted.' : 'Done. Your records about this student were removed. (Another teacher also has them, so their account still exists.)');
      $('#detail').close(); await renderClass();
    } catch (err) { alert(err.message); }
    return;
  }
  const b = e.target.closest('#renameStudent'); if (!b) return;
  const name = prompt('New name for this student (2 to 16 characters)', b.dataset.name);
  if (!name) return;
  try { await accounts.renameStudent(b.dataset.uid, name); await openStudent(b.dataset.uid); if (current) await renderClass(); }
  catch (err) { alert(err.message); }
});
$('#codeClose').onclick = () => $('#codeDialog').close();
