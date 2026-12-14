import {getLocale,setLocale,t,tags} from './i18n.js';
import {APP_ROOT} from './config.js';
const root=document.documentElement;
const state=root.dataset;
const $=selector=>document.querySelector(selector);
const lang=$('#language'), lite=$('#low-data'), theme=$('#theme'), notice=$('#network');
const student=Object.hasOwn(state,'studentLow');
const changeLabel=(node,key)=>{node.dataset.i18n=key;node.textContent=t(key)};
function save(key,value){
  try{localStorage.setItem('dishari.'+key,value)}catch{}
  const cookie={theme:'theme',lowData:'lite',locale:'ui'}[key];
  try{document.cookie='dishari_'+cookie+'='+encodeURIComponent(value)+'; Path='+new URL(APP_ROOT).pathname+'; Max-Age=31536000; SameSite=Lax'}catch{}
}
function render(){
  const code=getLocale();
  for(const node of document.querySelectorAll('[data-i18n]'))node.textContent=t(node.dataset.i18n);
  for(const node of document.querySelectorAll('[data-en]'))node.textContent=(code==='en'?node.dataset.en:node.dataset.bn)||node.dataset.en||node.dataset.bn;
  const fmt=new Intl.NumberFormat(tags[code]);
  for(const el of document.querySelectorAll('[data-number]'))el.textContent=fmt.format(Number(el.dataset.number));
  for(const time of document.querySelectorAll('time')){
    time.dateTime ||= time.textContent.replace(' ','T');
    const d=new Date(time.dateTime);
    if(!isNaN(d))time.textContent=new Intl.DateTimeFormat(tags[code],{dateStyle:'medium',timeStyle:'short'}).format(d);
  }
  const title=$('title[data-title]');
  if(title)title.textContent=t(title.dataset.title)+' · '+t('app.name');
  $('#fallback').hidden=['en','bn','hi'].includes(code);
  lang.value=code;
}
function problem(message,again){
  notice.hidden=false;
  notice.textContent=message+' ';
  const retry=document.createElement('button');
  retry.textContent=t('retry')==='Text unavailable'?'আবার চেষ্টা করুন / Retry':t('retry');
  retry.onclick=again;notice.append(retry);
}
function applyTheme(dark){
  state.theme=dark?'dark':'light';
  theme.setAttribute('aria-checked',String(dark));
}
applyTheme(state.theme==='dark');
theme.onclick=()=>{applyTheme(state.theme!=='dark');save('theme',state.theme)};
lite.checked=state.lowData==='1';
$('.prefs').hidden=false;
$('.prefs').removeAttribute('inert');
document.addEventListener('i18n:change',render);
// Submit only supported preference changes. Confirm the new database value on the returned dashboard.
async function sync(low,value){
  if(!student||(!low&&!['en','bn'].includes(value)))return;
  const prop=low?'studentLow':'studentLang';
  if(state[prop]===value)return;
  const body=new URLSearchParams({pref_action:low?'toggle_2g':'toggle_lang',[low?'current_2g':'current_lang']:state[prop]});
  const url=new URL('student/dashboard.php',APP_ROOT);
  body.set('_csrf',document.querySelector('meta[name=csrf]').content);
  const response=await fetch(url,{method:'POST',body,mode:'same-origin',credentials:'same-origin'});
  if(new URL(response.url).pathname.endsWith('/login.php')){location.assign(response.url);throw new Error()}
  const html=new DOMParser().parseFromString(await response.text(),'text/html');
  if(!response.ok||html.documentElement.dataset[prop]!==value)throw new Error();
  state[prop]=value;
}
async function change(low,value,initial=false){
  notice.hidden=true;
  lang.disabled=lite.disabled=true;
  try{
    if(!initial)await sync(low,value);
    if(low){state.lowData=value;save('lowData',value)}
    else{await setLocale(value);save('locale',value)}
  }catch{
    const msg=initial?'ভাষা লোড হয়নি। / Language unavailable.':t(low?'server':'error.parse');
    problem(msg,()=>change(low,value,initial));
  }finally{
    lang.value=getLocale();lite.checked=state.lowData==='1';
    lang.disabled=lite.disabled=false;
  }
}
lang.onchange=()=>change(false,lang.value);
lite.onchange=()=>change(true,lite.checked?'1':'0');
let selected=state.ui||'bn';
try{selected=localStorage.getItem('dishari.locale')||selected}catch{}
if(student){
  save('lowData',state.studentLow);
  if(['bn','en'].includes(selected))selected=state.studentLang;
}
change(false,Object.hasOwn(tags,selected)?selected:'bn',true);
for(const btn of document.querySelectorAll('[data-show]')){
  btn.hidden=false;
  const field=document.getElementById(btn.dataset.show);
  btn.setAttribute('aria-controls',field.id);
  btn.onclick=()=>{
    field.type=field.type==='password'?'text':'password';
    changeLabel(btn.firstElementChild,field.type==='text'?'hide':'show');
  };
}
const group=$('[name=subject_group]');
if(group){
  const detail=$('[name=subject_other_detail]');
  group.onchange=()=>{detail.required=group.value==='Others';detail.closest('.field').hidden=!detail.required};
  group.onchange();
}
const file=$('[name=work_photo]');
let image;
if(file)file.onchange=()=>{
  if(image)URL.revokeObjectURL(image);
  const photo=file.files[0],preview=$('#preview');
  preview.hidden=!photo||!['image/jpeg','image/png','image/webp'].includes(photo.type);
  if(!preview.hidden)preview.src=image=URL.createObjectURL(photo);
};
const repeat=$('[name=retype_password]');
if(repeat)repeat.form.oninput=()=>repeat.setCustomValidity(repeat.value&&repeat.value!==repeat.form.elements.password.value?t('mismatch'):'');
for(const btn of document.querySelectorAll('[data-print],[data-copy]')){
  btn.hidden=false;
  btn.onclick=async()=>{
    if(btn.hasAttribute('data-print'))return print();
    const report=btn.previousElementSibling;
    try{await navigator.clipboard.writeText(report.textContent);changeLabel(btn.firstElementChild,'copied')}
    catch{getSelection().selectAllChildren(report);problem(t('copy'),()=>btn.click())}
  };
}
for(const form of document.forms){
  if(form.id==='question')continue;
  form.addEventListener('submit',event=>{
    if(form.ariaBusy==='true'){event.preventDefault();return}
    if(!navigator.onLine){
      event.preventDefault();
      problem(t('offline'),()=>{notice.hidden=true;form.requestSubmit(event.submitter||undefined)});
      notice.scrollIntoView();return;
    }
    form.ariaBusy='true';
    const status=document.createElement('p');
    status.role='status';status.dataset.submission='';status.textContent=t(form.method==='post'?'sending':'loading');
    form.append(status);
  });
}
addEventListener('pageshow',()=>{
  for(const f of document.forms)f.removeAttribute('aria-busy');
  document.querySelectorAll('[data-submission]').forEach(el=>el.remove());
});


