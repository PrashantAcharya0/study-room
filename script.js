// Study Room — timer, music, to-do, notes and wallpaper
'use strict';

const $=id=>document.getElementById(id);
const load=(k,d)=>{try{const v=localStorage.getItem('fr_'+k);return v===null?d:JSON.parse(v)}catch(e){return d}};
const save=(k,v)=>{try{localStorage.setItem('fr_'+k,JSON.stringify(v));return true}catch(e){return false}};
// Turn every <i data-lucide="name"> into an icon. If the library didn't load (offline), text labels show instead.
function icons(){try{if(window.lucide){lucide.createIcons();document.body.classList.add('icons')}}catch(e){}}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* undo message: shows "<msg>  Undo" for a few seconds */
let undoFn=null, undoTimer=null;
function showUndo(msg,restore){
  undoFn=restore;$('toastMsg').textContent=msg;$('toast').classList.add('show');
  clearTimeout(undoTimer);undoTimer=setTimeout(hideToast,7000);
}
function hideToast(){$('toast').classList.remove('show');undoFn=null}
$('undoBtn').onclick=()=>{if(undoFn)undoFn();hideToast()};

/* clock */
const tick=()=>{$('clock').textContent=new Date().toLocaleString([],{weekday:'short',hour:'2-digit',minute:'2-digit'})};
tick();setInterval(tick,10000);

/* panels */
function openPanel(id){
  document.querySelectorAll('.panel').forEach(p=>p.classList.toggle('open',p.id===id&&!p.classList.contains('open')));
  document.querySelectorAll('.topbar [data-panel]').forEach(b=>b.classList.toggle('open',$(b.dataset.panel).classList.contains('open')));
}
document.querySelectorAll('.topbar [data-panel]').forEach(b=>b.onclick=()=>openPanel(b.dataset.panel));
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>openPanel(null));
document.addEventListener('keydown',e=>{if(e.key==='Escape')openPanel(null)});
document.querySelector('main').addEventListener('click',e=>{if(e.target.tagName!=='BUTTON')openPanel(null)});
$('fsBtn').onclick=()=>{try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}catch(e){}};

/* sound */
let ac=null, vol=load('vol',.8), soundName=load('sound','chime'), customSound=load('customSound',null), customPlayer=null;
$('vol').value=vol;
$('vol').oninput=e=>{vol=+e.target.value;save('vol',vol)};
function audio(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch(e){}return ac}

// One note: frequency, start time, length, wave shape, loudness.
function note(a,f,t,len,type='sine',level=.45){
  const o=a.createOscillator(),g=a.createGain();
  o.type=type;o.frequency.value=f;o.connect(g);g.connect(a.destination);
  g.gain.setValueAtTime(.0001,t);
  g.gain.exponentialRampToValueAtTime(level*vol+.001,t+.015);
  g.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.start(t);o.stop(t+len+.05);
}

// Built-in alarm sounds, all made by the browser (no audio files needed).
const SOUNDS={
  chime:  {label:'Chime',        play:(a,t)=>{for(let r=0;r<3;r++)[659,784,988,1319].forEach((f,i)=>note(a,f,t+r*1.3+i*.18,.9))}},
  bell:   {label:'Bell',         play:(a,t)=>{for(let r=0;r<3;r++)[[523,.5],[1046,.25],[1385,.15],[2093,.08]].forEach(([f,l])=>note(a,f,t+r*1.6,1.5,'sine',l))}},
  digital:{label:'Digital beep', play:(a,t)=>{for(let r=0;r<4;r++)for(let i=0;i<4;i++)note(a,1000,t+r*.9+i*.14,.09,'square',.18)}},
  marimba:{label:'Marimba',      play:(a,t)=>{[523,659,784,1046,784,1046].forEach((f,i)=>{note(a,f,t+i*.22,.35);note(a,f*4,t+i*.22,.08,'sine',.08)});[523,659,784,1046].forEach((f,i)=>note(a,f,t+1.6+i*.22,.45))}},
  gong:   {label:'Gong',         play:(a,t)=>{[[98,.5],[147,.35],[196,.25],[262,.15],[330,.08]].forEach(([f,l])=>note(a,f,t,4,'sine',l))}},
  soft:   {label:'Soft rise',    play:(a,t)=>{for(let r=0;r<2;r++)[392,494,587,784].forEach((f,i)=>note(a,f,t+r*1.6+i*.28,1.1,'triangle',.35))}},
  alarm:  {label:'Alarm clock',  play:(a,t)=>{for(let r=0;r<10;r++)note(a,r%2?1400:1800,t+r*.12,.1,'square',.12);for(let r=0;r<10;r++)note(a,r%2?1400:1800,t+1.6+r*.12,.1,'square',.12)}},
};

