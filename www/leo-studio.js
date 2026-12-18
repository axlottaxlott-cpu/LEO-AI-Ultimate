/* AI Studio: make 2D games, 3D games, animations and small apps, then play, change, save and export them.
   Generated code runs in a sandboxed frame with no network and no access to Leo's data or keys. */
(() => {
'use strict';
const TYPES = {
  '2D game': 'a 2D game drawn on a canvas',
  '3D game': 'a 3D game using the global THREE (three.js r149, already loaded; do not import it or load any file)',
  '2D animation': 'a looping 2D animation on a canvas',
  '3D animation': 'a looping 3D animation using the global THREE (three.js r149, already loaded)',
  'App or website': 'a small single-page app or website'
};
const RULES = 'Reply with ONLY one complete HTML document, from <!DOCTYPE html> to </html>, no explanations. All CSS and JavaScript inline. No external files, links, fetch or storage: draw graphics with code and make sounds with WebAudio. It must fit any screen (resize the canvas), and work with BOTH touch (on-screen buttons or drag) and keyboard or mouse. Games need a start state, score, game over and restart. Keep the code compact.';

/* ---------- ready-made starters: work offline, no AI needed ---------- */
const page = (body, script) => `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#0b1323;color:#fff;font:16px system-ui;touch-action:none;overflow:hidden}canvas{display:block}</style></head><body>${body}<script>${script}<\/script></body></html>`;
const CANVAS = 'const c=document.querySelector("canvas"),x=c.getContext("2d");let W,H;const fit=()=>{W=c.width=innerWidth;H=c.height=innerHeight};addEventListener("resize",fit);fit();';
const STARTERS = {
  Snake: ['2D game', page('<canvas></canvas>', CANVAS + `
let s,d,f,score,dead,start;const N=15;
const food=()=>{do f=[Math.random()*N|0,Math.random()*N|0];while(s.some(p=>p+''==f+''))};
const reset=()=>{s=[[7,7]];d=[1,0];score=0;dead=false;food()};reset();
const turn=(a,b)=>{if(s.length<2||a!=-d[0]||b!=-d[1])d=[a,b]};
addEventListener("keydown",e=>{const k={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(k){e.preventDefault();turn(...k)}});
addEventListener("pointerdown",e=>start=[e.clientX,e.clientY]);
addEventListener("pointerup",e=>{if(dead)return reset();const a=e.clientX-start[0],b=e.clientY-start[1];if(Math.hypot(a,b)>20)Math.abs(a)>Math.abs(b)?turn(Math.sign(a),0):turn(0,Math.sign(b))});
setInterval(()=>{if(!dead){const h=[s[0][0]+d[0],s[0][1]+d[1]];if(h[0]<0||h[1]<0||h[0]>=N||h[1]>=N||s.some(p=>p+''==h+''))dead=true;else{s.unshift(h);h+''==f+''?(score++,food()):s.pop()}}
const u=Math.min(W,H-40)/N,ox=(W-u*N)/2;x.fillStyle="#0b1323";x.fillRect(0,0,W,H);x.fillStyle="#1b2942";x.fillRect(ox,36,u*N,u*N);
x.fillStyle="#ffd45c";x.fillRect(ox+f[0]*u,36+f[1]*u,u-2,u-2);x.fillStyle="#3ee089";s.forEach(p=>x.fillRect(ox+p[0]*u,36+p[1]*u,u-2,u-2));
x.fillStyle="#fff";x.font="16px system-ui";x.fillText(dead?"Game over: "+score+". Tap to restart":"Score "+score+" (swipe or arrows)",10,24)},160);`)],
  'Brick breaker': ['2D game', page('<canvas></canvas>', CANVAS + `
let px=.5,b,bricks,score,over;const reset=()=>{b={x:.5,y:.7,vx:.35,vy:-.5};bricks=[];for(let r=0;r<4;r++)for(let i=0;i<7;i++)bricks.push([i,r]);score=0;over=""};reset();
addEventListener("pointermove",e=>px=e.clientX/W);addEventListener("pointerdown",e=>{px=e.clientX/W;if(over)reset()});
addEventListener("keydown",e=>{if(e.key=="ArrowLeft")px-=.08;if(e.key=="ArrowRight")px+=.08;if(e.key==" "&&over)reset()});
let t=performance.now();(function f(n){const dt=Math.min(.03,(n-t)/1000)||0;t=n;px=Math.max(.1,Math.min(.9,px));
if(!over){b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.x<.02||b.x>.98){b.vx*=-1;b.x=Math.max(.02,Math.min(.98,b.x))}if(b.y<.02)b.vy=Math.abs(b.vy);
if(b.vy>0&&b.y>.9&&b.y<.93&&Math.abs(b.x-px)<.12){b.vy*=-1;b.vx=(b.x-px)*4}
const i=bricks.findIndex(([c,r])=>b.x>c/7&&b.x<(c+1)/7&&b.y>.1+r*.05&&b.y<.15+r*.05);if(i>=0){bricks.splice(i,1);b.vy*=-1;score++}
if(b.y>1)over="Game over";if(!bricks.length)over="You win"}
x.fillStyle="#0b1323";x.fillRect(0,0,W,H);bricks.forEach(([c,r])=>{x.fillStyle="hsl("+r*60+",70%,60%)";x.fillRect(c*W/7+2,(.1+r*.05)*H+2,W/7-4,H*.05-4)});
x.fillStyle="#fff";x.fillRect((px-.1)*W,.91*H,.2*W,10);x.beginPath();x.arc(b.x*W,b.y*H,7,0,7);x.fill();x.font="16px system-ui";x.fillText(over?over+": "+score+". Tap to restart":"Score "+score,10,24);requestAnimationFrame(f)})(t);`)],
  'Tic-tac-toe': ['2D game', page('<p id="m" style="text-align:center"></p><div id="g" style="display:grid;grid-template-columns:repeat(3,80px);gap:6px;justify-content:center"></div><p style="text-align:center"><button id="r">Restart</button></p>', `
let b,p;const W=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const won=()=>W.find(l=>b[l[0]]&&l.every(i=>b[i]==b[l[0]]));
function draw(){g.innerHTML="";b.forEach((v,i)=>{const e=document.createElement("button");e.textContent=v;e.style.cssText="height:80px;font-size:36px";e.onclick=()=>{if(v||won())return;b[i]=p;if(!won())p=p=="X"?"O":"X";draw()};g.appendChild(e)});m.textContent=won()?p+" wins!":b.every(Boolean)?"Draw!":"Turn: "+p}
(r.onclick=()=>{b=Array(9).fill("");p="X";draw()})();`)],
  'Solar system': ['2D animation', page('<canvas></canvas>', CANVAS + `
(function f(t){x.fillStyle="#050814";x.fillRect(0,0,W,H);const u=Math.min(W,H)/2;x.fillStyle="#ffd45c";x.beginPath();x.arc(W/2,H/2,u*.1,0,7);x.fill();
[[.25,"#b8b8b8",1.6],[.4,"#e8a85c",1.1],[.6,"#4a8de0",.7],[.8,"#d6603a",.45]].forEach(([r,c,s])=>{x.strokeStyle="#22304d";x.beginPath();x.arc(W/2,H/2,u*r,0,7);x.stroke();x.fillStyle=c;x.beginPath();x.arc(W/2+Math.cos(t*s/1000)*u*r,H/2+Math.sin(t*s/1000)*u*r,u*.035,0,7);x.fill()});requestAnimationFrame(f)})(0);`)],
  'Spinning 3D planet': ['3D animation', page('', `
const R=new THREE.WebGLRenderer({antialias:true});document.body.appendChild(R.domElement);const S=new THREE.Scene(),C=new THREE.PerspectiveCamera(50,1,.1,100);C.position.z=7;
const fit=()=>{R.setSize(innerWidth,innerHeight);C.aspect=innerWidth/innerHeight;C.updateProjectionMatrix()};addEventListener("resize",fit);fit();
S.add(new THREE.AmbientLight(0x445566));const L=new THREE.DirectionalLight(0xffffff,1);L.position.set(3,2,4);S.add(L);
const P=new THREE.Mesh(new THREE.IcosahedronGeometry(1.6,2),new THREE.MeshStandardMaterial({color:0x4a8de0,flatShading:true}));const M=new THREE.Mesh(new THREE.SphereGeometry(.35,16,16),new THREE.MeshStandardMaterial({color:0xcccccc}));S.add(P,M);
(function f(t){P.rotation.y=t/2000;M.position.set(Math.cos(t/900)*2.8,.4,Math.sin(t/900)*2.8);R.render(S,C);requestAnimationFrame(f)})(0);`)]
};

/* ---------- running code safely ---------- */
let threeSource = null;
async function three() {
  if (threeSource === null) {
    const r = await fetch('vendor/three.min.js');
    if (!r.ok) throw new Error('3D engine file is missing');
    threeSource = (await r.text()).replace(/<\/script/gi, '<\\/script');
  }
  return threeSource;
}
const CSP = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\';script-src \'unsafe-inline\';style-src \'unsafe-inline\';img-src data: blob:;media-src data: blob:">';
const GUARD = '<script>window.androidBridge=undefined;onerror=function(m,s,l){parent.postMessage({leoError:String(m)+" (line "+l+")"},"*")}<\/script>';
async function assemble(code) {
  const engine = /\bTHREE\./.test(code) ? '<script>' + await three() + '<\/script>' : '';
  const head = CSP + GUARD + engine;
  // Function replacement: the engine source contains "$" sequences.
  return /<head[^>]*>/i.test(code) ? code.replace(/<head[^>]*>/i, m => m + head) : head + code;
}
function extract(text) {
  const start = text.search(/<!doctype html|<html/i), end = text.toLowerCase().lastIndexOf('</html>');
  return start >= 0 && end > start ? text.slice(start, end + 7) : null;
}

/* ---------- saved projects ---------- */
const KEY = 'leo.x.projects';
const projects = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
function keep(p) {
  const list = projects().filter(x => x.id !== p.id); list.unshift(p);
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 30))); return true; } catch { return false; }
}

