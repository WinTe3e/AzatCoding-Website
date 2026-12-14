import {env} from 'cloudflare:workers'
import schema from '../../drizzle/0001.sql?raw'

let initialized=false
async function database(){
 if(!initialized){
  await env.DB.prepare(schema).run()
  initialized=true
 }
 return env.DB
}

const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
function admin(req){
 return !!env.ADMIN_KEY && req.headers.get('authorization')==='Bearer '+env.ADMIN_KEY
}
export async function GET(req){
 const q=new URL(req.url).searchParams
 if(q.has('image')){
  const key=q.get('image')
  if(!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(key))return new Response(null,{status:404})
  const {value:file,metadata}=await env.IMAGES.getWithMetadata(key,'stream')
  if(!file)return new Response(null,{status:404})
  return new Response(file,{headers:{'Content-Type':metadata.contentType,'X-Content-Type-Options':'nosniff'}})
 }
 const leads=q.has('leads')
 if(leads&&!admin(req))return reply({},403)
 const db=await database()
 const rows=await db.prepare('SELECT * FROM entries WHERE kind=? ORDER BY created DESC').bind(leads?'lead':'project').all()
 return reply(rows.results.map(row=>({...JSON.parse(row.data),id:row.id,date:row.created})))
}
export async function POST(req){
 const f=await req.formData()
 const kind=f.get('kind')
 if(kind!=='lead'&&!admin(req))return reply({},403)
 if(!['lead','project','delete'].includes(kind))return reply({},400)
 const db=await database()
 if(kind==='delete'){
  const row=await db.prepare('DELETE FROM entries WHERE id=? AND kind=? RETURNING data').bind(f.get('id'),'project').first()
  if(row)await env.IMAGES.delete(JSON.parse(row.data).image)
  return reply({})
 }
 const data={}
 for(const name of kind==='lead'?['name','contact','category','brief']:['name','category','brief','solution','result']){
  const value=f.get(name)
  if(typeof value!=='string'||!value.trim()||value.length>4000)return reply({},400)
  data[name]=value.trim()
 }
 const id=crypto.randomUUID()
 if(kind==='project'){
  const image=f.get('image')
  if(!image?.size||image.size>8388608||!['image/jpeg','image/png','image/webp'].includes(image.type))return reply({},400)
  data.image=id
  await env.IMAGES.put(id,await image.arrayBuffer(),{metadata:{contentType:image.type}})
 }
 try{await db.prepare('INSERT INTO entries(id,kind,data) VALUES(?,?,?)').bind(id,kind,JSON.stringify(data)).run()}
 catch(err){if(data.image)await env.IMAGES.delete(id);throw err}
 return reply({id})
}