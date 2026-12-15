'use client'
import {ChevronDownIcon,CodeXmlIcon,Flower2Icon,MenuIcon,MoonIcon,SquareSplitVerticalIcon,SunIcon,XIcon} from 'lucide-react'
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
const demos=[
 {id:'tomiris',name:'Tomiris Education',category:'Образовательная платформа',brief:'Помочь ученику быстро вернуться к практике перед ЕНТ и увидеть, какие темы стоит повторить.',solution:'На главном экране собрали последний урок и прогресс. Для практики предусмотрели карточки и квизы, а для куратора — список учеников с результатами.',result:'Концепция личного кабинета с отдельными сценариями для ученика и куратора.'},
 {id:'zplit',name:'Zplit',category:'Финансовый сервис',brief:'Показать команде, как распределяется оплата за проект между участниками.',solution:'Объединили общую сумму, доли и статусы выплат на одном экране. При изменении доли пересчитываем суммы для всех участников.',result:'Демонстрационный интерфейс распределения выплат для команды и независимых специалистов.'}]
function CardPhoto({src,crop,alt}){
 return <img className="cover" src={src} alt={alt} style={crop==='contain'?{objectFit:'contain'}:{objectPosition:crop}}/>
}
function PhotoFields({item}){
 const [crop,setCrop]=useState(item?.crop||'center')
 const [cover,setCover]=useState(''),[full,setFull]=useState('')
 const [useCover,setUseCover]=useState(false)
 useEffect(()=>()=>{if(cover)URL.revokeObjectURL(cover)},[cover])
 useEffect(()=>()=>{if(full)URL.revokeObjectURL(full)},[full])
 const preview=set=>e=>set(e.target.files.length?URL.createObjectURL(e.target.files[0]):'')
 const image=cover||(item&&'/api?image='+item.image)
 const photo=useCover?image:full||(item?.fullImage?'/api?image='+item.fullImage:image)
 const accept="image/jpeg,image/webp,image/png"
 return <>
 <label>{item?'Заменить обложку':'Обложка'} (до 8 МБ)<input type="file" accept={accept} required={!item} name="image" onChange={preview(setCover)}/></label>
 <label>Обложка на главной и в списке проектов<span className="select-field"><select name="crop" value={crop} onChange={e=>setCrop(e.target.value)}>
 {Object.entries({center:'По центру',top:'По верхнему краю',bottom:'По нижнему краю',left:'По левому краю',right:'По правому краю',contain:'Целиком без обрезки'}).map(([value,label])=><option key={value} value={value}>{label}</option>)}
 </select><ChevronDownIcon aria-hidden="true" size={19}/></span></label>
 {image&&<CardPhoto src={image} crop={crop} alt="Предпросмотр обложки"/>}
 <label>Полное фото на странице проекта (до 8 МБ)<input type="file" accept={accept} name="fullImage" disabled={useCover} onChange={preview(setFull)}/></label>
 {item?.fullImage?<label><input type="checkbox" name="useCover" checked={useCover} onChange={e=>setUseCover(e.target.checked)}/> Удалить отдельное фото и показывать обложку целиком</label>:<span>Если не выбрать файл, покажем обложку целиком.</span>}
 {photo&&<details><summary>Посмотреть полное фото</summary><img className="project-photo" src={photo} alt="Предпросмотр полного фото"/></details>}
 </>
}
function Cover({item,full}){
 if(item.image)return full?<img className="project-photo" src={'/api?image='+(item.fullImage||item.image)} alt={item.name}/>:<CardPhoto src={'/api?image='+item.image} crop={item.crop} alt={item.name}/>
 const study=item.id==='tomiris'
 return <div className={'cover '+item.id} aria-hidden><div className="screen">
 <strong>{study?<Flower2Icon aria-hidden="true"/>:<SquareSplitVerticalIcon aria-hidden="true"/>}{study?'Tomiris':'Zplit'}</strong><hr/>
 <b>{study?'Продолжить практику':'Баланс проекта'}</b>
 <div className="panel">{study?'История Казахстана':'1 280 000 ₸'}<div className="bar"/></div>
 {study?'Мои предметы':'Участники'}<div className="chips"><span>{study?'Математика':'Дизайн'}</span><span>{study?'География':'Разработка'}</span></div>
 </div></div>
}
function Rows({items}){
 return <div>{items.map(([title,body])=><article key={title}><h3>{title}</h3><p>{body}</p></article>)}</div>
}
const Action=()=> <a className="btn" href="/contact">Обсудить проект</a>
function Brand(){return <a className="brand" href="/"><img src="/favicon.svg" alt=""/>azat coding</a>}
export default function Studio({page}){
 const [published,setPublished]=useState(0)
 const [list,setList]=useState([]),[ready,setReady]=useState(false),[error,setError]=useState('')
 const [key,setKey]=useState(''),[leads,setLeads]=useState(null),[busy,setBusy]=useState(false),[done,setDone]=useState(false)
 const [motion,toggleMotion]=useMotion()
 const [open,toggle]=useState(false)
 async function request(url,body,token=key){
  const res=await fetch(url,{method:body?'POST':'GET',headers:token?{Authorization:'Bearer '+token}:{},body})
  if(!res.ok)throw Error(res.status===403?'Проверьте ключ доступа.':'Проверьте поля и размер файла.')
  return res.json()
 }
 async function reload(){
  try{setList(await request('/api'));setReady(true)}catch{setError('Не удалось загрузить проекты. Обновите страницу.')}
 }
 useEffect(()=>{if(!['contact','about','services','process'].includes(page))reload()},[])
 async function send(event){
  event.preventDefault()
  const form=event.currentTarget
  const data=new FormData(form)
  const kind=data.get('kind')
  if(kind==='delete'&&!confirm('Удалить проект из портфолио?'))return
  setBusy(true);setError('')
  try{
   if(kind==='login'){
    const token=String(data.get('key')).trim()
    setLeads(await request('/api?leads',null,token));setKey(token)
   }else{
    await request('/api',data)
    if(kind==='lead')setDone(true)
    else{
     if(kind==='project'){form.reset();setPublished(n=>n+1)}
     await reload()
     if(kind==='photos')form.closest('details').open=false
    }
   }
  }catch(e){setError(e.message==='Failed to fetch'?'Ошибка сети. Попробуйте ещё раз.':e.message)}
  finally{setBusy(false)}
 }
 const items=list.length?list:demos
 const chosen=items.find(i=>i.id===page)
 function gallery(home=false){
  return <section><div className="heading"><h2>{home?'Избранные проекты':'Все работы'}</h2>{home&&<a href="/projects">Все проекты</a>}</div>
  <div className="grid">{items.slice(0,home?2:undefined).map(item=><a href={'/'+item.id} key={item.id}><Cover item={item}/><h3>{item.name}</h3><p className="teaser">{item.brief}</p><p>{item.category}{!item.image?' · Концепт':''}</p></a>)}</div></section>
 }
 const home=page==='home'
 const [service,selectService]=useState('Сайты')
 useEffect(()=>{
  const index=new URLSearchParams(location.search).get('service')
  if(index && needs[index])selectService(needs[index][3])
 },[])
 const submit=label=><button className="btn" disabled={busy}>{busy?'Подождите…':label}</button>
 return <>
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
 {home&&<>{gallery(true)}<Services/><Needs/><section className="split"><h2>Проверьте <em><Decode>сами</Decode></em></h2><div><p>Проведите заявку через CRM или распределите бюджет между участниками проекта.</p><a className="btn light" href="/demo">Открыть демо</a></div></section><Lab/><section className="split"><div><h2>Что произойдёт <em><Decode>после заявки?</Decode></em></h2><a className="btn light" href="/process">Все этапы разработки</a></div><div><h3>Начнём с одного примера</h3><p>Допустим, покупатель пишет в WhatsApp, чтобы узнать, есть ли товар. Разберём, где хранится информация об остатках и как менеджер проверяет наличие.</p><h3>Определим первую версию</h3><p>Если достаточно показать наличие и передать заказ менеджеру, начнём с каталога. Оплату и доставку оценим отдельно, чтобы вы могли выбрать, что запускать сейчас.</p></div></section><FAQ/></>}
 {page==='demo'&&<Playground/>}
 {Object.hasOwn(directions,page)&&<Detail slug={page}/>}
 {page==='projects'&&<>{gallery()}<Lab/></>}
 {page==='services'&&<><Services/><Needs/></>}
 {page==='process'&&<Lab/>}
 {page==='process'&&<section><h1>{pages[page]}</h1><Rows items={page==='process'?steps:services}/></section>}
 {page==='about'&&<section><h1>О студии</h1><div className="story"><h2>Мы — <em><Decode>Azat Coding</Decode></em></h2><p>Мы собрались в Казахстане, чтобы вместе проектировать и разрабатывать сайты для бизнеса. Начали с простой задачи — помочь человеку разобраться в услуге и отправить заявку прямо в привычный для компании WhatsApp.</p><h3>От одной страницы к целому сервису</h3><p>После заявки у команды начинается своя работа. Кто ответит клиенту? Где посмотреть статус заказа? Как понять, какие обращения приводят к продаже? Так в круг наших задач вошли CRM, дашборды и личные кабинеты.</p><h3>Как работаем сегодня</h3><p>Начинаем с разговора о вашем процессе. Дизайнер и разработчик вместе разбирают задачу, чтобы ещё до первого макета понять, какие данные и интеграции понадобятся.</p><a className="btn light" href="/process">Как работаем</a></div></section>}
 {page==='process'&&<FAQ/>}
 {chosen&&<section><a href="/projects">Все проекты</a><h1>{chosen.name}</h1><p>{chosen.category}{!chosen.image?' · Концепт':''}</p><Cover item={chosen} full/><Rows items={[[ 'Задача',chosen.brief],['Решение',chosen.solution],['Результат',chosen.result]]}/></section>}
 {page==='contact'&&<section className="grid"><div><h1>{done?'Заявка принята':'Обсудим проект'}</h1><p>{done?'Свяжемся с вами по указанному контакту.':'Расскажите, что хотите создать. Мы уточним детали и подготовим оценку сроков и стоимости.'}</p></div>
 {done?<div><a className="btn light" href="/">На главную</a></div>:<form onSubmit={send}><input type="hidden" name="kind" value="lead"/>
 <label>Ваше имя<input name="name" required maxLength={100}/></label>
 <label>Телефон, Telegram или почта<input name="contact" placeholder="@username" required minLength={3} maxLength={160}/></label>
 <label>Что нужно сделать?<span className="select-field"><select name="category" value={service} onChange={e=>selectService(e.target.value)}>{services.map(([s])=><option key={s}>{s}</option>)}<option>Нужна консультация</option></select><ChevronDownIcon aria-hidden="true" size={19}/></span></label>
 <label>О проекте<textarea required name="brief" maxLength={4000} placeholder="Задача, желаемые сроки и бюджет"/></label>
 <label><input required type="checkbox"/> Согласен на обработку данных для ответа на заявку</label>{submit('Отправить заявку')}</form>}</section>}
 {page==='admin'&&<section><h2>Кабинет студии</h2>{!leads?<form onSubmit={send}><input type="hidden" name="kind" value="login"/><label>Ключ доступа<input name="key" required type="password"/></label>{submit('Войти')}</form>:<>
 <h3>Заявки ({leads.length})</h3>{leads.map(l=><article key={l.id}><div>{l.name}<p>{l.contact}</p>{l.date} UTC</div><div>{l.category}<p>{l.brief}</p></div></article>)}
 <h3>Добавить проект</h3><form onSubmit={send}><input type="hidden" name="kind" value="project"/>
 <label>Название<input required name="name" maxLength={100}/></label><label>Тип проекта<input required name="category" maxLength={120}/></label>
 <PhotoFields key={published}/>
 {Object.entries({brief:'Задача',solution:'Решение',result:'Результат'}).map(([k,v])=><label key={k}>{v}<textarea name={k} required maxLength={4000}/></label>)}{submit('Опубликовать проект')}</form>
 {list.map(item=><article key={item.id}><div><a href={'/'+item.id}>{item.name}</a>
 <details><summary>Обложка и полное фото</summary><form onSubmit={send}><input type="hidden" name="kind" value="photos"/><input type="hidden" name="id" value={item.id}/>
 <PhotoFields key={item.image+item.fullImage+item.crop} item={item}/>{submit('Сохранить фото')}</form></details>
 </div><form onSubmit={send}><input type="hidden" name="kind" value="delete"/><input type="hidden" name="id" value={item.id}/>{submit('Удалить')}</form></article>)}</>}</section>}
 {ready&&!chosen&&!home&&!pages[page]&&!Object.hasOwn(directions,page)&&page!=='admin'&&<section><h2>Проект не найден</h2><a href="/projects">Все проекты</a></section>}
 {error&&<p role="alert">{error}</p>}
 {page!=='admin'&&page!=='contact'&&<Banner/>}
 </main><Footer motion={motion} toggleMotion={toggleMotion} pages={pages} Brand={Brand}/></>
}
