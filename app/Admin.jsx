'use client'
import './admin.css'
import {useIsMobile} from '../hooks/use-mobile'
import {useEffect,useRef,useState} from 'react'
import {BellIcon,LockIcon,CalendarDaysIcon,ChevronRightIcon,CopyIcon,UserRoundIcon,PlusIcon,PencilIcon,ArrowRightIcon,ClockIcon,KeyRoundIcon,LogOutIcon,CodeXmlIcon,LayoutDashboardIcon,ListChecksIcon,UsersIcon,UserPlusIcon,InboxIcon,FolderKanbanIcon,MenuIcon,XIcon,MoonIcon,GlobeIcon} from 'lucide-react'
import {Photo,Skeleton,Brand} from './Studio'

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
 <label>Обложка на главной и в списке проектов<select name="crop" value={crop} onChange={e=>setCrop(e.target.value)}>
 {Object.entries({center:'По центру',top:'По верхнему краю',bottom:'По нижнему краю',left:'По левому краю',right:'По правому краю',contain:'Целиком без обрезки'}).map(([value,label])=><option key={value} value={value}>{label}</option>)}
 </select></label>
 {image&&<Photo src={image} crop={crop} alt="Предпросмотр обложки"/>}
 <label>Полное фото на странице проекта (до 8 МБ)<input type="file" accept={accept} name="fullImage" disabled={useCover} onChange={preview(setFull)}/></label>
 {item?.fullImage?<label><input type="checkbox" name="useCover" checked={useCover} onChange={e=>setUseCover(e.target.checked)}/> Удалить отдельное фото и показывать обложку целиком</label>:<span>Если не выбрать файл, покажем обложку целиком.</span>}
 {photo&&<details><summary>Посмотреть полное фото</summary><Photo full src={photo} alt="Предпросмотр полного фото"/></details>}
 </>
}

function Leads({leads}){
 if(!leads.length)return <p>Пока нет заявок от клиентов.</p>
 return <div className="leadList">{leads.map(l=><article key={l.id} className="lead">
  <div><b>{l.name}</b><p>{l.contact}</p><time>{l.date} UTC</time></div>
  <div><b>{l.category}</b><p>{l.brief}</p></div>
 </article>)}</div>
}
function Projects({list,reload,report}){
 const [busy,setBusy]=useState(false),[published,setPublished]=useState(0)
 async function send(event){
  event.preventDefault()
  const form=event.currentTarget
  const data=new FormData(form)
  const kind=data.get('kind')
  if(kind==='delete'&&!confirm('Удалить проект из портфолио?'))return
  setBusy(true);report('')
  try{
   await request('/api',data)
   if(kind==='project'){form.reset();setPublished(n=>n+1)}
   if(kind!=='delete')form.closest('details').open=false
   await reload()
  }catch(e){report(e.message)}
  finally{setBusy(false)}
 }
 const submit=label=><button className="btn" disabled={busy}>{busy?'Подождите…':label}</button>
 return <>
 <details className="newProject"><summary className="btn"><PlusIcon size={18} aria-hidden="true"/>Добавить проект</summary>
 <form onSubmit={send}><input type="hidden" name="kind" value="project"/>
 <label>Название<input required name="name" maxLength={100}/></label><label>Тип проекта<input required name="category" maxLength={120}/></label>
 <PhotoFields key={published}/>
 {Object.entries({brief:'Задача',solution:'Решение',result:'Результат'}).map(([k,v])=><label key={k}>{v}<textarea name={k} required maxLength={4000}/></label>)}{submit('Опубликовать проект')}</form></details>
 {busy&&list&&<Skeleton type="rows"/>}
 <div hidden={busy&&!!list}>
 {(!list.length?<p>Пока нет опубликованных проектов.</p>:list.map(item=><article className="projectRow" key={item.id}>
 <a className="projectLink" href={'/'+item.id}><Photo src={'/api?image='+item.image} alt="" crop={item.crop}/><span><b>{item.name}</b><span>{item.category}</span></span></a>
 <details><summary>Обложка и полное фото</summary><form onSubmit={send}><input type="hidden" name="kind" value="photos"/><input type="hidden" name="id" value={item.id}/>
 <PhotoFields key={item.image+item.fullImage+item.crop} item={item}/>{submit('Сохранить фото')}</form></details>
 <form className="deleteProject" onSubmit={send}><input type="hidden" name="kind" value="delete"/><input type="hidden" name="id" value={item.id}/><button className="plain" disabled={busy}>Удалить</button></form></article>))}</div>
 </>
}

