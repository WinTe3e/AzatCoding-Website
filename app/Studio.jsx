'use client'
import {ChevronDownIcon,CodeXmlIcon,MenuIcon,MoonIcon,SunIcon,XIcon} from 'lucide-react'
import Decode from './Decode'
import {useEffect,useState} from 'react'
import {Lab,Needs,FAQ,needs} from './Story'
import {useMotion,Motion,Services,Banner} from './Motion'
import {directions,Detail,Playground,Footer} from './Explore'
import Wave from './Wave'
const pages={projects:'Проекты',services:'Услуги',process:'Как работаем',demo:'Демо',about:'О студии'}
const services=[
 ['Сайты','Для тех, кто хочет показать продукт и получать заявки. Соберём лендинг или корпоративный сайт, подключим аналитику и передачу обращений в CRM.'],
 ['Интернет-магазины','Спроектируем путь от поиска товара до оплаты. Настроим каталог, фильтры, корзину и управление заказами.'],
 ['Веб-сервисы','Перенесём рабочие процессы из таблиц в личные кабинеты, CRM и дашборды. Разделим доступ по ролям и подключим нужные источники данных.'],
 ['UX/UI-дизайн','Разберём существующий интерфейс, проверим сценарии на прототипе и подготовим в Figma макеты, компоненты и состояния для разработки.']]
const steps=[
 ['Знакомство','Обсуждаем, кто будет пользоваться продуктом и что человек должен суметь сделать. Вы показываете примеры, мы уточняем ограничения, сроки и бюджет.'],
 ['План и смета','Разбиваем продукт на страницы и функции. Согласуем стоимость, очередность релизов, сроки и точки приёмки. Изменения оцениваем до начала дополнительных работ.'],
 ['Прототип','Собираем в Figma схему переходов и черновые экраны. Вместе проходим основной сценарий, например от каталога до подтверждения заказа.'],
 ['Дизайн','Показываем визуальное направление на ключевом экране. После согласования оформляем остальные страницы, мобильную версию, загрузку и ошибки.'],
 ['Разработка','Собираем интерфейс, серверную часть и интеграции. Даём ссылку на тестовую версию, где вы можете проверить продукт на своих данных.'],
 ['Проверка и запуск','Тестируем формы, доступы и отображение на разных устройствах. После приёмки подключаем домен, передаём исходники и показываем, как обновлять контент. Условия поддержки согласуем отдельно.']]
