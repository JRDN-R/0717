(() => {
'use strict';
const $ = id => document.getElementById(id);
const each = (sel, cb) => document.querySelectorAll(sel).forEach(cb);
const icons = {
 bubble:'M21 11a9.4 8 0 0 1-12.6 7.5L3 20l1.5-4.3A9.4 8 0 1 1 21 11Z',
 quote:'M10 6v6c0 4-2 6-6 7v-3c2-.6 3-1.6 3-3H3V6h7Zm11 0v6c0 4-2 6-6 7v-3c2-.6 3-1.6 3-3h-4V6h7Z',
 crop:'M5 2v15a2 2 0 0 0 2 2h15M2 5h15a2 2 0 0 1 2 2v15',
 combine:'M4 4h4v3a5 5 0 0 0 5 5h7M4 20h4v-3a5 5 0 0 1 5-5m3-4 4 4-4 4',
 folder:'M3 7V5a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v1M3 7v11a2 2 0 0 0 2 2h14l3-11H6L3 19',
 archive:'M5 8h14v12H5zM3 4h18v4H3zM10 12h4',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
 plus:'M5 12h14M12 5v14',x:'M6 6l12 12M6 18 18 6',
 prev:'m15 5-7 7 7 7',next:'m9 5 7 7-7 7',
 list:'M8 6h13M8 12h13M8 18h13M3 6h.4M3 12h.4M3 18h.4',
 search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5L21 21',
 lock:'M6 10h12a1 1 0 0 1 1 1v9H5v-9a1 1 0 0 1 1-1Zm2 0V7a4 4 0 0 1 8 0v3M12 14v2',
 sliders:'M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
 expand:'M4 9V4h5M4 15v5h5M15 4h5v5m0 6v5h-5',
 tight:'M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z',
 square:'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
 share:'M12 15V2m-4 4 4-4 4 4M8 10H5v11h14V10h-3',
 copy:'M9 8h10q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2V10q0-2 2-2ZM15 5V3H5Q3 3 3 5v10h2',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
 camera:'M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v11H2V8a1 1 0 0 1 1-1ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
 save:'M4 4h13l3 3v13H4zM8 4v6h8V4M8 20v-6h8v6'
};
each('[data-icon]',e=>e.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[e.dataset.icon]+'"/></svg>'));
each('dialog .close',btn=>btn.onclick=()=>btn.closest('dialog').close());

const STORE='0717.bubble-studio.draft.v1';
const blank = () => {
 const d=new Date();
 return {text:'',date:[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-'),time:pad(d.getHours())+':'+pad(d.getMinutes())};
};
const pad = n => String(n).padStart(2,'0');
const isQuote = m => m.mode === 'quote';
function quoteOptions(q = {}){
 const range=(v,min,max,initial)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):initial;
 return {
  color:typeof q.color==='string' && /^#[0-9a-f]{6}$/i.test(q.color)?q.color.toLowerCase():'',
  shape:q.shape==='square'?'square':'tight',
  showName:q.showName!==false, showDate:q.showDate!==false, showPhoto:q.showPhoto!==false,
  size:range(q.size,70,120,100),zoom:range(q.zoom,35,300,100),
  leftSpread:range(q.leftSpread,0,100,28),leftBlur:range(q.leftBlur,0,100,18),
  topSpread:range(q.topSpread,0,100,12),topBlur:range(q.topBlur,0,100,10),
  x:range(q.x,0,100,50),y:range(q.y,0,100,50)
 };
}
function fresh(sample=false){
 const defaults={version:1,collection:'',name:sample?'Alex':'',photo:'',shape:'tight',side:'left',showName:true,showPhoto:true,showTime:true,selected:0,related:[],messages:[blank()]};
 if(sample) defaults.messages=[
  {text:'Can we take the long way home? I want to see the Christmas lights ✨',date:'2026-12-12',time:'17:14'},
  {text:'I saved you the last cookie 🍪',date:'2026-12-13',time:'19:32'},
  {text:'Let’s make pancakes tomorrow morning!',date:'2026-12-14',time:'21:04'}
 ];
 return {...defaults,sample};
}
const photoOK = x => typeof x==='string' && (!x || (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x)&&x.length<=2000000));
function parse(raw){
 const src=JSON.parse(raw);
 if(!src||src.version!==1||!Array.isArray(src.messages)||!src.messages.length||src.messages.length>300||
   (src.related && (!Array.isArray(src.related)||src.related.length>100))||!photoOK(src.photo||''))throw Error('Choose a Bubble Studio project file.');
 function row(m,part=false){
  if(typeof m?.text!=='string'||m.text.length>1000||!photoOK(m.photo??''))throw Error('This file contains an invalid message.');
  const v={text:m.text,date:/^\d{4}-\d{2}-\d{2}$/.test(m.date)?m.date:'',time:/^([01]\d|2[0-3]):[0-5]\d$/.test(m.time)?m.time:''};
  if(typeof m.name==='string')v.name=m.name.slice(0,50);
  if(typeof m.photo==='string')v.photo=m.photo;
  if(isQuote(m))v.mode='quote';
  if(isQuote(m)||m.quote)v.quote=quoteOptions(m.quote||{});
  if(typeof m.note==='string')v.note=m.note.slice(0,40);
  if(typeof m.link==='string'&&m.link.startsWith('https://'))v.link=m.link.slice(0,1000);
  if(m.parts!==undefined){
   if(part||!Array.isArray(m.parts)||m.parts.length<2||m.parts.length>300)throw Error('Invalid original messages.');
   v.parts=m.parts.map(x=>row(x,true));
  }
  return v;
 }
 const p={...fresh(),name:String(src.name??'').slice(0,50),photo:src.photo||'',shape:src.shape==='square'?'square':'tight',
   side:src.side==='right'?'right':'left',showName:src.showName!==false,showPhoto:src.showPhoto!==false,showTime:src.showTime!==false,
   messages:src.messages.map(m=>row(m)),related:(src.related||[]).map(m=>row(m)),includeRelated:!!src.includeRelated,
   combinedVersion:Number.isSafeInteger(src.combinedVersion)?src.combinedVersion:0,
   collection:typeof src.collection==='string'?src.collection.slice(0,60):'',sample:!!src.sample};
 if(Number.isInteger(src.selected)&&src.selected>=0&&src.selected<p.messages.length+(p.includeRelated?p.related.length:0))p.selected=src.selected;
 return p;
}
async function unlock(token){
 const decode=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
 const key=await crypto.subtle.importKey('raw',decode(token),'AES-GCM',false,['decrypt']);
 const response=await fetch('./collection.txt?v=2',{credentials:'omit'});
 if(!response.ok)throw Error('Unable to load this set.');
 const b=decode((await response.text()).trim());
 const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12)},key,b.subarray(12));
 return parse(new TextDecoder().decode(clear));
}
// The private collection supplies the group boundaries and the corrected wording.
// Only migrate intact runs. Positions can change when a draft is edited on-device.
function combineOriginals(draft,source){
 if(!draft.collection||draft.collection!==source.collection||
    draft.combinedVersion>=source.combinedVersion)return 0;
 const messages=draft.messages;
 let count=0;
 for(const group of source.messages){
  if(!group.parts)continue;
  const size=group.parts.length;
  const start=messages.findIndex((first,i)=>group.parts.every((part,j)=>{
   const m=messages[i+j];
   return m&&!m.parts&&m.text===part.text&&m.date===part.date&&m.time===part.time&&
     m.link===part.link&&m.note===part.note&&m.name===first.name&&m.photo===first.photo;
  }));
  if(start<0)continue;
  const parts=messages.slice(start,start+size);
  const merged={...parts[0],text:group.text,parts};
  if(merged.quote)merged.quote={...merged.quote};
  messages.splice(start,size,merged);
  if(draft.selected>=start)draft.selected=Math.max(start,draft.selected-size+1);
  count++;
 }
 draft.combinedVersion=source.combinedVersion;
 return count;
}
let p,scope='all',timer,toastTimer,undoAction,renderId=0,previewReady=false;
const rows=()=>p.includeRelated?p.messages.concat(p.related):p.messages;
const current=()=>rows()[p.selected];
const contact=m=>({name:m.name??p.name,photo:m.photo??p.photo});
const isCustom=m=>m.name!==undefined||m.photo!==undefined;
function toast(msg,undo){
 clearTimeout(toastTimer);undoAction=undo;
 $('toast').querySelector('span').textContent=msg;
 $('undo').hidden=!undo;$('toast').hidden=false;
 toastTimer=setTimeout(()=>$('toast').hidden=true,undo?7500:3800);
}
$('undo').onclick=()=>{$('toast').hidden=true;undoAction?.()};
function status(msg){$('status').textContent=msg;$('mobileStatus').textContent=msg}
function save(){
 clearTimeout(timer);timer=null;if(!p)return;
 try{localStorage.setItem(STORE,JSON.stringify(p));status(p.sample?'Sample messages · Saved locally':'Saved on this device')}
 catch{status('Local storage unavailable. Save a project file.')}
}
function edited(){
 p.sample=false;clearTimeout(timer);timer=setTimeout(save,230);
}
window.addEventListener('pagehide',()=>{if(timer)save()});
function avatar(el,m){
 const person=contact(m);
 el.replaceChildren();
 if(person.photo){
   const img=new Image();img.alt='';img.src=person.photo;el.append(img);
 }else el.textContent=Array.from(person.name.trim())[0]?.toUpperCase()||'?';
}
function formatDate(s){
 if(!s)return '';
 const d=new Date(s+'T12:00');
 return isNaN(d.getTime())?'':d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
}
function list(reveal=false){
 const root=$('list'), term=$('query').value.trim().toLowerCase(), items=rows();
 const lastTop=root.scrollTop;const fragment=document.createDocumentFragment();
 items.forEach((m,i)=>{
   const name=contact(m).name||'No name', date=formatDate(m.date);
   if(term&&![m.text,m.date,m.time,date,name,m.note||''].some(s=>s.toLowerCase().includes(term)))return;
   const button=document.createElement('button');
   button.className='item'+(i===p.selected?' selected':'')+(m.parts?' combined':'');
   button.setAttribute('aria-current',String(i===p.selected));button.dataset.index=i;
   button.innerHTML='<span class="avatar" aria-hidden="true"></span><span class="info"><span class="bar"><strong></strong><time></time></span><p></p></span>';
   avatar(button.firstChild,m);
   button.querySelector('strong').textContent=name;
   button.querySelector('time').textContent=date;
   const snippet=button.querySelector('p');
   snippet.textContent=(m.note?m.note+' · ':'')+(m.text||'New message');
   if(isQuote(m)){
     const mark=$('mode').querySelector('[data-value=quote] svg').cloneNode(true);
     mark.classList.add('quoteMark');
     snippet.prepend(mark);
   }
   button.onclick=()=>{drawer(false);select(i)};
   fragment.append(button);
 });
 if(!fragment.childNodes.length){
  const empty=document.createElement('p');empty.className='empty';empty.textContent='No matching messages';fragment.append(empty);
 }
 root.replaceChildren(fragment);root.scrollTop=lastTop;
 each('.count',el=>el.textContent=items.length);
 $('extras').hidden=!p.related.length;
 $('extras').textContent=(p.includeRelated?'Hide ':'Show ')+p.related.length+' related messages';
 $('position').textContent=(p.selected+1)+' of '+items.length;
 $('prev').disabled=p.selected===0;$('next').disabled=p.selected===items.length-1;
 if(reveal){
  const active=root.querySelector('.selected');
  if(active){
    const b=active.getBoundingClientRect(),r=root.getBoundingClientRect();
    if(b.top<r.top||b.bottom>r.bottom)root.scrollTop+=b.top-r.top-(r.height-b.height)/2;
  }
 }
}
const cache=new Map();
function getImage(src){
 if(!src)return null;
 if(!cache.has(src)){
   if(cache.size>=5)cache.delete(cache.keys().next().value);
   cache.set(src,new Promise((resolve,reject)=>{
     const img=new Image();img.onload=()=>resolve(img);
     img.onerror=()=>reject(Error('Choose another contact photo.'));img.src=src;
   }));
 }
 return cache.get(src);
}
const styleFor=m=>isQuote(m)?m.quote:p;
async function paint(canvas,m,width,rev){
 const who=contact(m),src=styleFor(m).showPhoto?who.photo:'';
 const img=src?await getImage(src):null;
 if(rev!==undefined&&rev!==renderId)return;
 return paintMessage(canvas,m,{...p,name:who.name},img,width);
}
function ready(ok){
 previewReady=ok;
 for(const id of ['png','expand','share'])$(id).disabled=!ok;
}
let portraitPlan;
async function preview(){
 const rev=++renderId;const m=current(),who=contact(m);
 const framing=$('portraitDialog').open;
 if(!framing)ready(false);
 try{
  const plan=framing?await paint(view,m,1200,rev):await paint($('paper'),m,2550,rev);
  if(rev!==renderId)return;
  portraitPlan=plan;
  if(framing)return;
  const style=styleFor(m);
  const stamp=isQuote(m)?(style.showDate?formatDate(m.date):''):(p.showTime?formatDate(m.date)+' '+m.time:'');
  $('paper').setAttribute('aria-label',[style.showName?who.name:'',stamp,m.text].filter(Boolean).join(' '));
  if(plan)$('quoteTools').style.setProperty('--tint',plan.colors.tint);
  ready(!!m.text.trim());
 }catch(err){if(rev===renderId)toast(err.message)}
}
function segments(id,val){
 for(const btn of $(id).querySelectorAll('button'))btn.setAttribute('aria-pressed',String(btn.dataset.value===val));
}
function syncColor(){
 const color=current().quote.color;
 let custom=!!color;
 each('.palette button',b=>{
  const on=b.dataset.color===(color||'auto');
  b.setAttribute('aria-pressed',String(on));
  if(on)custom=false;
 });
 const picker=$('quoteColor');
 picker.parentElement.classList.toggle('custom',custom);
 if(custom){
  picker.value=color;
  picker.parentElement.style.setProperty('--custom',color);
 }
}
function syncMode(){
 const m=current(),quote=isQuote(m),style=styleFor(m);
 segments('mode',quote?'quote':'bubble');
 segments('format',style.shape);
 $('work').classList.toggle('quoting',quote);
 $('stage').classList.toggle('square',style.shape==='square');
 $('fitLabel').textContent=quote?'Wide':'Fit';
 $('fitSuffix').hidden=quote;
 $('messageLabel').textContent=quote?'Quote':'Message';
 $('message').placeholder=quote?'Type a quote…':'Type a message…';
 $('message').setAttribute('aria-label',quote?'Quote text':'Message text');
 $('clock').hidden=quote;
 $('quoteTools').hidden=!quote;
 $('portrait').hidden=!quote||!style.showPhoto||!contact(m).photo;
 if(quote)syncColor();
}
function syncContact(){
 const m=current(),one=scope==='one',who=one?contact(m):p;
 $('combine').hidden=!neighbors().length;
 segments('scope',scope);
 $('name').value=who.name;
 $('inherit').hidden=!one||!isCustom(m);
 $('remove').hidden=!who.photo;
 $('pick').textContent=who.photo?'Change photo':'Add photo';
 avatar($('photo').firstChild,who);
 syncMode();
}
function select(index){
 p.selected=Math.min(Math.max(index,0),rows().length-1);
 const m=current();
 scope=isCustom(m)?'one':'all';
 for(const field of ['date','time'])$(field).value=m[field];
 $('message').value=m.text;
 $('originals').hidden=!m.parts;
 $('originals').textContent=m.parts?m.parts.length+' originals':'';
 $('delete').disabled=rows().length===1;
 syncContact();list(true);preview();save();
}
function changeProject(project){
 p=project;$('query').value='';cache.clear();select(p.selected);
}
function drawer(open){
 $('sidebar').classList.toggle('open',open);$('shade').hidden=!open;
 document.body.style.overflow=open?'hidden':'';
 if(open){list(true);$('dismiss').focus()}else if(matchMedia('(max-width:795px)').matches)$('browse').focus({preventScroll:true});
}
$('browse').onclick=()=>drawer(true);
$('shade').onclick=$('dismiss').onclick=()=>drawer(false);
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('shade').hidden)drawer(false)});
matchMedia('(max-width:795px)').addEventListener('change',()=>drawer(false));
$('query').oninput=()=>list();
$('prev').onclick=()=>select(p.selected-1);
$('next').onclick=()=>select(p.selected+1);
$('extras').onclick=()=>{p.includeRelated=!p.includeRelated;$('query').value='';select(p.includeRelated?p.messages.length:Math.min(p.selected,p.messages.length-1))};
function insert(duplicate){
 if(p.messages.length>=300){toast('This project already has 300 messages.');return}
 drawer(false);$('query').value='';p.sample=false;
 const i=duplicate?Math.min(p.selected+1,p.messages.length):p.messages.length;
 const item=duplicate?{...current()}:blank();
 if(item.quote)item.quote={...item.quote};
 p.messages.splice(i,0,item);select(i);
 if(!duplicate)$('message').focus();
}
each('.add',btn=>btn.onclick=()=>insert(false));
$('copy').onclick=()=>insert(true);