// Only public lessons go into CacheStorage. Unsent questions live in this tab.
const question=$('#question');
if(question){
  if('serviceWorker' in navigator)navigator.serviceWorker.register(new URL('study-worker.js',APP_ROOT)).catch(()=>{});
  const key='dishari.queue.'+question.dataset.account;
  const status=$('#delivery'),button=question.querySelector('button.primary');
  let queue=[];
  try{queue=JSON.parse(sessionStorage.getItem(key)||'[]')}catch{}
  function saveQueue(){
    try{sessionStorage.setItem(key,JSON.stringify(queue))}catch{/* still available in this tab's memory */}
  }
  function pending(reason){
    status.textContent=reason+' · '+queue.length+' ';
    const retry=document.createElement('button');
    retry.type='button';retry.textContent=t('retry');retry.onclick=send;
    status.append(retry);
  }
  async function send(){
    if(button.disabled||!queue.length)return;
    if(!navigator.onLine)return pending(t('offline'));
    button.disabled=true;status.textContent=t('sending');
    try{
      while(queue.length){
        const item=queue[0];
        const response=await fetch(new URL('student/api_tutor.php',APP_ROOT),{method:'POST',credentials:'same-origin',mode:'same-origin',
          headers:{'Content-Type':'application/json','X-CSRF-Token':document.querySelector('meta[name=csrf]').content},
          body:JSON.stringify(item),signal:AbortSignal.timeout(50000)});
        const data=await response.json();
        if(!response.ok||!data.trace)return pending(data.error||t('server'));
        queue.shift();saveQueue();
        if(!queue.length){location.replace('?sent='+encodeURIComponent(item.client_sync_id));return}
        await new Promise(resolve=>setTimeout(resolve,1050));
      }
    }catch{pending(t('offline'))}
    finally{button.disabled=false}
  }
  question.addEventListener('submit',event=>{
    event.preventDefault();
    if(button.disabled)return;
    const {message,concept_id,pedagogy}=Object.fromEntries(new FormData(question));
    if(queue.length>=10)return pending(t('draftHint'));
    queue.push({message,concept_id,pedagogy,lang:state.studentLang,
      client_sync_id:Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')});
    saveQueue();question.elements.message.value='';send();
  });
  if(queue.length)pending(t('draftHint'));
  addEventListener('online',()=>{if(queue.length)pending(t('draftHint'))});
}
document.querySelector('header form')?.addEventListener('submit',()=>{
  try{for(const k of Object.keys(sessionStorage))if(k.startsWith('dishari.queue.'))sessionStorage.removeItem(k)}catch{}
});

const menus=[...document.querySelectorAll('.disclosure')];
for(const menu of menus){
  menu.addEventListener('toggle',()=>{
    if(menu.open)for(const other of menus)if(menu!==other)other.open=false;
  });
  menu.addEventListener('keydown',event=>{
    if(event.key==='Escape'){menu.open=false;menu.querySelector('summary').focus()}
  });
  menu.addEventListener('focusout',event=>{
    if(event.relatedTarget&&!menu.contains(event.relatedTarget))menu.open=false;
  });
}
if(menus.length)document.addEventListener('click',event=>{
  const link=event.target.closest('a');
  for(const menu of menus)if(!menu.contains(event.target)||link)menu.open=false;
  if(link?.getAttribute('href')==='#roles'){
    event.preventDefault();
    const roles=document.getElementById('roles');
    roles.open=true;roles.querySelector('summary').focus();roles.scrollIntoView();
  }
});
