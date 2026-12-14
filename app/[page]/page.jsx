import Studio from '../Studio'
export default async function Page({params}){return <Studio page={(await params).page}/>}