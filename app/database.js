import {env} from 'cloudflare:workers'
import schema from '../drizzle/0001.sql?raw'

let initialized=false
export async function database(){
 if(!initialized){
  await env.DB.prepare(schema).run()
  initialized=true
 }
 return env.DB
}

export async function project(id){
 const db=await database()
 const row=await db.prepare("SELECT * FROM entries WHERE kind='project' AND id=?").bind(id).first()
 return row?{...JSON.parse(row.data),id:row.id,date:row.created}:null
}