const tabs={home:'Главная',tasks:'Задания',people:'Команда',mentions:'Уведомления',private:'Задачи админов',access:'Вступление',leads:'Заявки с сайта',projects:'Проекты'}
const tabIcons={home:LayoutDashboardIcon,tasks:ListChecksIcon,people:UsersIcon,mentions:BellIcon,private:LockIcon,access:UserPlusIcon,leads:InboxIcon,projects:FolderKanbanIcon}
function Sidebar({tab,navigate,admin,busy,pendingCount,unread}){
 const mobile=useIsMobile()
 const drawer=useRef(null)
 const [dark,setDark]=useState(()=>document.documentElement.dataset.theme!=='light')
 function toggleTheme(){
  const theme=dark?'light':'dark'
  document.documentElement.dataset.theme=theme
  setDark(!dark)
  try{localStorage.setItem('azat-admin-theme',theme)}catch{}
 }
 const content=<div className="sideBody">
  <div className="sideBrand"><Brand/>
   {mobile&&<button className="workspaceIcon" aria-label="Закрыть меню" onClick={()=>drawer.current.close()}><XIcon/></button>}
  </div>
  <nav aria-label="Разделы кабинета">
   {Object.entries(tabs).slice(0,admin?undefined:4).map(([id,title])=>{
    const Icon=tabIcons[id]
    return <button className="sideAction" key={id} aria-current={tab===id?'page':undefined} disabled={busy}
     onClick={()=>{drawer.current?.close();navigate(id)}}>
     <Icon size={20} aria-hidden="true"/>{title}
     {id==='mentions'&&unread>0&&<span className="sideCount">{unread}</span>}
     {id==='access'&&pendingCount>0&&<span className="sideCount">{pendingCount}</span>}
    </button>
   })}
  </nav>
  <div className="sideBottom">
   <a className="sideAction" href="/"><GlobeIcon size={20} aria-hidden="true"/>На основной сайт</a>
   <button className="sideAction" role="switch" aria-checked={dark} onClick={toggleTheme}>
    <MoonIcon size={20} aria-hidden="true"/>Тёмная тема<span className="themeTrack" aria-hidden="true"/>
   </button>
  </div>
 </div>
 return mobile?<div className="mobileBar">
  <button className="workspaceIcon" aria-label="Открыть меню" aria-haspopup="dialog" onClick={()=>drawer.current.showModal()}><MenuIcon/></button>
  <Brand/>
  <dialog className="sideDrawer" ref={drawer} aria-label="Меню кабинета" onClick={e=>{if(e.target===e.currentTarget)drawer.current.close()}}>{content}</dialog>
 </div>:<aside className="sideBar">{content}</aside>
}
const statuses={open:'Открыта',doing:'В работе',done:'Завершена'}
const date=value=>new Date(value+'T00:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric'})
const errors={503:'Сервис входа временно недоступен. Попробуйте ещё раз.',400:'Проверьте заполнение полей.',401:'Неверная почта или пароль.',403:'Нет доступа. Обновите страницу и войдите снова.',409:'Данные изменились. Обновите страницу.',410:'Ссылка устарела. Попросите администратора создать новую.',429:'Слишком много попыток. Повторите через минуту.'}
async function request(url,data){
 const form=data instanceof FormData
 const res=await fetch(url,data?{method:'POST',headers:{'X-Azat':'1',...(!form&&{'Content-Type':'application/json'})},body:form?data:JSON.stringify(data)}:{cache:'no-store'})
  .catch(()=>{throw Error('Ошибка сети. Попробуйте ещё раз.')})
 if(res.status===401&&data?.action==='activate')throw Error('Для этой почты уже есть аккаунт. Введите его пароль или восстановите доступ.')
 if(res.status===401&&data?.action==='changePassword')throw Error('Неверный текущий пароль.')
 if(!res.ok)throw Error(errors[res.status]||'Не удалось выполнить запрос. Попробуйте ещё раз.')
 return res.json()
}
function Entry({mode,setMode,invite,run,busy,error,firebase,report}){
 const login=mode==='login',activate=mode==='activate',waiting=mode==='waiting',reset=mode==='reset'
 function submit(event){
  event.preventDefault()
  const data=Object.fromEntries(new FormData(event.currentTarget))
  run({action:mode,...data,invite},()=>{
   if(reset)setMode('sent')
   else if(mode==='request')setMode('waiting')
   else location.replace(login?location.pathname+location.search:'/admin')
  })
 }
 return <main className="entry">
  <div className="entryBox">
   <Brand/>
   <div className="entryBody">
    <small>{waiting?<ClockIcon/>:<CodeXmlIcon/>}Команда Azat Coding</small>
    <h1>{{login:'Вход в кабинет',reset:'Восстановление пароля',sent:'Проверьте почту',request:'Запрос доступа',waiting:'Заявка отправлена',activate:'Создайте пароль'}[mode]}</h1>
    {mode==='sent'?<p role="status">Если аккаунт существует, на почту придёт ссылка для смены пароля. Проверьте также папку «Спам».</p>:waiting?<p role="status">Дождитесь одобрения. Администратор передаст вам личную ссылку для создания пароля.</p>:<>
     {mode==='request'&&<p>Укажите имя и рабочую почту. Заявку рассмотрит администратор команды.</p>}
     <form key={mode} onSubmit={submit} method="post">
      {mode==='request'&&<label>Имя<input name="name" autoComplete="name" maxLength={100} required/></label>}
      {!activate&&<label>Email<input type="email" name="email" autoComplete={login?'username':'email'} placeholder="name@example.com" required maxLength={254}/></label>}
      {(login||activate)&&<label>{activate?'Пароль от 12 символов':'Пароль'}<input type="password" name="password" required minLength={activate?12:1} maxLength={256} autoComplete={activate?'new-password':'current-password'}/></label>}
      {error&&<p role="alert">{error}</p>}
      <button className="btn" disabled={busy}>{busy?'Подождите…':login?'Войти':reset?'Отправить ссылку':activate?'Сохранить и войти':'Отправить заявку'}<ArrowRightIcon size={19}/></button>
     </form>
    </>}
    {login&&firebase&&<button type="button" className="plain" disabled={busy} onClick={()=>{report('');setMode('reset')}}>Забыли пароль?</button>}
    <a className="btn light" href={login?'/admin?request':'/admin'}>{login?'Запросить доступ':'Вернуться ко входу'}</a>
   </div>
  </div>
 </main>
}
async function device(){
 const registration=await navigator.serviceWorker?.getRegistration()
 return registration?.pushManager?.getSubscription()
}

