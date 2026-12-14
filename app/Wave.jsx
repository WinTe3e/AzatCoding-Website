'use client'
import {useEffect,useRef,useState} from 'react'

const modes=['Сетка','Точки','ASCII']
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
 const cloud=[]
 for(let i=0;i<360;i++){
  const t=i*tau/360,point=center(t)
  const tangent=normalize(center(t+.001).map((n,j)=>n-point[j]))
  const normal=normalize(cross(tangent,[0,0,1]))
  const binormal=cross(tangent,normal)
  for(let j=0;j<64;j++){
   const angle=tau*j/64
   const dir=normal.map((n,k)=>n*Math.cos(angle)+binormal[k]*Math.sin(angle))
   cloud.push([...point.map((n,k)=>n+.78*dir[k]),...dir,i,j])
  }
 }
 return cloud
}
export default function Wave(){
 const ref=useRef()
 const [paused,pause]=useState(false)
 const [active,select]=useState(1)
 const state=useRef({yaw:.1,tilt:.25,clock:0,mode:1,from:1,mix:1,hold:0})
 function change(index){
  const s=state.current
  s.from=s.mode
  s.mode=index
  s.mix=0
  s.clock=0
  select(index)
 }
 useEffect(()=>{
  const canvas=ref.current,ctx=canvas.getContext('2d')
  const cloud=surface(),s=state.current
  const size=140,depths=new Float32Array(size*size),tones=new Float32Array(size*size)
  const projected=cloud.map(()=>[0,0,0])
  s.paused=matchMedia('(prefers-reduced-motion: reduce)').matches
  pause(s.paused)
  let last=0,frame,drag,visible=true
  const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting})
  observer.observe(canvas)
  canvas.onpointerdown=e=>{
   canvas.setPointerCapture(e.pointerId)
   drag=[e.clientX,e.clientY]
  }
  canvas.onpointermove=e=>{
   if(!drag)return
   s.yaw+=(e.clientX-drag[0])*.012
   s.tilt-=(e.clientY-drag[1])*.012
   drag=[e.clientX,e.clientY]
  }
  canvas.onlostpointercapture=()=>{drag=null;s.hold=performance.now()+1400}
  function draw(now){
   frame=requestAnimationFrame(draw)
   if(!visible||now-last<32)return
   const dt=Math.min(now-last,60)
   last=now
   if(!drag&&!s.paused&&now>s.hold){
    s.yaw+=dt*.00024
    s.clock+=dt
    if(s.clock>4800)change((s.mode+1)%3)
   }
   s.mix=s.paused?1:Math.min(1,s.mix+dt/780)
   const c=Math.cos(s.yaw),b=Math.sin(s.yaw),v=Math.cos(s.tilt),u=Math.sin(s.tilt)
   ctx.setTransform(2,0,0,2,600,600)
   ctx.clearRect(-300,-300,600,600)
   depths.fill(-10)
   for(let i=0;i<cloud.length;i++){
    const [x,y,z,nx,ny,nz]=cloud[i]
    const depth=x*b+z*c
    const px=(x*c-z*b)*76,py=(y*v-depth*u+.16)*76,pz=y*u+depth*v
    const point=projected[i]
    point[0]=px
    point[1]=py
    point[2]=pz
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
      const start=i*64,next=(i+1)%360*64
      ctx.globalAlpha=weight*Math.max(.11,.43+.14*projected[start][2])
      ctx.beginPath()
      if(i%6===0){
       for(let j=0;j<64;j+=2)ctx.lineTo(projected[start+j][0],projected[start+j][1])
       ctx.closePath()
      }
      for(let j=0;j<64;j+=4){
       ctx.moveTo(projected[start+j][0],projected[start+j][1])
       ctx.lineTo(projected[next+j][0],projected[next+j][1])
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
   layer(s.from,1-s.mix)
   layer(s.mode,s.mix)
  }
  draw(100)
  return ()=>{observer.disconnect();cancelAnimationFrame(frame)}
 },[])
 return <div className="art"><canvas ref={ref} width="1200" height="1200" aria-label="Вращайте узел перетаскиванием"/>
 <div className="modes">{modes.map((name,i)=><button key={name} aria-pressed={active===i} onClick={()=>change(i)}>{name}</button>)}
 <button aria-label={paused?'Воспроизвести':'Остановить'} onClick={()=>{state.current.paused=!paused;pause(!paused)}}>{paused?'▶':'Ⅱ'}</button></div></div>
}