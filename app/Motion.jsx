'use client'
import {HeadphonesIcon,MousePointer2Icon,ShirtIcon,WatchIcon} from 'lucide-react'
import Decode from './Decode'
import {useEffect,useState} from 'react'
import {slugs} from './Explore'
export function useMotion(){
 const [enabled,setEnabled]=useState(null)
 useEffect(()=>{
  let on=true
  try{on=localStorage.getItem('azat-motion')!=='off'}catch{}
  setEnabled(on)
 },[])
 function toggle(){
  try{localStorage.setItem('azat-motion',enabled?'off':'on')}catch{}
  setEnabled(!enabled)
 }
 return [enabled,toggle]
}

export function Motion({enabled,items}){
 useEffect(()=>{
  const mark=document.querySelector('.wordmark')
  if(!mark)return
  const fit=()=>{
   const width=mark.firstElementChild.getBoundingClientRect().width
   if(width)mark.style.fontSize=mark.clientWidth/width*parseFloat(getComputedStyle(mark).fontSize)*.99+'px'
  }
  const sizeObserver=new ResizeObserver(fit)
  sizeObserver.observe(mark)
  document.fonts.ready.then(()=>{if(mark.isConnected)fit()})
  return ()=>sizeObserver.disconnect()
 },[])
 useEffect(()=>{
  if(!enabled)return
  document.documentElement.classList.add('motion-on')
  let scroll,active=true
  if(matchMedia('(pointer:fine)').matches)import('lenis').then(({default:Lenis})=>{
   if(active)scroll=new Lenis({autoRaf:true,lerp:.082,smoothWheel:true,prevent:el=>el.matches('textarea,select')})
  }).catch(()=>{}) // Native scrolling remains available offline.
  return ()=>{
   document.documentElement.classList.remove('motion-on')
   active=false
   scroll?.destroy()
  }
 },[enabled])
 useEffect(()=>{
  if(!enabled)return
  const observer=new IntersectionObserver(entries=>{
   for(const {target,isIntersecting,boundingClientRect} of entries){
    if(isIntersecting){
     target.classList.remove('awaiting')
     target.classList.add('arrived')
    }else if(boundingClientRect.top>=window.innerHeight-44){
     // The entrance translation can briefly push the element outside the observer.
     if(target.getAnimations().some(a=>a.animationName==='appear'||a.animationName==='rise'))continue
     target.classList.remove('arrived')
     target.classList.add('awaiting')
    }
   }
  },{rootMargin:'0px 0px -44px 0px'})
  const targets=document.querySelectorAll('main h2,.grid>a,article,.serviceText,.serviceArt,.lab .demo,.explain,.answer,.choice,details,.counts>div,.job,.directory>div,.finalBanner>p,.finalBanner>.btn,section.split>div:last-child:not(.faq)')
  for(const el of targets)observer.observe(el)
  return ()=>observer.disconnect()
 },[enabled,items])
 return null
}
const cards=[
 ['Сайты для бизнеса','Покажем, что вы делаете, кому это подходит и как заказать. Соединим форму заявки с вашей CRM или WhatsApp.','Лендинг или корпоративный сайт','Макеты, разработка и аналитика'],
 ['Интернет-магазины','Дадим покупателю возможность выбрать товар, проверить наличие и оформить заказ с телефона.','Витрина и кабинет продавца','Каталог, корзина и оплата'],
 ['CRM и веб-сервисы','Соберём заявки из разных каналов в одном окне. Сотрудник увидит свои задачи, руководитель — загрузку команды.','Рабочее пространство команды','Роли, отчёты и интеграции'],
 ['UX/UI-дизайн','Проверим идею до разработки. Вы сможете пройти путь клиента в прототипе и показать его будущим пользователям.','Кликабельный прототип','Экраны и компоненты в Figma']
]
function Illustration({index}){
 return <div className={'serviceArt scene'+index} aria-hidden="true">
 <div className="wire">
 <div className="windowTop"><b/><b/><b/></div>
 {index===0&&<><div className="headline"/><div className="headline short"/><div className="pill"/><div className="tiles"><div/><div/></div></>}
 {index===1&&<div className="tiles products">{[ShirtIcon,WatchIcon,HeadphonesIcon].map((Icon,i)=><div key={i}><Icon size="1em" strokeWidth={1.5}/><div className="pill"/></div>)}</div>}
 {index===2&&<div className="bars">{[20,45,30,55,46,72,58,92,78,100].map((height,i)=><b key={i} style={{height:height+'%'}}/>)}</div>}
 {index===3&&<div className="typebox">Aa<MousePointer2Icon size="1em" fill="currentColor"/></div>}
 </div></div>
}
export function Services({standalone}){
 return <section className="services">{standalone?<h1>Услуги веб-студии</h1>:<h2>Что мы <em><Decode>создаём</Decode></em></h2>}
 {cards.map(([title,body,result,scope],index)=><div className="service" key={title}>
 <div className="serviceText"><h3>{title}</h3><p>{body}</p><a className="btn" href={'/'+slugs[index]}>Подробнее об услуге</a>
 <div className="spec"><div><span>Результат</span>{result}</div><div><span>Состав работ</span>{scope}</div></div></div>
 <Illustration index={index}/></div>)}</section>
}
export function Banner(){
 return <section className="finalBanner">
 <div className="tide" aria-hidden="true"><div/><div/></div>
 <h2>Есть идея?<br/>Давайте обсудим.</h2><p>Расскажите, как всё устроено сейчас<br/>и что хотите изменить.</p>
 <a className="btn" href="/contact">Оставить заявку</a></section>
}
