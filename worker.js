import {onRequest} from './backend/api.js'
import schema from './schema.sql'
const statements=schema.split(';').map(x=>x.trim()).filter(Boolean)
let ready
async function setup(db){
 try{await db.prepare('SELECT version FROM release8 LIMIT 1').first()}
 catch(e){
  if(!String(e).includes('no such table'))throw e
  await db.batch(statements.map(s=>db.prepare(s)))
 }
}
export default {
 async fetch(request,env){
  if(!new URL(request.url).pathname.startsWith('/api/'))return env.ASSETS.fetch(request)
  try{await (ready??=setup(env.DB))}catch{
   ready=undefined
   return Response.json({error:'Check D1 binding DB and quota'},{status:503})
  }
  return onRequest({request,env})
 }
}