// Manual combinations can include one neighbor on each side. Keep originals
// flat so a saved project can always show each source with its own timestamp.
function neighbors(){
 const i=p.selected,m=current();
 if(i>=p.messages.length||!m.date||!m.text.trim())return [];
 return [i-1,i+1].filter(j=>{
  const other=p.messages[j];
  return other&&other.text.trim()&&m.date===other.date&&
   contact(m).name===contact(other).name&&contact(m).photo===contact(other).photo;
 });
}
function sourceLine(m,box){
 const row=document.createElement(box?'label':'div'),body=document.createElement('span');
 const time=document.createElement('time');
 row.className='sourceRow';
 const clock=!isQuote(current())&&!isQuote(m)&&m.time?new Date('2000-01-01T'+m.time).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}):'';
 time.textContent=[formatDate(m.date),clock].filter(Boolean).join(' · ');
 body.append(time,document.createTextNode(m.text));
 if(box)row.append(box);
 row.append(body);$('groupRows').append(row);
}
function replaceRun(start,count,items,notice){
 const project=p,position=p.selected;
 const old=p.messages.splice(start,count,...items);
 $('groupDialog').close();
 $('query').value='';p.sample=false;select(start);
 toast(notice,()=>{
  if(project!==p)return;
  const index=p.messages.indexOf(items[0]);
  if(index<0||!items.every((x,k)=>p.messages[index+k]===x))return;
  p.messages.splice(index,items.length,...old);
  select(index+position-start);
 });
}
$('originals').onclick=()=>{
 const group=current(),action=$('groupAction');
 if(!group.parts)return;
 $('groupTitle').textContent='Original messages';
 $('groupInfo').textContent='These texts appear together and export as one PNG.';
 $('groupRows').replaceChildren();
 for(const part of group.parts)sourceLine(part);
 $('joinedBox').hidden=true;
 action.textContent='Separate messages';
 action.disabled=p.messages.length-1+group.parts.length>300;
 action.onclick=()=>{
  if(!confirm('Restore the original messages? Edits to the combined text will be replaced.'))return;
  replaceRun(p.selected,1,group.parts.map(m=>({...m,quote:m.quote&&{...m.quote}})),'Messages separated');
 };
 $('groupDialog').showModal();
};
$('combine').onclick=()=>{
 const near=neighbors();
 if(!near.length)return;
 const selected=p.selected,action=$('groupAction'),field=$('joined');
 $('groupTitle').textContent='Combine messages';
 $('groupInfo').textContent=isQuote(current())?'Choose adjacent texts to include in one quote.':'Choose adjacent texts. One bubble will use the first timestamp and the wording below.';
 $('groupRows').replaceChildren();$('joinedBox').hidden=false;
 const choices=[...near,selected].sort((a,b)=>a-b).map(i=>{
  const box=document.createElement('input');
  box.type='checkbox';box.checked=true;box.disabled=i===selected;
  sourceLine(p.messages[i],box);
  return {box,i};
 });
 let picked,parts,editedText=false;
 function validate(){
  action.disabled=picked.length<2||parts.length>300||!field.value.trim()||field.value.length>1000;
  action.textContent=field.value.length>1000?'Shorten to 1,000 characters':'Combine into one';
 }
 function refresh(){
  picked=choices.filter(c=>c.box.checked).map(c=>c.i);
  parts=picked.flatMap(i=>p.messages[i].parts||[p.messages[i]]);
  field.value=picked.map(i=>p.messages[i].text.trim()).join(' ');
  editedText=false;validate();
 }
 for(const {box} of choices)box.onchange=()=>{
  if(editedText&&!confirm('Rebuild the combined wording from your selection?')){box.checked=!box.checked;return}
  refresh();
 };
 field.oninput=()=>{editedText=true;validate()};
 action.onclick=()=>{
  const start=picked[0],joined={...p.messages[start],text:field.value,parts};
  joined.mode=current().mode;
  joined.quote=current().quote?{...current().quote}:undefined;
  replaceRun(start,picked.length,[joined],'Messages combined');
 };
 refresh();$('groupDialog').showModal();
};
$('delete').onclick=()=>{
 const index=p.selected,related=index>=p.messages.length;
 const group=related?p.related:p.messages,i=related?index-p.messages.length:index;
 if(!related&&group.length<=1){toast('Keep one main message or start a new project.');return}
 const project=p;const [removed]=group.splice(i,1);
 if(!p.related.length)p.includeRelated=false;
 select(index);toast('Message removed',()=>{
  if(p!==project)return;
  group.splice(i,0,removed);if(related)p.includeRelated=true;
  select(related?p.messages.length+i:i);
 });
};
for(const id of ['message','date','time'])$(id).oninput=()=>{
 current()[id==='message'?'text':id]=$(id).value;
 $('combine').hidden=!neighbors().length;
 preview();list();edited();
};
$('mode').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const m=current();
 m.mode=b.dataset.value;
 if(isQuote(m))m.quote??=quoteOptions();
 syncMode();list();preview();edited();
};
$('format').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 styleFor(current()).shape=b.dataset.value;syncMode();preview();edited();
};
$('scope').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.value==='all'&&isCustom(current())){
  if(!confirm('Use the default contact for this message? This removes its custom name and photo.'))return;
  delete current().name;delete current().photo;list();preview();edited();
 }
 scope=b.dataset.value;syncContact();
};
$('inherit').onclick=()=>{delete current().name;delete current().photo;scope='all';syncContact();list();preview();edited()};
$('name').oninput=()=>{
 const target=scope==='all'?p:current();target.name=$('name').value;
 avatar($('photo').firstChild,target);
 $('combine').hidden=!neighbors().length;
 $('inherit').hidden=scope==='all';list();preview();edited();
};
$('photo').onclick=$('pick').onclick=()=>$('image').click();
function setPhoto(value){
 (scope==='all'?p:current()).photo=value;
 if(value)styleFor(current()).showPhoto=true;
 syncContact();list();preview();edited();
}
$('remove').onclick=()=>setPhoto('');
$('image').onchange=async()=>{
 const file=$('image').files[0];$('image').value='';if(!file)return;
 try{const url=await cropPhoto(file);if(url)setPhoto(url)}catch(err){toast(err.message)}
};
$('style').onclick=()=>{
 const m=current(),quote=isQuote(m),style=styleFor(m);
 $('side').hidden=quote;
 $('styleTitle').textContent=quote?'Quote style':'iMessage style';
 $('styleInfo').textContent=quote?'Applies to this quote.':'Applies to all iMessages in this project.';
 $('dateLabel').textContent=quote?'Date':'Date and time';
 segments('side',p.side);
 for(const key of ['showName','showTime','showPhoto'])$(key).checked=style[styleKey(key)];
 $('styleDialog').showModal();
};
$('side').onclick=e=>{
 const b=e.target.closest('button');if(b){p.side=b.dataset.value;segments('side',p.side);preview();edited()}
};
const styleKey=key=>isQuote(current())&&key==='showTime'?'showDate':key;
for(const key of ['showName','showTime','showPhoto'])$(key).onchange=()=>{
 styleFor(current())[styleKey(key)]=$(key).checked;syncMode();preview();edited();
};

