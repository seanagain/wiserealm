// Practice at home: students write their own question sets. The teacher checks each one before
// classmates can see it (supabase/schema.sql, save_student_set / review_student_set).
import { esc } from './common.js';
import { accounts } from './supa.js';

const STATUS = { pending: ['⏳', 'Waiting for your teacher'], returned: ['↩', 'Sent back to fix'], approved: ['✅', 'Approved! Your class can practice it'] };

// The card at the bottom of the Practice hub: a button and the student's own sets.
export function mineCard(list) {
  return `<div class="card ss-card"><div class="flex" style="justify-content:space-between">
      <div><h3>✏️ Make your own question set</h3>
      <div class="muted">Write 4 to 30 questions for your class. When your teacher approves it, everyone can practice it, and you get 🪙 20!</div></div>
      <button class="btn primary" id="ssNew">Make a set</button></div>
    ${list.length ? `<div class="ss-list">${list.map(s => `<div class="ss-row"><span class="ss-st ${s.status}">${STATUS[s.status][0]}</span>
        <div class="grow"><b>${esc(s.title)}</b> <span class="muted">· ${s.items.length} questions · ${esc(s.class_name || '')} · ${STATUS[s.status][1]}</span>
        ${s.note ? `<div class="ss-note">Your teacher: “${esc(s.note)}”</div>` : ''}</div>
        ${s.status === 'approved' ? '' : `<button class="btn small" data-ssedit="${s.id}">Edit</button><button class="btn small danger" data-ssdel="${s.id}" title="Delete">✕</button>`}</div>`).join('')}</div>` : ''}</div>`;
}

const row = (it = {}, n) => `<div class="ss-q"><span class="ss-n">${n + 1}</span>
  <input class="input" data-f="prompt" maxlength="200" placeholder="Question" value="${esc(it.prompt || '')}">
  <input class="input" data-f="answer" maxlength="100" placeholder="Right answer" value="${esc(it.answer || '')}">
  <input class="input ss-w" data-f="w0" maxlength="100" placeholder="Wrong (optional)" value="${esc((it.wrong || [])[0] || '')}">
  <input class="input ss-w" data-f="w1" maxlength="100" placeholder="Wrong (optional)" value="${esc((it.wrong || [])[1] || '')}"></div>`;

// The editor, drawn into root. done() is called after sending or cancelling.
export async function openEditor(root, set, done) {
  root.innerHTML = '<div class="spinner" style="margin:30px auto"></div>';
  const classes = ((await accounts.myStats().catch(() => ({}))).classes || []);
  const items = set ? set.items.slice() : [{}, {}, {}, {}];
  root.innerHTML = `<div class="card pr-panel ss-edit">
    <div class="flex" style="justify-content:space-between"><h2 style="margin:0">✏️ ${set ? 'Fix your set' : 'Make a question set'}</h2><button class="btn" id="ssCancel">Cancel</button></div>
    ${set && set.note ? `<p class="ss-note">Your teacher: “${esc(set.note)}”</p>` : ''}
    <p class="muted">Only your teacher sees it until they approve it. Then your class can practice it with your game name on it. Wrong answers are optional: if you leave them empty, other answers from your set are used.</p>
    <div class="ss-top"><label>Name <input class="input" id="ssTitle" maxlength="60" placeholder="e.g. Animals in English" value="${esc(set ? set.title : '')}"></label>
      <label>For class <select class="input" id="ssClass">${classes.map(c => `<option value="${esc(c.id)}" ${set && set.class_id === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label></div>
    ${classes.length ? '' : '<p style="color:var(--bad)">Join your class on <a href="me.html">My profile</a> first.</p>'}
    <div id="ssRows">${items.map(row).join('')}</div>
    <div class="flex" style="margin-top:10px"><button class="btn" id="ssAdd">+ Add a question</button><span class="muted" id="ssCount"></span></div>
    <div class="flex" style="margin-top:16px"><button class="btn primary big" id="ssSend" ${classes.length ? '' : 'disabled'}>Send to my teacher ▶</button><span id="ssMsg" style="color:var(--bad)"></span></div></div>`;
  const $ = s => root.querySelector(s);
  const count = () => { const n = root.querySelectorAll('.ss-q').length; $('#ssCount').textContent = `${n} / 30`; $('#ssAdd').disabled = n >= 30; };
  count();
  $('#ssAdd').onclick = () => { const n = root.querySelectorAll('.ss-q').length; if (n < 30) { $('#ssRows').insertAdjacentHTML('beforeend', row({}, n)); count(); root.querySelectorAll('.ss-q')[n].querySelector('input').focus(); } };
  $('#ssCancel').onclick = () => done(false);
  $('#ssSend').onclick = async () => {
    const list = [...root.querySelectorAll('.ss-q')].map(q => {
      const v = f => q.querySelector(`[data-f="${f}"]`).value;
      return { prompt: v('prompt'), answer: v('answer'), wrong: [v('w0'), v('w1')].filter(w => w.trim()) };
    });
    $('#ssSend').disabled = true; $('#ssMsg').textContent = '';
    try { await accounts.saveStudentSet(set ? set.id : null, $('#ssClass').value, $('#ssTitle').value, list); done(true); }
    catch (e) { $('#ssSend').disabled = false; $('#ssMsg').textContent = e.message; }
  };
}
