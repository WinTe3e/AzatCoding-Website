import {env} from 'cloudflare:workers'
import {createHash,randomBytes,scryptSync,timingSafeEqual} from 'node:crypto'
import schema from '../../drizzle/0002.sql?raw'

const hash=value=>createHash('sha256').update(value).digest('hex')
const token=()=>randomBytes(32).toString('hex')
const equal=(a,b)=>timingSafeEqual(Buffer.from(hash(a)),Buffer.from(hash(b)))
const ownerEmail=()=>env.ADMIN_EMAIL?.trim().toLowerCase()
const ownerId='owner'
const hour=3600000
const reply=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store',...headers}})
const error=status=>reply({},status)
const cookie=(req,value)=>({'Set-Cookie':`azat_session=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${value?28800:0}${new URL(req.url).protocol==='https:'?'; Secure':''}`})
const passwordHash=(password,salt=token())=>salt+':'+scryptSync(password,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024}).toString('hex')
let ready=false
async function database(){
 if(!ready){
  for(const sql of schema.split(';'))if(sql.trim())await env.DB.prepare(sql).run()
  ready=true
 }
 return env.DB
}
async function current(req){
 const value=req.headers.get('cookie')?.match(/(?:^|;\s*)azat_session=([a-f0-9]{64})(?:;|$)/)?.[1]
 if(!value)return null
 const db=await database()
 const row=await db.prepare('SELECT id,name,email,admin FROM team WHERE session=? AND session_until>?').bind(hash(value),Date.now()).first()
 if(!row)return null
 const owner=row.id===ownerId
 if(owner&&(!env.ADMIN_KEY||row.email!==ownerEmail()))return null
 return {...row,owner,admin:owner||!!row.admin}
}
export async function authorized(req){
 const auth=req.headers.get('authorization')
 if(auth)return !!env.ADMIN_KEY&&equal(auth,'Bearer '+env.ADMIN_KEY)
 if(req.method==='POST'&&!req.headers.has('X-Azat'))return false
 return !!(await current(req))?.admin
}
const active="(id='owner' OR password IS NOT NULL)"
const clean=value=>typeof value==='string'?value.trim():''
async function dashboard(req){
 const user=await current(req)
 if(!user)return reply({user:null})
 const db=env.DB
 const members=await db.prepare(`SELECT id,name,job,department,admin${user.admin?',email':''} FROM team WHERE ${active} ORDER BY department,name`).all()
 const tasks=await db.prepare('SELECT * FROM tasks ORDER BY deadline,title').all()
 const pending=user.admin?await db.prepare(`SELECT id,name,email,created,invite_until FROM team WHERE NOT ${active} ORDER BY created DESC`).all():null
 return reply({user,members:members.results,tasks:tasks.results,pending:pending?.results})
}
async function manage(req,data,db){
 const user=await current(req)
 if(!user)return error(403)
 const {action,id,status,member,deadline}=data
 if(id!==undefined&&typeof id!=='string')return error(400)
 if(action==='status'){
  if(!id||!['open','doing','done'].includes(status))return error(400)
  const row=await db.prepare('UPDATE tasks SET status=? WHERE id=? AND (member=? OR ?=1) RETURNING id')
   .bind(status,id,user.id,Number(user.admin)).first()
  return row?reply({}):error(403)
 }
 if(!user.admin)return error(403)
 if(action==='task'){
  const title=clean(data.title),details=clean(data.details)
  if(!title||title.length>160||details.length>4000||typeof member!=='string'||typeof deadline!=='string'||
   !/^\d{4}-\d\d-\d\d$/.test(deadline)||!Number.isFinite(Date.parse(deadline))||new Date(deadline).toISOString().slice(0,10)!==deadline)return error(400)
  if(!await db.prepare(`SELECT id FROM team WHERE id=? AND ${active}`).bind(member).first())return error(400)
  const row=id?await db.prepare('UPDATE tasks SET title=?,details=?,deadline=?,member=? WHERE id=? RETURNING id').bind(title,details,deadline,member,id).first()
   :await db.prepare('INSERT INTO tasks(title,details,deadline,member,id) VALUES(?,?,?,?,?) RETURNING id').bind(title,details,deadline,member,crypto.randomUUID()).first()
  return row?reply({}):error(409)
 }
 if(!id)return error(400)
 if(action==='deleteTask'){
  await db.prepare('DELETE FROM tasks WHERE id=?').bind(id).run()
  return reply({})
 }
 if(!user.owner&&(id===ownerId||await db.prepare('SELECT id FROM team WHERE id=? AND admin=1').bind(id).first()))return error(403)
 if(action==='profile'){
  const name=clean(data.name),job=clean(data.job),department=clean(data.department)
  if(!name||name.length>100||job.length>80||department.length>80)return error(400)
  if(data.admin&&!user.owner)return error(403)
  const row=await db.prepare(`UPDATE team SET name=?,job=?,department=?,admin=? WHERE id=? AND ${active} RETURNING id`)
   .bind(name,job,department,Number(id===ownerId||data.admin===true),id).first()
  return row?reply({}):error(409)
 }
 if(id===ownerId||id===user.id)return error(403)
 if(action==='remove'){
  const row=await db.prepare('DELETE FROM team WHERE id=? AND NOT EXISTS (SELECT 1 FROM tasks WHERE member=?) RETURNING id').bind(id,id).first()
  return row?reply({}):error(409)
 }
 if(action==='approve'){
  const invitation=token()
  const row=await db.prepare('UPDATE team SET invitation=?,invite_until=? WHERE id=? AND password IS NULL RETURNING id')
   .bind(hash(invitation),Date.now()+24*hour,id).first()
  return row?reply({invitation}):error(409)
 }
 return error(400)
}
export async function team(req){
 if(req.method==='GET')return dashboard(req)
 if(!req.headers.has('X-Azat')||req.headers.get('content-type')!=='application/json')return error(403)
 const data=await req.json().catch(()=>null)
 if(!data)return error(400)
 const {action,password,invite}=data
 const db=await database()
 const now=Date.now()
 if(action==='logout'){
  const user=await current(req)
  if(user)await db.prepare('UPDATE team SET session=NULL WHERE id=?').bind(user.id).run()
  return reply({},200,cookie(req,''))
 }
 if(!['request','login','activate'].includes(action))return manage(req,data,db)
 const ip=hash(req.headers.get('CF-Connecting-IP')||'local')
 await db.prepare('DELETE FROM team_limits WHERE expires<=?').bind(now).run()
 const limit=await db.prepare(`INSERT INTO team_limits VALUES(?,1,?) ON CONFLICT(ip)
  DO UPDATE SET attempts=attempts+1 RETURNING attempts`).bind(ip,now+60000).first()
 if(limit.attempts>15)return error(429)
 const email=typeof data.email==='string'?data.email.trim().toLowerCase():''
 if(action!=='activate'&&(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))return error(400)
 if(action==='request'){
  const name=typeof data.name==='string'?data.name.trim():''
  if(!name||name.length>100)return error(400)
  if(email!==ownerEmail())await db.prepare('INSERT INTO team(id,email,name) VALUES(?,?,?) ON CONFLICT(email) DO NOTHING')
   .bind(crypto.randomUUID(),email,name).run()
  return reply({})
 }
 if(typeof password!=='string'||!password||password.length>256)return error(400)
 const session=token()
 const args=[hash(session),now+8*hour]
 if(action==='activate'){
  if(password.length<12||typeof invite!=='string'||!/^[a-f0-9]{64}$/.test(invite))return error(400)
  const row=await db.prepare('UPDATE team SET session=?, session_until=?, password=?, invitation=NULL, invite_until=NULL WHERE invitation=? AND invite_until>? AND email!=? RETURNING id')
   .bind(...args,passwordHash(password),hash(invite),now,ownerEmail()||'').first()
  if(!row)return error(410)
 }else if(email===ownerEmail()){
  if(!env.ADMIN_KEY||!equal(password,env.ADMIN_KEY))return error(401)
  await db.prepare(`INSERT INTO team(id,name,email,admin,session,session_until) VALUES('owner',?,?,1,?,?)
   ON CONFLICT(id) DO UPDATE SET email=excluded.email,session=excluded.session,session_until=excluded.session_until`).bind(env.ADMIN_NAME||'Администратор',email,...args).run()
 }else{
  const row=await db.prepare('SELECT id,password FROM team WHERE email=? AND password IS NOT NULL').bind(email).first()
  const candidate=passwordHash(password,row?.password.split(':')[0])
  if(!row||!equal(row.password,candidate))return error(401)
  await db.prepare('UPDATE team SET session=?,session_until=? WHERE id=?').bind(...args,row.id).run()
 }
 return reply({},200,cookie(req,session))
}
