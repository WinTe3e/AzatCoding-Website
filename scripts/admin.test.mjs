import assert from 'node:assert/strict'
import {globSync,readFileSync} from 'node:fs'
import {test} from 'node:test'
import {Miniflare} from 'miniflare'

test('team invitations, task permissions and client privacy in the built worker',async t=>{
 const root='dist/server'
 const config=JSON.parse(readFileSync(root+'/wrangler.json','utf8'))
 const files=['index.js',...globSync('**/*.js',{cwd:root}).filter(path=>path!=='index.js')]
 const worker=new Miniflare({
  modulesRoot:root,modules:files.map(path=>({type:'ESModule',path:root+'/'+path})),
  compatibilityDate:config.compatibility_date,compatibilityFlags:config.compatibility_flags,
  d1Databases:['DB'],cf:false,bindings:{ADMIN_EMAIL:'owner@example.org',ADMIN_KEY:'test secret for admin'}
 })
 t.after(()=>worker.dispose())
 const api='https://example.org/api'
 const get=(cookie='',query='?team')=>worker.dispatchFetch(api+query,{headers:{cookie}})
 const post=(data,cookie='')=>worker.dispatchFetch(api+'?team',{method:'POST',body:JSON.stringify(data),headers:{cookie,'X-Azat':'1','Content-Type':'application/json'}})
 const session=async response=>{
  assert.equal(response.status,200)
  const cookie=response.headers.get('set-cookie')
  assert.match(cookie,/HttpOnly/)
  return cookie.split(';')[0]
 }
 const dashboard=async cookie=>(await get(cookie)).json()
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
 assert.equal((await post({...profile,admin:true},owner)).status,200)
 assert.equal((await get(member,'?leads')).status,200)
 assert.equal((await post({...profile,id:'owner'},member)).status,403)
 const changed=await session(await post({...change,currentPassword:password},member))
 assert.notEqual((await db.prepare("SELECT password FROM team WHERE id=?").bind(id).first('password')),stored)
 assert.equal((await dashboard(member)).user,null)
 assert.equal((await post({action:'remove',id},owner)).status,200)
 assert.equal((await dashboard(changed)).user,null)
 assert.equal((await dashboard(member)).user,null)
})
