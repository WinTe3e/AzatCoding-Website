'use client'
import {useState,useEffect} from 'react'

export const directions = {
 websites:['Сайты для бизнеса','Как превратить визит в заявку','Разрабатываем лендинги и корпоративные сайты. Посетитель сравнивает услуги и выбирает подходящий вариант. Менеджер получает обращение вместе с названием услуги.','Страницы услуг, кейсы, форма связи, аналитика и интеграция с CRM.','Откройте услугу на телефоне и отправьте тестовую заявку. Проверьте, что менеджер видит контакт и выбранную услугу.','Тексты об услугах, примеры работ и доступ к системе, куда поступают заявки.'],
 commerce:['Интернет-магазины','От каталога до оплаты','Создаём интернет-магазины с онлайн-оплатой и доставкой. Покупатель выбирает размер, проверяет наличие и оформляет заказ. Продавец сразу видит состав корзины и способ доставки.','Каталог с фильтрами, карточки товаров, оформление заказа и панель продавца.','Пройдите тестовую покупку. Проверьте стоимость доставки, повторную попытку оплаты и обновление остатков.','Пример выгрузки товаров, правила доставки и доступ к платёжному сервису.'],
 systems:['CRM и веб-сервисы','Один экран для всей команды','Разрабатываем CRM под процессы вашей компании. Заявка из любого филиала попадает в общую очередь. Менеджер берёт её в работу, руководитель видит загрузку и статусы.','Сценарии по ролям, рабочие кабинеты, отчёты и обмен данными с вашими системами.','Создайте тестовое обращение. Войдите с разными ролями и проверьте, кто может прочитать, переназначить и закрыть его.','Обезличенная таблица, список ролей и описание одного типичного рабочего дня.'],
 design:['UX/UI-дизайн','Проверка идеи до разработки','Собираем ключевой путь в Figma. Например, ученик выбирает тему, проходит квиз и видит вопросы, в которых ошибся.','Схема переходов, кликабельный прототип, адаптивные макеты и библиотека компонентов.','Дайте прототип человеку без подсказок. Проверьте, дошёл ли он до цели и понял ли, что делать при ошибке.','Описание аудитории, цель продукта и материалы бренда, если они есть.']
}
export const slugs=Object.keys(directions)
export function Detail({slug}){
 const [name,title,body,scope,check,input]=directions[slug]
 return <section><a href="/services">Все услуги</a><h1>{name}</h1><h2>{title}</h2><p>{body}</p>
 {[[ 'Что подготовим',scope],['Что нужно от вас',input],['Как проверить результат',check]].map(([label,text])=><article key={label}><h3>{label}</h3><p>{text}</p></article>)}
 <a className="btn" href={'/contact?service='+slugs.indexOf(slug)}>Обсудить проект</a></section>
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