function PushSettings({pushKey}){
 const [enabled,setEnabled]=useState(false),[pending,setPending]=useState(true),[error,setError]=useState('')
 const supported='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window
 useEffect(()=>{
  if(!supported)return
  device().then(async sub=>{
   if(sub)setEnabled((await request('/api?team',{action:'device',endpoint:sub.endpoint})).enabled)
  }).catch(()=>setError('Не удалось проверить подписку.')).finally(()=>setPending(false))
 },[supported])
 async function toggle(){
  setPending(true);setError('')
  try{
   if(enabled){
    const sub=await device()
    if(sub){
     await request('/api?team',{action:'unsubscribe',endpoint:sub.endpoint})
     await sub.unsubscribe()
    }
    setEnabled(false)
   }else{
    if(await Notification.requestPermission()!=='granted'){
     setError('Разрешите уведомления в настройках сайта или устройства.')
     return
    }
    await navigator.serviceWorker.register('/push.js')
    const registration=await navigator.serviceWorker.ready
    const subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pushKey})
    await request('/api?team',{action:'subscribe',subscription})
    setEnabled(true)
   }
  }catch{setError('Не удалось изменить подписку. Проверьте разрешения и подключение к сети.')}
  finally{setPending(false)}
 }
 return <section>
  <h2>Уведомления на этом устройстве</h2>
  <p>При упоминании, назначении задачи и за день до дедлайна.</p>
  {supported?<button className="btn" disabled={pending} onClick={toggle}>{enabled?'Отключить уведомления':'Включить уведомления'}</button>:
   <p>В этом браузере push недоступны. На iPhone добавьте сайт на экран «Домой» через «Поделиться» и откройте его с иконки.</p>}
  {error&&<p role="alert">{error}</p>}
 </section>
}

