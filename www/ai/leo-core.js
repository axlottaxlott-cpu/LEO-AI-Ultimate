/* Leo AI Core v1.5.0 — permission-first local intelligence foundation. */
(() => {
  'use strict';
  const PREFIX = 'leo.v15.';
  const safeJSON = (v, fallback) => { try { return JSON.parse(v); } catch { return fallback; } };
  const store = {
    get(key, fallback = null) { return safeJSON(localStorage.getItem(PREFIX + key), fallback); },
    set(key, value) { localStorage.setItem(PREFIX + key, JSON.stringify(value)); return value; },
    remove(key) { localStorage.removeItem(PREFIX + key); }
  };
  const memory = {
    list() { return store.get('memory', []); },
    remember(text, tags = []) {
      const value = String(text || '').trim(); if (!value) throw new Error('Memory cannot be empty.');
      const items = this.list(); const item = { id: crypto.randomUUID?.() || String(Date.now()), text: value.slice(0, 5000), tags: tags.slice(0, 12), createdAt: new Date().toISOString() };
      items.unshift(item); store.set('memory', items.slice(0, 500)); return item;
    },
    forget(id) { store.set('memory', this.list().filter(x => x.id !== id)); },
    clear() { store.remove('memory'); },
    search(query, limit = 8) { const terms = tokenize(query); return this.list().map(x => ({...x, score: terms.filter(t => (x.text + ' ' + (x.tags || []).join(' ')).toLowerCase().includes(t)).length})).filter(x => x.score).sort((a,b) => b.score-a.score).slice(0, limit); }
  };
  function tokenize(s) { return (String(s).toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || []).slice(0, 32); }
  const knowledge = {
    list() { return store.get('knowledge', []); },
    add(title, text, meta = {}) {
      title = String(title || 'Untitled').slice(0, 200); text = String(text || '').trim();
      if (!text) throw new Error('Knowledge text is empty.');
      const chunks = text.match(/[\s\S]{1,1200}(?:\s|$)/g) || [text]; const docs = this.list();
      chunks.forEach((chunk, i) => docs.push({ id: crypto.randomUUID?.() || `${Date.now()}-${i}`, title, text: chunk.trim(), source: meta.source || 'local', part: i + 1, createdAt: new Date().toISOString() }));
      store.set('knowledge', docs.slice(-5000)); return { title, chunks: chunks.length };
    },
    search(query, limit = 6) {
      const terms = tokenize(query); return this.list().map(d => ({...d, score: terms.reduce((n,t) => n + ((d.title + ' ' + d.text).toLowerCase().split(t).length - 1), 0)})).filter(d => d.score > 0).sort((a,b) => b.score-a.score).slice(0, limit).map(({title,text,source,part,score}) => ({title,text,source,part,score}));
    },
    clear() { store.remove('knowledge'); }
  };
  const tools = new Map();
  function registerTool(name, schema, handler, options = {}) {
    if (!/^[a-z][a-z0-9_]{1,40}$/.test(name) || typeof handler !== 'function') throw new Error('Invalid tool registration.');
    tools.set(name, { name, schema, handler, permission: options.permission || 'local', description: options.description || '' });
  }
  async function runTool(name, args = {}, { approved = false } = {}) {
    const tool = tools.get(name); if (!tool) throw new Error(`Unknown tool: ${name}`);
    if (tool.permission !== 'local' && !approved) throw new Error(`Permission required: ${tool.permission}. Ask the user before running this tool.`);
    return tool.handler(args);
  }
  registerTool('calculator', { expression: 'string' }, ({expression}) => {
    const s = String(expression || '').trim(); if (!s || s.length > 120 || !/^[\d\s()+\-*/%.]+$/.test(s)) throw new Error('Only basic arithmetic is supported.');
    // Arithmetic-only character allowlist; no identifiers, property access or function calls.
    const result = Function(`"use strict"; return (${s})`)(); if (!Number.isFinite(result)) throw new Error('Result is not finite.'); return { result };
  }, {description:'Evaluate basic arithmetic locally.'});
  registerTool('save_note', { title:'string', content:'string' }, ({title,content}) => {
    const notes = store.get('notes', []); const item = {id:crypto.randomUUID?.() || String(Date.now()), title:String(title||'Note').slice(0,160), content:String(content||'').slice(0,10000), createdAt:new Date().toISOString()};
    notes.unshift(item); store.set('notes', notes.slice(0,500)); return {saved:true,id:item.id};
  }, {description:'Save a note on this device.'});
  registerTool('search_memory', { query:'string' }, ({query}) => memory.search(query), {description:'Search user-approved local memories.'});
  registerTool('search_knowledge', { query:'string' }, ({query}) => knowledge.search(query), {description:'Search locally indexed documents.'});
  const router = {
    providers() { return store.get('providers', []); },
    saveProvider(p) { const list=this.providers().filter(x=>x.id!==p.id); list.push({id:p.id||crypto.randomUUID?.()||String(Date.now()),name:String(p.name||'Provider'),baseUrl:String(p.baseUrl||''),model:String(p.model||''),mode:p.mode==='local'?'local':'cloud',enabled:!!p.enabled}); store.set('providers',list); return list; },
    choose({offline=false,prefer='auto'}={}) { const all=this.providers().filter(p=>p.enabled); if (offline || prefer==='local') return all.find(p=>p.mode==='local') || null; return all.find(p=>p.mode===(prefer==='cloud'?'cloud':'local')) || all.find(p=>p.mode==='cloud') || all[0] || null; }
  };
  const agent = {
    createPlan(goal, steps = []) { const plan={id:crypto.randomUUID?.()||String(Date.now()),goal:String(goal||'').slice(0,2000),steps:steps.slice(0,20).map((s,i)=>({id:i+1,task:String(s).slice(0,500),status:'pending'})),createdAt:new Date().toISOString(),status:'awaiting_review'}; store.set('lastPlan',plan); return plan; },
    getPlan() { return store.get('lastPlan',null); },
    setStep(id,status) { const p=this.getPlan(); if(!p) throw new Error('No plan exists.'); const s=p.steps.find(x=>x.id===id); if(!s) throw new Error('Step not found.'); if(!['pending','done','blocked'].includes(status)) throw new Error('Invalid status.'); s.status=status; p.status=p.steps.every(x=>x.status==='done')?'completed':'in_progress'; store.set('lastPlan',p); return p; }
  };
  const capabilities = {version:'1.5.0', localMemory:true, localKnowledgeSearch:true, permissionGatedTools:true, taskPlanning:true, nativeLiteRtLmBridge:!!window.LeoNativeBrain, streamingCloud:true, arbitraryDeviceControl:false, productionVectorDatabase:false};
  window.LeoAI = {version:'1.5.0',store,memory,knowledge,tools:{register:registerTool,list:()=>[...tools.values()].map(({name,schema,permission,description})=>({name,schema,permission,description})),run:runTool},router,agent,capabilities};
  window.dispatchEvent(new CustomEvent('leo-ai-core-ready',{detail:capabilities}));
})();
