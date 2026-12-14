import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import worker from './dist/_worker.js'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('schema.sql','utf8').split('CREATE TABLE IF NOT EXISTS drills')[0])
db.exec("INSERT INTO users VALUES('legacy','student','old','placeholder',1);INSERT INTO work(id,uid,topic,answer) VALUES('old-work','legacy','Cells','kept')")
const DB={prepare(q){let args=[];return {bind(...a){args=a;return this},first(){return db.prepare(q).get(...args)},run(){return db.prepare(q).run(...args)}}},batch(a){return a.map(i=>i.run())}}
let prompt
const AI={async run(model,input){prompt=input.messages[0].content;return {response:'Draft'}}}
let cookie=''
async function call(op,data){
const r=await worker.fetch(new Request('https://example.org/api/'+op,{method:'POST',headers:{'content-type':'application/json',origin:'https://example.org',cookie},body:JSON.stringify(data)}),{DB,AI})
assert.equal(r.status,200)
cookie=r.headers.get('set-cookie')?.split(';')[0]||cookie
return r.json()
}
await call('register',{name:'Teacher',role:'teacher'})
db.exec("UPDATE users SET approved=1 WHERE role='teacher'")
assert.equal(db.prepare("SELECT answer FROM work WHERE id='old-work'").get().answer,'kept')
for(const [kind,pattern] of [['cq',/higher order/],['plan',/45 minute/]]){
 await call('draft',{question:'Science',kind})
 assert.match(prompt,pattern)
}
await call('register',{name:'Student',role:'student'})
for(const [mode,re] of [['ask',/Socratic/],['ladder',/progressive/],['explain',/teach-back/],['hint',/fading/],['check',/transcription/]]){
 await call('ai',{question:'Explain cells',mode})
 assert.match(prompt,re)
}
console.log('PASS v6 schema upgrade preserving sample work, mock CQ, lesson plan and tutor instructions')
