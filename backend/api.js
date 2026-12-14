import lessons from '../site/lessons.json'
const random=()=>crypto.randomUUID().replaceAll('-','')
async function digest(value){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))
 return btoa(String.fromCharCode(...new Uint8Array(bytes)))
}
const reply=(body,status=200,headers={})=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store',...headers}})
const fail=(error,status=400)=>reply({error},status)
const deny=()=>fail('Access denied',403)
export async function onRequest({request,env}){
 try{return await handle(request,env)}catch{return fail('Database unavailable or daily limit reached',503)}
}
async function handle(r,env){
 const url=new URL(r.url), op=url.pathname.slice(5)
 if(r.method!=='POST'||r.headers.get('origin')!==url.origin||r.headers.get('content-type')!=='application/json')return deny()
 if(Number(r.headers.get('content-length'))>10000)return fail('Invalid size',413)
 if(!r.body)return fail('Missing input')
 const reader=r.body.getReader(), input=new Uint8Array(10000)
 let length=0
 for(;;){
  const {done,value}=await reader.read()
  if(done)break
  if(length+value.length>input.length){await reader.cancel();return fail('Invalid size',413)}
  input.set(value,length);length+=value.length
 }
 const payload=new TextDecoder().decode(input.subarray(0,length))
 let b;try{b=JSON.parse(payload)}catch{return fail('Invalid input')}
 if(!b||typeof b!=='object')return fail('Invalid input')
 const now=Math.floor(Date.now()/1000),day=Math.floor(now/86400)
 const sql=(q,...v)=>env.DB.prepare(q).bind(...v)
 const rows=async(...args)=>(await sql(...args).all()).results
 const quota=async(key,max)=>!!await sql('INSERT INTO limits VALUES (?,1) ON CONFLICT(bucket) DO UPDATE SET n=n+1 WHERE n<? RETURNING n',key,max).first()
 const text=(key,max)=>typeof b[key]==='string'&&b[key].length<=max?b[key].trim():''
 const role=text('role',12),name=text('name',40),id=text('id',40)
 const token=await digest(r.headers.get('cookie')?.match(/(?:^|; *)dishari=([a-f0-9]{32})(?:;|$)/)?.[1]||'')
 const cookie=(v,age)=>({'Set-Cookie':'dishari='+v+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+age})
 if(op==='logout'){
  await env.DB.batch([sql('DELETE FROM sessions WHERE token=?',token),sql('DELETE FROM family_sessions WHERE token=?',token)])
  return reply({},200,cookie('',0))
 }
 if(op==='register'||op==='login'){
  const bucket=await digest((r.headers.get('cf-connecting-ip')||'local')+':'+Math.floor(now/900))
  if(!await quota('auth:'+bucket,30))return fail('Try again later',429)
  if(op==='login'&&role==='parent'){
   const sid=random(),hash=await digest(text('key',32))
   const [result]=await env.DB.batch([
    sql(`INSERT INTO family_sessions(token,access_hash,expires)
     SELECT ?,hash,min(expires,?) FROM family_keys WHERE hash=? AND expires>?`,await digest(sid),now+28800,hash,now),
    sql('DELETE FROM family_sessions WHERE expires<=?',now)])
   if(!result.meta.changes)return fail('অভিভাবকের চাবি ভুল বা মেয়াদ শেষ। Invalid or expired family key.',401)
   await env.DB.batch([sql('DELETE FROM sessions WHERE token=?',token),sql('DELETE FROM family_sessions WHERE token=?',token)])
   return reply({},200,cookie(sid,28800))
  }
  let uid,key
  if(op==='register'){
   if(!['student','teacher','employer'].includes(role)||!name)return deny()
   uid=random();key=random()
   await sql('INSERT INTO users VALUES (?,?,?,?,?)',uid,role,name,await digest(key),+(role==='student')).run()
  }else{
   const u=await sql('SELECT id FROM users WHERE role=? AND auth=?',role,await digest(text('key',32))).first()
   if(!u)return fail('Invalid role or key',401)
   uid=u.id
  }
  const sid=random()
  await env.DB.batch([sql('DELETE FROM family_sessions WHERE token=?',token),sql('DELETE FROM sessions WHERE expires<=? OR token=?',now,token),sql('INSERT INTO sessions VALUES(?,?,?)',await digest(sid),uid,now+28800)])
  return reply({key},200,cookie(sid,28800))
 }
 const user=await sql('SELECT id,role,name,approved FROM users JOIN sessions ON uid=id WHERE token=? AND expires>?',token,now).first()
 if(!user&&op==='me'){
  const link=await sql(`SELECT f.uid,f.expires,u.name FROM family_sessions s
   JOIN family_keys f ON f.hash=s.access_hash JOIN users u ON u.id=f.uid
   WHERE s.token=? AND s.expires>? AND f.expires>? AND u.approved=1 AND u.role='student'`,token,now,now).first()
  if(link){
   const since=now-604800
   const summary=await sql(`SELECT count(*) submitted,coalesce(sum(passed),0) passed,
    count(reviewer)-coalesce(sum(passed),0) revise,
    (SELECT count(*) FROM progress WHERE uid=? AND created>=?) solved
    FROM work WHERE uid=? AND created>=?`,link.uid,since,link.uid,since).first()
   const lessons=await rows('SELECT lesson FROM progress WHERE uid=? AND created>=? ORDER BY created DESC',link.uid,since)
   return reply({user:{role:'parent',approved:1,name:link.name},summary,lessons,expires:link.expires})
  }
 }
 if(!user)return fail('Sign in',401)
 const u=user.id,as=role=>user.role===role&&user.approved
 const code=text('code',24).replace(/[ -]/g,'').toLowerCase()
 if(op==='familyCreate'&&as('student')){
  const key=random(),expires=now+604800
  await env.DB.batch([sql('DELETE FROM family_keys WHERE uid=?',u),sql('INSERT INTO family_keys VALUES(?,?,?)',u,await digest(key),expires)])
  return reply({key,expires})
 }
 if(op==='familyStop'&&as('student')){
  await sql('DELETE FROM family_keys WHERE uid=?',u).run()
  return reply({ok:true})
 }
 if(op==='drill'&&as('teacher')){
  const prompt=text('prompt',900),share=random().slice(0,12)
  if(!prompt)return fail('Write a practice question')
  const [,sent]=await env.DB.batch([
   sql(`INSERT INTO assignments(code,owner,subject,title,prompt)
   SELECT ?,owner,subject,'↻ '||substr(title,1,75),? FROM assignments
   WHERE owner=? AND code=? AND EXISTS(SELECT 1 FROM assigned_work WHERE code=?)`,share,prompt,u,code,code),
   sql(`INSERT INTO drills SELECT DISTINCT ?,w.uid FROM assigned_work m JOIN work w ON w.id=m.wid
    WHERE m.code=? AND EXISTS(SELECT 1 FROM assignments WHERE code=? AND owner=?)`,share,code,share,u)])
  return sent.meta.changes?reply({sent:sent.meta.changes}):fail('No submissions for this assignment',409)
 }
 if(op==='stream'&&as('student')&&['','HSC','Diploma','Alim'].includes(b.stream)){
  await sql('INSERT OR REPLACE INTO streams VALUES(?,?)',u,b.stream).run()
  return reply({ok:true})
 }
 if(op==='quiz'&&as('student')){
  const correct=new Map([['cell','2'],['wax','1'],['loop','3'],['water','2'],['clinic','1'],['vector','3']])
  if(!correct.has(id))return deny()
  if(correct.get(id)!==b.choice)return reply({correct:false})
  await sql('INSERT OR IGNORE INTO progress(uid,lesson) VALUES(?,?)',u,id).run()
  return reply({correct:true})
 }
 if(op==='message'&&(as('student')||as('employer'))){
  const body=text('body',400),company=as('employer')?u:text('employer',40)
  if(!body)return fail('Empty message')
  const sent=await sql(`INSERT INTO messages(wid,employer,sender,body)
  SELECT wid,employer,?,? FROM consent c JOIN work w ON w.id=c.wid JOIN users e ON e.id=c.employer
  WHERE wid=? AND employer=? AND state='yes' AND e.approved=1 AND (w.uid=? OR employer=?)`,u,body,id,company,u,u).run()
  return sent.meta.changes?reply({ok:true}):deny()
 }
 if(op==='publish'&&as('teacher')){
  const subject=text('subject',48),title=text('title',80),prompt=text('prompt',900)
  if(!subject||!title||!prompt)return fail('Complete all fields')
  const share=random().slice(0,12)
  await sql('INSERT INTO assignments(code,owner,subject,title,prompt) VALUES(?,?,?,?,?)',share,u,subject,title,prompt).run()
  return reply({code:share})
 }
 if(op==='toggle'&&as('teacher')){
  const updated=await sql('UPDATE assignments SET open=? WHERE owner=? AND code=?',+(b.open===true),u,code).run()
  return updated.meta.changes?reply({ok:true}):deny()
 }
 if(op==='lookup'&&as('student')){
  const task=await sql('SELECT code,subject,title,prompt,name FROM assignments JOIN users ON owner=id WHERE code=? AND open=1 AND approved=1 AND (NOT EXISTS(SELECT 1 FROM drills d WHERE d.code=assignments.code) OR EXISTS(SELECT 1 FROM drills d WHERE d.code=assignments.code AND d.uid=?))',code,u).first()
  return task?reply(task):fail('কোডটি ভুল অথবা কাজটি বন্ধ। Invalid or closed assignment.',404)
 }
 if(op==='turnin'&&as('student')){
  const answer=text('answer',1200),wid=random()
  if(!answer)return fail('Write your answer')
  const [added]=await env.DB.batch([
   sql(`INSERT INTO work(id,uid,topic,answer)
   SELECT ?,?,a.subject || ' · ' || a.title,? FROM assignments a JOIN users t ON a.owner=t.id
   WHERE a.code=? AND a.open=1 AND t.approved=1 AND (NOT EXISTS(SELECT 1 FROM drills d WHERE d.code=a.code) OR EXISTS(SELECT 1 FROM drills d WHERE d.code=a.code AND d.uid=?)) AND NOT EXISTS
   (SELECT 1 FROM assigned_work m JOIN work w ON m.wid=w.id WHERE m.code=a.code AND w.uid=? AND (w.reviewer IS NULL OR w.passed=1))`,wid,u,answer,code,u,u),
   sql('INSERT INTO assigned_work(wid,code) SELECT id,? FROM work WHERE id=?',code,wid)
  ])
  return added.meta.changes?reply({ok:true}):fail('কাজটি বন্ধ অথবা ইতিমধ্যে জমা হয়েছে। Closed or already submitted.',409)
 }
 if((op==='me'||op==='desk')&&as('teacher')){
  const view=b.view==='history'?'history':b.view==='tasks'?'tasks':'inbox'
  const page=Number.isSafeInteger(b.page)&&b.page>0?Math.min(10000,b.page):0
  const visible=' FROM work w LEFT JOIN assigned_work m ON m.wid=w.id LEFT JOIN assignments a ON a.code=m.code '
  const pending='w.reviewer IS NULL AND (m.wid IS NULL OR a.owner=?)'
  const counts=await sql(`SELECT (SELECT count(*) ${visible} WHERE ${pending}) pending,
   (SELECT count(*) FROM work WHERE reviewer=?) reviewed,
   (SELECT count(*) FROM assignments WHERE owner=? AND open=1) active`,u,u,u).first()
  const items=view==='tasks'?await rows(`SELECT a.*,(SELECT count(*) FROM assigned_work m WHERE m.code=a.code) total FROM assignments a WHERE owner=? ORDER BY created DESC,rowid DESC LIMIT 11 OFFSET ?`,u,page*10):
   await rows(`SELECT w.id,w.topic,w.answer,w.feedback,w.passed,w.created,a.title,a.subject,a.prompt,substr(w.uid,1,6) learner ${visible}
    WHERE ${view==='history'?'w.reviewer=?':pending} ORDER BY w.created ${view==='history'?'DESC':'ASC'},w.id LIMIT 11 OFFSET ?`,u,page*10)
  const stats=await sql(`SELECT COUNT(DISTINCT uid) learners,count(*) attempts,count(reviewer) marked,coalesce(sum(passed),0) passed
   FROM assignments a JOIN assigned_work m USING(code) JOIN work w ON w.id=m.wid WHERE a.owner=?`,u).first()
  const gaps=await rows(`SELECT tag,count(*) total FROM mistakes g JOIN work w ON w.id=g.wid WHERE w.reviewer=? GROUP BY tag ORDER BY total DESC LIMIT 5`,u)
  return reply({stats,gaps,user,items:items.slice(0,10),more:items.length>10,counts,view,page,requests:[]})
 }
 if(op==='me'){
  let items=[],requests=[],extra={}
  if(as('student')){
   extra.family=(await sql('SELECT expires FROM family_keys WHERE uid=? AND expires>?',u,now).first())?.expires||0
   extra.drills=await rows(`SELECT a.code,a.title,a.subject FROM drills d JOIN assignments a USING(code)
    WHERE d.uid=? AND a.open=1 AND NOT EXISTS(SELECT 1 FROM assigned_work m JOIN work w ON m.wid=w.id WHERE m.code=d.code AND w.uid=d.uid AND (w.reviewer IS NULL OR w.passed=1)) ORDER BY a.created DESC`,u)
   extra.progress=await rows('SELECT lesson,created FROM progress WHERE uid=? ORDER BY created DESC',u)
   extra.stream=(await sql('SELECT stream FROM streams WHERE uid=?',u).first())?.stream||''
   items=await rows('SELECT w.id,w.topic,w.answer,w.feedback,w.passed,w.created,m.code FROM work w LEFT JOIN assigned_work m ON w.id=m.wid WHERE w.uid=? ORDER BY w.created DESC,w.rowid DESC ',u)
   requests=await rows('SELECT wid,employer,name,state,topic FROM consent JOIN work ON wid=work.id JOIN users ON employer=users.id WHERE uid=?',u)
  }

  if(as('admin'))items=await rows('SELECT id,name,role FROM users WHERE approved=0 LIMIT 50')
  if(as('employer'))items=await rows("SELECT w.id,substr(w.uid,1,10) candidate,coalesce(s.stream,'') stream,topic,state,CASE WHEN state='yes' THEN name END AS name,CASE WHEN state='yes' THEN answer END AS answer FROM work w JOIN users ON w.uid=users.id LEFT JOIN streams s ON s.uid=w.uid LEFT JOIN consent ON wid=w.id AND employer=? WHERE passed=1 ORDER BY created DESC",u)
  if(as('student')||as('employer'))extra.messages=await rows(`SELECT m.wid,m.employer,m.body,m.sender=? mine,m.created FROM messages m JOIN consent c USING(wid,employer) JOIN work w ON w.id=c.wid WHERE state='yes' AND (w.uid=? OR c.employer=?) ORDER BY m.rowid`,u,u,u)
  return reply({user,items,requests,...extra})
 }
 if(op==='verify'&&as('employer'))return reply({verified:!!await sql('SELECT id FROM work WHERE passed=1 AND id=?',id).first()})
 if((op==='ai'&&as('student'))||(op==='draft'&&as('teacher'))){
  const question=text('question',900),lang=['en','hi','bn'].includes(b.lang)?b.lang:'bn'
  const unclear=!/[\p{L}\p{N}]/u.test(question)||/^(?:[jhk]{3,}|[xz]{4,}|asdf(?:gh)?|qwerty|([a-z])\1{4,})[!?.,]*$/.test(question.toLowerCase())
  if(unclear)return reply({mode:'clarify',answer:({bn:'প্রশ্নটা বুঝতে পারিনি। কোন বিষয় জানতে চাও? যেমন, “টর্ক কী?”',en:'Could you rephrase your question or name the topic?',hi:'कृपया अपना सवाल थोड़ा और स्पष्ट लिखें।'})[lang]})
  const notes=[...lessons[lang==='en'?'en':'bn'],{source:'Dishari · Physics',text:lang==='bn'?'টর্ক হলো কোনো অক্ষের সাপেক্ষে বলের ঘোরানোর প্রভাব। টর্কের মান = বল × অক্ষ থেকে বলের ক্রিয়ারেখার লম্ব দূরত্ব। দরজার কবজা থেকে ০.৫ মিটার দূরে লম্বভাবে ১০ নিউটন বল দিলে টর্ক হয় ৫ নিউটন-মিটার।':'Torque measures the turning effect of a force about an axis. Its magnitude equals force times perpendicular lever arm. A 10 N push perpendicular to a door 0.5 m from its hinge gives 5 N·m.'}]
  const fallback=(code,status=503)=>{
   const note=/\btorque\b|টর্ক|বলভ্রামক/i.test(question)?notes[2]:/জীবকোষ|কোষ|\bcells?\b/i.test(question)?notes[0]:/মোম|\bwax\b/i.test(question)?notes[1]:null
   const label=lang==='bn'?'AI উত্তর পাওয়া যায়নি।':'AI unavailable.'
   if(note&&op!=='draft')return reply({mode:'lesson',code,answer:label+' ['+code+']\n'+(lang==='bn'?'সংরক্ষিত পাঠ':'Saved lesson')+' · '+note.source+'\n'+note.text})
   return fail(label+' ['+code+'] '+(lang==='bn'?'অফলাইন পাঠ দেখতে পারো।':'Try the offline lessons.'),status)
  }
  if(!env.AI)return fallback('AI_BINDING',429)
  if(!await quota('person:'+day+':'+u,10))return fallback('STUDENT_LIMIT',429)
  if(!await quota('all:'+day,100))return fallback('SITE_LIMIT',429)
  try{
   const input={messages:[
    {role:'system',content:'You are a school tutor. Answer only the current question. If the input looks like random typing, lacks a clear topic, or needs missing context, ask one short clarification and stop. Do not guess a topic. Use '+({bn:'Bengali',hi:'Hindi',en:'English'})[lang]+' unless the learner explicitly requests another language. Give a concise direct answer and one useful example when appropriate. Plain text, no Markdown. Admit uncertainty and never invent citations.'},
    {role:'user',content:question}],max_tokens:650}
   if(op==='draft')input.messages[0].content='Write a short classroom assignment in '+({bn:'Bengali',hi:'Hindi',en:'English'})[lang]+'. Give only the student-facing question and success criteria. No answer key, personal data or markdown. Under 600 characters.'
   if(op==='draft'&&b.kind==='cq')input.messages[0].content+=' Generate a fresh Bangladesh NCTB-style creative question specific to this topic. A short scenario then four labelled questions: knowledge (1), understanding (2), application (3), higher order analysis (4). No fabricated textbook references.'
   if(op==='draft'&&b.kind==='plan')input.messages[0].content='In '+(lang==='bn'?'Bengali':'English')+' write a 45 minute lesson plan for the subject and topic with learning goal, opening 5 min, explanation 10 min, group practice 15 min, assessment 10 min and recap 5 min. Plain text, under 850 characters.'
   const modes=new Map([['ask','Use Socratic questioning. Ask a single guiding question.'],['ladder','Give three progressive tasks from recall to application to analysis.'],['explain','Assess the student explanation, point out gaps and ask for a simpler teach-back.'],['hint','Give two fading hints, no final solution.'],['check','Review transcription for errors. Identify lines, corrections and reasons. Give three practice questions. Flag ambiguous OCR.']])
   if(op==='ai'&&modes.has(b.mode))input.messages[0].content+=' Teaching method: '+modes.get(b.mode)
   let result
   try{
    result=await env.AI.run('@cf/mistralai/mistral-small-3.1-24b-instruct',input)
   }catch(err){
    if(Number(err?.code)!==5028&&!/\b5028\b/.test(String(err?.message)))throw err
    result=await env.AI.run('@cf/ibm-granite/granite-4.0-h-micro',input)
   }
   const raw=result?.choices?.[0]?.message?.content??result?.response??result?.result?.response
   if(typeof raw!=='string')return fallback('AI_FORMAT')
   const answer=raw.split('</think>').pop().split('<think>')[0].trim()
   if(!answer)return fallback(result?.choices?.[0]?.finish_reason==='length'?'AI_LENGTH':'AI_EMPTY')
   return reply({mode:'ai',answer})
  }catch(e){
   const msg=String(e?.message||'')
   const status=Number(e?.httpStatusCode||e?.status)
   if(status===429||/quota|rate limit|neurons/i.test(msg))return fallback('AI_QUOTA',429)
   if(status===403||/permission|unauthorized/i.test(msg))return fallback('AI_ACCESS')
   const code=msg.match(/^\d{3,5}\b/)?.[0]
   return fallback('AI_PROVIDER_'+(code||(Number.isInteger(status)?status:'ERROR')))
  }
 }
 let stmt
 if(op==='submit'&&as('student')&&['Cells','Wax'].includes(b.topic)&&text('answer',1200))
  stmt=sql('INSERT INTO work(id,uid,topic,answer) VALUES(?,?,?,?)',random(),u,b.topic,text('answer',1200))
 if(op==='approve'&&as('admin'))stmt=sql("UPDATE users SET approved=1 WHERE id=? AND role IN ('teacher','employer')",id)
 if(op==='review'&&as('teacher')&&text('feedback',500))
  stmt=sql('UPDATE work SET reviewer=?,feedback=?,passed=? WHERE id=? AND reviewer IS NULL AND NOT EXISTS (SELECT 1 FROM assigned_work m JOIN assignments a ON a.code=m.code WHERE m.wid=work.id AND a.owner<>?)',u,text('feedback',500),+(b.pass===true),id,u)
 if(op==='request'&&as('employer'))stmt=sql("INSERT OR IGNORE INTO consent SELECT id,?,'pending' FROM work WHERE id=? AND passed=1",u,id)
 if(op==='consent'&&as('student'))stmt=sql("UPDATE consent SET state=? WHERE employer=? AND wid=? AND state!='no' AND EXISTS(SELECT 1 FROM work WHERE id=wid AND uid=?)",b.allow===true?'yes':'no',text('employer',40),id,u)
 if(!stmt)return deny()
 const batch=[stmt]
 if(op==='review'&&text('tag',60)&&!b.pass)batch.push(sql('INSERT OR IGNORE INTO mistakes SELECT id,? FROM work WHERE id=? AND reviewer=? AND passed=0 AND changes()=1',text('tag',60),id,u))
 const [result]=await env.DB.batch(batch)
 return result.meta.changes?reply({ok:true}):fail('No matching record',409)
}
