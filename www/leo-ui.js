/* Leo v1.8.1 interface layer: laptop sidebar, themes, greeting, sources, copy. Pure UI: never touches the AI. */
(() => {
'use strict';
const $ = id => document.getElementById(id), html = document.documentElement;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/* ---------- theme: auto / light / dark ---------- */
const THEMES = ['auto', 'light', 'dark'], ICON = { auto: 'Theme: Auto', light: 'Theme: Light', dark: 'Theme: Dark' };
let theme = 'auto'; try { theme = localStorage.getItem('leo.theme') || 'auto'; } catch (_) {}
if (!THEMES.includes(theme)) theme = 'auto';
function applyTheme() {
  html.dataset.theme = theme;
  const dark = theme === 'dark' || (theme === 'auto' && !matchMedia('(prefers-color-scheme: light)').matches);
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = dark ? '#0e1014' : '#faf9f5';
  document.querySelectorAll('[data-themebtn]').forEach(b => { b.textContent = ICON[theme]; });
}
function cycleTheme() { theme = THEMES[(THEMES.indexOf(theme) + 1) % 3]; try { localStorage.setItem('leo.theme', theme); } catch (_) {} applyTheme(); }
applyTheme();

/* ---------- greeting hero (shown while a chat is empty) ---------- */
const log = $('log');
const hero = el('div'); hero.id = 'leoHero';
const h2 = el('h2'), hp = el('p', '', 'How can I help today?'); hero.append(h2, hp);
if (log) log.parentNode.insertBefore(hero, log);
function greet() {
  const h = new Date().getHours(), part = h < 5 ? 'Hello' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const n = (typeof S !== 'undefined' && S.name) ? ', ' + S.name : '';
  h2.textContent = part + n;
}
function updateEmpty() {
  const msgs = log ? log.querySelectorAll('.msg').length : 0;
  const empty = msgs <= 1 && typeof mode !== 'undefined' && mode !== '3d';
  document.body.classList.toggle('is-empty', empty);
  if (empty) greet();
}

/* ---------- sources (Perplexity-style cards) and copy ---------- */
const URL_RE = /https?:\/\/[^\s)\]>"'<]+/g;
function openLink(e, url) {
  const n = window.LeoNative;
  if (n && n.isNative && n.openExternal) { e.preventDefault(); n.openExternal(url).catch(() => {}); }
}
function decorate() {
  if (!log || (typeof busy !== 'undefined' && busy)) return;
  log.querySelectorAll('.msg.leo:not([data-done])').forEach(m => {
    const text = m.textContent || '';
    if (text === '…' || !text.trim()) return;
    if (log.querySelectorAll('.msg').length <= 1) return;
    m.dataset.done = '1';
    const after = el('div', 'acts');
    const copy = el('button', '', 'Copy'); copy.type = 'button';
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(m.textContent); copy.textContent = 'Copied'; } catch (_) { copy.textContent = 'Copy failed'; }
      setTimeout(() => { copy.textContent = 'Copy'; }, 1400);
    });
    after.append(copy);
    const urls = [...new Set((text.match(URL_RE) || []).map(u => u.replace(/[.,;:!?]+$/, '')))].slice(0, 6);
    let srcs = null;
    if (urls.length) {
      srcs = el('div', 'srcs'); srcs.append(el('div', 'lbl', 'Sources'));
      urls.forEach((u, i) => {
        let host = u; try { const x = new URL(u); host = x.hostname.replace(/^www\./, '') + (x.pathname.length > 1 ? x.pathname.slice(0, 22) : ''); } catch (_) {}
        const a = el('a', 'src'); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.append(el('b', '', String(i + 1)), el('span', '', host));
        a.addEventListener('click', e => openLink(e, u));
        srcs.append(a);
      });
    }
    m.after(after); if (srcs) after.after(srcs);
  });
}

