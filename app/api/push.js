import {env} from 'cloudflare:workers'
import {buildPushPayload} from '@block65/webcrypto-web-push'

export async function initPush(db){
 await db.prepare('CREATE TABLE IF NOT EXISTS push_keys (id INTEGER PRIMARY KEY, publicKey TEXT, privateKey TEXT)').run()
 await db.prepare(`CREATE TABLE IF NOT EXISTS devices (endpoint TEXT PRIMARY KEY,
  member TEXT REFERENCES team(id) ON DELETE CASCADE, keys TEXT NOT NULL)`).run()
 let pair=await db.prepare('SELECT publicKey,privateKey FROM push_keys WHERE id=1').first()
 if(!pair){
  const keys=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify'])
  const pub=await crypto.subtle.exportKey('raw',keys.publicKey)
  const {d}=await crypto.subtle.exportKey('jwk',keys.privateKey)
  await db.prepare('INSERT OR IGNORE INTO push_keys VALUES(1,?,?)').bind(Buffer.from(pub).toString('base64url'),d).run()
  pair=await db.prepare('SELECT publicKey,privateKey FROM push_keys WHERE id=1').first()
 }
 return {...pair,subject:'mailto:'+env.ADMIN_EMAIL}
}

export async function subscribe(db,member,subscription){
 const {endpoint,keys}=subscription||{}
 if(typeof endpoint!=='string'||endpoint.length>2048||!URL.canParse(endpoint))return false
 const url=new URL(endpoint)
 if(url.protocol!=='https:'||url.port||url.username||url.password||url.hash||
  !/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*notify\.windows\.com)$/.test(url.hostname))return false
 if(typeof keys?.auth!=='string'||typeof keys.p256dh!=='string'||!/^[-_\w]{22}$/.test(keys.auth)||!/^[-_\w]{87}$/.test(keys.p256dh))return false
 try{
  await crypto.subtle.importKey('raw',Buffer.from(keys.p256dh,'base64url'),{name:'ECDH',namedCurve:'P-256'},false,[])
 }catch{return false}
 await db.prepare(`INSERT INTO devices VALUES(?,?,?) ON CONFLICT(endpoint)
  DO UPDATE SET member=excluded.member,keys=excluded.keys`).bind(endpoint,member,JSON.stringify({auth:keys.auth,p256dh:keys.p256dh})).run()
 return true
}

export async function notify(db,vapid,task,assigned,mentioned=[]){
 const ids=[...assigned,...mentioned]
 if(!ids.length)return
 const {results}=await db.prepare(`SELECT endpoint,keys,member FROM devices JOIN team ON team.id=devices.member
  WHERE member IN (SELECT value FROM json_each(?)) AND (?=0 OR team.admin=1 OR team.id='owner')`)
  .bind(JSON.stringify(ids),Number(task.private)).all()
 await Promise.all(results.map(async ({endpoint,keys,member})=>{
  try{
   const message=task.reminder?'Завтра дедлайн':mentioned.includes(member)?'Вас упомянули в задаче':'Вам назначили задачу'
   const data={id:task.id,private:!!task.private,body:task.private?message:message+' · '+task.title}
   const payload=await buildPushPayload({data,options:{ttl:43200}}, {endpoint,keys:JSON.parse(keys)},vapid)
   const response=await fetch(endpoint,{...payload,redirect:'manual',signal:AbortSignal.timeout(10000)})
   if([404,410].includes(response.status))await db.prepare('DELETE FROM devices WHERE endpoint=? AND member=?').bind(endpoint,member).run()
   else if(!response.ok)console.warn('Web Push',response.status)
  }catch(e){console.warn('Web Push delivery failed',e.name)}
 }))
}
