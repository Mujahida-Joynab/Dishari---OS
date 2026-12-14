export function workspace(ctx){
 const {s,L,E,btn,tab,join,student}=ctx
 const {items,user,requests,messages}=s
 const bn=L(true,false)
 const N=n=>n.toLocaleString(bn?'bn':'en')
 const stream=['HSC','Diploma','Alim']
 const options=(list,x)=>list.map(v=>`<option ${v===x?'selected':''}>${E(v)}</option>`).join('')
 const status={pending:L('অপেক্ষায়','Pending'),yes:L('অনুমতি আছে','Approved'),no:L('অনুমতি নেই','Declined')}
 const date=t=>new Date(t*1000).toLocaleDateString(bn?'bn-BD':'en-GB')
 function thread(id,employer){
  return `<div class="chat">${messages.filter(m=>m.wid===id&&m.employer===employer).map(m=>`<p class="${m.mine?'mine':''}"><small>${m.mine?L('আমি','Me'):L('উত্তর','Reply')} · ${date(m.created)}</small><br>${E(m.body)}</p>`).join('')}
  <form data-act="message"><input type="hidden" name="id" value="${id}"><input type="hidden" name="employer" value="${employer}">
  <label>${L('বার্তা লিখুন। ফোন, ঠিকানা বা গোপন তথ্য দেবেন না।','Write a message. Keep personal details private.')}<textarea name="body" required maxlength="400" rows="2"></textarea></label><button class="primary">${L('পাঠান','Send')}</button></form></div>`
 }
 const refresh=btn('refresh',L('↻ আপডেট','↻ Refresh'))
 const banner=(a,b)=>`<div class="mast"><div><small>${a}</small><h1>${E(user.name)}</h1><p>${b}</p>${user.role==="student"?`<progress aria-label="Practice" max="6" value="${s.progress.length}"></progress>`:""}</div>${refresh}</div>`
 if(user.role==='employer'){
  const skills=[...new Set(items.map(i=>i.topic.split(' · ')[0]))]
  return banner(L('নিয়োগকর্তা','Employer'),L('শিক্ষকের যাচাই করা কাজ খুঁজুন। শিক্ষার্থীর অনুমতি পেলে কথা বলতে পারবেন।','Find reviewed work. Chat only after the learner agrees.'))+
  `<details class="fold"><summary>${L('পাসপোর্ট যাচাই','Verify passport')}</summary><form data-act="verify"><label>Skill ID<input required name="id" maxlength="32"></label><button>${L('যাচাই করুন','Verify')}</button><output></output></form></details>
  <form id="filters"><label>${L('প্রার্থী আইডি বা দক্ষতা','Candidate ID or skill')}<input type="search" name="q"></label>
  <label>${L('বিষয়','Subject')}<select name="skill"><option value="">${L('সব বিষয়','All subjects')}</option>${options(skills)}</select></label>
  <label>${L('শিক্ষাধারা','Stream')}<select name="stream"><option value="">${L('সব ধারা','All streams')}</option>${options(stream)}</select></label>
  <label>${L('যোগাযোগ','Access')}<select name="access"><option value="">${L('সব','All')}</option>${Object.entries(status).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label><button type="reset">${L('মুছুন','Reset')}</button></form>
  <output id="found" aria-live="polite"></output><section class="results">${items.map(i=>`<article data-skill="${E(i.topic.split(' · ')[0])}" data-stream="${E(i.stream)}" data-q="${E(i.candidate+' '+i.topic+' '+i.id)}" data-access="${i.state||''}">
  <small>${L('প্রার্থী','Candidate')} · ${i.candidate} ${E(i.stream)}</small><h2>${E(i.topic)}</h2>
  <small>✓ ${L('যাচাইকৃত কাজ','Verified work')} · ${i.id}</small>
  ${i.state?`<p>${status[i.state]}</p>`:btn('request',L('যোগাযোগের অনুরোধ','Request contact'),i.id)}
  ${i.state==='yes'?`<h3>${E(i.name)}</h3><p>${E(i.answer)}</p>${thread(i.id,user.id)}`:''}</article>`).join('')}</section>`
 }
 const done=new Set(s.progress.map(p=>p.lesson)),passed=items.filter(i=>i.passed)
 const lessons=[
 ['cell',L('জীবকোষ','Cells'),L('জীবদেহের গঠনের মৌলিক একক কী?','What is the basic unit of life?'),L('অঙ্গ|কোষ|টিস্যু','Organ|Cell|Tissue'),L('অনেক কোষ মিলে টিস্যু হয়।','Many cells make tissue.')],
 ['wax',L('পদার্থ','Matter'),L('মোম গলে কোন অবস্থায় যায়?','Which state does melting wax enter?'),L('তরল|কঠিন|গ্যাস','Liquid|Solid|Gas'),L('গললে মোম ঢালা যায়।','Melted wax can be poured.')],
 ['loop','Python','len(list(range(1, 5))) = ?', '5|3|4',L('শেষ মানটি গণনায় আসে না।','Exclude the stop value.')],
 ['water',L('নদীর পানি','River data'),L('তিনটি নমুনার pH ৬, ৭, ৮। মধ্যক কত?','Samples show pH 6, 7, 8. What is the median?'),'6|7|8',L('সাজানো সংখ্যার মাঝের মান নাও।','Look for the middle value.')],
 ['clinic',L('ক্লিনিকের তথ্য','Clinic records'),L('২৫টি রেকর্ডের ৫টি অসম্পূর্ণ। সম্পূর্ণ কত শতাংশ?','5 of 25 records are incomplete. What percent are complete?'),'80%|20%|75%',L('সম্পূর্ণ রেকর্ড আগে গুনে নাও।','Count complete records first.')],
 ['vector',L('মাঠ জরিপ','Field survey'),L('১২টি পাত্রের ৩টিতে লার্ভা। অনুপাত কত?','3 of 12 containers have larvae. What fraction is that?'),'1/3|1/2|1/4',L('৩/১২ সরল করো।','Simplify 3/12.')]]
 const next=lessons.find(x=>!done.has(x[0]))
 const names=[L('আজকের কাজ','Today'),L('পাঠ ও অনুশীলন','Practice'),L('AI শিক্ষক','AI tutor'),L('আমার অর্জন','My progress')]
 const pending=requests.filter(x=>x.state==='pending').length
 const active=new Set([...items,...s.progress].map(x=>Math.floor((x.created+21600)/86400)))
 const today=Math.floor((Date.now()/1000+21600)/86400)
 let streak=0
 while(active.has(today-streak))streak++
 const top=banner(L('শিক্ষার্থী','Student'),`<span>${L('অনুশীলন','Practice')} ${N(done.size)}/${N(lessons.length)}</span><span>✓ ${N(passed.length)} ${L('যাচাইকৃত কাজ','verified')}</span>`)+
 `<nav class="switch">${names.map((name,i)=>`<button data-tab="${i}" aria-pressed="${tab===i}">${name}</button>`).join('')}</nav>`
 const [ai,practice]=student().split('<!--practice-->')
 if(tab===2)return top+ai
 if(tab===1)return top+`<a class="primary" href="/lessons">${L('অফলাইন পাঠ পড়ো','Open offline lessons')} →</a>
 <h2>${next?L('পরের অনুশীলন','Next practice'):L('সব অনুশীলন শেষ','Practice complete')}</h2>
 ${lessons.filter(([id])=>!done.has(id)).map(([id,title,q,choices,hint],i)=>`<details class="fold" ${i?'':'open'}><summary>${title}</summary>
 <form data-act="quiz"><input type="hidden" name="id" value="${id}"><b>${q}</b>${choices.split('|').map((c,j)=>`<label><input type="radio" required name="choice" value="${j+1}"> ${c}</label>`).join('')}<button class="primary">${L('মিলিয়ে দেখো','Check')}</button><output data-hint="${E(hint)}" hidden></output></form></details>`).join('')}
 ${practice}`
 if(tab===3){
  const days=Array.from({length:7},(_,i)=>Math.floor((Date.now()/1000+21600)/86400)-6+i)
  const activity=days.map(d=>[...items,...s.progress].filter(x=>Math.floor((x.created+21600)/86400)===d).length)
  const paths=[[L('পরিবেশ গবেষণা','Environmental research'),['cell','water','vector']],[L('ডেটা বিশ্লেষণ','Data analysis'),['loop','clinic','water']]]
  return top+`<article><h2>${L('গত ৭ দিনে জমা ও সফল অনুশীলন','Submissions & solved exercises · 7 days')}</h2><p>${L("আজ পর্যন্ত টানা সক্রিয় দিন","Active days in a row through today")} · ${N(streak)}</p><div class="week">${activity.map((v,i)=>`<div>${N(v)}<i style="height:${4+60*v/Math.max(1,...activity)}px"></i>${N(new Date(days[i]*86400000).getUTCDate())}</div>`).join('')}</div>
  <p>${lessons.filter(x=>done.has(x[0])).map(x=>'✓ '+x[1]).join(' · ')}</p><p>${L('পরবর্তী অনুশীলন','Next practice')} · ${next?next[1]:'✓'}</p>
 ${items.some(i=>i.feedback)?`<h3>${L('সাম্প্রতিক মতামত','Recent feedback')}</h3>${items.filter(i=>i.feedback).slice(0,3).map(i=>`<p>${E(i.topic)} · ${E(i.feedback)}</p>`).join('')}`:''}
 ${btn('report',L('অভিভাবকের জন্য প্রিন্ট','Print family summary'))}</article>
  <details class="fold" id="familyLink"><summary>${L('অভিভাবকের রিপোর্ট','Family report')}</summary>
  <p>${L('৭ দিন ধরে এই চাবি দিয়ে তোমার ডাকনাম, গত ৭ দিনের জমা, মূল্যায়নের সংখ্যা ও সফল অনুশীলনের বিষয় দেখা যাবে। উত্তর ও বার্তা গোপন থাকবে।','This key gives 7 days of access to your alias, weekly counts and solved topics. Answers and messages stay private.')}</p>
  ${s.family?`<small>${L('মেয়াদ শেষ','Expires')} · ${date(s.family)}</small><br>${btn('familyStop',L('দেখা বন্ধ করো','Revoke access'))}`:''}
  ${btn('familyCreate',s.family?L('নতুন চাবি','Replace key'):L('চাবি তৈরি করো','Create key'))}<output aria-live="polite"></output></details>
  <details class="fold"><summary>${L('ক্যারিয়ার অন্বেষণ','Explore careers')}</summary><p>${L('এই অনুশীলনগুলো করে দেখতে পারো। এগুলো চাকরির মূল্যায়ন নয়।','Explore these exercises. They do not measure job readiness.')}</p>${paths.map(([title,ids])=>`<h3>${title}</h3>${ids.map(id=>(done.has(id)?'✓ ':'○ ')+lessons.find(x=>x[0]===id)[1]).join(' → ')}`).join('')}</details>
  <h2>${L('স্কিল পাসপোর্ট','Skill passport')}</h2>${passed.length?'':L('শিক্ষক কাজ গ্রহণ করলে এখানে দেখাবে।','Accepted work appears here.')}
  ${passed.map(i=>`<article><small>✓ ${L('শিক্ষক যাচাই করেছেন','Teacher verified')}</small><h3>${E(i.topic)}</h3>${E(user.name)} · ${L('জমা','Submitted')} ${date(i.created)}<p><code>${i.id}</code></p>${btn('credential',L('QR ও প্রিন্ট','QR & print'),i.id)}</article>`).join('')}
  <details class="fold"><summary>${L('শিক্ষাধারা ও তথ্য','Stream and data')}</summary><form data-act="stream"><label>${L('নিয়োগকর্তাকে দেখাবে','Visible to employers')}<select name="stream"><option value="">${L('গোপন রাখো','Hide')}</option>${options(stream,s.stream)}</select></label><button>${L('সংরক্ষণ','Save')}</button></form>${btn('export',L('আমার তথ্য ডাউনলোড','Export my data'))}</details>`
 }
 return top+`<div class="deskgrid"><div><h2>${L('আমার কাজ','My work')}</h2>
 ${s.drills.map(d=>`<article><small>${L('নতুন অনুশীলন','New drill')}</small><h3>${E(d.title)}</h3>${btn('open',L('শুরু করো','Start'),d.code)}</article>`).join('')}
 ${join()}
 ${items.length?'':`<p>${L('কোড নেই? পাঠ ও অনুশীলন থেকে শুরু করো।','No code? Start with Practice.')}</p>`}
 ${items.map(i=>`<article><small>${i.passed?L('✓ গৃহীত','✓ Accepted'):i.feedback?L('সংশোধন করো','Revise'):L('অপেক্ষায়','Pending')} · ${date(i.created)}</small><h3>${E(i.topic)}</h3><p>${E(i.feedback)}</p><details><summary>${L('আমার উত্তর','My answer')}</summary>${E(i.answer)}</details>${i.code&&!i.passed&&i.feedback?btn('open',L('আবার লিখি','Try again'),i.code):''}</article>`).join('')}</div>
 <aside><article><h3>${L('পরের ধাপ','Next step')}</h3><p>${next?next[1]:L('সব অনুশীলন শেষ','All exercises complete')}</p><button class="primary" data-tab="1">${L('পাঠ ও অনুশীলন','Practice')} →</button></article>
 ${requests.length?`<h2>${L('যোগাযোগ','Contact')} · ${N(pending)}</h2>`:''}
 ${requests.map((x,n)=>`<article><b>${E(x.name)}</b><p>${E(x.topic)} · ${status[x.state]}</p>${x.state==='pending'?L('ডাকনাম ও এই উত্তর দেখার এবং বার্তা পাঠানোর অনুমতি দেবে?','Allow access to your alias, this answer and chat?')+btn('allow',L('অনুমতি দিই','Allow'),n):''}
 ${x.state==='no'?'':btn('deny',x.state==='yes'?L('অনুমতি ফিরিয়ে নিই','Withdraw'):L('না','Decline'),n)}
 ${x.state==='yes'?thread(x.wid,x.employer):''}</article>`).join('')}</aside></div>`
}
