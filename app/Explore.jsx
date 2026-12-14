'use client'
import Decode from './Decode'
import {useState,useEffect} from 'react'

export const directions = {
 websites:['Сайты для бизнеса','Как превратить визит в заявку','Человек приходит из поиска, сравнивает услуги и выбирает подходящий вариант. Менеджер получает обращение вместе с названием услуги.','Страницы услуг, кейсы, форма связи, аналитика и интеграция с CRM.','Откройте услугу на телефоне и отправьте тестовую заявку. Проверьте, что менеджер видит контакт и выбранную услугу.','Тексты об услугах, примеры работ и доступ к системе, куда поступают заявки.'],
 commerce:['Интернет-магазины','От каталога до оплаты','Покупатель выбирает размер, проверяет наличие и оформляет заказ. Продавец сразу видит состав корзины и способ доставки.','Каталог с фильтрами, карточки товаров, оформление заказа и панель продавца.','Пройдите тестовую покупку. Проверьте стоимость доставки, повторную попытку оплаты и обновление остатков.','Пример выгрузки товаров, правила доставки и доступ к платёжному сервису.'],
 systems:['CRM и веб-сервисы','Один экран для всей команды','Заявка из любого филиала попадает в общую очередь. Менеджер берёт её в работу, руководитель видит загрузку и статусы.','Сценарии по ролям, рабочие кабинеты, отчёты и обмен данными с вашими системами.','Создайте тестовое обращение. Войдите с разными ролями и проверьте, кто может прочитать, переназначить и закрыть его.','Обезличенная таблица, список ролей и описание одного типичного рабочего дня.'],
 design:['UX/UI-дизайн','Проверка идеи до разработки','Собираем ключевой путь в Figma. Например, ученик выбирает тему, проходит квиз и видит вопросы, в которых ошибся.','Схема переходов, кликабельный прототип, адаптивные макеты и библиотека компонентов.','Дайте прототип человеку без подсказок. Проверьте, дошёл ли он до цели и понял ли, что делать при ошибке.','Описание аудитории, цель продукта и материалы бренда, если они есть.']
}
export const slugs=Object.keys(directions)
export function Detail({slug}){
 const [name,title,body,scope,check,input]=directions[slug]
 return <section><a href="/services">Все услуги</a><h1>{name}</h1><h2>{title}</h2><p>{body}</p>
 {[[ 'Что подготовим',scope],['Что нужно от вас',input],['Как проверить результат',check]].map(([label,text])=><article key={label}><h3>{label}</h3><p>{text}</p></article>)}
 <a className="btn" href={'/contact?service='+slugs.indexOf(slug)}>Обсудить проект</a></section>
}
function Queue(){
 const stages=['Новые','В работе','Готово']
 const [jobs,set]=useState([0,0,1])
 return <><p>Возьмите заявку в работу и завершите её. Счётчики обновятся сразу.</p>
 <div className="counts">{stages.map((stage,i)=><div key={i}>{stage}<b>{jobs.filter(j=>j===i).length}</b></div>)}</div>
 {['Запись на консультацию','Заказ мебели','Расчёт доставки'].map((label,i)=><div className="job" key={label}><b>{label}</b><span>{stages[jobs[i]]}</span><button className="btn light" onClick={()=>set(jobs.map((j,k)=>k===i?(j+1)%3:j))}>{['Взять в работу','Завершить','Открыть снова'][jobs[i]]}</button></div>)}</>
}
function Split(){
 const [amount,setAmount]=useState('450000'),[share,setShare]=useState(40)
 const part=Math.round(Number(amount)*share/100)
 const fmt=value=>value.toLocaleString('ru-RU')+' ₸'
 return <><p>Измените бюджет и долю дизайнера. Остаток автоматически получит разработчик.</p>
 <label>Бюджет проекта, ₸<input type="text" inputMode="numeric" value={amount} onChange={e=>setAmount(e.target.value.replace(/\D/g,'').slice(0,10))}/></label>
 <div className="counts"><div>Дизайн · {share}%<b>{fmt(part)}</b></div><div>Разработка · {100-share}%<b>{fmt(Number(amount)-part)}</b></div></div>
 <input type="range" aria-label="Доля дизайнера" value={share} onChange={e=>setShare(+e.target.value)}/></>
}
export function Playground(){
 const [tab,set]=useState(0)
 return <section><h1>Попробуйте <em><Decode>в деле</Decode></em></h1><p>Два интерактивных прототипа на тестовых данных. Изменения видны только вам и сбрасываются при перезагрузке.</p>
 <div className="tabs">{['Заявки в CRM','Распределение оплаты'].map((name,i)=><button key={name} aria-pressed={tab===i} onClick={()=>set(i)}>{name}</button>)}</div>
 <div className="play"><div hidden={tab!==0}><Queue/></div><div hidden={tab!==1}><Split/></div></div>
 <a className="btn" href="/contact?service=2">Обсудить свой сервис</a></section>
}
export function Footer({pages,Brand,motion,toggleMotion}){
 const [time,setTime]=useState('')
 useEffect(()=>{
  const clock=new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Almaty',hour:'2-digit',minute:'2-digit'})
  const tick=()=>setTime(clock.format(new Date()))
  tick()
  const timer=setInterval(tick,10000)
  return ()=>clearInterval(timer)
 },[])
 return <footer className="studioFooter"><div className="wrap">
 <div className="directory"><div><Brand/><p>Студия дизайна<br/>и веб-разработки</p></div>
 <div><b>Студия</b>{Object.entries(pages).map(([key,name])=><a href={'/'+key} key={key}>{name}</a>)}</div>
 <div><b>Услуги</b>{slugs.map(key=><a href={'/'+key} key={key}>{directions[key][0]}</a>)}</div>
 <div><b>Связаться</b><a href="/contact">Начать проект</a><span>Казахстан · {time}</span></div></div>
 <div className="footline"><span>© Azat Coding</span><button aria-pressed={!!motion} onClick={toggleMotion}>{motion?"Анимации вкл":"Анимации выкл"}</button><button onClick={()=>window.scrollTo({top:0,behavior:motion?'smooth':'instant'})}>Наверх</button></div></div>
 <div aria-hidden className="wordmark"><span>azat coding</span></div></footer>
}