function setBackground(color){
 current().quote.color=color;
 syncColor();preview();edited();
}
each('.palette button',b=>b.onclick=()=>setBackground(b.dataset.color==='auto'?'':b.dataset.color));
$('quoteColor').oninput=$('quoteColor').onchange=e=>setBackground(e.target.value);

// Keep just a framing transform per quote. The contact photo is shared with
// its iMessage and every preview/export is drawn from the same source.
const view=$('portraitView');
let pendingFrame;
function reframe(){
 if(!pendingFrame)pendingFrame=requestAnimationFrame(()=>{pendingFrame=null;preview()});
 edited();
}
const portraitInputs={size:'quoteSize',zoom:'quoteZoom',leftSpread:'leftSpread',
 leftBlur:'leftBlur',topSpread:'topSpread',topBlur:'topBlur'};
function syncPortrait(){
 const q=current().quote;
 for(const [key,id] of Object.entries(portraitInputs)){
  const input=$(id);
  input.value=q[key];
  input.nextElementSibling.value=q[key]+'%';
  input.oninput=()=>{
   q[key]=Number(input.value);
   input.nextElementSibling.value=input.value+'%';
   reframe();
  };
 }
}
$('portrait').onclick=()=>{
 if(!portraitPlan?.pan)return;
 syncPortrait();$('portraitDialog').showModal();preview();
};
$('portraitDialog').onclose=()=>{
 cancelAnimationFrame(pendingFrame);pendingFrame=null;
 view.width=view.height=1;
 preview();
};
$('resetPortrait').onclick=()=>{
 const defaults=quoteOptions();
 for(const key of [...Object.keys(portraitInputs),'x','y'])current().quote[key]=defaults[key];
 syncPortrait();reframe();
};
let drag;
function pan(dx,dy){
 const q=current().quote;
 const {excessX,excessY}=portraitPlan.pan;
 const clamp=n=>Math.min(100,Math.max(0,n));
 if(excessX>0.01)q.x=clamp(q.x-dx*100/excessX);
 if(excessY>0.01)q.y=clamp(q.y-dy*100/excessY);
 reframe();
}
view.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return;
 view.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,x:e.clientX,y:e.clientY};
};
view.onpointermove=e=>{
 if(drag?.id!==e.pointerId)return;
 const scale=portraitPlan.width/view.getBoundingClientRect().width;
 pan((e.clientX-drag.x)*scale,(e.clientY-drag.y)*scale);
 drag.x=e.clientX;drag.y=e.clientY;
};
view.onlostpointercapture=()=>{drag=null};
view.onkeydown=e=>{
 const step=e.shiftKey?40:8;
 const keys={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]};
 if(!Object.hasOwn(keys,e.key))return;
 e.preventDefault();pan(...keys[e.key]);
};

