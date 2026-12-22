import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {randomUUID} from 'node:crypto'
import {parseEnv} from 'node:util'
import {code,validate} from './model.js'
const db=new DatabaseSync(process.env.FLIGHT_DB||new URL('../reservations.sqlite',import.meta.url))
db.exec('CREATE TABLE IF NOT EXISTS trips (id TEXT PRIMARY KEY,owner TEXT, flight TEXT, data TEXT, request TEXT, UNIQUE(owner,request))')
const active=k=>db.prepare('SELECT data FROM trips WHERE flight=?').all(k).flatMap(r=>JSON.parse(r.data).ids)
// Keep business contact settings outside the bundle and repository.
let phone=process.env.FLIGHT_WHATSAPP
if(!phone){
 try{phone=parseEnv(readFileSync(new URL('.env.whatsapp',import.meta.url),'utf8')).FLIGHT_WHATSAPP}
 catch(e){if(e.code!=='ENOENT')throw e}
}
const hasChat=/^[1-9][0-9]{7,14}$/.test(phone||'')
const port=Number(process.env.PORT||4186)
createServer(async(req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1')
 res.setHeader('Cache-Control','no-store')
 const send=(value,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(value))}
 if(u.pathname==='/hire'){
  if(!hasChat)return send({error:'Contact is not configured.'},404)
  const chat=new URL('https://wa.me/'+phone)
  chat.searchParams.set('text','Hi Adarsh, I saw your 3D flight booking reel and would like to discuss a development project.')
  res.writeHead(302,{'Location':chat.href,'Referrer-Policy':'no-referrer'});res.end();return
 }
 let owner=req.headers.cookie?.match(/(?:^|; )flight_id=([a-f0-9-]{36})(?:;|$)/)?.[1]
 if(!owner){owner=randomUUID();res.setHeader('Set-Cookie','flight_id='+owner+'; Max-Age=31536000; Path=/; HttpOnly; SameSite=Strict')}
 try{
  if(u.pathname==='/'){
   const page=readFileSync(new URL('../Exports/Flight.html',import.meta.url),'utf8')
   res.setHeader('Content-Type','text/html; charset=utf-8')
   res.end(hasChat?page.replace('<body>','<body data-whatsapp>'):page)
   return
  }
  if(u.pathname==='/history')return send(db.prepare('SELECT data FROM trips WHERE owner=? ORDER BY rowid DESC').all(owner).map(x=>JSON.parse(x.data)))
  if(u.pathname==='/busy')return send(active(u.searchParams.get('flight')))
  if(req.method!=='POST'||req.headers['content-type']!=='application/json'||req.headers['sec-fetch-site']==='cross-site')return send({},404)
  let raw='';for await(const part of req){raw+=part;if(raw.length>6000)return send({},413)}
  const s=JSON.parse(raw)
  if(u.pathname==='/cancel'){const r=db.prepare('DELETE FROM trips WHERE owner=? AND id=?').run(owner,s.id);return send({ok:r.changes===1})}
  if(u.pathname!=='/reserve'||typeof s.request!=='string'||s.request.length!==36)return send({},400)
  const old=db.prepare('SELECT data FROM trips WHERE owner=? AND request=?').get(owner,s.request)
  if(old)return send(JSON.parse(old.data))
  const t=validate(s),key=code(t)
  db.exec('BEGIN IMMEDIATE')
  try{
   if(active(key).some(x=>t.ids.includes(x))){db.exec('ROLLBACK');return send({error:'A seat was just taken. Choose another seat.'},409)}
   t.id=randomUUID()
   db.prepare('INSERT INTO trips VALUES(?,?,?,?,?)').run(t.id,owner,key,JSON.stringify(t),s.request)
   db.exec('COMMIT')
   send(t,201)
  }catch(e){db.exec('ROLLBACK');throw e}
 }catch(e){send({error:e.message},400)}
}).listen(port,'127.0.0.1',()=>console.log('Flight booking on http://127.0.0.1:'+port+'/'))
