import Studio from '../Studio'
import Admin from '../Admin'
export default async function Page({params}){
 const {page}=await params
 return page==='admin'?<Admin/>:<Studio page={page}/>
}
