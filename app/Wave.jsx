'use client'
import {useEffect,useRef} from 'react'

const tau=Math.PI*2
function center(t){
 return [Math.sin(t)+2*Math.sin(2*t),Math.cos(t)-2*Math.cos(2*t),-Math.sin(3*t)]
}
function normalize(v){
 const length=Math.hypot(...v)
 return v.map(n=>n/length)
}
function cross([x,y,z],[a,b,c]){return [y*c-z*b,z*a-x*c,x*b-y*a]}
function surface(){
 const cloud=new Float32Array(360*64*6)
 let k=0
 for(let i=0;i<360;i++){
  const t=i*tau/360,point=center(t)
  const tangent=normalize(center(t+.001).map((n,j)=>n-point[j]))
  const normal=normalize(cross(tangent,[0,0,1]))
  const binormal=cross(tangent,normal)
  for(let j=0;j<64;j++){
   const angle=tau*j/64
   const cos=Math.cos(angle),sin=Math.sin(angle)
   for(let axis=0;axis<3;axis++){
    const dir=normal[axis]*cos+binormal[axis]*sin
    cloud[k+axis]=point[axis]+.78*dir
    cloud[k+axis+3]=dir
   }
   k+=6
  }
 }
 return cloud
}
export default function Wave({enabled}){
 const ref=useRef()
 useEffect(()=>{
  const canvas=ref.current,ctx=canvas.getContext('2d')
  if(enabled===null)return
  const cloud=surface(),projected=new Float32Array(cloud.length/2)
  const size=140,depths=new Float32Array(size*size),tones=new Float32Array(size*size)
  let frame,last=0,elapsed=0
  function draw(now){
   if(enabled){
    if(last)elapsed+=Math.min(now-last,60)
    last=now
    frame=requestAnimationFrame(draw)
   }
   const scroll=!enabled?0:Math.min(1,Math.max(0,window.scrollY/window.innerHeight))
   const yaw=.1+elapsed*.00042+scroll*.85
   const tilt=.25+.23*Math.sin(elapsed*.00063)+scroll*.48
   const v=Math.cos(tilt),u=Math.sin(tilt)
   const c=Math.cos(yaw),b=Math.sin(yaw)
   ctx.setTransform(2,0,0,2,600,600)
   ctx.clearRect(-300,-300,600,600)
   depths.fill(-10)
   for(let i=0;i<cloud.length;i+=6){
    const x=cloud[i],y=cloud[i+1],z=cloud[i+2],nx=cloud[i+3],ny=cloud[i+4],nz=cloud[i+5]
    const depth=x*b+z*c
    const px=(x*c-z*b)*76,py=(y*v-depth*u+.16)*76,pz=y*u+depth*v
    projected[i/2]=px
    projected[i/2+1]=py
    projected[i/2+2]=pz
    const col=Math.round(px/4.3)+70,row=Math.round(py/4.3)+70
    const k=row*size+col
    if(depths[k]>=pz)continue
    depths[k]=pz
    const normal=(nx*b+nz*c)*v+ny*u
    tones[k]=Math.min(1,Math.max(.14,.47+.14*pz+.24*normal+.19*ny))
   }
   ctx.font='bold 8px monospace'
   ctx.fillStyle=ctx.strokeStyle='#ff701b'
   function layer(mode,weight){
    if(weight<=0)return
    if(mode===0){
     for(let i=0;i<360;i++){
      const start=i*192,next=(i+1)%360*192
      ctx.globalAlpha=weight*Math.max(.11,.43+.14*projected[start+2])
      ctx.beginPath()
      if(i%6===0){
       for(let j=0;j<192;j+=6)ctx.lineTo(projected[start+j],projected[start+j+1])
       ctx.closePath()
      }
      for(let j=0;j<192;j+=12){
       ctx.moveTo(projected[start+j],projected[start+j+1])
       ctx.lineTo(projected[next+j],projected[next+j+1])
      }
      ctx.stroke()
     }
     return
    }
    const step=mode===1?1:2
    for(let row=0;row<size;row+=step){
     for(let col=0;col<size;col+=step){
      const k=row*size+col
      if(depths[k]===-10)continue
      const x=(col-70)*4.3,y=(row-70)*4.3
      ctx.globalAlpha=weight*tones[k]
      if(mode===1){
       const radius=.87+tones[k]*.93
       ctx.fillRect(x-radius,y-1.8,2*radius,3.6)
      }else ctx.fillText('AZ+:#01/'[(row/2+col/2)%8],x,y)
     }
    }
   }
   const cycle=elapsed/4800
   const mode=(1+Math.floor(cycle))%3
   const blend=Math.max(0,(cycle%1-.8)*5)
   const mix=blend*blend*(3-2*blend)
   layer(mode,1-mix)
   layer((mode+1)%3,mix)
  }
  frame=requestAnimationFrame(draw)
  const observer=new IntersectionObserver(([entry])=>{
   cancelAnimationFrame(frame)
   last=0
   if(entry.isIntersecting)frame=requestAnimationFrame(draw)
  })
  observer.observe(canvas)
  return ()=>{
   observer.disconnect()
   cancelAnimationFrame(frame)
  }
 },[enabled])
 return <div className="art" aria-hidden="true"><canvas ref={ref} width="1200" height="1200"/></div>
}
