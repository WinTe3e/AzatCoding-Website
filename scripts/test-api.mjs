import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {DatabaseSync} from 'node:sqlite'

const db=new DatabaseSync(':memory:')
const images=new Map()
globalThis.testEnv={
 ADMIN_KEY:'test',
 IMAGES:{
  put:(key,value,{metadata})=>images.set(key,{value,metadata}),
  getWithMetadata:(key,type)=>{
   assert.equal(type,'stream')
   const file=images.get(key)
   return file?{...file,value:new Response(file.value).body}:{value:null}
  },
  delete:key=>images.delete(key)
 },
 DB:{prepare(sql){
  const stmt=db.prepare(sql)
  return {first:()=>stmt.get(),run:()=>stmt.run(),bind:(...args)=>({
   first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>stmt.run(...args)
  })}
 }}
}
registerHooks({
 resolve(specifier,context,next){
  if(specifier==='cloudflare:workers')return {shortCircuit:true,url:'data:text/javascript,export const env=globalThis.testEnv,waitUntil=p=>p'}
  return next(specifier,context)
 },
 load(url,context,next){
  if(url.endsWith('.sql?raw'))return {shortCircuit:true,format:'module',source:'export default '+JSON.stringify(readFileSync(new URL(url),'utf8'))}
  return next(url,context)
 }
})
const {GET,POST}=await import('../app/api/route.js')
const url='https://example.org/api'
const headers={authorization:'Bearer test'}
function send(fields,admin=true){
 const body=new FormData()
 for(const [key,value] of Object.entries(fields))body.set(key,value)
 return POST(new Request(url,{method:'POST',body,headers:admin?headers:{}}))
}
const project={kind:'project',category:'web',name:'a',brief:'b',solution:'c',result:'d',image:new File(['sample'],'a.png',{type:'image/png'})}
assert.equal((await send(project,false)).status,403)
const {id}=await (await send(project)).json()
const query=async search=>(await GET(new Request(url+search))).json()
assert.equal((await query('?project='+id))[0].solution,project.solution)
assert.deepEqual(await query('?project=missing'),[])
for(const name of ['second','third'])await send({...project,name})
const featured=await query('?featured')
assert.equal(featured.length,2)
assert.ok(featured.every(item=>item.image&&!('solution' in item)))
const cards=await query('?cards')
assert.equal(cards.length,3)
for(const card of cards)if(card.id!==id)await send({kind:'delete',id:card.id})
const [saved]=await (await GET(new Request(url))).json()
assert.equal(saved.id,id)
const image=new Request(url+'?image='+saved.image)
const response=await GET(image)
assert.equal(response.headers.get('Content-Type'),'image/png')
assert.match(response.headers.get('Cache-Control'),/immutable/)
assert.equal(await response.text(),'sample')
await send({kind:'delete',id})
assert.equal((await GET(image)).status,404)
assert.equal(images.size,0)
assert.deepEqual(await query('?featured'),[])
await send({kind:'lead',contact:'x',category:'web',name:'a',brief:'b'},false)
assert.equal((await GET(new Request(url+'?leads'))).status,403)
assert.equal((await (await GET(new Request(url+'?leads',{headers}))).json())[0].contact,'x')
db.close()
