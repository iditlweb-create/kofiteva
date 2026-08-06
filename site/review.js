/* ══ שכבת הערות — בחירת אלמנט, כתיבת הערה, ושליחה לקלוד בלחיצה אחת ══ */
(function(){
'use strict';

/* the review layer is a local working tool — never shown on the published site */
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$/.test(location.hostname)
           || location.protocol === 'file:';
if(!LOCAL) return;

const KEY = 'kofiteva-notes-v1';
let notes = [];
try{ notes = JSON.parse(localStorage.getItem(KEY) || '[]'); }catch(e){ notes = []; }

let picking = false, hoverEl = null, panelOpen = false;

/* ─────────── styles ─────────── */
const css = document.createElement('style');
css.textContent = `
#rv-root,#rv-root *{box-sizing:border-box;font-family:'Discovery',system-ui,sans-serif;font-weight:300}
#rv-bar{position:fixed;z-index:2147483000;bottom:18px;inset-inline-start:18px;display:flex;gap:8px;
  align-items:center;background:rgba(14,18,28,.92);backdrop-filter:blur(16px);border-radius:99px;
  padding:7px 8px;box-shadow:0 14px 40px rgba(0,0,0,.6);border:1px solid rgba(234,219,192,.16)}
.rv-b{border:0;cursor:pointer;border-radius:99px;padding:10px 16px;font-size:14px;font-weight:500;
  background:rgba(234,219,192,.10);color:#EADBC0;white-space:nowrap;transition:background .2s,color .2s}
.rv-b:hover{background:rgba(234,219,192,.2)}
.rv-b.hot{background:#F2661E;color:#fff}
.rv-b.send{background:#2E7D46;color:#fff}
.rv-b.send:hover{background:#379a55}
.rv-count{min-width:26px;height:26px;border-radius:99px;background:#F2661E;color:#fff;font-size:12.5px;
  font-weight:500;display:grid;place-items:center;padding:0 7px}

#rv-hl{position:fixed;z-index:2147482900;pointer-events:none;border:2px solid #F2661E;border-radius:5px;
  background:rgba(242,102,30,.12);display:none;transition:all .07s linear}
#rv-tip{position:fixed;z-index:2147482950;pointer-events:none;background:#F2661E;color:#fff;font-size:12px;
  padding:4px 9px;border-radius:5px;display:none;white-space:nowrap;letter-spacing:.02em}

#rv-pop{position:fixed;z-index:2147483100;width:320px;max-width:calc(100vw - 24px);
  background:#12172380;background:rgba(16,21,33,.97);backdrop-filter:blur(18px);
  border:1px solid rgba(234,219,192,.2);border-radius:14px;padding:14px;display:none;
  box-shadow:0 24px 70px rgba(0,0,0,.7);direction:rtl}
#rv-pop .t{font-size:11.5px;color:#F2661E;letter-spacing:.12em;margin-bottom:8px;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
#rv-pop textarea{width:100%;height:88px;resize:vertical;background:rgba(255,255,255,.07);
  border:1px solid rgba(234,219,192,.2);border-radius:8px;color:#EADBC0;padding:9px 11px;font-size:14.5px;
  outline:none;line-height:1.6}
#rv-pop textarea:focus{border-color:#F2661E}
#rv-pop .row{display:flex;gap:8px;margin-top:10px}
#rv-pop .row .rv-b{flex:1;justify-content:center;text-align:center;padding:9px}

.rv-pin{position:fixed;z-index:2147482980;width:26px;height:26px;border-radius:50% 50% 50% 3px;
  background:#F2661E;color:#fff;font-size:12.5px;font-weight:500;display:grid;place-items:center;
  cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.55);transform:translate(50%,-50%)}
.rv-pin:hover{background:#fff;color:#F2661E}

#rv-panel{position:fixed;z-index:2147483050;bottom:74px;inset-inline-start:18px;width:370px;
  max-width:calc(100vw - 36px);max-height:64vh;overflow:auto;background:rgba(16,21,33,.97);
  backdrop-filter:blur(18px);border:1px solid rgba(234,219,192,.2);border-radius:14px;padding:14px;
  display:none;box-shadow:0 24px 70px rgba(0,0,0,.7);direction:rtl;color:#EADBC0}
#rv-panel h4{margin:0 0 12px;font-family:'Cooperative',serif;font-weight:400;font-size:19px}
.rv-item{border:1px solid rgba(234,219,192,.14);border-radius:10px;padding:10px 12px;margin-bottom:9px}
.rv-item .m{font-size:11px;color:#F2661E;letter-spacing:.1em;margin-bottom:5px;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rv-item .x{float:left;cursor:pointer;color:rgba(234,219,192,.5);font-size:16px;line-height:1}
.rv-item .x:hover{color:#E05A4A}
.rv-item p{margin:0;font-size:14px;line-height:1.6}
#rv-toast{position:fixed;z-index:2147483200;bottom:78px;inset-inline-start:18px;background:#2E7D46;
  color:#fff;padding:12px 18px;border-radius:10px;font-size:14.5px;display:none;
  box-shadow:0 16px 44px rgba(0,0,0,.6);direction:rtl;max-width:340px;line-height:1.6}
body.rv-picking, body.rv-picking *{cursor:crosshair!important}
@media print{#rv-root{display:none}}
@media(max-width:640px){
  #rv-bar{inset-inline:10px;bottom:calc(10px + env(safe-area-inset-bottom));justify-content:center;
    flex-wrap:wrap;border-radius:16px}
  .rv-b{padding:9px 13px;font-size:13px}
  #rv-panel{inset-inline:10px;width:auto;bottom:calc(72px + env(safe-area-inset-bottom));max-height:56vh}
  #rv-pop{inset-inline:12px!important;width:auto;max-width:none}
  #rv-toast{inset-inline:12px;max-width:none;bottom:calc(76px + env(safe-area-inset-bottom))}
}
`;
document.head.appendChild(css);

/* ─────────── DOM ─────────── */
const root = document.createElement('div');
root.id = 'rv-root';
root.innerHTML = `
<div id="rv-hl"></div>
<div id="rv-tip"></div>
<div id="rv-bar">
  <button class="rv-b" id="rv-pick">✎ סימון הערה</button>
  <button class="rv-b" id="rv-list">הערות <span class="rv-count" id="rv-num">0</span></button>
  <button class="rv-b send" id="rv-send">⇧ שליחה לקלוד</button>
</div>
<div id="rv-panel">
  <h4>ההערות שלי <button class="rv-b" id="rv-clear" style="float:left;padding:5px 11px;font-size:12px">נקה הכל</button></h4>
  <div id="rv-items"></div>
</div>
<div id="rv-pop">
  <div class="t" id="rv-target"></div>
  <textarea id="rv-text" placeholder="מה לשנות כאן?"></textarea>
  <div class="row">
    <button class="rv-b hot" id="rv-save">שמירה</button>
    <button class="rv-b" id="rv-cancel">ביטול</button>
  </div>
</div>
<div id="rv-toast"></div>`;
document.body.appendChild(root);

const $ = id => document.getElementById(id);
const hl = $('rv-hl'), tip = $('rv-tip'), pop = $('rv-pop'), panel = $('rv-panel'), toast = $('rv-toast');

/* ─────────── element identification ─────────── */
function cssPath(el){
  const parts = [];
  while(el && el.nodeType === 1 && parts.length < 6 && el !== document.body){
    let s = el.tagName.toLowerCase();
    if(el.id){ parts.unshift(s+'#'+el.id); break; }
    const cls = [...el.classList].filter(c => !c.startsWith('rv-') && c !== 'on').slice(0,2);
    if(cls.length) s += '.' + cls.join('.');
    const p = el.parentElement;
    if(p){
      const same = [...p.children].filter(c => c.tagName === el.tagName);
      if(same.length > 1) s += ':nth-of-type(' + (same.indexOf(el)+1) + ')';
    }
    parts.unshift(s);
    el = p;
  }
  return parts.join(' > ');
}
function describe(el){
  const act = el.closest('[data-act]');
  const txt = (el.textContent || '').replace(/\s+/g,' ').trim().slice(0,90);
  return {
    section: act ? act.dataset.act : '—',
    tag: el.tagName.toLowerCase(),
    cls: [...el.classList].filter(c=>!c.startsWith('rv-')).join(' '),
    id: el.id || '',
    text: txt,
    selector: cssPath(el)
  };
}
const label = d => (d.section !== '—' ? d.section + ' · ' : '') +
  (d.text ? '"'+d.text.slice(0,34)+(d.text.length>34?'…':'')+'"' : d.tag + (d.cls ? '.'+d.cls.split(' ')[0] : ''));

/* ─────────── picking ─────────── */
function ignorable(el){ return !el || root.contains(el) || el === document.documentElement || el === document.body; }

function onMove(e){
  if(!picking) return;
  const el = document.elementFromPoint(e.clientX, e.clientY);
  if(ignorable(el)){ hl.style.display='none'; tip.style.display='none'; hoverEl=null; return; }
  hoverEl = el;
  const r = el.getBoundingClientRect();
  hl.style.display='block';
  hl.style.left=r.left+'px'; hl.style.top=r.top+'px';
  hl.style.width=r.width+'px'; hl.style.height=r.height+'px';
  const d = describe(el);
  tip.textContent = label(d);
  tip.style.display='block';
  tip.style.left = Math.min(r.left, window.innerWidth-tip.offsetWidth-10)+'px';
  tip.style.top  = Math.max(4, r.top-26)+'px';
}
function onClick(e){
  if(!picking) return;
  /* on touch there is no hover pass — resolve the element straight from the tap point */
  let el = hoverEl;
  if(!el){
    el = document.elementFromPoint(e.clientX, e.clientY);
    if(ignorable(el)) return;
  }
  e.preventDefault(); e.stopPropagation();
  openPop(el, e.clientX, e.clientY);
}
document.addEventListener('mousemove', onMove, true);
document.addEventListener('click', onClick, true);

let pending = null;
function openPop(el, x, y){
  const d = describe(el);
  const r = el.getBoundingClientRect();
  pending = { d, anchor: { x: (x-r.left)/(r.width||1), y: (y-r.top)/(r.height||1) } };
  $('rv-target').textContent = label(d);
  $('rv-text').value = '';
  pop.style.display = 'block';
  pop.style.left = Math.min(Math.max(10, x-160), window.innerWidth-330) + 'px';
  pop.style.top  = Math.min(Math.max(10, y+14), window.innerHeight-220) + 'px';
  $('rv-text').focus();
  setPicking(false, true);
}
function closePop(){ pop.style.display='none'; pending=null; }

$('rv-save').onclick = () => {
  const t = $('rv-text').value.trim();
  if(!t || !pending) return closePop();
  notes.push({
    n: notes.length+1,
    text: t,
    section: pending.d.section,
    selector: pending.d.selector,
    element: pending.d.tag + (pending.d.id ? '#'+pending.d.id : '') + (pending.d.cls ? '.'+pending.d.cls.split(' ').join('.') : ''),
    content: pending.d.text,
    anchor: pending.anchor,
    at: new Date().toISOString()
  });
  save(); closePop();
};
$('rv-cancel').onclick = closePop;
$('rv-text').addEventListener('keydown', e => {
  if(e.key === 'Escape') closePop();
  if(e.key === 'Enter' && (e.metaKey || e.ctrlKey)) $('rv-save').click();
});

function setPicking(v, silent){
  picking = v;
  document.body.classList.toggle('rv-picking', v);
  $('rv-pick').classList.toggle('hot', v);
  $('rv-pick').textContent = v ? '✕ יציאה ממצב סימון' : '✎ סימון הערה';
  if(!v){ hl.style.display='none'; tip.style.display='none'; hoverEl=null; }
}
$('rv-pick').onclick = () => { closePop(); setPicking(!picking); };
document.addEventListener('keydown', e => { if(e.key === 'Escape' && picking) setPicking(false); });

/* ─────────── pins ─────────── */
let pins = [];
function renderPins(){
  pins.forEach(p => p.remove());
  pins = notes.map((nt,i) => {
    const el = document.createElement('div');
    el.className = 'rv-pin';
    el.textContent = i+1;
    el.title = nt.text;
    el.onclick = () => { openPanel(true); };
    root.appendChild(el);
    return el;
  });
}
function placePins(){
  notes.forEach((nt,i) => {
    const pin = pins[i]; if(!pin) return;
    let el = null;
    try{ el = document.querySelector(nt.selector); }catch(e){}
    if(!el){ pin.style.display='none'; return; }
    const r = el.getBoundingClientRect();
    if(r.bottom < 0 || r.top > window.innerHeight || !r.width){ pin.style.display='none'; return; }
    pin.style.display='grid';
    pin.style.left = (r.left + r.width*nt.anchor.x) + 'px';
    pin.style.top  = (r.top + r.height*nt.anchor.y) + 'px';
  });
  requestAnimationFrame(placePins);
}

/* ─────────── panel ─────────── */
function openPanel(force){
  panelOpen = force !== undefined ? force : !panelOpen;
  panel.style.display = panelOpen ? 'block' : 'none';
  if(panelOpen) renderList();
}
$('rv-list').onclick = () => openPanel();
$('rv-clear').onclick = () => {
  if(!notes.length || !confirm('למחוק את כל ' + notes.length + ' ההערות?')) return;
  notes = []; save(); renderList();
};
function renderList(){
  const box = $('rv-items');
  if(!notes.length){ box.innerHTML = '<p style="opacity:.6;font-size:14px;margin:0">עדיין אין הערות. לחצו על "סימון הערה" ובחרו אלמנט בדף.</p>'; return; }
  box.innerHTML = notes.map((nt,i) => `
    <div class="rv-item">
      <span class="x" data-i="${i}">✕</span>
      <div class="m">${i+1}. ${esc(nt.section)} · ${esc(nt.element)}</div>
      <p>${esc(nt.text)}</p>
    </div>`).join('');
  box.querySelectorAll('.x').forEach(x => x.onclick = () => {
    notes.splice(+x.dataset.i,1); save(); renderList();
  });
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function save(){
  localStorage.setItem(KEY, JSON.stringify(notes));
  $('rv-num').textContent = notes.length;
  renderPins();
  if(panelOpen) renderList();
}

/* ─────────── send ─────────── */
function showToast(msg, ms){
  toast.innerHTML = msg;
  toast.style.display = 'block';
  clearTimeout(showToast._t);
  showToast._t = setTimeout(()=>{ toast.style.display='none'; }, ms || 6000);
}
$('rv-send').onclick = async () => {
  if(!notes.length){ showToast('אין הערות לשליחה.', 3000); return; }
  const payload = {
    sentAt: new Date().toISOString(),
    page: location.pathname,
    viewport: window.innerWidth + '×' + window.innerHeight,
    notes: notes
  };
  try{
    const res = await fetch('/api/notes', {
      method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload)
    });
    if(!res.ok) throw new Error(res.status);
    showToast('נשלחו ' + notes.length + ' הערות ✓<br>עכשיו כתבו לקלוד בצ׳אט: <b>"קרא את ההערות"</b>');
  }catch(err){
    try{
      await navigator.clipboard.writeText(JSON.stringify(payload,null,2));
      showToast('השרת לא זמין — ההערות הועתקו ללוח. הדביקו אותן בצ׳אט של קלוד.');
    }catch(e2){
      showToast('לא הצלחתי לשלוח. הריצו את השרת דרך <code>node serve.js</code>.');
    }
  }
};

save();
requestAnimationFrame(placePins);
})();
