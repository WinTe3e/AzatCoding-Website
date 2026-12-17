import assert from 'node:assert/strict'
import {globSync,readFileSync} from 'node:fs'
import {test} from 'node:test'
import {Miniflare} from 'miniflare'

function setup(t,options={}){
 const root='dist/server'
 const config=JSON.parse(readFileSync(root+'/wrangler.json','utf8'))
 const files=['index.js',...globSync('**/*.js',{cwd:root}).filter(path=>path!=='index.js')]
 const worker=new Miniflare({
  modulesRoot:root,modules:files.map(path=>({type:'ESModule',path:root+'/'+path})),
  compatibilityDate:config.compatibility_date,compatibilityFlags:config.compatibility_flags,
  d1Databases:['DB'],cf:false,bindings:{ADMIN_EMAIL:'owner@example.org',ADMIN_KEY:'test secret for admin'},...options
 })
 t.after(()=>worker.dispose())
 const api='https://example.org/api'
 const get=(cookie='',query='?team')=>worker.dispatchFetch(api+query,{headers:{cookie}})
 const post=(data,cookie='')=>worker.dispatchFetch(api+'?team',{method:'POST',body:JSON.stringify(data),headers:{cookie,'X-Azat':'1','Content-Type':'application/json'}})
 const session=async response=>{
  assert.equal(response.status,200)
  const cookie=response.headers.get('set-cookie')
  assert.match(cookie,/HttpOnly/)
  assert.match(cookie,/Max-Age=201600;/)
  return cookie.split(';')[0]
 }
 const dashboard=async cookie=>(await get(cookie)).json()
 return {worker,get,post,session,dashboard,api}
}

