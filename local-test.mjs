import {DatabaseSync} from 'node:sqlite'
import {readFileSync,globSync} from 'node:fs'
import {createServer} from 'node:http'
import worker from './dist/_worker.js'
const db=new DatabaseSync(globSync('.wrangler/state/v3/d1/*/*.sqlite').find(x=>!x.includes('metadata')))
const DB={prepare(q){let a=[];return {bind(...v){a=v;return this},first(){return db.prepare(q).get(...a)},all(){return {results:db.prepare(q).all(...a)}},run(){return {meta:db.prepare(q).run(...a)}}}},batch(stmts){db.exec('BEGIN');try{const result=stmts.map(x=>x.run());db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');console.error(e);throw e}}}
createServer(async(req,res)=>{
try{
const url=new URL(req.url,'http://localhost:8788')
if(url.pathname.startsWith('/api/')){
 const r=await worker.fetch(new Request(url,{method:req.method,headers:req.headers,body:req,duplex:'half'}),{DB})
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));return
}
const file=url.pathname==='/login/'?'/login/index.html':url.pathname==='/'?'/index.html':url.pathname==='/lessons'?'/lessons.html':url.pathname
if(file.includes('..'))throw Error()
const mime={js:'text/javascript',html:'text/html',css:'text/css',svg:'image/svg+xml',json:'application/json',woff2:'font/woff2'}
res.setHeader('content-type',(mime[file.split('.').pop()]||'application/octet-stream')+'; charset=utf-8')
res.end(readFileSync('dist'+file))
}catch(e){res.writeHead(404);res.end()}}).listen(8788,'127.0.0.1')