function playSound(name=soundName){
  if(!vol)return;
  if(name==='custom'&&customSound){
    try{if(customPlayer)customPlayer.pause();customPlayer=new Audio(customSound);customPlayer.volume=vol;customPlayer.play().catch(()=>{})}catch(e){}
    return;
  }
  const a=audio();if(!a)return;
  (SOUNDS[name]||SOUNDS.chime).play(a,a.currentTime+.05);
}
const chime=()=>playSound();

// Short button sounds (separate from the alarm, with their own on/off switch).
let clicks=load('clicks',true);
function uiSound(kind){
  if(!clicks)return;
  const a=audio();if(!a)return;
  const t=a.currentTime+.01, lv=.22;
  if(kind==='start'){note(a,660,t,.09,'triangle',lv);note(a,990,t+.07,.14,'triangle',lv)}        // rising: go
  else if(kind==='pause'){note(a,880,t,.09,'triangle',lv);note(a,587,t+.07,.14,'triangle',lv)}   // falling: stop
  else if(kind==='skip'){note(a,784,t,.06,'triangle',lv);note(a,1047,t+.05,.06,'triangle',lv);note(a,1319,t+.1,.1,'triangle',lv)} // quick run up
  else if(kind==='reset'){note(a,520,t,.08,'sine',lv*1.3)}                                       // single soft tap
}
function toggleTimer(){if(running){uiSound('pause');stop()}else{uiSound('start');start()}}

function drawSoundList(){
  $('soundSel').innerHTML=Object.entries(SOUNDS).map(([k,s])=>`<option value="${k}">${s.label}</option>`).join('')
    +(customSound?'<option value="custom">My own sound</option>':'');
  if(soundName==='custom'&&!customSound)soundName='chime';
  $('soundSel').value=soundName;
  $('clearSound').hidden=!customSound;
}
$('soundSel').onchange=e=>{soundName=e.target.value;save('sound',soundName);playSound()};
$('testSound').onclick=()=>playSound();
$('soundFile').onchange=e=>{
  const f=e.target.files[0];if(!f)return;
  if(f.size>1.5*1024*1024){$('soundMsg').textContent='That file is too big — please choose one under 1.5 MB (a short clip works best).';return}
  const r=new FileReader();
  r.onload=()=>{
    if(!save('customSound',r.result)){$('soundMsg').textContent='Could not save that sound — try a smaller file.';return}
    customSound=r.result;soundName='custom';save('sound',soundName);
    $('soundMsg').textContent='Saved: '+f.name;drawSoundList();playSound();
  };
  r.readAsDataURL(f);e.target.value='';
};
$('clearSound').onclick=()=>{
  customSound=null;try{localStorage.removeItem('fr_customSound')}catch(e){}
  if(soundName==='custom'){soundName='chime';save('sound',soundName)}
  $('soundMsg').textContent='Your own sound was removed.';drawSoundList();
};
drawSoundList();