test('team invitations, task permissions and client privacy in the built worker',async t=>{
 const {worker,get,post,session,dashboard,api}=setup(t)
 const email='amir@example.org',password='test passphrase'
 const login={action:'login',email,password}
 assert.deepEqual(await dashboard(),{user:null})
 assert.equal((await post({action:'request',name:'Amir',email:'invalid'})).status,400)
 for(let i=0;i<2;i++)assert.equal((await post({action:'request',email,name:'Amir',admin:true})).status,200)
 assert.equal((await post(login)).status,401)
 const initialLogin={action:'login',email:'owner@example.org',password:'test secret for admin'}
 const initial=await session(await post(initialLogin))
 const change={action:'changePassword',currentPassword:initialLogin.password,password:'fresh owner passphrase'}
 assert.equal((await post(change)).status,403)
 assert.equal((await post({...change,currentPassword:'wrong'},initial)).status,401)
 assert.equal((await post({...change,password:'short'},initial)).status,400)
 const rotated=await session(await post(change,initial))
 assert.equal((await dashboard(initial)).user,null)
 assert.equal((await dashboard(rotated)).user.owner,true)
 const db=await worker.getD1Database('DB')
 const expires=await db.prepare("SELECT session_until FROM team WHERE id='owner'").first('session_until')
 assert.ok(Math.abs(expires-Date.now()-56*3600000)<10000)
 const stored=await db.prepare("SELECT password FROM team WHERE id='owner'").first('password')
 assert.match(stored,/^[a-f0-9]{64}:[a-f0-9]{64}$/)
 assert.ok(!JSON.stringify(await dashboard(rotated)).includes(stored))
 assert.equal((await post(initialLogin)).status,401)
 assert.equal((await worker.dispatchFetch(api+'?leads',{headers:{authorization:'Bearer '+initialLogin.password}})).status,403)
 const owner=await session(await post({...initialLogin,password:change.password}))
 const {pending}=await dashboard(owner)
 assert.equal(pending.length,1)
 const id=pending[0].id
 const approve={action:'approve',id}
 assert.equal((await post(approve)).status,403)
 const {invitation}=await (await post(approve,owner)).json()
 const activate={action:'activate',invite:invitation,password}
 const first=await session(await post(activate))
 assert.equal((await post(activate)).status,410)
 await post({action:'logout'},first)
 assert.equal((await dashboard(first)).user,null)
 const member=await session(await post(login))
 assert.equal((await get(member,'?leads')).status,403)
 const profile={action:'profile',id,name:'Amir',job:'Developer',department:'Frontend'}
 assert.equal((await post({...profile,admin:true},member)).status,403)
 assert.equal((await post(profile,owner)).status,200)
 const task={action:'task',title:'Layout',details:'Mobile',deadline:'2027-03-01',member:id}
 assert.equal((await post(task,member)).status,403)
 assert.equal((await post({...task,deadline:'2027-02-30'},owner)).status,400)
 assert.equal((await post(task,owner)).status,200)
 const view=await dashboard(member)
 assert.equal(view.pending,undefined)
 assert.ok(view.members.every(m=>!m.email&&!m.password&&!m.session))
 assert.equal(view.members.find(m=>m.id===id).department,'Frontend')
 const status={action:'status',id:view.tasks[0].id,status:'done'}
 assert.equal((await post(status,member)).status,200)
 assert.equal((await dashboard(owner)).tasks[0].status,'done')
 assert.equal((await post({action:'remove',id},owner)).status,409)
 assert.equal((await post({...task,id:status.id,member:'owner'},owner)).status,200)
 assert.equal((await post(status,member)).status,403)
 const shared={...task,id:status.id,assignees:['owner',id],details:'Привет, @Amir!'}
 assert.equal((await post(shared,owner)).status,200)
 assert.equal((await dashboard(member)).tasks[0].unread,1)
 assert.equal((await post(status,member)).status,200)
 await post({action:'read',id:status.id},member)
 await post(shared,owner)
 assert.equal((await dashboard(member)).tasks[0].unread,0)
 assert.equal((await post({action:'remove',id},owner)).status,409)
 const secret={...task,private:true,member:'owner',title:'Secret',details:'@Amir'}
 assert.equal((await post({...secret,member:id},owner)).status,400)
 assert.equal((await post(secret,owner)).status,200)
 const hidden=(await dashboard(owner)).tasks.find(t=>t.private)
 assert.ok(hidden)
 assert.equal((await post({...task,id:hidden.id},owner)).status,409)
 assert.equal((await dashboard(member)).tasks.length,1)
 assert.equal((await post({...status,id:hidden.id},member)).status,403)
 await post({...task,id:status.id,member:'owner'},owner)
 assert.equal((await post({...profile,admin:true},owner)).status,200)
 assert.equal((await get(member,'?leads')).status,200)
 assert.equal((await post({...profile,id:'owner'},member)).status,403)
 assert.equal((await dashboard(member)).tasks.length,2)
 await db.prepare("INSERT INTO team(id,name,email,password) VALUES('other','Other','other@example.org','dummy')").run()
 assert.equal((await post({...profile,id:'other',admin:true},member)).status,403)
 const changed=await session(await post({...change,currentPassword:password},member))
 assert.notEqual((await db.prepare("SELECT password FROM team WHERE id=?").bind(id).first('password')),stored)
 assert.equal((await dashboard(member)).user,null)
 assert.equal((await post({action:'remove',id},owner)).status,200)
 assert.equal((await dashboard(changed)).user,null)
 assert.equal((await dashboard(member)).user,null)
})

