import {sections} from '../admin-tabs.mjs'
import Studio from '../Studio'
import Admin from '../Admin'
import {cache} from 'react'
import {project} from '../database'
import {notFound,permanentRedirect} from 'next/navigation'
import {pages,pageMetadata} from '../seo.mjs'

const findProject=cache(id=>/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)?project(id):null)

export async function generateMetadata({params}){
 const {page}=await params
 return pageMetadata(page,await findProject(page))
}
export default async function Page({params}){
 const {page}=await params
 if(page==='demo')permanentRedirect('/services')
 const section=sections.find(id=>page==='admin-'+id)
 if(section)return <Admin section={section}/>
 if(page==='admin')return <Admin/>
 if(Object.hasOwn(pages,page))return <Studio page={page}/>
 const chosen=await findProject(page)
 if(!chosen)notFound()
 return <Studio page={page} chosen={chosen}/>
}
