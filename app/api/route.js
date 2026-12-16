import {env} from 'cloudflare:workers'
import schema from '../../drizzle/0001.sql?raw'
import {authorized,team} from './team.js'

let initialized=false
async function database(){
 if(!initialized){
  await env.DB.prepare(schema).run()
  initialized=true
 }
 return env.DB
}

const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
export async function GET(req){
 const q=new URL(req.url).searchParams
 if(q.has('team'))return team(req)
 if(q.has('image')){
  const key=q.get('image')
  if(!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(key))return new Response(null,{status:404})
  const {value:file,metadata}=await env.IMAGES.getWithMetadata(key,'stream')
  if(!file)return new Response(null,{status:404})
  return new Response(file,{headers:{'Content-Type':metadata.contentType,'X-Content-Type-Options':'nosniff','Cache-Control':'private, max-age=86400, immutable'}})
 }
 const leads=q.has('leads')
 if(leads&&!await authorized(req))return reply({},403)
 const db=await database()
 if(!leads&&q.has('project')){
  const row=await db.prepare("SELECT * FROM entries WHERE kind='project' AND id=?").bind(q.get('project')).first()
  return reply(row?[{...JSON.parse(row.data),id:row.id,date:row.created}]:[])
 }
 if(!leads&&(q.has('featured')||q.has('cards'))){
  const rows=await db.prepare("SELECT id,data FROM entries WHERE kind='project' ORDER BY created DESC LIMIT ?").bind(q.has('featured')?2:-1).all()
  return reply(rows.results.map(row=>{
   const {name,category,brief,image,crop}=JSON.parse(row.data)
   return {id:row.id,name,category,brief,image,crop}
  }))
 }
 const rows=await db.prepare('SELECT * FROM entries WHERE kind=? ORDER BY created DESC').bind(leads?'lead':'project').all()
 return reply(rows.results.map(row=>({...JSON.parse(row.data),id:row.id,date:row.created})))
}
export async function POST(req){
 if(new URL(req.url).searchParams.has('team'))return team(req)
 const f=await req.formData()
 const kind=f.get('kind')
 if(kind!=='lead'&&!await authorized(req))return reply({},403)
 if(!['lead','project','photos','delete'].includes(kind))return reply({},400)
 const db=await database()
 if(kind==='delete'){
  const row=await db.prepare('DELETE FROM entries WHERE id=? AND kind=? RETURNING data').bind(f.get('id'),'project').first()
  if(row){
   const {image,fullImage}=JSON.parse(row.data)
   await Promise.all([image,fullImage].filter(Boolean).map(key=>env.IMAGES.delete(key)))
  }
  return reply({})
 }
 const editing=kind==='photos'
 const id=editing?f.get('id'):crypto.randomUUID()
 if(typeof id!=='string')return reply({},400)
 const row=editing?await db.prepare("SELECT data FROM entries WHERE id=? AND kind='project'").bind(id).first():null
 if(editing&&!row)return reply({},404)
 const data=row?JSON.parse(row.data):{}
 const fields=kind==='lead'?['name','contact','category','brief']:['name','category','brief','solution','result']
 for(const name of editing?[]:fields){
  const value=f.get(name)
  if(typeof value!=='string'||!value.trim()||value.length>4000)return reply({},400)
  data[name]=value.trim()
 }
 const uploads=[],removed=[]
 if(kind!=='lead'){
  data.crop=f.get('crop')??'center'
  if(!['center','top','bottom','left','right','contain'].includes(data.crop))return reply({},400)
  for(const field of ['image','fullImage']){
   const file=f.get(field)
   if(file===null||file instanceof File&&!file.size&&!file.name)continue
   if(!(file instanceof File)||!file.size||file.size>8388608||!['image/jpeg','image/png','image/webp'].includes(file.type))return reply({},400)
   if(data[field])removed.push(data[field])
   data[field]=crypto.randomUUID()
   uploads.push([data[field],file])
  }
  if(!data.image)return reply({},400)
  if(f.has('useCover')&&data.fullImage){
   if(f.get('fullImage')?.size)return reply({},400)
   removed.push(data.fullImage)
   delete data.fullImage
  }
 }
 const saved=[]
 try{
  for(const [key,file] of uploads){
   await env.IMAGES.put(key,await file.arrayBuffer(),{metadata:{contentType:file.type}})
   saved.push(key)
  }
  if(editing){
   const updated=await db.prepare("UPDATE entries SET data=? WHERE id=? AND kind='project' AND data=? RETURNING id").bind(JSON.stringify(data),id,row.data).first()
   if(!updated)throw Error('Project changed during upload')
  }else await db.prepare('INSERT INTO entries(id,kind,data) VALUES(?,?,?)').bind(id,kind,JSON.stringify(data)).run()
 }catch(err){await Promise.all(saved.map(key=>env.IMAGES.delete(key)));throw err}
 await Promise.all(removed.map(key=>env.IMAGES.delete(key)))
 return reply({id})
}
