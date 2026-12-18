/* Leo 1.6 extras: offline tools, notes and to-dos, storage manager, backup. No libraries, nothing runs until used. */
(() => {
'use strict';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem('leo.x.' + k)) || d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem('leo.x.' + k, JSON.stringify(v)); return true; } catch { return false; } };
const FULL = "I couldn't save that. The phone's storage for Leo is full.";

/* ---------- offline chat commands ---------- */
const UNITS = { // [family, size in base unit]
  mm:['len',.001], cm:['len',.01], m:['len',1], km:['len',1000], inch:['len',.0254], ft:['len',.3048], mile:['len',1609.344],
  g:['mass',.001], kg:['mass',1], lb:['mass',.45359237], oz:['mass',.028349523],
  ml:['vol',.001], l:['vol',1], gal:['vol',3.785411784],
  mb:['data',1], gb:['data',1024], tb:['data',1048576]
};
const ALIAS = { inches:'inch', feet:'ft', foot:'ft', miles:'mile', meter:'m', meters:'m', kms:'km', grams:'g', kgs:'kg', lbs:'lb', pounds:'lb', litre:'l', litres:'l', liter:'l', liters:'l', celsius:'c', fahrenheit:'f' };
const num = n => String(+n.toPrecision(8));
function random(n) { const max = 4294967296 - (4294967296 % n), a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= max); return a[0] % n; }

function command(text) {
  const t = text.trim(); let m;
  if ((m = t.match(/^(?:convert\s+)?(-?\d+(?:\.\d+)?)\s*°?([a-z]+)\s+(?:to|in)\s+°?([a-z]+)$/i))) {
    const v = +m[1], a = ALIAS[m[2].toLowerCase()] || m[2].toLowerCase(), b = ALIAS[m[3].toLowerCase()] || m[3].toLowerCase();
    if (a === 'c' && b === 'f') return `${v} °C = ${num(v * 9 / 5 + 32)} °F`;
    if (a === 'f' && b === 'c') return `${v} °F = ${num((v - 32) * 5 / 9)} °C`;
    if (UNITS[a] && UNITS[b] && UNITS[a][0] === UNITS[b][0]) return `${v} ${a} = ${num(v * UNITS[a][1] / UNITS[b][1])} ${b}`;
    return null; // not a unit question, let the model answer
  }
  if ((m = t.match(/^(\d+(?:\.\d+)?)\s*%\s*of\s+(\d+(?:\.\d+)?)$/i))) return `${m[1]}% of ${m[2]} = ${num(m[1] * m[2] / 100)}`;
  if ((m = t.match(/^password(?:\s+(\d{1,2}))?$/i))) {
    const len = Math.max(8, Math.min(64, +m[1] || 16)), set = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*?';
    return Array.from({ length: len }, () => set[random(set.length)]).join('') + '\n(Copy it now. Delete this chat afterwards, because chats are saved.)';
  }
  if (/^(?:toss|flip)(?: a)? coin$/i.test(t)) return random(2) ? 'Heads!' : 'Tails!';
  if (/^roll(?: a)? (?:dice|die)$/i.test(t)) return 'You rolled ' + (random(6) + 1) + '.';
  if ((m = t.match(/^note\s*[:\-]\s*([\s\S]+)$/i))) return addItem('notes', m[1]) ? 'Note saved.' : FULL;
  if ((m = t.match(/^todo\s*[:\-]\s*(.+)$/i))) return addItem('todos', m[1]) ? 'Added to your to-do list.' : FULL;
  if (/^(?:my )?notes$/i.test(t)) return list('notes', 'No notes yet. Type "note: buy milk".');
  if (/^(?:my )?(?:todos?|to-do list)$/i.test(t)) return list('todos', 'Your to-do list is empty. Type "todo: finish homework".');
  if ((m = t.match(/^done\s+(\d+)$/i))) {
    const a = read('todos', []), item = a[+m[1] - 1];
    if (!item) return 'There is no to-do with that number.';
    a.splice(+m[1] - 1, 1); return write('todos', a) ? 'Done: ' + item.text : FULL;
  }
  return null;
}
function addItem(kind, text) { const a = read(kind, []); a.push({ text: text.trim().slice(0, 2000), at: Date.now() }); return write(kind, a.slice(-200)); }
function list(kind, empty) { const a = read(kind, []); return a.length ? a.map((x, i) => `${i + 1}. ${x.text}`).join('\n') : empty; }

const baseQuick = window.quickCmd;
window.quickCmd = text => command(text) ?? baseQuick(text);

/* ---------- screens ---------- */
function button(label, fn, primary) { const b = el('button', 'btn' + (primary ? ' pri' : ''), label); b.type = 'button'; b.addEventListener('click', fn); return b; }

function buildNotes(box) {
  for (const [kind, title, hint] of [['todos', 'To-do list', 'Add a task'], ['notes', 'Notes', 'Write a note']]) {
    box.appendChild(el('label', '', title));
    const row = el('div', 'row'), input = el('input'), items = el('div');
    input.type = 'text'; input.maxLength = 2000; input.placeholder = hint;
    const render = () => {
      items.textContent = '';
      read(kind, []).forEach((x, i) => {
        const line = el('div', 'lesson');
        line.append(el('span', '', x.text), button('×', () => { const a = read(kind, []); a.splice(i, 1); write(kind, a); render(); }));
        items.appendChild(line);
      });
    };
    const add = () => { if (input.value.trim() && addItem(kind, input.value)) { input.value = ''; render(); } };
    input.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
    row.append(input, button('Add', add, true)); box.append(row, items); render();
  }
}