/* timer */
let mins=load('mins',{focus:25,short:5,long:15}), auto=load('auto',false);
// Focus sessions count only for this visit: reloading the page starts again from 0.
let done=0;try{localStorage.removeItem('fr_done')}catch(e){}
let mode='focus', left=mins.focus*60, total=left, running=false, endAt=0, iv=null;
$('mFocus').value=mins.focus;$('mShort').value=mins.short;$('mLong').value=mins.long;$('autoNext').checked=auto;
const fmt=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
function render(){
  $('time').textContent=fmt(left);
  $('prog').style.width=(100*(1-left/total))+'%';
  $('startBtn').textContent=running?'Pause':'Start';
  document.title=(running?fmt(left)+' · ':'')+'Study Room';
  $('count').textContent=done?`Focus sessions completed: ${done}`:'';
}
function setMode(m){
  mode=m;stop();left=total=mins[m]*60;
  document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('on',b.dataset.mode===m));
  render();
}
function start(){audio();running=true;endAt=Date.now()+left*1000;clearInterval(iv);iv=setInterval(step,250);render()}
function stop(){running=false;clearInterval(iv);render()}
function step(){left=Math.max(0,Math.round((endAt-Date.now())/1000));if(left===0)finish(true);else render()}
function finish(natural){
  const was=mode;stop();
  if(natural){chime();const m=$('doneMsg');m.textContent=was==='focus'?'Focus done — take a break!':'Break over — back to work!';
    m.classList.add('show');setTimeout(()=>m.classList.remove('show'),5000);}
  let next='focus';
  if(was==='focus'){done++;next=done%4===0?'long':'short'}
  setMode(next);
  if(auto)start();
}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
$('startBtn').onclick=toggleTimer;
$('resetBtn').onclick=()=>{uiSound('reset');setMode(mode)};
$('skipBtn').onclick=()=>{uiSound('skip');finish(false)};
['mFocus','mShort','mLong'].forEach(id=>$(id).onchange=()=>{
  mins={focus:+$('mFocus').value||25,short:+$('mShort').value||5,long:+$('mLong').value||15};
  save('mins',mins);if(!running)setMode(mode);
});
$('autoNext').onchange=e=>{auto=e.target.checked;save('auto',auto)};
$('btnSounds').checked=clicks;
$('btnSounds').onchange=e=>{clicks=e.target.checked;save('clicks',clicks);uiSound('start')};
document.addEventListener('keydown',e=>{if(e.code==='Space'&&!/INPUT|TEXTAREA|BUTTON|SELECT/.test(e.target.tagName)&&!e.target.isContentEditable){e.preventDefault();toggleTimer()}});

// Warn before closing or reloading the tab while the timer is running (paused or stopped: no warning).
window.addEventListener('beforeunload',e=>{
  if(!running)return;
  e.preventDefault();
  e.returnValue='';   // older browsers need this line to show the warning
});

/* wallpaper */
const presets=['linear-gradient(135deg,#0f2027,#203a43,#2c5364)','linear-gradient(135deg,#232526,#414345)',
  'linear-gradient(135deg,#3a1c71,#d76d77,#ffaf7b)','linear-gradient(135deg,#134e5e,#71b280)',
  'linear-gradient(135deg,#1f1c2c,#928dab)','linear-gradient(135deg,#0b0b0b,#2b1d0e)'];
function setBg(css,store=true){
  document.body.style.backgroundImage=css;
  $('bgMsg').textContent=store&&!save('bg',css)?'This image is too large to remember after closing — try one under about 3 MB.':'';
}
$('swatches').innerHTML=presets.map((p,i)=>`<button class="sw" data-i="${i}" style="background:${p}" aria-label="Wallpaper ${i+1}"></button>`).join('');
$('swatches').onclick=e=>{const b=e.target.closest('.sw');if(b)setBg(presets[b.dataset.i])};
$('bgFile').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>setBg(`url("${r.result}")`);r.readAsDataURL(f)};
$('bgUrlBtn').onclick=()=>{const u=$('bgUrl').value.trim();if(/^https?:\/\//.test(u))setBg(`url("${u.replace(/"/g,'%22')}")`)};
setBg(load('bg',presets[0]),false);
const dim=load('dim',.25);$('dim').value=dim;document.body.style.setProperty('--dim',dim);
$('dim').oninput=e=>{document.body.style.setProperty('--dim',e.target.value);save('dim',+e.target.value)};

/* music: Spotify + YouTube */
// Turns a Spotify or YouTube link into an embeddable player address.
function playerFor(link){
  let u;try{u=new URL(link)}catch(e){return null}
  const host=u.hostname.replace(/^www\.|^m\.|^music\./,'');

  if(host==='open.spotify.com'){
    const m=u.pathname.match(/(playlist|album|track|artist|episode|show)\/([A-Za-z0-9]+)/);
    if(!m)return null;
    const small=m[1]==='track'||m[1]==='episode';
    return {src:`https://open.spotify.com/embed/${m[1]}/${m[2]}?theme=0`,height:small?152:380};
  }

  const ok=/^[\w-]+$/, list=u.searchParams.get('list');
  let id=null;
  if(host==='youtu.be')id=u.pathname.slice(1).split('/')[0];
  else if(host==='youtube.com'||host==='youtube-nocookie.com'){
    id=u.searchParams.get('v');
    const m=u.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]+)/);
    if(!id&&m)id=m[1];
  } else return null;

  const yt='https://www.youtube-nocookie.com/embed/';
  if(id&&ok.test(id))return {src:yt+id+(list&&ok.test(list)?`?list=${list}`:''),height:220};
  if(list&&ok.test(list))return {src:`${yt}videoseries?list=${list}`,height:220};
  return null;
}
function embed(link){
  const p=playerFor(String(link).trim());
  if(!p){$('spBox').innerHTML='<p class="small">That doesn\'t look like a Spotify or YouTube link.</p>';return false}
  $('spBox').innerHTML=`<iframe src="${p.src}" height="${p.height}" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" loading="lazy"></iframe>`;
  $('musicIcon').classList.add('playing');
  return true;
}
$('spBtn').onclick=()=>{const v=$('spUrl').value.trim();if(embed(v))save('sp',v)};
$('spUrl').onkeydown=e=>{if(e.key==='Enter')$('spBtn').click()};
$('spClear').onclick=()=>{
  $('spBox').innerHTML='';$('spUrl').value='';
  $('musicIcon').classList.remove('playing');
  try{localStorage.removeItem('fr_sp')}catch(e){}
};
const sp=load('sp','');if(sp){$('spUrl').value=sp;embed(sp)}

