import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import worker from './dist/_worker.js'
const db=new DatabaseSync(':memory:')
let calls=0
const env={DB:{prepare(q){
 const s=()=>db.prepare(q)
 let params=[]
 return {bind(...a){params=a;return this},first(){return s().get(...params)},run(){return s().run(...params)}}
},batch(a){return a.map(i=>i.run())}},AI:{run:async()=>{calls++;return {choices:[{message:{content:'mock'}}]}}}}
const origin='https://example.invalid'
let cookie=''
function post(method,d){
 return worker.fetch(new Request(origin+'/api/'+method,{method:'POST',headers:{origin,'content-type':'application/json',cookie},body:JSON.stringify(d)}),env)
}
const r=await post('register',{name:'Mock',role:'student'})
if(r.status!==200)console.log(await r.text());assert.equal(r.status,200)
cookie=r.headers.get('set-cookie').split(';')[0]
for(let i=0;i<11;i++)assert.equal((await post('ai',{question:'Test'})).status,i<10?200:429)
db.exec("UPDATE limits SET n=100 WHERE bucket LIKE 'all:%';DELETE FROM limits WHERE bucket LIKE 'person:%'")
assert.equal((await post('ai',{question:'Test'})).status,429)
assert.equal(calls,10)
console.log('PASS fresh database setup, mock AI and both limits')
db.exec("DELETE FROM limits")
env.AI.run=async()=>{throw Error('quota')}
const saved=await (await post('ai',{question:'জীবকোষ কী?'})).json()
assert.equal(saved.mode,'lesson')
assert.equal(saved.code,'AI_QUOTA')
assert.ok(saved.answer.includes('মৌলিক'))
env.AI.run=async()=>({response:'<think>private</think>Answer'})
assert.equal((await (await post('ai',{question:'test'})).json()).answer,'Answer')
env.AI.run=async()=>({choices:[{message:{content:''},finish_reason:'length'}]})
assert.equal((await (await post('ai',{question:'cell'})).json()).code,'AI_LENGTH')
console.log('PASS fallback, output filtering and truncated responses')
const models=[]
env.AI.run=async(model,input)=>{
 models.push(model)
 assert.equal(input.messages.at(-1).content,'What is torque')
 if(models.length===1)throw Error('5028: model deprecated')
 return {response:'Mock answer'}
}
assert.equal((await (await post('ai',{question:'What is torque'})).json()).answer,'Mock answer')
assert.deepEqual(models,['@cf/mistralai/mistral-small-3.1-24b-instruct','@cf/ibm-granite/granite-4.0-h-micro'])
let tries=0
env.AI.run=async()=>{tries++;throw Error('quota exceeded')}
const offline=await (await post('ai',{question:'What is torque'})).json()
assert.equal(tries,1)
assert.equal(offline.mode,'lesson')
assert.match(offline.answer,/টর্ক/)
console.log('PASS simulated 5028 failover, no retry on quota, labelled torque note')
const before=db.prepare('SELECT sum(n) as n FROM limits').get().n
assert.equal((await (await post('ai',{question:'jhj'})).json()).mode,'clarify')
assert.equal(db.prepare('SELECT sum(n) as n FROM limits').get().n,before)
let prompt=''
env.AI.run=async(model,{messages})=>{prompt=messages[0].content;return {response:'Sample'}}
assert.equal((await (await post('ai',{question:'What is torque?'})).json()).mode,'ai')
assert.ok(prompt && !/wax|cell|মোম|কোষ/.test(prompt))
console.log('PASS jhj clarification, no AI quota use, no irrelevant starter notes')
