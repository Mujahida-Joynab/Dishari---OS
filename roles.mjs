import {DatabaseSync} from 'node:sqlite'
import {globSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'
const paths=globSync(".wrangler/state/v3/d1/*/*.sqlite").filter(x=>!x.includes("metadata"));if(paths.length!==1)throw Error("Use a clean test directory with one local DB");const db=new DatabaseSync(paths[0])
const url='http://localhost:8788'
async function call(op,data={},cookie='',status=200){
 const r=await fetch(url+'/api/'+op,{method:'POST',headers:{origin:url,cookie,'content-type':'application/json'},body:JSON.stringify(data)})
 assert.equal(r.status,status,op+' returned '+r.status)
 return {...await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]}
}
const [s,t,e,a,other]=await Promise.all(['student','teacher','employer','student','student'].map(async role=>{
 const {cookie}=await call('register',{role,name:'Practice'})
 return {cookie,...(await call('me',{},cookie)).user}
}))
db.prepare("UPDATE users SET role='admin' WHERE id=?").run(a.id)
await call('review',{id:'x',feedback:'ok'},t.cookie,403)
for(const x of [t,e])await call('approve',{id:x.id},a.cookie)
await call('submit',{topic:'Wax',answer:'Solid, liquid, gas'},s.cookie)
const id=(await call('me',{},s.cookie)).items[0].id
await call('review',{id,feedback:'Good',pass:true},t.cookie)
const item=async()=>(await call('me',{},e.cookie)).items.find(i=>i.id===id)
assert.equal((await item()).answer,null)
await call('request',{id},e.cookie)
const d={id,employer:e.id,allow:true}
await call('consent',d,other.cookie,409)
await call('consent',d,s.cookie)
assert.equal((await item()).answer,'Solid, liquid, gas')
await call('consent',{...d,allow:false},s.cookie)
assert.equal((await item()).name,null)
assert.equal((await item()).answer,null)
console.log('PASS approval, review, access request, nonowner denial, consent and withdrawal')
await call('publish',{subject:'X',title:'X',prompt:'X'},s.cookie,403)
const {code}=await call('publish',{subject:'Science',title:'Matter',prompt:'Name three states.'},t.cookie)
await call('lookup',{code},s.cookie)
await call('turnin',{code,answer:'Gas'},s.cookie)
await call('turnin',{code,answer:'Gas'},s.cookie,409)
const task=(await call('me',{},s.cookie)).items.find(i=>i.code===code)
db.prepare("UPDATE users SET role='teacher' WHERE id=?").run(other.id)
assert.ok(!(await call('me',{},other.cookie)).items.some(i=>i.id===task.id))
await call('review',{id:task.id,feedback:'Wrong owner'},other.cookie,409)
await call('toggle',{code,open:false},other.cookie,403)
await call('review',{id:task.id,feedback:'Two more',pass:false},t.cookie)
await call('turnin',{code,answer:'Solid, liquid and gas'},s.cookie)
await call('toggle',{code,open:false},t.cookie)
await call('lookup',{code},s.cookie,404)
assert.ok((await call('desk',{view:'history'},t.cookie)).items.some(i=>i.id===task.id))
console.log('PASS private assignment, teacher isolation, duplicate guard, revision, closing, history')
await call('drill',{code,prompt:'no'},other.cookie,409)
assert.equal((await call('drill',{code,prompt:'Try once more'},t.cookie)).sent,1)
const drill=(await call('me',{},s.cookie)).drills[0]
await call('lookup',{code:drill.code},s.cookie)
const stranger=await call('register',{role:'student',name:'Stranger'})
await call('lookup',{code:drill.code},stranger.cookie,404)
await call('turnin',{code:drill.code,answer:'unauthorized'},stranger.cookie,409)
await call('turnin',{code:drill.code,answer:'answer'},s.cookie)
assert.equal((await call('me',{},s.cookie)).drills.length,0)
const drillId=(await call('me',{},s.cookie)).items.find(x=>x.code===drill.code).id
await call('review',{id:drillId,pass:false,feedback:'again',tag:'Units'},t.cookie)
const desk=await call('me',{},t.cookie)
assert.equal(desk.stats.learners,1)
assert.equal(desk.gaps[0].tag,'Units')
await call('message',{id,body:'No'},e.cookie,403)
await call('consent',d,s.cookie,409)
await call('submit',{topic:'Cells',answer:'new'},s.cookie)
const fresh=(await call('me',{},s.cookie)).items[0].id
await call('review',{id:fresh,feedback:'good',pass:true},t.cookie)
await call('request',{id:fresh},e.cookie)
d.id=fresh
await call('consent',d,s.cookie)
await call('message',{id:fresh,body:'Interview?'},e.cookie)
await call('message',{id:fresh,employer:e.id,body:'OK'},s.cookie)
assert.equal((await call('me',{},e.cookie)).messages.length,2)
await call('consent',{...d,allow:false},s.cookie)
await call('message',{id,body:'No'},e.cookie,403)
assert.equal((await call('me',{},e.cookie)).messages.length,0)
for(let i=0;i<2;i++)await call('quiz',{id:'loop',choice:'3'},s.cookie)
assert.equal((await call('me',{},s.cookie)).progress.length,1)
console.log('PASS private drills, review analytics, two-way chat, withdrawal, unique progress')
