import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {test} from 'node:test'

test('project photos can be added, replaced and removed independently',async()=>{
 const db=new DatabaseSync(':memory:')
 const images=new Map()
 const env={
  ADMIN_KEY:'test',
  IMAGES:{put:(key,file)=>images.set(key,file),delete:key=>images.delete(key)},
  DB:{prepare(sql){
   const statement=db.prepare(sql)
   return {run:()=>statement.run(),bind:(...args)=>({
    first:()=>statement.get(...args),run:()=>statement.run(...args)
   })}
  }}
 }
 const read=path=>readFileSync(new URL(path,import.meta.url),'utf8')
 const route=read('../app/api/route.js').replace(/^import .*$/gm,'').replaceAll('export async','async')
 const post=new Function('env','schema','authorized',route+'\nreturn POST')(env,read('../drizzle/0001.sql'),req=>req.headers.get('authorization')==='Bearer '+env.ADMIN_KEY)
 const send=(fields,token='test')=>{
  const body=new FormData()
  for(const [key,value] of Object.entries(fields))body.set(key,value)
  return post(new Request('https://example.org/api',{method:'POST',body,headers:{authorization:'Bearer '+token}}))
 }
 const image=new File(['sample'],'cover.png',{type:'image/png'})
 const project={kind:'project',name:'a',category:'b',brief:'c',solution:'d',result:'e',image}
 const {id}=await (await send(project)).json()
 const current=()=>JSON.parse(db.prepare('SELECT data FROM entries WHERE id=?').get(id).data)
 const cover=current().image
 assert.equal(current().fullImage,undefined)
 const edit={kind:'photos',id,crop:'top',fullImage:image}
 assert.equal((await send(edit,'wrong')).status,403)
 assert.equal((await send({...edit,crop:'invalid'})).status,400)
 assert.equal((await send({...edit,fullImage:new File(['x'],'x.txt')})).status,400)
 assert.equal((await send(edit)).status,200)
 const full=current().fullImage
 assert.equal(current().image,cover)
 assert.equal(current().crop,'top')
 assert.ok(images.has(full))
 await send({kind:'photos',id,image,crop:'contain'})
 assert.equal(current().fullImage,full)
 assert.ok(!images.has(cover))
 await send({kind:'photos',id,useCover:'on'})
 assert.ok(!images.has(full))
 await send(edit)
 await send({kind:'delete',id})
 assert.equal(images.size,0)
 db.close()
})