function TaskCard({task,name,onOpen}){
 return <button type="button" className="taskCard" aria-haspopup="dialog" onClick={onOpen}>
  <span className="taskLine"><span className={'state '+task.status}>{statuses[task.status]}</span><ChevronRightIcon size={20} aria-hidden="true"/></span>
  <b>{task.private?'Только админы · ':''}{task.unread?'Новое упоминание · ':''}{task.title}</b>
  <span className="taskMeta">
   <span><UserRoundIcon size={16} aria-hidden="true"/>{name}</span>
   <time dateTime={task.deadline}><CalendarDaysIcon size={16} aria-hidden="true"/>До {date(task.deadline)}</time>
  </span>
 </button>
}
function TaskForm({members,task,run,member,close,restricted}){
 const [ids,setIds]=useState(task?.assignees.filter(id=>members.some(m=>m.id===id))||(member?[member]:[]))
 const details=useRef(null)
 function submit(event){
  event.preventDefault()
  const fields=Object.fromEntries(new FormData(event.currentTarget))
  run({action:'task',id:task?.id,...fields,assignees:ids,private:restricted},close)
 }
 return <form onSubmit={submit}>
  <label>Название<input name="title" required maxLength={160} defaultValue={task?.title}/></label>
  <label>Описание<textarea ref={details} name="details" maxLength={4000} defaultValue={task?.details}/></label>
  <label>Упомянуть в описании<select value="" onChange={e=>{
   const area=details.current
   if(!e.target.value)return
   area.setRangeText(' @'+e.target.value+' ',area.selectionStart,area.selectionEnd,'end')
   area.focus()
  }}><option value="" disabled>@Имя участника</option>
   {members.map(m=><option key={m.id}>{m.name}</option>)}
  </select></label>
  <div>Исполнители · {ids.length}
   <button type="button" className="plain" onClick={()=>setIds(ids.length===members.length?[]:members.map(m=>m.id))}>{ids.length===members.length?'Снять выбор':'Выбрать всех'}</button>
   <div className="assignees">{members.map(m=><label key={m.id}>
    <input type="checkbox" checked={ids.includes(m.id)} onChange={e=>setIds(e.target.checked?[...ids,m.id]:ids.filter(id=>id!==m.id))}/>
    {m.name} {m.department&&'· '+m.department}
   </label>)}</div>
  </div>
  <label>Дедлайн<input type="date" name="deadline" required defaultValue={task?.deadline}/></label>
  <button disabled={!ids.length} className="btn">Сохранить</button>
 </form>
}
function TaskDialog({data,restricted,task,member,run,close,busy,error}){
 const dialog=useRef(null)
 const [editing,setEditing]=useState(!task)
 const {members,user}=data
 const names=members.filter(m=>task?.assignees.includes(m.id)).map(m=>m.name)
 useEffect(()=>{dialog.current.showModal()},[])
 function dismiss(){dialog.current.close()}
 return <dialog className="taskDialog" ref={dialog} aria-labelledby="task-title" onClose={close}
  onCancel={e=>{if(busy)e.preventDefault()}} onClick={e=>{if(!busy&&e.target===e.currentTarget)dismiss()}}>
  <div className="taskBody">
   <div className="taskLine">
    <h2 id="task-title">{editing?(task?'Изменить задачу':'Новая задача'):task.title}</h2>
    <button className="workspaceIcon" aria-label="Закрыть" disabled={busy} onClick={dismiss}><XIcon size={20}/></button>
   </div>
   {error&&<p role="alert">{error}</p>}
   <fieldset disabled={busy}>
    {editing?<TaskForm restricted={restricted} members={members} task={task} member={member} run={run} close={dismiss}/>:<>
     <dl>
      <div><dt>Исполнители</dt><dd>{names.join(', ')}</dd></div>
      <div><dt>Дедлайн</dt><dd><time dateTime={task.deadline}>{date(task.deadline)}</time></dd></div>
      <div><dt id="task-status">Статус</dt><dd>
       {user.admin||task.assignees.includes(user.id)?<select aria-labelledby="task-status" value={task.status} onChange={e=>run({action:'status',id:task.id,status:e.target.value})}>
        {Object.entries(statuses).map(([id,name])=><option key={id} value={id}>{name}</option>)}
       </select>:<span className={'state '+task.status}>{statuses[task.status]}</span>}
      </dd></div>
     </dl>
     <h3>Описание</h3>
     <p className="taskText">{task.details||'Описание не добавлено.'}</p>
     {user.admin&&<div className="taskLine">
      <button className="btn light" onClick={()=>{setEditing(true);dialog.current.scrollTop=0}}><PencilIcon size={16} aria-hidden="true"/>Изменить</button>
      <button className="plain" onClick={()=>confirm('Удалить задачу «'+task.title+'»?')&&run({action:'deleteTask',id:task.id},dismiss)}>Удалить</button>
     </div>}
    </>}
   </fieldset>
  </div>
 </dialog>
}
function Tasks({data,tab,run,busy,error,report}){
 const [member,setMember]=useState(''),[selected,select]=useState(null)
 const [department,setDepartment]=useState(''),[status,setStatus]=useState('')
 const home=tab==='home',mentions=tab==='mentions',restricted=tab==='private'
 const {user}=data
 const members=data.members.filter(m=>!restricted||m.admin||m.id==='owner')
 const tasks=data.tasks.filter(t=>mentions?t.unread!=null:!!t.private===restricted)
 const group=members.filter(m=>!department||m.department===department)
 const visible=tasks.filter(t=>home?t.status!=='done':mentions||
  ((!status||status===t.status)&&t.assignees.some(id=>group.some(m=>m.id===id)&&(!member||member===id))))
 const done=home?tasks.length-visible.length:0
 const current=tasks.find(t=>t.id===selected)
 useEffect(()=>{
  const id=new URLSearchParams(location.search).get('task')
  if(id&&tasks.some(t=>t.id===id)){
   history.replaceState(history.state,'',location.pathname)
   open(id)
  }
 },[])
 function open(id){
  report('');select(id)
  if(tasks.some(t=>t.id===id&&t.unread))run({action:'read',id})
 }
 return <>
  {home?<><div className="progressBox">
   <div><h2>Прогресс команды</h2><span>Открыто {visible.length} · Завершено {done} из {tasks.length}</span></div>
   <strong>{tasks.length?Math.round(done/tasks.length*100):0}%</strong>
   <progress aria-label="Завершено задач" max={tasks.length||1} value={done}/>
  </div>
  <h2>Открытые задачи</h2></>:mentions?<><PushSettings pushKey={data.pushKey}/><h2>Упоминания в задачах</h2></>:<div className="taskTools">
   <label>Отдел<select value={department} onChange={e=>{setDepartment(e.target.value);setMember('')}}>
    <option value="">Все отделы</option>
    {[...new Set(members.map(m=>m.department).filter(Boolean))].map(d=><option key={d}>{d}</option>)}
   </select></label>
   <label>Исполнитель<select value={member} onChange={e=>setMember(e.target.value)}>
    <option value="">Вся команда</option>
    {group.map(m=><option value={m.id} key={m.id}>{m.name}</option>)}
   </select></label>
   <label>Статус<select value={status} onChange={e=>setStatus(e.target.value)}>
    <option value="">Все статусы</option>
    {Object.entries(statuses).map(([id,name])=><option key={id} value={id}>{name}</option>)}
   </select></label>
   <button className="btn light" aria-pressed={member===user.id} onClick={()=>{setDepartment('');setMember(member===user.id?'':user.id)}}>Мои задачи</button>
   {user.admin&&<button className="btn" aria-haspopup="dialog" onClick={()=>open('new')}><PlusIcon size={18} aria-hidden="true"/>Новая задача</button>}
  </div>}
  {!visible.length?<p>{mentions?'Упоминаний пока нет.':home?'Нет открытых задач.':'Задач пока нет.'}</p>:<div className="taskCards">
   {visible.map(t=><TaskCard key={t.id} task={t} name={data.members.filter(m=>t.assignees.includes(m.id)).map(m=>m.name).join(', ')} onOpen={()=>open(t.id)}/>)}
  </div>}
  {(current||selected==='new')&&<TaskDialog data={{members,user}} restricted={restricted||!!current?.private} {...{member,run,busy,error}} task={current} close={()=>open(null)}/>}
 </>
}

