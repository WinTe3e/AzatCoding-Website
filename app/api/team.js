import {initPush,notify,subscribe} from './push.js'
import {env,waitUntil} from 'cloudflare:workers'
import {createHash,randomBytes,timingSafeEqual} from 'node:crypto'
import {passwordHash} from './password.js'
import {authenticate,updatePassword,resetPassword} from './firebase.js'
import migration from '../../drizzle/0003.sql?raw'
import schema from '../../drizzle/0002.sql?raw'

const hash=value=>createHash('sha256').update(value).digest('hex')
const token=()=>randomBytes(32).toString('hex')
const equal=(a,b)=>timingSafeEqual(Buffer.from(hash(a)),Buffer.from(hash(b)))
const ownerEmail=()=>env.ADMIN_EMAIL?.trim().toLowerCase()
const ownerId='owner'
const hour=3600000
const sessionDuration=56*hour
const reply=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store',...headers}})
const error=status=>reply({},status)
const cookie=(req,value)=>({'Set-Cookie':`azat_session=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${value?sessionDuration/1000:0}${new URL(req.url).protocol==='https:'?'; Secure':''}`})
function matches(row,password){
 if(row?.id===ownerId&&!row.password)return !!env.ADMIN_KEY&&equal(password,env.ADMIN_KEY)
 const candidate=passwordHash(password,row?.password?.split(':')[0])
 return !!row?.password&&equal(row.password,candidate)
}
let vapid,ready=false
async function database(){
 if(!ready){
  for(const sql of schema.split(';'))if(sql.trim())await env.DB.prepare(sql).run()
  if(env.FIREBASE_API_KEY&&!await env.DB.prepare("SELECT name FROM pragma_table_info('team') WHERE name='firebase_uid'").first()){
   await env.DB.prepare(migration).run()
  }
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS task_info (
   task TEXT PRIMARY KEY REFERENCES tasks(id) ON DELETE CASCADE,
   assignees TEXT NOT NULL, private INTEGER NOT NULL)`).run()
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS mentions (
   task TEXT REFERENCES tasks(id) ON DELETE CASCADE,
   recipient TEXT REFERENCES team(id) ON DELETE CASCADE,
   unread INTEGER DEFAULT 1, PRIMARY KEY(task,recipient))`).run()
  vapid=await initPush(env.DB)
  ready=true
 }
 return env.DB
}
function sessionHash(req){
 const value=req.headers.get('cookie')?.match(/(?:^|;\s*)azat_session=([a-f0-9]{64})(?:;|$)/)?.[1]
 return value?hash(value):null
}
async function current(req){
 const session=sessionHash(req)
 if(!session)return null
 const db=await database()
 const row=await db.prepare('SELECT id,name,email,admin FROM team WHERE session=? AND session_until>?').bind(session,Date.now()).first()
 if(!row)return null
 const owner=row.id===ownerId
 if(owner&&row.email!==ownerEmail())return null
 return {...row,owner,admin:owner||!!row.admin}
}
export async function authorized(req){
 const auth=req.headers.get('authorization')
 if(auth){
  if(env.FIREBASE_API_KEY||!env.ADMIN_KEY||!equal(auth,'Bearer '+env.ADMIN_KEY))return false
  const db=await database()
  return !await db.prepare('SELECT id FROM team WHERE id=? AND password IS NOT NULL').bind(ownerId).first()
 }
 if(req.method==='POST'&&!req.headers.has('X-Azat'))return false
 return !!(await current(req))?.admin
}
const credential=env.FIREBASE_API_KEY?'firebase_uid':'password'
const active="(id='owner' OR "+credential+" IS NOT NULL)"
const clean=value=>typeof value==='string'?value.trim():''
async function dashboard(req){
 const user=await current(req)
 if(!user)return reply(env.FIREBASE_API_KEY?{user:null,firebase:true}:{user:null})
 const db=env.DB
 const members=await db.prepare(`SELECT id,name,job,department,admin${user.admin?',email':''} FROM team WHERE ${active} ORDER BY department,name`).all()
 const tasks=await db.prepare(`SELECT t.*,i.assignees,COALESCE(i.private,0) AS private,m.unread
  FROM tasks t LEFT JOIN task_info i ON i.task=t.id
  LEFT JOIN mentions m ON m.task=t.id AND m.recipient=?
  WHERE ? OR COALESCE(i.private,0)=0 ORDER BY deadline,title`).bind(user.id,Number(user.admin)).all()
 for(const task of tasks.results)task.assignees=task.assignees?JSON.parse(task.assignees):[task.member]
 const pending=user.admin?await db.prepare(`SELECT id,name,email,created,invite_until FROM team WHERE NOT ${active} ORDER BY created DESC`).all():null
 return reply({user,pushKey:vapid.publicKey,members:members.results,tasks:tasks.results,pending:pending?.results})
}
async function manage(req,data,db){
 const user=await current(req)
 if(!user)return error(403)
 const {action,id,status,member,deadline}=data
 if(id!==undefined&&typeof id!=='string')return error(400)
 if(action==='subscribe')return await subscribe(db,user.id,data.subscription)?reply({}):error(400)
 if(action==='unsubscribe'||action==='device'){
  if(typeof data.endpoint!=='string')return error(400)
  const sql=action==='device'?'SELECT 1 FROM devices':'DELETE FROM devices'
  const result=await db.prepare(sql+' WHERE endpoint=? AND member=?').bind(data.endpoint,user.id).all()
  return reply({enabled:!!result.results.length})
 }
 if(action==='read'&&id){
  await db.prepare('UPDATE mentions SET unread=0 WHERE task=? AND recipient=?').bind(id,user.id).run()
  return reply({})
 }
 if(action==='status'){
  if(!id||!['open','doing','done'].includes(status))return error(400)
  const row=await db.prepare(`UPDATE tasks SET status=? WHERE id=? AND (
    (EXISTS (SELECT 1 FROM json_each(COALESCE((SELECT assignees FROM task_info WHERE task=tasks.id),json_array(member))) WHERE value=?)
     AND NOT EXISTS (SELECT 1 FROM task_info WHERE task=tasks.id AND private=1)) OR ?=1) RETURNING id`)
   .bind(status,id,user.id,Number(user.admin)).first()
  return row?reply({}):error(403)
 }
 if(!user.admin)return error(403)
 if(action==='task'){
  const title=clean(data.title),details=clean(data.details)
  const ids=data.assignees??[member],restricted=data.private===true
  if(!title||title.length>160||details.length>4000||!Array.isArray(ids)||!ids.length||ids.some(v=>typeof v!=='string')||
   (data.private!==undefined&&typeof data.private!=='boolean')||typeof deadline!=='string'||
   !/^\d{4}-\d\d-\d\d$/.test(deadline)||!Number.isFinite(Date.parse(deadline))||new Date(deadline).toISOString().slice(0,10)!==deadline)return error(400)
  const {results}=await db.prepare(`SELECT id,name FROM team WHERE ${active} AND (?=0 OR admin=1 OR id='owner')`).bind(Number(restricted)).all()
  if(results.filter(m=>ids.includes(m.id)).length!==ids.length)return error(400)
  const text=title+'\n'+details
  const recipients=results.filter(m=>{
   const name=m.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
   return new RegExp('(?<![\\p{L}\\p{N}_])@'+name+'(?![\\p{L}\\p{N}_])','iu').test(text)
  }).map(m=>m.id)
  const key=id||crypto.randomUUID()
  const previous=id?await db.prepare(`SELECT COALESCE(assignees,json_array(member)) AS assigned,
   (SELECT json_group_array(recipient) FROM mentions WHERE task=tasks.id) AS mentioned
   FROM tasks LEFT JOIN task_info ON task=id WHERE id=? AND COALESCE(private,0)=?`).bind(id,Number(restricted)).first():null
  if(id&&!previous)return error(409)
  const save=id?'UPDATE tasks SET title=?,details=?,deadline=?,member=? WHERE id=?'
   :'INSERT INTO tasks(title,details,deadline,member,id) VALUES(?,?,?,?,?)'
  await db.batch([
   db.prepare(save).bind(title,details,deadline,ids[0],key),
   db.prepare('INSERT OR REPLACE INTO task_info(task,assignees,private) VALUES(?,?,?)').bind(key,JSON.stringify(ids),Number(restricted)),
   db.prepare('DELETE FROM mentions WHERE task=? AND recipient NOT IN (SELECT value FROM json_each(?))').bind(key,JSON.stringify(recipients)),
   db.prepare('INSERT OR IGNORE INTO mentions(task,recipient) SELECT ?,value FROM json_each(?)').bind(key,JSON.stringify(recipients))
  ])
  const assigned=JSON.parse(previous?.assigned||'[]'),mentioned=JSON.parse(previous?.mentioned||'[]')
  waitUntil(notify(db,vapid,{id:key,title,private:restricted},ids.filter(v=>!assigned.includes(v)),recipients.filter(v=>!mentioned.includes(v))))
  return reply({})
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
  const row=await db.prepare(`UPDATE team SET name=?,job=?,department=?,admin=? WHERE id=? AND (? OR admin=0) AND ${active} RETURNING id`)
   .bind(name,job,department,Number(id===ownerId||data.admin===true),id,Number(user.owner)).first()
  return row?reply({}):error(409)
 }
 if(id===ownerId||id===user.id)return error(403)
 if(action==='remove'){
  const row=await db.prepare('DELETE FROM team WHERE id=? AND NOT EXISTS (SELECT 1 FROM tasks WHERE member=?) AND NOT EXISTS (SELECT 1 FROM task_info,json_each(assignees) WHERE value=?) RETURNING id').bind(id,id,id).first()
  return row?reply({}):error(409)
 }
 if(action==='approve'){
  const invitation=token()
  const row=await db.prepare(`UPDATE team SET invitation=?,invite_until=? WHERE id=? AND ${credential} IS NULL RETURNING id`)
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
  if(typeof data.endpoint==='string')await db.prepare('DELETE FROM devices WHERE endpoint=? AND member=(SELECT id FROM team WHERE session=?)').bind(data.endpoint,sessionHash(req)).run()
  await db.prepare('UPDATE team SET session=NULL,session_until=NULL WHERE session=?').bind(sessionHash(req)).run()
  return reply({},200,cookie(req,''))
 }
 if(!['request','login','activate','changePassword','reset'].includes(action))return manage(req,data,db)
 const ip=hash(req.headers.get('CF-Connecting-IP')||'local')
 await db.prepare('DELETE FROM team_limits WHERE expires<=?').bind(now).run()
 const limit=await db.prepare(`INSERT INTO team_limits VALUES(?,1,?) ON CONFLICT(ip)
  DO UPDATE SET attempts=attempts+1 RETURNING attempts`).bind(ip,now+60000).first()
 if(limit.attempts>15)return error(429)
 if(action==='changePassword'){
  const user=await current(req)
  if(!user)return error(403)
  const old=data.currentPassword
  if(typeof old!=='string'||!old||old.length>256||typeof password!=='string'||password.length<12||password.length>256||password===old)return error(400)
  const row=await db.prepare(`SELECT id,${credential} AS password FROM team WHERE id=? AND session=?`).bind(user.id,sessionHash(req)).first()
  if(!row||env.FIREBASE_API_KEY&&!row.password)return error(403)
  let next
  if(env.FIREBASE_API_KEY){
   const status=await updatePassword(user.email,row.password,old,password)
   if(status!==200)return error(status)
   next=row.password
  }else{
   if(!matches(row,old))return error(401)
   next=passwordHash(password)
  }
  const session=token()
  const updated=await db.prepare(`UPDATE team SET ${credential}=?,session=?,session_until=? WHERE id=? AND session=? AND ${credential} IS ? RETURNING id`)
   .bind(next,hash(session),now+sessionDuration,user.id,sessionHash(req),row.password).first()
  return updated?reply({},200,cookie(req,session)):error(409)
 }
 const email=typeof data.email==='string'?data.email.trim().toLowerCase():''
 if(action!=='activate'&&(email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))return error(400)
 if(action==='reset'){
  if(!env.FIREBASE_API_KEY)return error(400)
  const member=await db.prepare('SELECT id FROM team WHERE email=? AND (firebase_uid IS NOT NULL OR invite_until>?)').bind(email,now).first()
  if(member){
   const status=await resetPassword(email)
   if(status!==200)return error(status)
  }
  return reply({})
 }
 if(action==='request'){
  const name=typeof data.name==='string'?data.name.trim():''
  if(!name||name.length>100)return error(400)
  if(email!==ownerEmail())await db.prepare('INSERT INTO team(id,email,name) VALUES(?,?,?) ON CONFLICT(email) DO NOTHING')
   .bind(crypto.randomUUID(),email,name).run()
  return reply({})
 }
 if(typeof password!=='string'||!password||password.length>256)return error(400)
 const session=token()
 const args=[hash(session),now+sessionDuration]
 if(action==='activate'){
  if(password.length<12||typeof invite!=='string'||!/^[a-f0-9]{64}$/.test(invite))return error(400)
  const pending=await db.prepare(`SELECT email FROM team WHERE invitation=? AND invite_until>? AND email!=? AND ${credential} IS NULL`).bind(hash(invite),now,ownerEmail()||'').first()
  if(!pending)return error(410)
  const auth=env.FIREBASE_API_KEY?await authenticate(pending.email,password,true):null
  if(auth?.status)return error(auth.status)
  const row=await db.prepare(`UPDATE team SET session=?,session_until=?,${credential}=?,invitation=NULL,invite_until=NULL WHERE invitation=? AND invite_until>? AND email=? AND ${credential} IS NULL RETURNING id`)
   .bind(...args,auth?auth.localId:passwordHash(password),hash(invite),Date.now(),pending.email).first()
  if(!row)return error(410)
 }else if(env.FIREBASE_API_KEY){
  const auth=await authenticate(email,password)
  if(auth.status)return error(auth.status)
  const row=await db.prepare('UPDATE team SET session=?,session_until=? WHERE email=? AND firebase_uid=? AND (id!=? OR email=?) RETURNING id')
   .bind(...args,email,auth.localId,ownerId,ownerEmail()||'').first()
  if(!row)return error(401)
 }else{
  const owner=email===ownerEmail()
  const row=owner?await db.prepare('SELECT id,password FROM team WHERE id=?').bind(ownerId).first()
   :await db.prepare('SELECT id,password FROM team WHERE email=? AND id!=?').bind(email,ownerId).first()
  if(!matches(owner&&!row?{id:ownerId}:row,password))return error(401)
  if(owner&&!row){
   await db.prepare("INSERT INTO team(id,name,email,admin,session,session_until) VALUES('owner',?,?,1,?,?)")
    .bind(env.ADMIN_NAME||'Администратор',email,...args).run()
  }else{
   const updated=await db.prepare('UPDATE team SET email=?,session=?,session_until=? WHERE id=? AND password IS ? RETURNING id')
    .bind(email,...args,row.id,row.password).first()
   if(!updated)return error(401)
  }
 }
 return reply({},200,cookie(req,session))
}

export async function reminders(time){
 const db=await database()
 const tomorrow=new Date(time+29*3600000).toISOString().slice(0,10)
 const {results}=await db.prepare(`SELECT id,title,COALESCE(private,0) AS private,COALESCE(assignees,json_array(member)) AS ids
  FROM tasks LEFT JOIN task_info ON task=id WHERE deadline=? AND status!='done'`).bind(tomorrow).all()
 for(const task of results)await notify(db,vapid,{...task,reminder:true},JSON.parse(task.ids))
}