test('Firebase login is pinned to the approved UID and email',async t=>{
 const email='owner@example.org'
 const methods=[]
 let uid='someone-else'
 const {worker,post,session,dashboard}=setup(t,{
  bindings:{ADMIN_EMAIL:email,FIREBASE_API_KEY:'test-key'},
  outboundService:async req=>{
   const url=new URL(req.url)
   assert.equal(url.origin,'https://identitytoolkit.googleapis.com')
   assert.equal(url.searchParams.get('key'),'test-key')
   const method=url.pathname.split(':')[1]
   methods.push(method)
   const body=await req.json()
   if(method==='update')assert.equal(body.idToken,'test-token')
   if(body.password==='wrong')return Response.json({error:{message:'INVALID_LOGIN_CREDENTIALS'}},{status:400})
   return Response.json({email:body.email,localId:uid,idToken:'test-token'})
  }
 })
 assert.equal((await dashboard()).firebase,true)
 const login={action:'login',email,password:'owner password'}
 assert.equal((await post(login)).status,401)
 const db=await worker.getD1Database('DB')
 await db.prepare("INSERT INTO team (id,email,name,admin,firebase_uid) VALUES ('owner',?,'Owner',1,'owner-uid')").bind(email).run()
 assert.equal((await post(login)).status,401)
 uid='owner-uid'
 const owner=await session(await post(login))
 assert.ok((await dashboard(owner)).user.owner)
 const change={action:'changePassword',currentPassword:'wrong',password:'a new password'}
 assert.equal((await post(change,owner)).status,401)
 const rotated=await session(await post({...change,currentPassword:login.password},owner))
 assert.equal(methods.at(-1),'update')
 assert.equal((await dashboard(owner)).user,null)
 await post({action:'reset',email})
 assert.equal(methods.at(-1),'sendOobCode')
 const member='member@example.org'
 await post({action:'request',email:member,name:'Member'})
 const id=(await dashboard(rotated)).pending[0].id
 const {invitation}=await (await post({action:'approve',id},rotated)).json()
 uid='member-uid'
 const activation={action:'activate',invite:invitation,password:'new member password'}
 const joined=await session(await post(activation))
 assert.equal(methods.at(-1),'signUp')
 assert.equal((await dashboard(joined)).user.admin,false)
 assert.equal((await post(activation)).status,410)
 assert.equal((await dashboard(rotated)).pending.length,0)
 assert.equal(await db.prepare('SELECT COUNT(*) FROM team WHERE password IS NOT NULL').first('COUNT(*)'),0)
})

test('device subscriptions, encrypted delivery, reminders and logout',async t=>{
 const sent=[]
 const {worker,post,session,dashboard}=setup(t,{outboundService:async req=>{
  sent.push({auth:req.headers.get('authorization'),encoding:req.headers.get('content-encoding'),size:(await req.arrayBuffer()).byteLength})
  return new Response(null,{status:201})
 }})
 const owner=await session(await post({action:'login',email:'owner@example.org',password:'test secret for admin'}))
 const {pushKey}=await dashboard(owner)
 const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits'])
 const p256dh=Buffer.from(await crypto.subtle.exportKey('raw',pair.publicKey)).toString('base64url')
 const keys={p256dh,auth:Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('base64url')}
 const endpoint='https://fcm.googleapis.com/fcm/send/mock'
 const subscribe={action:'subscribe',subscription:{endpoint,keys}}
 assert.equal((await post(subscribe)).status,403)
 assert.equal((await post({action:'subscribe',subscription:{endpoint:'https://example.org/',keys}},owner)).status,400)
 assert.equal((await post(subscribe,owner)).status,200)
 const check=async()=> (await post({action:'device',endpoint},owner)).json()
 assert.ok((await check()).enabled)
 const task={action:'task',title:'Review',member:'owner',deadline:'2027-03-01'}
 assert.equal((await post(task,owner)).status,200)
 const {tasks,user}=await dashboard(owner)
 const edit={...task,id:tasks[0].id,details:'@'+user.name}
 await post(edit,owner)
 await post(edit,owner)
 const service=await worker.getWorker()
 await service.scheduled({scheduledTime:Date.parse('2027-02-28T05:00:00Z'),cron:'0 5 * * *'})
 for(let i=0;i<30&&sent.length<3;i++)await new Promise(resolve=>setTimeout(resolve,50))
 assert.equal(sent.length,3)
 assert.ok(sent.every(m=>m.auth.endsWith('k='+pushKey)&&m.encoding==='aes128gcm'&&m.size===4096))
 await post({action:'unsubscribe',endpoint},owner)
 assert.equal((await check()).enabled,false)
 await post(subscribe,owner)
 await post({action:'logout',endpoint},owner)
 const db=await worker.getD1Database('DB')
 assert.equal(await db.prepare('SELECT COUNT(*) AS n FROM devices').first('n'),0)
})