const GRIP='<svg viewBox="0 0 24 24"><circle cx="9" cy="6" r="1.3"/><circle cx="15" cy="6" r="1.3"/><circle cx="9" cy="12" r="1.3"/><circle cx="15" cy="12" r="1.3"/><circle cx="9" cy="18" r="1.3"/><circle cx="15" cy="18" r="1.3"/></svg>';

/* to-do */
// "Working on" rule: the task you clicked (pinned), or else the first unticked task in the list.
let todos=load('todos',[]), pin=load('pin',null);
try{localStorage.removeItem('fr_cur')}catch(e){}
function currentTask(){
  const p=todos.find(t=>t.id===pin&&!t.done);
  return p||todos.find(t=>!t.done)||null;
}
function drawTodos(){
  const c=currentTask();
  $('todos').innerHTML=todos.length?todos.map(t=>`<li class="${t.done?'done':''} ${c&&t.id===c.id?'cur':''}" data-id="${t.id}">
    <button class="grip" data-grip type="button" title="Drag to move (or use ↑ ↓ keys)" aria-label="Move task: ${esc(t.text)}">${GRIP}</button>
    <input type="checkbox" ${t.done?'checked':''} aria-label="Done"><span>${esc(t.text)}</span><button data-del class="ib" type="button" title="Delete task" aria-label="Delete task"><i data-lucide="trash-2"></i><span class="lbl">Delete</span></button></li>`).join('')
    :'<li class="small">Nothing yet — add your first task above.</li>';
  $('task').textContent=c?'Working on: '+c.text:'';
  const doneCount=todos.filter(t=>t.done).length;
  $('clearDone').disabled=!doneCount;$('clearDoneTxt').textContent=doneCount?`Clear completed (${doneCount})`:'Clear completed';
  $('clearAll').disabled=!todos.length;
  save('todos',todos);save('pin',pin);
  icons();
}
$('todoForm').onsubmit=e=>{e.preventDefault();const v=$('todoIn').value.trim();if(!v)return;
  todos.push({id:Date.now(),text:v,done:false});$('todoIn').value='';drawTodos()};
$('todos').onclick=e=>{
  const li=e.target.closest('li[data-id]');if(!li||e.target.closest('[data-grip]'))return;const id=+li.dataset.id;
  if(e.target.closest('[data-del]')){todos=todos.filter(t=>t.id!==id);if(pin===id)pin=null}
  else if(e.target.type==='checkbox'){const t=todos.find(t=>t.id===id);t.done=e.target.checked;if(t.done&&pin===id)pin=null}
  else {const t=todos.find(t=>t.id===id);pin=t&&!t.done?id:pin}   // click a task to focus on it
  drawTodos();
};
function clearTodos(onlyDone){
  const before=todos.slice(), beforePin=pin;
  const removed=onlyDone?todos.filter(t=>t.done).length:todos.length;
  if(!removed)return;
  todos=onlyDone?todos.filter(t=>!t.done):[];
  if(!todos.some(t=>t.id===pin))pin=null;
  drawTodos();
  showUndo(`${removed} task${removed>1?'s':''} cleared`,()=>{todos=before;pin=beforePin;drawTodos()});
}