function download(blob,filename){
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function safe(value){
 return String(value||'').normalize('NFC').replace(/[^\p{L}\p{N}_-]+/gu,'-').replace(/^-+|-+$/g,'').slice(0,48)||'Message';
}
function filename(m,i){
 return [String(i+1).padStart(3,'0'),safe(contact(m).name),m.date,isQuote(m)?'Quote':m.time.replace(':','')].filter(Boolean).join('-')+'.png';
}
const blobOf=c=>new Promise((ok,fail)=>c.toBlob(b=>b?ok(b):fail(Error('Could not create the PNG. Try a shorter message.')),'image/png'));
function imageFile(){
 return new File([bytes($('paper').toDataURL('image/png').split(',')[1])],filename(current(),p.selected),{type:'image/png'});
}
function bytes(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
$('png').onclick=$('saveLarge').onclick=()=>{
 if(!previewReady)return;
 try{const file=imageFile();download(file,file.name)}
 catch{toast('Use full preview to save the image.')}
};
$('share').hidden=!navigator.canShare||!navigator.share;
$('share').onclick=async()=>{
 try{
  const file=imageFile();
  if(navigator.canShare({files:[file]}))await navigator.share({files:[file]});
  else $('expand').click();
 }catch(e){if(e.name!=='AbortError')$('expand').click()}
};
$('paper').onclick=$('expand').onclick=()=>{
 if(!previewReady)return;
 const c=$('paper');
 $('full').src=c.toDataURL('image/png');
 $('dimensions').textContent=c.width+' × '+c.height+' px';
 $('fullDialog').showModal();
};
$('fullDialog').onclose=()=>$('full').removeAttribute('src');
let job=0,archive;
$('batch').onclose=()=>{job++;archive=null};
$('export').onclick=async()=>{
 const items=rows().map((m,i)=>({m,i})).filter(a=>a.m.text.trim());
 if(!items.length){toast('Type a message first.');return}
 const tx=++job,progress=$('batch').querySelector('progress');
 const canvas=document.createElement('canvas');
 const count=items.length;
 $('batchTitle').textContent='Creating PNGs';
 $('getzip').hidden=true;progress.hidden=false;progress.max=count;progress.value=0;
 $('progress').textContent='Preparing '+count+' images…';
 $('batch').showModal();
 try{
  const zip=await makePngZip(count,async j=>{
   if(tx!==job)throw Error('Canceled');
   const {m,i}=items[j];
   await paint(canvas,m,2550);
   const blob=await blobOf(canvas);
   if(tx!==job)throw Error('Canceled');
   progress.value=j+1;$('progress').textContent=(j+1)+' of '+count;
   canvas.width=canvas.height=1;
   return {name:filename(m,i),blob};
  });
  if(tx!==job)return;
  archive=zip;
  $('progress').textContent=count+' PNG'+(count===1?'':'s')+' · '+(zip.size/1048576).toFixed(1)+' MB'+
   (items.length<rows().length?' · Empty messages skipped':'');
  $('batchTitle').textContent='Your images are ready';
  $('getzip').hidden=false;progress.hidden=true;
 }catch(err){
  if(tx===job){$('batch').close();toast(err.message)}
 }finally{canvas.width=canvas.height=1}
};
$('getzip').onclick=()=>{
 if(!archive)return;
 download(archive,safe(p.name)+'-Messages.zip');$('batch').close();
};
$('project').onclick=()=>{
 $('projectInfo').textContent=(p.sample?'These are sample messages. ':'')+
   'Edits and photos stay in this browser. Save a project file to keep a backup or edit on another device.';
 $('projectDialog').showModal();
};
$('saveProject').onclick=()=>{
 download(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}),safe(p.name)+'-Messages.json');$('projectDialog').close();
};
$('newProject').onclick=()=>{
 if(!p.sample&&!confirm('Start over with one empty message? Save a project file first to keep your current edits.'))return;
 $('projectDialog').close();changeProject(fresh());$('message').focus();
};
$('openProject').onclick=()=>$('file').click();
$('file').onchange=async()=>{
 const f=$('file').files[0];$('file').value='';if(!f)return;
 try{
  if(f.size>25000000)throw Error('This project file is too large.');
  const next=parse(await f.text());
  if(!p.sample&&!confirm('Open this project and replace the current draft?'))return;
  $('projectDialog').close();changeProject(next);
 }catch{alert('Choose a valid Bubble Studio JSON file. Your current messages are unchanged.')}
};
$('clear').onclick=()=>{
 if(!confirm('Remove the messages and photo saved in this browser? Keep your original link or a backup to open them again.'))return;
 $('projectDialog').close();changeProject(fresh(true));try{localStorage.removeItem(STORE)}catch{}
 toast('Local draft removed');
};
async function start(){
 let local=null,notice='';
 try{const draft=localStorage.getItem(STORE);if(draft)local=parse(draft)}catch{}
 const token=new URLSearchParams(location.hash.slice(1)).get('open');
 let next=local||fresh(true);
 if(token){
  try{
   const opened=await unlock(token);
   if(!local||local.sample)next=opened;
   else if(local.collection===opened.collection)combineOriginals(local,opened);
   else if(confirm('Open this message collection in place of your current draft?'))next=opened;
   history.replaceState(null,'',location.pathname+location.search);
  }catch{notice='Couldn’t open the private link. Try the original link or open your project file.'}
 }
 $('intro').hidden=true;$('work').hidden=false;
 changeProject(next);
 if(notice)alert(notice);
}
window.addEventListener('hashchange',()=>{
 if(!location.hash.startsWith('#open='))return;
 if(timer)save();
 location.reload();
});
start().catch(()=>{ $('work').hidden=true;$('intro').hidden=false;$('intro').textContent='Couldn’t start the editor. Refresh this page to try again.' });
})();