function buildStorage(box) {
  const info = el('p', 'n2', 'Checking storage…'), items = el('div');
  box.append(info, items);
  const refresh = async () => {
    try { const q = await navigator.storage.estimate(); info.textContent = 'Leo is using about ' + (q.usage / 1048576).toFixed(1) + ' MB on this phone.'; }
    catch { info.textContent = 'This phone does not report storage use.'; }
    items.textContent = '';
    const L = window.__leoLib;
    for (const m of L.list().filter(x => x.kind === 'device')) {
      const line = el('div', 'lesson'), label = el('span', '', m.name + ' · checking…');
      line.appendChild(label); items.appendChild(line);
      L.has(m.id).then(has => {
        if (has === undefined) {
          label.textContent = m.name + ' · not checked yet';
          line.appendChild(button('Check', async () => { label.textContent = m.name + ' · checking…'; const r = await L.has(m.id, true); label.textContent = m.name + (r === null ? ' · needs internet to check' : r ? ' · downloaded' : ' · not downloaded'); if (r) line.appendChild(button('Delete', async () => { if (confirm('Delete this downloaded brain to free space?')) { await L.drop(m.id); refresh(); } })); }));
          return;
        }
        label.textContent = m.name + (has === null ? ' · needs internet to check' : has ? ' · downloaded' : ' · not downloaded');
        if (has) line.appendChild(button('Delete', async () => {
          if (confirm('Delete this downloaded brain to free space?')) { await L.drop(m.id); refresh(); }
        }));
      });
    }
  };
  refresh();
}

/* Backups never include API keys or the creator PIN. */
const BACKUP = ['leo.v1', 'leo.x.notes', 'leo.x.todos', 'leo.x.best.coins', 'leo.x.best.dodge', 'leo.x.best.maze', 'leo.x.projects'];
function buildBackup(box) {
  box.appendChild(el('p', 'n2', 'Save your chats, lessons, style, notes and to-dos to one file. API keys and the creator PIN are not included.'));
  const msg = el('p', 'n2', ''), file = el('input');
  file.type = 'file'; file.accept = '.json,application/json';
  box.appendChild(button('Save backup', () => {
    save();
    const data = {};
    for (const k of BACKUP) { const v = localStorage.getItem(k); if (v) data[k] = v; }
    if (data['leo.v1']) { const s = JSON.parse(data['leo.v1']); delete s.lock; data['leo.v1'] = JSON.stringify(s); }
    saveFile('leo-backup.json', new Blob([JSON.stringify({ leoBackup: 1, data })], { type: 'application/json' }));
  }, true));
  box.appendChild(el('label', '', 'Restore from a backup file'));
  box.append(file, msg);
  file.addEventListener('change', async () => {
    try {
      const j = JSON.parse(await file.files[0].text());
      if (j.leoBackup !== 1 || !j.data) throw 0;
      const next = {};
      for (const k of BACKUP) if (typeof j.data[k] === 'string') {
        const v = JSON.parse(j.data[k]);
        if (k === 'leo.v1') v.lock = S.lock; // keep this phone's PIN
        next[k] = JSON.stringify(v);
      }
      if (!Object.keys(next).length) throw 0;
      if (!confirm('Replace the data on this phone with this backup?')) return;
      for (const k in next) localStorage.setItem(k, next[k]);
      location.reload();
    } catch { msg.textContent = 'That is not a valid Leo backup.'; }
  });
}

const baseHub = window.buildHub;
window.buildHub = box => {
  baseHub(box);
  const grid = box.querySelector('.hub-grid');
  const cards = [['✨', 'AI Studio', 'Make games, animations, apps', 'AI Studio', b => LeoStudio.build(b)], ...Object.entries(LeoAgent.TITLES).map(([kind, name]) => [{ research: '🔎', agent: '🤖', compare: '⚖️', file: '📄' }[kind], name, 'Needs a brain', name, b => LeoAgent.build(kind, b)]), ['🎮', '3D games', 'Coins, dodge and maze', '3D games', b => LeoGames.build(b)], ['🗣️', 'Voice translate', 'Speak Hindi, hear Tamil', 'Voice translate', b => LeoVoice.build(b)], ['📝', 'Notes & to-do', 'Works offline', 'Notes & to-do', buildNotes], ['💾', 'Storage', 'See and free up space', 'Storage', buildStorage]];
  if (creator) cards.push(['📦', 'Backup', 'Save or restore your data', 'Backup', buildBackup]);
  for (const [icon, title, desc, heading, build] of cards) {
    const c = el('button', 'hub-card'); c.type = 'button';
    c.append(el('span', 'hub-icon', icon), el('b', '', title), el('small', '', desc));
    c.addEventListener('click', () => openSheet(heading, build));
    grid.appendChild(c);
  }
  box.appendChild(el('p', 'n2', 'Offline commands: note: …, todo: …, todos, done 1, 5 km to miles, 30 c to f, 15% of 800, password 16, toss coin, roll dice.'));
};
})();