let current = null; // survives closing the screen
function build(box) {
  box.appendChild(el('p', 'n2', 'Describe what you want. Creating needs a cloud brain (Brain button). The starters below work offline. Simple games work best, and first tries can have bugs.'));
  const type = el('select');
  for (const n of Object.keys(TYPES)) { const o = el('option', '', n); o.value = n; type.appendChild(o); }
  labeled(box, 'Make a', type);
  const idea = el('textarea'); idea.placeholder = 'e.g. a car race where I dodge trucks and collect fuel'; labeled(box, 'Your idea, or the change you want', idea);
  const button = (label, fn, pri) => { const b = el('button', 'btn' + (pri ? ' pri' : ''), label); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const msg = el('p', 'n2', ''), frame = el('iframe');
  frame.setAttribute('sandbox', 'allow-scripts'); frame.title = 'Your creation';
  frame.style.cssText = 'width:100%;height:65vh;border:0;border-radius:14px;background:#0b1323'; frame.hidden = true;
  let lastError = '', working = false;
  const onMessage = e => {
    if (!frame.isConnected) return removeEventListener('message', onMessage);
    if (e.source === frame.contentWindow && e.data && typeof e.data.leoError === 'string') { lastError = e.data.leoError.slice(0, 300); msg.textContent = 'The game has an error: ' + lastError + '. Tap "Fix error".'; }
  };
  addEventListener('message', onMessage);

  async function run() {
    lastError = '';
    try { frame.srcdoc = await assemble(current.code); frame.hidden = false; type.value = current.type; frame.scrollIntoView({ block: 'nearest' }); }
    catch (e) { msg.textContent = "I couldn't start it: " + e.message; }
  }
  async function ai(request, fresh) {
    if (working) return;
    if (!sample || busy) { msg.textContent = 'Leo is busy. Try again in a moment.'; return; }
    if (!window.__leoCloud.get() && !confirm('The on-phone brain is too small to write good games. Try anyway?')) return;
    if (!allowCloud()) return;
    working = true; msg.textContent = 'Building… this can take a minute or two.';
    const started = Date.now(), timer = setInterval(() => { msg.textContent = 'Building… ' + Math.round((Date.now() - started) / 1000) + 's'; }, 1000);
    try {
      const old = fresh ? '' : '\n\nCURRENT CODE:\n' + current.code + '\n\nReturn the whole updated document.';
      const r = await sample('You are an expert game and app developer. Make ' + TYPES[fresh ? type.value : current.type] + '.\n' + RULES + '\n\nREQUEST: ' + request + old, { cache: false, modelTier: 'complex', maxTokens: 16000 });
      const code = extract(r.text || '');
      if (!code) throw new Error('cut');
      current = fresh ? { id: Date.now().toString(36), name: request.slice(0, 40), type: type.value, code } : { ...current, code };
      msg.textContent = keep(current) ? 'Saved to My projects.' : 'Storage is full. Delete old projects to save this one.';
      idea.value = ''; renderList(); if (box.isConnected) await run();
    } catch (e) {
      msg.textContent = e.message === 'cut' ? "The AI didn't return a complete program. Ask for something smaller, or use a stronger model." : errText(e, "I couldn't build it. Try again.");
    } finally { clearInterval(timer); working = false; }
  }
  const need = () => { if (!current) msg.textContent = 'Create or open something first.'; return current; };
  const row = el('div', 'row'); row.style.flexWrap = 'wrap';
  row.append(
    button('✨ Create new', () => idea.value.trim() ? ai(idea.value.trim(), true) : (msg.textContent = 'Type your idea first.'), true),
    button('✏️ Change it', () => need() && (idea.value.trim() ? ai(idea.value.trim(), false) : (msg.textContent = 'Type the change you want.'))),
    button('🔧 Fix error', () => need() && ai('Fix this problem: ' + (lastError || idea.value.trim() || 'it does not work correctly'), false)),
    button('▶ Restart', () => need() && run()),
    button('⬇ Export', async () => need() && saveFile((current.name.replace(/[^\w]+/g, '-') || 'leo-game') + '.html', new Blob([await assemble(current.code)], { type: 'text/html' })))
  );
  box.append(row, msg, frame);

  box.appendChild(el('label', '', 'Starters'));
  const starters = el('div', 'row'); starters.style.flexWrap = 'wrap';
  for (const [name, [kind, code]] of Object.entries(STARTERS)) starters.appendChild(button(name, () => { current = { id: 's-' + name, name, type: kind, code }; msg.textContent = ''; run(); }));
  box.appendChild(starters);

  box.appendChild(el('label', '', 'My projects'));
  const list = el('div'); box.appendChild(list);
  function renderList() {
    list.textContent = '';
    const all = projects();
    if (!all.length) list.appendChild(el('p', 'n2', 'Nothing saved yet.'));
    for (const p of all) {
      const line = el('div', 'lesson'), name = el('span', '', p.name + ' · ' + p.type); name.style.cursor = 'pointer';
      name.addEventListener('click', () => { current = p; msg.textContent = ''; run(); });
      line.append(name, button('×', () => { if (confirm('Delete "' + p.name + '"?')) { try { localStorage.setItem(KEY, JSON.stringify(projects().filter(x => x.id !== p.id))); } catch {} renderList(); } }));
      list.appendChild(line);
    }
  }
  renderList();
}
window.LeoStudio = { build, assemble, extract, STARTERS };
})();
