import {access,family,roleName} from './access.js?v=8'
import {workspace} from './desks.js?v=8'
let tab=0
import {teacher} from './teacher.js?v=8'
import {t,getLocale} from './frontend/js/i18n.js'
const $=s=>document.querySelector(s),box=$('#portal'),bar=$('#account'),home=$('#main')
const L=(a,b)=>getLocale()==='bn'?a:b
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const button=(op,label,id='')=>'<button type="button" class="outline" data-op="'+op+'" data-id="'+esc(id)+'">'+label+'</button>'
let key='',state=null
async function api(op,data={}){
 const r=await fetch('/api/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 const j=await r.json().catch(()=>({error:'Service unavailable'}))
 if(r.status===401&&state&&op!=='login'){state=null;key='';box.replaceChildren();draftState={};localStorage.removeItem('dishari-session');render()}
 if(!r.ok)throw Error(j.error==='Invalid role or key'?L('ভূমিকা বা চাবি সঠিক হয়নি। আবার চেষ্টা করুন।',j.error):j.error||'Service unavailable')
 return j
}
function error(e){let alert=$('#warning');if(alert){alert.className='';alert.setAttribute('role','alert');alert.textContent=e.message;alert.scrollIntoView()}else window.alert(e.message)}
async function refresh(){
 state=await api('me')
 localStorage.setItem('dishari-session','1')
 if(location.hash!=='#desk')location.hash='desk'
 render()
}
let draftState={},message=''
function saveDraft(){
 const f=$('#composer')
 if(f)draftState=Object.fromEntries(new FormData(f))
}
function paintTeacher(){
 box.classList.add('teaching')
 box.insertAdjacentHTML('beforeend',teacher(state,L,esc,message))
 message=''
 for(const k of ['subject','title','prompt'])$('#composer').elements[k].value=draftState[k]||''
}
async function desk(view,page=0){
 const next=await api('desk',{view,page})
 saveDraft();state=next;render()
}
box.addEventListener('click',async e=>{
 const btn=e.target.closest('[data-teach]')
 if(!btn)return
 e.preventDefault()
 const {teach,code,open}=btn.dataset
 const f=$('#composer')
 if(teach==='focus'){f.scrollIntoView({block:'nearest'});f.elements.subject.focus();return}
 btn.disabled=true
 $('#warning').textContent=''
 try{
  if(teach==='print'||teach==='text'){
   const content=[f.elements.title.value,f.elements.prompt.value,f.querySelector('output').textContent].join('\n')
   if(teach==='text') {await navigator.clipboard.writeText(content);btn.textContent=L('কপি হয়েছে','Copied')}
   else {const paper=document.createElement('article');paper.textContent=content;printOnly(paper)}
   return
  }
  if(teach==='copy'){
   try{await navigator.clipboard.writeText(code);btn.textContent=L('কপি হয়েছে','Copied')}
   catch{window.prompt(L('কোড কপি করুন','Copy code'),code)}
   return
  }
  if(['draft','plan'].includes(teach)){
   const {subject,title,prompt}=f.elements
   if(!subject.reportValidity()||!title.reportValidity())return
   const out=f.querySelector('output')
   out.textContent=L('খসড়া তৈরি হচ্ছে…','Drafting…')
   try{
    const r=await api('draft',{kind:teach==='plan'?'plan':'cq',lang:getLocale(),question:subject.value+' · '+title.value})
    if(r.mode!=='ai'){out.textContent=r.answer;return}
    if(teach==='plan'){out.textContent=r.answer;return}
    if(r.answer.length>900){out.textContent=r.answer;return}
    if(!prompt.value.trim()||confirm(L('লেখাটি খসড়া দিয়ে বদলাবেন?','Replace your current instructions?')))prompt.value=r.answer.slice(0,900)
    out.textContent=''
   }catch(err){out.textContent=err.message}
   return
  }
  if(teach==='toggle')await api('toggle',{code,open:open==='0'})
  const change=teach==='next'?1:teach==='prev'?-1:0
  if(['tasks','inbox','history'].includes(teach))await desk(teach)
  else await desk(state.view,state.page+change)
 }catch(err){error(err)}finally{btn.disabled=false}
})
function join(){
 return `<form data-act="lookup"><h2>${L('শিক্ষকের দেওয়া কাজ','Class assignment')}</h2>
 <label>${L('কাজের কোড','Assignment code')}<input required name="code" maxlength="24" autocomplete="off" spellcheck="false"></label>
 <button>${L('কাজ খুলুন','Open assignment')}</button></form><div id="assigned"></div>`
}
function openTask(x){
 $('#assigned').innerHTML=`<article><small>${esc(x.subject)} · ${esc(x.name)}</small><h2>${esc(x.title)}</h2>
 <form data-act="turnin" id="taskAnswer"><input name="code" type="hidden" value="${esc(x.code)}"><p>${esc(x.prompt)}</p>
 <label>${L('উত্তর লিখুন। ব্যক্তিগত তথ্য দেবেন না।','Write your answer. Avoid personal details.')}<textarea required rows="5" name="answer" maxlength="1200"></textarea></label>
 <small>${L('গৃহীত হলে বিষয় ও শিরোনাম অনুমোদিত নিয়োগকর্তারা দেখতে পারবেন। উত্তর শেয়ার করতে আপনার অনুমতি লাগবে।','If passed, approved employers see the subject and title. Sharing your answer requires your consent.')}</small><br>
 <button class="primary">${L('শিক্ষককে পাঠান','Submit to teacher')}</button></form></article>`
 $('#taskAnswer textarea').focus()
}

function render(){
 saveDraft();box.classList.remove('teaching')
 const [area,mode]=location.hash.slice(1).split('/')
 const auth=area==='login'||(['student','teacher','employer','parent','admin'].includes(area)&&['login','register'].includes(mode))
 const desk=area==='desk'
 bar.innerHTML=state?'<a href="#desk">'+esc(state.user.name)+' · '+roleName(state.user.role,L)+' · '+t('dashboard')+'</a>'+button('logout',L('সাইন আউট','Sign out')):''
 box.hidden=!(desk||auth);home.hidden=!box.hidden
 box.classList.toggle('access-page',auth||(desk&&!state))
 if(box.hidden){box.innerHTML='';return}
 box.innerHTML='<a href="/">← '+t('home')+'</a><p id="warning" role="alert"></p>'
 if(auth||!state){
  box.innerHTML+=access(area,mode,L,state,esc)
  const select=$('#chooseRole')
  if(select)select.onchange=()=>{location.hash=select.value+'/'+(select.form.dataset.act==='register'?'register':'login')}
  return
 }
 else{
  const {user,items,requests}=state
  if(user.role==='parent'){box.innerHTML+=family(state,L,esc);return}
  if(user.role==='teacher'&&user.approved&&!key){paintTeacher();return}
  box.innerHTML+='<h1>'+t('role.'+user.role)+' · '+esc(user.name)+'</h1>'
  if(key){box.innerHTML+='<article>'+L('এখনই গোপন চাবি নিরাপদে রাখো। আবার লগইন করতে এটি লাগবে।','Save this private key now. You need it to sign in again.')+'<p><code>'+key+'</code></p>'+button('copykey',L('চাবি কপি','Copy key'))+button('saved',L('রেখেছি','Saved'))+'</article>';return}
  if(!user.approved){box.innerHTML+='<p>'+L('অনুমোদনের অপেক্ষায়। পরিচয় যাচাইয়ের জন্য এই আইডি দাও।','Awaiting approval. Share this ID with the administrator for verification.')+'</p><code>'+user.id+'</code>'+button('refresh','Refresh');return}
  if(user.role==='admin'){
   box.innerHTML+='<h2>Approvals</h2>'+button('refresh','Refresh')
   for(const i of items)box.innerHTML+='<article>'+esc(i.role)+' · '+esc(i.name)+'<p>'+esc(i.id)+'</p>'+button('approve','Approve verified ID',i.id)+'</article>'
   return
  }
  box.querySelector('h1').remove()
  box.classList.add('teaching')
  box.insertAdjacentHTML('beforeend',workspace({s:state,L,E:esc,btn:button,tab,join,student}))
  const filters=$('#filters')
  if(filters){
   const apply=()=>{
    const {q,skill,stream,access}=Object.fromEntries(new FormData(filters))
    let total=0
    for(const card of box.querySelectorAll('.results article')){
     const d=card.dataset
     card.hidden=!d.q.toLowerCase().includes(q.trim().toLowerCase())||!!((skill&&skill!==d.skill)||(stream&&stream!==d.stream)||(access&&access!==d.access))
     if(!card.hidden)total++
    }
    $('#found').textContent=L('মোট কাজ · ','Results · ')+total
   }
   filters.oninput=apply
   filters.onreset=()=>setTimeout(apply)
   apply()
  }
 }
}
function student(){
 return '<form data-act="ai"><h2>'+t('api_tutor')+'</h2>'+`<label>${L('কীভাবে শিখবে?','Teaching style')}<select name="mode">${[['direct','সহজ উত্তর','Direct answer'],['ask','প্রশ্ন করে শেখাও','Socratic'],['ladder','সহজ থেকে কঠিন','Bloom ladder'],['explain','আমার ব্যাখ্যা যাচাই করো','Teach-back'],['hint','ধাপে ধাপে ইঙ্গিত','Hints'],['check','ভুল খুঁজে দাও','Check my work']].map(([v,a,b])=>`<option value="${v}">${L(a,b)}</option>`).join('')}</select></label>`+'<details><summary>'+t('snap_solve')+'</summary><p>'+t('snap_solveText')+' · OCR ~10 MB</p><input type="file" id="photo" accept="image/png,image/jpeg">'+button('ocr',L('লেখা পড়ো','Read text'))+'</details><label>'+L('প্রশ্ন বা পাঠ','Question or lesson')+'<textarea name="question" required rows="4" maxlength="900"></textarea></label><small>'+t('privacyText')+'</small><br><button class="primary">'+L('AI-কে জিজ্ঞেস করো','Ask AI')+'</button>'+'<output aria-live="polite"></output><div id="video"></div></form>'+
 '<!--practice--><form data-act="submit"><h2>'+L('নিজে চেষ্টা করো','Try it yourself')+'</h2><select name="topic"><option value="Cells">'+L('কোষ কেন জীবদেহের মৌলিক একক?','Why is a cell the basic unit of life?')+'</option><option value="Wax">'+L('মোমের তিন অবস্থা বোঝাও।','Explain the three states of wax.')+'</option></select><label>'+L('শিক্ষককে উত্তর পাঠাও। ব্যক্তিগত তথ্য দিও না।','Send your answer to reviewers. Avoid personal details.')+'<textarea name="answer" required maxlength="1200"></textarea></label><button class="primary">'+L('জমা দাও','Submit')+'</button></form>'
}
function showAnswer(out,answer){
 out.replaceChildren()
 const lines=answer.trim().replace(/\n{3,}/g,'\n\n').split('\n')
 lines.forEach((line,i)=>{
  if(i)out.append('\n')
  line=line.replace(/^#{1,6}\s+/,'').replace(/^\s*[-*]\s+/,'• ')
  for(const part of line.split(/(\*\*[^*]+\*\*)/g)){
   if(part.startsWith('**')&&part.endsWith('**')&&part.length>4){
    const strong=document.createElement('strong')
    strong.textContent=part.slice(2,-2);out.append(strong)
   }else out.append(part)
  }
 })
}
box.addEventListener('input',e=>{
 if(e.target.name!=='question')return
 const f=e.target.form
 f.revision=(f.revision||0)+1
 f.querySelector('output').replaceChildren()
 $('#warning').textContent=''
})
box.onsubmit=async e=>{
 e.preventDefault()
 const f=e.target,d=Object.fromEntries(new FormData(f)),op=f.dataset.act,submit=e.submitter
 const revision=f.revision
 if(submit)submit.disabled=true
 $('#warning').textContent=''
 try{
  if(op==='login')d.key=d.key.trim().toLowerCase()
  if(op==='ai'){f.querySelector('output').textContent='…';d.lang=getLocale()}
  if(op==='review')d.pass=d.result==='Pass'
  if(op==='lookup')$('#assigned').replaceChildren()
  if(f.id==='filters')return
  const result=await api(op,d)
  if(op==='login'){
   if(d.remember)localStorage.setItem('dishari.lastRole',d.role)
   else localStorage.removeItem('dishari.lastRole')
  }
  if(op==='submit'){tab=0;await refresh();notice(L('উত্তর জমা হয়েছে।','Answer submitted.'));return}
  if(op==='quiz'){
   if(!result.correct){const o=f.querySelector('output');o.hidden=false;o.textContent=L('আবার চেষ্টা করো। ','Try again. ')+o.dataset.hint;return}
   await refresh();notice(L('✓ সঠিক উত্তর!','✓ Correct!'));return
  }
  if(op==='message'||op==='stream'){await refresh();notice(L('সংরক্ষিত হয়েছে।','Saved.'));return}
  if(op==='drill'){message=L('অনুশীলন পাঠানো হয়েছে। শিক্ষার্থী · ','Drill sent. Students · ')+result.sent;await desk('tasks');return}
  if(op==='login'||op==='register'){box.replaceChildren();tab=0;draftState={};message=''}
  if(op==='lookup'){openTask(result);return}
  if(op==='publish'){
   f.reset();draftState={}
   message=L('কাজ প্রকাশিত হয়েছে। শিক্ষার্থীদের এই কোডটি দিন · ','Published. Share this code with students · ')+result.code
   await desk('tasks');$('.sent').scrollIntoView({block:'center'});return
  }
  if(op==='review'){message=L('মতামত পাঠানো হয়েছে।','Feedback sent.');await desk('inbox');return}
  if(op==='turnin'){await refresh();$('#assigned').textContent=L('উত্তর জমা হয়েছে। নিচে আমার কাজ দেখুন।','Submitted. See My work below.');$('#assigned').scrollIntoView({block:'center'});return}
  if(op==='ai'){if(f.revision===revision)showAnswer(f.querySelector('output'),result.answer);return}
  if(op==='verify'){f.querySelector('output').textContent=result.verified?L('✓ যাচাই হয়েছে','✓ Verified'):L('আইডি পাওয়া যায়নি','Unknown ID');if(result.verified){$('#filters').reset();$('#filters input').value=d.id.trim();$('#filters input').dispatchEvent(new Event('input',{bubbles:true}))}return}
  key=result.key||''
  if(key){state={user:{role:d.role,name:d.name}};localStorage.setItem('dishari-session','1');location.hash='desk';render();return}
  await refresh()
 }catch(err){if(op==='ai'&&f.revision!==revision)return;if(f.querySelector('output'))f.querySelector('output').textContent='';error(err)}
 finally{if(submit)submit.disabled=false}
}
document.addEventListener('click',async e=>{
 const btn=e.target.closest('[data-op]');if(!btn)return
 const {op,id}=btn.dataset;btn.disabled=true
 try{
  if(op==='reveal'){
   const field=$('#signkey'),show=field.type==='password'
   field.type=show?'text':'password';btn.setAttribute('aria-pressed',String(show))
   btn.textContent=show?L('লুকান','Hide'):L('দেখুন','Show');return
  }
  if(op==='copykey'){
   const value=btn.closest('article,details').querySelector('code').textContent
   try{await navigator.clipboard.writeText(value);btn.textContent=L('কপি হয়েছে','Copied')}
   catch{window.prompt(L('কপি করুন','Copy key'),value)}
   return
  }
  if(op==='familyCreate'){
   if(state.family&&!confirm(L('আগের চাবি বন্ধ করে নতুন চাবি তৈরি করবে?','Replace the previous family key?')))return
   const res=await api(op)
   state.family=res.expires
   render()
   const panel=$('#familyLink')
   panel.open=true
   panel.querySelector('output').innerHTML=`<strong>${L('শুধু অভিভাবককে দাও। চাবি একবারই দেখাবে।','Only share this with your guardian. Shown once.')}</strong><br><code>${esc(res.key)}</code><br>${button('copykey',L('কপি','Copy'))}`
   panel.scrollIntoView({block:'nearest'});return
  }
  if(op==='familyStop'){await api(op);await refresh();notice(L('রিপোর্ট দেখা বন্ধ হয়েছে।','Family access revoked.'));return}
  if(op==='open'){openTask(await api('lookup',{code:id}));return}
  if(op==='report'){printOnly(btn.closest('article').cloneNode(true));return}
  if(op==='credential'){
   const card=btn.closest('article').cloneNode(true),canvas=document.createElement('canvas')
   const qr=(await import('./qr.js')).default
   await qr.toCanvas(canvas,id,{width:164})
   card.prepend('দিশারী · Skill Passport')
   card.append(canvas)
   printOnly(card);return
  }
  if(op==='export'){
   const a=document.createElement('a')
   a.download='dishari.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}))
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);return
  }
  if(op==='logout'){await api('logout');localStorage.removeItem('dishari-session');state=null;key='';draftState={};box.replaceChildren();location.hash='login';render();return}
  if(op==='movie'||op==='ocr'){if(op==='ocr')btn.form.elements.mode.value='check';await (await import('./tools.js?v=4'))[op](btn.form);return}
  if(op==='saved')key=''
  else if(['deny','allow'].includes(op)){
   const x=state.requests[id];await api('consent',{id:x.wid,employer:x.employer,allow:op==='allow'})
  }else if(op!=='refresh')await api(op,{id})
  await refresh()
  if(op==='request')notice(L('অনুরোধ পাঠানো হয়েছে।','Request sent.'))
  if(op==='deny')notice(L('অনুমতি নেই।','Access closed.'))
  if(op==='allow')notice(L('অনুমতি দেওয়া হয়েছে।','Permission granted.'))
 }catch(err){error(err)}finally{btn.disabled=false}
})
window.addEventListener('hashchange',()=>{render();if(!box.hidden)box.scrollIntoView()})
document.addEventListener('i18n:change',render)
function notice(text){
 const el=$('#warning')
 el.className='success-note';el.setAttribute('role','status');el.textContent=text
 el.scrollIntoView({block:'nearest'})
}
function printOnly(node){
 node.querySelectorAll('button').forEach(b=>b.remove())
 node.id='printOnly';document.body.append(node)
 try{window.print()}finally{node.remove()}
}
box.addEventListener('click',e=>{
 const b=e.target.closest('[data-tab]')
 if(!b)return
 tab=Number(b.dataset.tab);render()
 box.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});box.querySelector('.switch')?.scrollIntoView({block:'nearest'})
})
window.addEventListener('storage',e=>{if(e.key==='dishari-session')location.reload()})
render()
if(localStorage.getItem('dishari-session')||location.hash==='#desk')api('me').then(s=>{state=s;render()}).catch(()=>localStorage.removeItem('dishari-session'))
if('serviceWorker' in navigator)navigator.serviceWorker.register('/study-worker.js').catch(()=>{})