/* drag to reorder: the grabbed task follows the pointer; the others slide out of the way */
let drag=null;
$('todos').addEventListener('pointerdown',e=>{
  const g=e.target.closest('[data-grip]');if(!g||e.button>0)return;
  e.preventDefault();try{g.setPointerCapture(e.pointerId)}catch(err){}
  const items=[...$('todos').children], li=g.closest('li'), panel=$('p-todo');
  const gap=items.length>1?items[1].offsetTop-items[0].offsetTop-items[0].offsetHeight:6;
  drag={li,items,from:items.indexOf(li),to:items.indexOf(li),startY:e.clientY,startScroll:panel.scrollTop,
        mids:items.map(x=>x.offsetTop+x.offsetHeight/2),step:li.offsetHeight+gap,y:e.clientY,raf:0};
  li.classList.add('dragging');$('todos').classList.add('sorting');
});
function dragFrame(){
  drag.raf=0;
  const panel=$('p-todo'), dy=drag.y-drag.startY+(panel.scrollTop-drag.startScroll);
  drag.li.style.transform=`translateY(${dy}px)`;
  // which slot is the dragged task's centre over?
  const centre=drag.mids[drag.from]+dy;
  let to=drag.from;
  while(to<drag.items.length-1&&centre>drag.mids[to+1])to++;
  while(to>0&&centre<drag.mids[to-1])to--;
  drag.to=to;
  drag.items.forEach((x,i)=>{
    if(x===drag.li)return;
    const shift=(drag.from<i&&i<=to)?-drag.step:(to<=i&&i<drag.from)?drag.step:0;
    x.style.transform=shift?`translateY(${shift}px)`:'';
  });
  // scroll the panel when dragging near its edges
  const pr=panel.getBoundingClientRect();
  if(drag.y<pr.top+40){panel.scrollTop-=6;drag.raf=requestAnimationFrame(dragFrame)}
  else if(drag.y>pr.bottom-40){panel.scrollTop+=6;drag.raf=requestAnimationFrame(dragFrame)}
}
$('todos').addEventListener('pointermove',e=>{
  if(!drag)return;
  drag.y=e.clientY;
  if(!drag.raf)drag.raf=requestAnimationFrame(dragFrame);   // at most one update per screen frame
});
function endDrag(){
  if(!drag)return;
  cancelAnimationFrame(drag.raf);
  dragFrame();cancelAnimationFrame(drag.raf);   // use the very last pointer position, even after a quick flick
  $('todos').classList.remove('sorting');
  drag.items.forEach(x=>x.style.transform='');
  drag.li.classList.remove('dragging');
  if(drag.to!==drag.from){const [t]=todos.splice(drag.from,1);todos.splice(drag.to,0,t)}
  drag=null;drawTodos();
}
$('todos').addEventListener('pointerup',e=>{if(drag)drag.y=e.clientY;endDrag()});
$('todos').addEventListener('pointercancel',endDrag);
// keyboard: focus the handle and press ↑ / ↓
$('todos').addEventListener('keydown',e=>{
  const g=e.target.closest('[data-grip]');if(!g||!/^Arrow(Up|Down)$/.test(e.key))return;
  e.preventDefault();
  const id=+g.closest('li').dataset.id, i=todos.findIndex(t=>t.id===id), j=i+(e.key==='ArrowUp'?-1:1);
  if(j<0||j>=todos.length)return;
  [todos[i],todos[j]]=[todos[j],todos[i]];drawTodos();
  $('todos').querySelector(`li[data-id="${id}"] [data-grip]`).focus();
});

$('clearDone').onclick=()=>clearTodos(true);
$('clearAll').onclick=()=>clearTodos(false);
drawTodos();

/* notes: a small rich-text editor */
const ed=$('notes');

