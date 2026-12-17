import {sections} from '../admin-tabs.mjs'
import Studio from '../Studio'
import Admin from '../Admin'
export default async function Page({params}){
 const {page}=await params
 const section=sections.find(id=>page==='admin-'+id)
 if(section)return <Admin section={section}/>
 return page==='admin'?<Admin/>:<Studio page={page}/>
}
