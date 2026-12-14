import assert from 'node:assert/strict'
const base=process.argv[2]||'http://localhost:8788'
async function call(op,data={},cookie='',status=200,origin=base){
 const r=await fetch(base+'/api/'+op,{method:'POST',headers:{origin,cookie,'content-type':'application/json'},body:JSON.stringify(data)})
 assert.equal(r.status,status,op+' returned '+r.status)
 return {...await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]}
}
assert.match(await (await fetch(base)).text(),/id="roles"/)
const role='student',name='Test-'+crypto.randomUUID().slice(0,6)
await call('register',{role:'admin',name},'',403)
await call('register',{role,name},'',403,'https://other.invalid')
const s=await call('register',{name,role})
assert.equal((await call('me',{},s.cookie)).user.name,name)
await call('approve',{id:'nobody'},s.cookie,403)
await call('submit',{topic:'Cells',answer:'A cell is a basic unit of life.'},s.cookie)
await call('logout',{},s.cookie)
await call('me',{},s.cookie,401)
await call('login',{role:'teacher',key:s.key},'',401)
const a=await call('login',{role,key:s.key})
assert.equal((await call('me',{},a.cookie)).items[0].topic,'Cells')
if(base.startsWith('http://localhost'))await call('ai',{question:'test'},a.cookie,429)
else {
 const ai=await call('ai',{question:'What is a cell?',lang:'en'},a.cookie)
 assert.equal(ai.mode,'ai');assert.ok(ai.answer.length>5)
 console.log('Check AI output:',ai.answer)
}
await call('logout',{},a.cookie)
console.log('PASS home, registration, login, role guards, origin, D1 persistence, logout, AI route')