// Keep only safe formatting when loading or pasting (no scripts, no outside styles).
const ALLOWED=new Set(['B','STRONG','I','EM','U','S','STRIKE','DEL','H2','H3','P','DIV','BR','UL','OL','LI','BLOCKQUOTE','SPAN']);
function clean(html){
  // A separate, inactive document: nothing in it can load or run.
  const box=new DOMParser().parseFromString('<div></div>','text/html').body.firstChild;box.innerHTML=html;
  for(const el of box.querySelectorAll('script,style,template,img,iframe,object,embed,svg,math,link,meta,title,noscript'))el.remove();
  (function walk(node){
    for(const el of [...node.children]){
      walk(el);
      if(!ALLOWED.has(el.tagName)){el.replaceWith(...el.childNodes);continue}
      const align=el.style.textAlign;
      for(const a of [...el.attributes])el.removeAttribute(a.name);
      if(/^(left|center|right|justify)$/.test(align))el.style.textAlign=align;
    }
  })(box);
  return box.innerHTML;
}

// Old plain-text notes are turned into formatted notes once.
let notesHtml=load('notesHtml',null);
if(notesHtml===null){const old=load('notes','');notesHtml=old?esc(old).replace(/\n/g,'<br>'):''}
ed.innerHTML=clean(notesHtml);

function saveNotes(){$('saved').textContent=save('notesHtml',ed.innerHTML)?'· saved':'· could not save'}
let nt;ed.oninput=()=>{clearTimeout(nt);$('saved').textContent='· saving…';nt=setTimeout(saveNotes,500)};

// Paste keeps bold/italic/lists but drops fonts, colours and anything unsafe.
ed.addEventListener('paste',e=>{
  const html=e.clipboardData.getData('text/html'), text=e.clipboardData.getData('text/plain');
  e.preventDefault();
  document.execCommand('insertHTML',false,html?clean(html):esc(text).replace(/\n/g,'<br>'));
});

// Toolbar buttons
document.execCommand('defaultParagraphSeparator',false,'div');
$('tools').onmousedown=e=>{if(e.target.closest('button'))e.preventDefault()}; // keep the text selected
$('tools').onclick=e=>{
  const b=e.target.closest('button[data-cmd]');if(!b)return;
  ed.focus();
  const cmd=b.dataset.cmd, val=b.dataset.val||null;
  if(cmd==='formatBlock'){
    const cur=(document.queryCommandValue('formatBlock')||'').toLowerCase();
    document.execCommand('formatBlock',false,cur===val?'div':val); // click again to turn heading off
  } else document.execCommand(cmd,false,val);
  updateTools();ed.oninput();
};
function updateTools(){
  const block=(document.queryCommandValue('formatBlock')||'').toLowerCase();
  document.querySelectorAll('#tools [data-cmd]').forEach(b=>{
    let on=false;const c=b.dataset.cmd;
    try{on=c==='formatBlock'?block===b.dataset.val:c!=='removeFormat'&&document.queryCommandState(c)}catch(e){}
    b.classList.toggle('active',on);
  });
}
document.addEventListener('selectionchange',()=>{if(ed.contains(document.getSelection().anchorNode))updateTools()});

function setNotes(html){ed.innerHTML=html;saveNotes()}
$('clearNotes').onclick=()=>{
  const before=ed.innerHTML;if(!ed.textContent.trim())return;
  setNotes('');showUndo('Notes cleared',()=>setNotes(before));
};
// Copy keeps formatting when pasted into Word/Docs, and plain text elsewhere (WhatsApp etc.)
$('copyNotes').onclick=async()=>{
  const text=ed.innerText;if(!text.trim())return;
  let ok=false;
  try{
    if(window.ClipboardItem){
      await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([ed.innerHTML],{type:'text/html'}),'text/plain':new Blob([text],{type:'text/plain'})})]);
    } else await navigator.clipboard.writeText(text);
    ok=true;
  }catch(e){
    try{const r=document.createRange();r.selectNodeContents(ed);const s=getSelection();s.removeAllRanges();s.addRange(r);ok=document.execCommand('copy');s.removeAllRanges()}catch(e2){}
  }
  const b=$('copyNotes'), normal=b.innerHTML;
  b.innerHTML=`<i data-lucide="${ok?'check':'x'}"></i><span class="lbl">${ok?'Copied!':'Copy failed'}</span>`;
  b.title=ok?'Copied!':'Copy failed';b.classList.add(ok?'ok':'bad');icons();
  setTimeout(()=>{b.innerHTML=normal;b.title='Copy notes';b.classList.remove('ok','bad')},1800);
};

icons();
render();