export function Photo({src,crop,alt,full=false,priority=false}){
 const [loaded,setLoaded]=useState('')
 const style=full?undefined:crop==='contain'?{objectFit:'contain'}:{objectPosition:crop}
 return <img loading={priority?'eager':'lazy'} fetchPriority={priority?'high':'auto'} decoding="async"
  className={(full?'project-photo':'cover')+(loaded===src?'':' photo-loading')} src={src} alt={alt} style={style}
  onLoad={()=>setLoaded(src)} onError={()=>setLoaded(src)}/>
}
export function Skeleton({type}){
 const cards=type==='cards'
 return <div className={'skeleton '+(cards?'grid':type)} role="status" aria-label="Загрузка" aria-busy="true">
 {Array.from({length:type==='detail'?1:2},(_,i)=><div key={i} aria-hidden="true">
 {cards&&<div className="cover"/>}<div className="placeholder-title"/><div className="placeholder-text"/>
 {type==='detail'&&<div className="cover"/>}
 </div>)}
 </div>
}
function Rows({items}){
 return <div>{items.map(([title,body])=><article key={title}><h3>{title}</h3><p>{body}</p></article>)}</div>
}
const Action=()=> <a className="btn" href="/contact">Обсудить проект</a>
export function Brand(){return <a className="brand" href="/"><img src="/favicon.svg" alt=""/>azat coding</a>}
export default function Studio({page}){
 const home=page==='home'
 const detail=!home&&!Object.hasOwn(pages,page)&&!Object.hasOwn(directions,page)&&page!=='contact'
 const url=home?'/api?featured':page==='projects'?'/api?cards':detail?'/api?project='+encodeURIComponent(page):null
 const [list,setList]=useState(null),[loadError,setLoadError]=useState(false),[error,setError]=useState('')
 const [busy,setBusy]=useState(false),[done,setDone]=useState(false)
 const [motion,toggleMotion]=useMotion()
 const [open,toggle]=useState(false)
 async function reload(){
  setLoadError(false)
  try{const res=await fetch(url);if(!res.ok)throw Error();setList(await res.json())}catch{setLoadError(true)}
 }
 useEffect(()=>{if(url)reload()},[url])
 async function send(event){
  event.preventDefault()
  const data=new FormData(event.currentTarget)
  setBusy(true);setError('')
  try{
   const res=await fetch('/api',{method:'POST',body:data})
   if(!res.ok)throw Error()
   setDone(true)
  }catch{setError('Не удалось отправить заявку. Проверьте поля и попробуйте ещё раз.')}
  finally{setBusy(false)}
 }
 const chosen=detail&&list?.[0]
 const pending=loadError?<p role="alert">Не удалось загрузить проекты. <button className="btn light" onClick={reload}>Повторить</button></p>
  :!list?<Skeleton type={detail?'detail':'cards'}/>:null
 function gallery(){
  return <section><div className="heading"><h2>{home?'Избранные проекты':'Все работы'}</h2>{home&&<a href="/projects">Все проекты</a>}</div>
  {pending||(!list.length?<p>Пока нет опубликованных проектов.</p>:
  <div className="grid">{list.map((item,i)=><a href={'/'+item.id} key={item.id}><Photo priority={!home&&i<2} src={'/api?image='+item.image} crop={item.crop} alt={item.name}/><h3>{item.name}</h3><p className="teaser">{item.brief}</p><p>{item.category}</p></a>)}</div>)}</section>
 }
 const [service,selectService]=useState('Сайты')
 useEffect(()=>{
  const index=new URLSearchParams(location.search).get('service')
  if(index && needs[index])selectService(needs[index][3])
 },[])
 const submit=label=><button className="btn" disabled={busy}>{busy?'Подождите…':label}</button>
 return <>
 {url&&<link rel="preload" as="fetch" href={url} crossOrigin="anonymous"/>}
 <Motion enabled={motion} items={list}/>
 <header onKeyDown={event=>{
  if(open&&event.key==='Escape'){
   toggle(false)
   event.currentTarget.querySelector('.menu').focus()
  }
 }}>
  <div className="wrap">
   <Brand/>
   <button className="menu" aria-label="Меню" aria-expanded={open} aria-controls="site-nav" onClick={()=>toggle(!open)}>{open?<XIcon size={28} aria-hidden="true"/>:<MenuIcon size={28} aria-hidden="true"/>}</button>
   <div id="site-nav" className={open?'navigation open':'navigation'} data-lenis-prevent="">
     <nav>{Object.entries(pages).map(([slug,title])=><a key={slug} aria-current={page===slug?'page':undefined} href={'/'+slug}>{title}</a>)}</nav>
     <div className="tools"><button className="theme" aria-label="Сменить тему" title="Сменить тему" onClick={()=>{const root=document.documentElement;root.dataset.theme=root.dataset.theme==="light"?"dark":"light";try{localStorage.setItem("azat-theme",root.dataset.theme)}catch{}}}><SunIcon aria-hidden="true" size={20}/><MoonIcon aria-hidden="true" size={20}/></button><Action/></div>
   </div>
  </div>
 </header>
 {home&&<div className="hero"><div className="wrap"><div className="intro"><small><CodeXmlIcon aria-hidden="true" size={21}/><Decode>Студия веб-разработки</Decode></small><h1>Сайты и сервисы<br/><em><Decode>для бизнеса</Decode></em></h1>
 <p>Помогаем компаниям принимать заказы онлайн, автоматизировать рутину и запускать новые продукты.</p>
 <div className="actions"><Action/><a className="btn light" href="/projects">Смотреть проекты</a></div></div><Wave enabled={motion}/></div></div>}
 <main className="wrap">
 {home&&<>{gallery()}<Services/><Needs/><section className="split"><h2>Проверьте <em><Decode>сами</Decode></em></h2><div><p>Проведите заявку через CRM или распределите бюджет между участниками проекта.</p><a className="btn light" href="/demo">Открыть демо</a></div></section><Lab/><section className="split"><div><h2>Что произойдёт <em><Decode>после заявки?</Decode></em></h2><a className="btn light" href="/process">Все этапы разработки</a></div><div><h3>Начнём с одного примера</h3><p>Допустим, покупатель пишет в WhatsApp, чтобы узнать, есть ли товар. Разберём, где хранится информация об остатках и как менеджер проверяет наличие.</p><h3>Определим первую версию</h3><p>Если достаточно показать наличие и передать заказ менеджеру, начнём с каталога. Оплату и доставку оценим отдельно, чтобы вы могли выбрать, что запускать сейчас.</p></div></section><FAQ/></>}
 {page==='demo'&&<Playground/>}
 {Object.hasOwn(directions,page)&&<Detail slug={page}/>}
 {page==='projects'&&<>{gallery()}<Lab/></>}
 {page==='services'&&<><Services/><Needs/></>}
 {page==='process'&&<Lab/>}
 {page==='process'&&<section><h1>{pages[page]}</h1><Rows items={page==='process'?steps:services}/></section>}
 {page==='about'&&<section><h1>О студии</h1><div className="story"><h2>Мы — <em><Decode>Azat Coding</Decode></em></h2><p>Мы собрались в Казахстане, чтобы вместе проектировать и разрабатывать сайты для бизнеса. Начали с простой задачи — помочь человеку разобраться в услуге и отправить заявку прямо в привычный для компании WhatsApp.</p><h3>От одной страницы к целому сервису</h3><p>После заявки у команды начинается своя работа. Кто ответит клиенту? Где посмотреть статус заказа? Как понять, какие обращения приводят к продаже? Так в круг наших задач вошли CRM, дашборды и личные кабинеты.</p><h3>Как работаем сегодня</h3><p>Начинаем с разговора о вашем процессе. Дизайнер и разработчик вместе разбирают задачу, чтобы ещё до первого макета понять, какие данные и интеграции понадобятся.</p><a className="btn light" href="/process">Как работаем</a></div></section>}
 {page==='process'&&<FAQ/>}
 {chosen&&<section><a href="/projects">Все проекты</a><h1>{chosen.name}</h1><p>{chosen.category}</p><Photo full priority src={'/api?image='+(chosen.fullImage||chosen.image)} alt={chosen.name}/><Rows items={[[ 'Задача',chosen.brief],['Решение',chosen.solution],['Результат',chosen.result]]}/></section>}
 {page==='contact'&&<section className="grid"><div><h1>{done?'Заявка принята':'Обсудим проект'}</h1><p>{done?'Свяжемся с вами по указанному контакту.':'Расскажите, что хотите создать. Мы уточним детали и подготовим оценку сроков и стоимости.'}</p></div>
 {done?<div><a className="btn light" href="/">На главную</a></div>:<form onSubmit={send}><input type="hidden" name="kind" value="lead"/>
 <label>Ваше имя<input name="name" required maxLength={100}/></label>
 <label>Телефон, Telegram или почта<input name="contact" placeholder="@username" required minLength={3} maxLength={160}/></label>
 <label>Что нужно сделать?<span className="select-field"><select name="category" value={service} onChange={e=>selectService(e.target.value)}>{services.map(([s])=><option key={s}>{s}</option>)}<option>Нужна консультация</option></select><ChevronDownIcon aria-hidden="true" size={19}/></span></label>
 <label>О проекте<textarea required name="brief" maxLength={4000} placeholder="Задача, желаемые сроки и бюджет"/></label>
 <label><input required type="checkbox"/> Согласен на обработку данных для ответа на заявку</label>{submit('Отправить заявку')}</form>}</section>}
 {detail&&!chosen&&<section>{pending||<><h2>Проект не найден</h2><a href="/projects">Все проекты</a></>}</section>}
 {error&&<p role="alert">{error}</p>}
 {page!=='contact'&&<Banner/>}
 </main><Footer motion={motion} toggleMotion={toggleMotion} pages={pages} Brand={Brand}/></>
}