/* ---------- laptop sidebar ---------- */
const side = el('nav'); side.id = 'leoSide'; side.setAttribute('aria-label', 'Leo navigation');
document.body.appendChild(side);
let q = '';
function renderSide() {
  if (typeof S === 'undefined') return;
  const keep = side.querySelector('input'); const had = keep && document.activeElement === keep;
  side.textContent = '';
  side.append(el('div', 'brand', '✦ Leo'));
  const nb = el('button', 'new', '＋  New chat'); nb.type = 'button';
  nb.addEventListener('click', () => { if (busy) return; const m = mode === '3d' ? 'chat' : mode; delete S.cur[m]; save(); setMode(m); });
  side.append(nb);
  [['chat', '💬', 'Chat'], ['study', '📚', 'Study'], ['game', '🎮', 'Game'], ['3d', '🧊', '3D builder']].forEach(([m, ic, name]) => {
    const b = el('button', mode === m ? 'on' : '', ic + '  ' + name); b.type = 'button';
    b.addEventListener('click', () => { const t = document.querySelector('#modes button[data-m="' + m + '"]'); if (t) t.click(); setTimeout(renderSide, 50); });
    side.append(b);
  });
  const search = el('input'); search.type = 'text'; search.placeholder = 'Search chats'; search.value = q;
  search.addEventListener('input', () => { q = search.value; renderSide(); });
  side.append(search, el('div', 'lbl', 'Recent'));
  const list = el('div', 'recent'); const needle = q.trim().toLowerCase();
  S.convs.slice().sort((a, b) => b.ts - a.ts).filter(c => c.msgs && c.msgs.length > 1 && (!needle || (c.title || '').toLowerCase().includes(needle))).slice(0, 60).forEach(c => {
    const b = el('button', S.cur[c.mode] === c.id && mode === c.mode ? 'on' : ''); b.type = 'button';
    b.append(el('span', '', c.title || 'New chat'));
    const x = el('i', '', '×'); x.title = 'Delete chat'; b.append(x);
    b.addEventListener('click', e => {
      if (busy) return;
      if (e.target === x) { S.convs = S.convs.filter(k => k.id !== c.id); const was = S.cur[c.mode] === c.id; if (was) delete S.cur[c.mode]; save(); if (was && mode === c.mode) setMode(mode); renderSide(); return; }
      S.cur[c.mode] = c.id; save(); setMode(c.mode); renderSide();
    });
    list.append(b);
  });
  if (!list.children.length) list.append(el('p', '', 'No chats yet'));
  side.append(list);
  const brain = el('button', '', '🧠  ' + (($('brainChip') && $('brainChip').textContent) || 'Brain').replace(/\s*▾\s*$/, '')); brain.type = 'button';
  brain.addEventListener('click', () => $('brainChip') && $('brainChip').click());
  side.append(brain);
  const foot = el('div', 'foot');
  [['✦ Hub', () => $('bHub').click()], ['Tools', () => $('bTools').click()], ['Teach', () => $('bTeach').click()], ['Style', () => $('bStyle').click()],
   ['Updates', () => { if (typeof openSheet === 'function' && typeof buildUpdater === 'function') openSheet('Leo AI Updater', buildUpdater); }]].forEach(([t, fn]) => {
    const b = el('button', '', t); b.type = 'button'; b.addEventListener('click', fn); foot.append(b);
  });
  const tb = el('button', '', ICON[theme]); tb.type = 'button'; tb.setAttribute('data-themebtn', ''); tb.addEventListener('click', cycleTheme); foot.append(tb);
  side.append(foot);
  if (had) { const n = side.querySelector('input'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
}

/* phone/tablet: theme button in the header */
const hdr = document.querySelector('header');
if (hdr) { const b = el('button', '', ICON[theme]); b.type = 'button'; b.id = 'bTheme'; b.setAttribute('data-themebtn', ''); b.addEventListener('click', cycleTheme); hdr.append(b); }
applyTheme();

/* ---------- keep everything in sync ---------- */
let timer = 0;
function refresh() { clearTimeout(timer); timer = setTimeout(() => { updateEmpty(); decorate(); renderSide(); }, 250); }
if (log) new MutationObserver(refresh).observe(log, { childList: true, characterData: true, subtree: true });
const send = $('send'); if (send) new MutationObserver(refresh).observe(send, { attributes: true, attributeFilter: ['aria-label'] });
const chip = $('brainChip'); if (chip) new MutationObserver(refresh).observe(chip, { childList: true, characterData: true, subtree: true });
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', applyTheme);
setTimeout(() => { updateEmpty(); renderSide(); }, 400);
})();