function People({data,run}){
 const {members,user,tasks}=data
 const groups=[...new Set(members.map(m=>m.department))]
 function update(e,id){
  e.preventDefault()
  const form=e.currentTarget
  const fields=Object.fromEntries(new FormData(form))
  run({action:'profile',id,...fields,admin:!!fields.admin},()=>{form.closest('details').open=false})
 }
 return <>
  <datalist id="departments">{groups.filter(Boolean).map(d=><option key={d} value={d}/>)}</datalist>
  {groups.map(d=><div className="teamGroup" key={d}>
   <h2>{d||'Без отдела'}</h2>
   {members.filter(m=>m.department===d).map(m=><div key={m.id} className="person">
    <div><div className="personName"><b>{m.name}</b>{!!m.admin&&<span className="state">{m.id==='owner'?'Владелец':'Администратор'}</span>}</div><p>{m.job||'Должность не указана'}</p>{m.email&&<span>{m.email}</span>}</div>
    {(user.owner||user.admin&&!m.admin)&&<details>
     <summary>Редактировать</summary>
     <form onSubmit={e=>update(e,m.id)}>
      <label>Имя<input required name="name" maxLength={100} defaultValue={m.name}/></label>
      <label>Должность<input name="job" maxLength={80} defaultValue={m.job} placeholder="Фронтенд-разработчик"/></label>
      <label>Отдел<input name="department" maxLength={80} defaultValue={d} list="departments" placeholder="Выберите или введите название"/></label>
      {user.owner&&m.id!==user.id&&<label><input type="checkbox" name="admin" defaultChecked={!!m.admin}/> Права администратора</label>}
      <button className="btn">Сохранить</button>
     </form>
     {m.id!==user.id&&(tasks.some(t=>t.assignees.includes(m.id))?<p>Перед отзывом доступа переназначьте задачи участника.</p>:<button className="plain" onClick={()=>confirm('Отозвать доступ для '+m.name+'?')&&run({action:'remove',id:m.id})}>Отозвать доступ</button>)}
    </details>}
   </div>)}
  </div>)}
 </>
}
function Access({pending,run}){
 const [link,setLink]=useState(null)
 async function copy(){
  const input=document.getElementById('invite-link')
  try{
   await navigator.clipboard.writeText(input.value)
   setLink(current=>current?.url===input.value?{...current,copied:true}:current)
  }catch{input.focus();input.select()}
 }
 return <>
  <p>{pending.length?'Проверьте имя и почту. После одобрения отправьте одноразовую ссылку лично участнику.':'Заявок на вступление пока нет.'}</p>
  {pending.map(m=><div key={m.id} className="person">
   <div><b>{m.name}</b><p>{m.email}</p><span>{m.invite_until>Date.now()?'Ссылка создана':m.created+' UTC'}</span></div>
   <div className="actions">
    <button className="btn" onClick={()=>run({action:'approve',id:m.id},result=>setLink({id:m.id,url:location.origin+'/admin#invite='+result.invitation}))}>{m.invite_until>Date.now()?'Новая ссылка':'Одобрить'}</button>
    <button className="btn light" onClick={()=>confirm('Отклонить заявку и отменить приглашение?')&&run({action:'remove',id:m.id})}>Отклонить</button>
   </div>
   {link?.id===m.id&&<div className="inviteLink">
    <label htmlFor="invite-link">Ссылка для {m.email} действует 24 часа</label>
    <input id="invite-link" readOnly value={link.url} onFocus={e=>e.target.select()}/>
    <button className="btn light" onClick={copy}><CopyIcon size={16} aria-hidden="true"/><span aria-live="polite">{link.copied?'Скопировано':'Скопировать'}</span></button>
   </div>}
  </div>)}
 </>
}
function PasswordForm({email,run,report}){
 const [saved,setSaved]=useState(false)
 function submit(event){
  event.preventDefault()
  setSaved(false)
  const form=event.currentTarget
  const {currentPassword,password,confirm}=Object.fromEntries(new FormData(form))
  if(password!==confirm)return report('Новые пароли не совпадают.')
  if(password===currentPassword)return report('Новый пароль должен отличаться от текущего.')
  run({action:'changePassword',currentPassword,password},()=>{
   form.reset()
   setSaved(true)
  })
 }
 return <form method="post" onSubmit={submit} onInput={()=>setSaved(false)}>
  <label>Email<input type="email" autoComplete="username" readOnly value={email}/></label>
  <label>Текущий пароль<input type="password" autoComplete="current-password" name="currentPassword" required maxLength={256}/></label>
  <label>Новый пароль от 12 символов<input type="password" autoComplete="new-password" name="password" required minLength={12} maxLength={256}/></label>
  <label>Повторите новый пароль<input type="password" autoComplete="new-password" name="confirm" required minLength={12} maxLength={256}/></label>
  <button className="btn">Сохранить пароль</button>
  {saved&&<p role="status">Пароль изменён. При следующем входе используйте новый пароль.</p>}
 </form>
}
export default function Admin({section='home'}){
 const [data,setData]=useState(null)
 const tab=data?.user?.admin||['home','people','tasks','mentions','password'].includes(section)?section:'home'
 const [mode,setMode]=useState('login'),[invite,setInvite]=useState('')
 const [busy,setBusy]=useState(false),[error,report]=useState(''),[items,setItems]=useState(null)
 const user=data?.user
 const pendingCount=data?.pending?.filter(m=>!(m.invite_until>Date.now())).length
 useEffect(()=>{
  const manifest=document.createElement('link')
  manifest.rel='manifest';manifest.href='/admin.webmanifest'
  document.head.append(manifest)
  if(location.hash.startsWith('#invite=')){
   setInvite(location.hash.slice(8));setMode('activate')
   setData({user:null})
  }else if(new URLSearchParams(location.search).has('request')){
   setMode('request');setData({user:null})
  }else request('/api?team').then(setData).catch(e=>{report(e.message);setData({user:null})})
  return ()=>manifest.remove()
 },[])
 async function run(payload,after){
  setBusy(true);report('')
  try{
   if(payload.action==='logout')payload.endpoint=(await device().catch(()=>null))?.endpoint
   const result=await request('/api?team',payload)
   after?.(result)
   if(user&&!['logout','changePassword'].includes(payload.action))setData(await request('/api?team'))
  }catch(e){report(e.message)}
  finally{setBusy(false)}
 }
 useEffect(()=>{
  if(!user||busy)return
  let active=true
  const timer=setInterval(async()=>{
   if(document.hidden||document.querySelector('dialog[open]'))return
   try{
    const fresh=await request('/api?team')
    if(active)setData(fresh)
   }catch{/* Retry on the next refresh. */}
  },30000)
  return ()=>{active=false;clearInterval(timer)}
 },[user,busy])
 const endpoint=tab==='leads'?'/api?leads':tab==='projects'?'/api':null
 useEffect(()=>{
  if(!endpoint||!user?.admin)return
  let active=true
  request(endpoint).then(list=>{if(active)setItems(list)}).catch(e=>{if(active)report(e.message)})
  return ()=>{active=false}
 },[endpoint,user?.admin])
 if(!data)return <main className="wrap"><Skeleton type="rows"/></main>
 if(!user)return <Entry firebase={data.firebase} {...{mode,setMode,invite,run,busy,error,report}}/>
 function navigate(next){
  location.assign(next==='home'?'/admin':'/admin-'+next)
 }
 return <div className="workspace">
  <Sidebar unread={data.tasks.filter(t=>t.unread).length} {...{tab,navigate,busy,pendingCount}} admin={user.admin}/>
  <main className="workspaceMain">
   <div className="workspaceTop">
    <h1>{tab==='password'?'Сменить пароль':tabs[tab]}</h1>
    <div className="workspaceUser"><b>{user.name}</b><span>{user.owner?'Владелец':user.admin?'Администратор':'Участник'}</span></div>
    <button className="workspaceIcon passwordButton" disabled={busy} onClick={()=>navigate('password')} aria-label="Сменить пароль" title="Сменить пароль"><KeyRoundIcon size={19}/></button>
    <button className="workspaceIcon" disabled={busy} onClick={()=>run({action:'logout'},()=>location.replace('/admin'))} aria-label="Выйти" title="Выйти"><LogOutIcon size={19}/></button>
   </div>
  {error&&<p role="alert">{error}</p>}
  <fieldset disabled={busy}>
   {tab==='password'&&<PasswordForm email={user.email} run={run} report={report}/>}
   {['home','tasks','mentions','private'].includes(tab)&&<Tasks key={tab} tab={tab} {...{data,run,busy,error,report}}/>}
   {tab==='people'&&<People {...{data,run}}/>}
   {user.admin&&tab==='access'&&<Access pending={data.pending} run={run}/>}
   {user.admin&&endpoint&&(!items?!error&&<Skeleton type="rows"/>:tab==='leads'?<Leads leads={items}/>:<Projects list={items} reload={async()=>setItems(await request('/api'))} report={report}/>)}
  </fieldset>
  </main>
 </div>
}
