// Class Challenge: the whole class wears down a boss together with right answers from Practice at home.
import { esc, fmt } from './common.js';
import { BOSSES, bossSVG } from './boss.js';

export const bossIndex = ch => Math.max(0, Math.min(BOSSES.length - 1, (ch && ch.boss) | 0));

// Whole days left (rounded up), or 0 once it has ended.
export function daysLeft(ch, now = Date.now()) {
  const ms = Date.parse(ch.ends_at) - now;
  return ms > 0 ? Math.ceil(ms / 864e5) : 0;
}

export function hpLeft(ch) { return Math.max(0, ch.goal - ch.total); }

export function statusLine(ch, now = Date.now()) {
  if (ch.done) return ch.rewarded ? `Defeated! Everyone who helped got 🪙 ${ch.reward}.` : 'Defeated! The class reached the goal. 🎉';
  if (!ch.active) return 'This challenge has ended.';
  const d = daysLeft(ch, now);
  return `${fmt(hpLeft(ch))} right answer${hpLeft(ch) === 1 ? '' : 's'} to go · ${d} day${d === 1 ? '' : 's'} left`;
}

export function hpBar(ch) {
  const f = ch.goal ? hpLeft(ch) / ch.goal : 0;
  return `<div class="hp-bar ch-bar"><div class="hp-fill" style="transform:scaleX(${f.toFixed(4)})"></div>
    <div class="hp-text">${fmt(Math.min(ch.total, ch.goal))} / ${fmt(ch.goal)}</div></div>`;
}

const helperList = (top, max) => top.slice(0, max).map((h, i) =>
  `<li><span class="ch-rank">${i + 1}</span> ${esc(h.name)} <b>${fmt(h.n)}</b></li>`).join('');

// The card students see on their Practice page and the teacher sees on the class page.
export function challengeCard(ch, { teacher = false, now = Date.now() } = {}) {
  const b = bossIndex(ch);
  return `<div class="card ch-card${ch.done ? ' ch-done' : ''}">
    <div class="ch-boss${ch.done ? ' ch-beaten' : ''}">${bossSVG(b)}</div>
    <div class="ch-main">
      <div class="ch-kicker">🏆 Class Challenge${teacher ? '' : ' · ' + esc(ch.class_name || '')}</div>
      <h3 style="margin:2px 0 6px">${esc(ch.title)}</h3>
      <div class="muted" style="font-size:.9rem">Beat ${esc(BOSSES[b].name)} with right answers in Practice${ch.set_title ? ` on <b>${esc(ch.set_title)}</b>` : ''}.</div>
      ${hpBar(ch)}
      <div class="ch-status">${statusLine(ch, now)}</div>
      ${teacher ? '' : `<div class="muted">You’ve helped with <b>${fmt(ch.mine)}</b> right answer${ch.mine === 1 ? '' : 's'}${ch.helpers ? ` · ${ch.helpers} classmate${ch.helpers === 1 ? '' : 's'} helping` : ''}.</div>`}
      ${!teacher && ch.top.length ? `<ol class="ch-top">${helperList(ch.top, 5)}</ol>` : ''}
    </div>
  </div>`;
}

// Full-screen view for the projector, e.g. on Monday morning.
export function bigScreen(ch, { now = Date.now() } = {}) {
  const b = bossIndex(ch);
  return `<div class="ch-big">
    <div class="ch-kicker">🏆 Class Challenge · ${esc(ch.class_name || '')}</div>
    <h1>${esc(ch.title)}</h1>
    <div class="ch-big-boss${ch.done ? ' ch-beaten' : ''}">${bossSVG(b)}</div>
    <div class="hp-wrap"><div class="hp-name">${esc(BOSSES[b].name)}</div>${hpBar(ch)}</div>
    <div class="ch-status">${statusLine(ch, now)}</div>
    ${ch.top.length ? `<h2>Top helpers</h2><ol class="ch-top ch-top-big">${helperList(ch.top, 10)}</ol>` : '<p class="muted">No right answers yet. Practice at home to start the attack!</p>'}
  </div>`;
}

// Starts the bar full of health and drains it to where the class is, so the drop is seen on the big screen.
export function animateBars(root) {
  root.querySelectorAll('.ch-bar .hp-fill').forEach(el => {
    const to = el.style.transform; el.style.transform = 'scaleX(1)';
    requestAnimationFrame(() => requestAnimationFrame(() => (el.style.transform = to)));
  });
}
