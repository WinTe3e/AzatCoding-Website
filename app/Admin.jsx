'use client'
import './admin.css'
import {useIsMobile} from '../hooks/use-mobile'
import {useEffect,useRef,useState} from 'react'
import {CalendarDaysIcon,ChevronRightIcon,CopyIcon,UserRoundIcon,PlusIcon,PencilIcon,ArrowRightIcon,ClockIcon,KeyRoundIcon,LogOutIcon,CodeXmlIcon,LayoutDashboardIcon,ListChecksIcon,UsersIcon,UserPlusIcon,InboxIcon,FolderKanbanIcon,MenuIcon,XIcon,MoonIcon,GlobeIcon} from 'lucide-react'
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

const tabs={home:'Главная',tasks:'Задания',people:'Команда',access:'Вступление',leads:'Заявки с сайта',projects:'Проекты'}
const tabIcons={home:LayoutDashboardIcon,tasks:ListChecksIcon,people:UsersIcon,access:UserPlusIcon,leads:InboxIcon,projects:FolderKanbanIcon}
function Sidebar({tab,navigate,admin,busy,pendingCount}){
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
   {Object.entries(tabs).slice(0,admin?6:3).map(([id,title])=>{
    const Icon=tabIcons[id]
    return <button className="sideAction" key={id} aria-current={tab===id?'page':undefined} disabled={busy}
     onClick={()=>{drawer.current?.close();navigate(id)}}>
     <Icon size={20} aria-hidden="true"/>{title}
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
   else location.replace('/admin')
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
function TaskCard({task,name,onOpen}){
 return <button type="button" className="taskCard" aria-haspopup="dialog" onClick={onOpen}>
  <span className="taskLine"><span className={'state '+task.status}>{statuses[task.status]}</span><ChevronRightIcon size={20} aria-hidden="true"/></span>
  <b>{task.title}</b>
  <span className="taskMeta">
   <span><UserRoundIcon size={16} aria-hidden="true"/>{name}</span>
   <time dateTime={task.deadline}><CalendarDaysIcon size={16} aria-hidden="true"/>До {date(task.deadline)}</time>
  </span>
 </button>
}
function TaskForm({members,task,run,member,close}){
 function submit(event){
  event.preventDefault()
  const fields=Object.fromEntries(new FormData(event.currentTarget))
  run({action:'task',id:task?.id,...fields},close)
 }
 return <form onSubmit={submit}>
  <label>Название<input name="title" required maxLength={160} defaultValue={task?.title}/></label>
  <label>Описание<textarea name="details" maxLength={4000} defaultValue={task?.details}/></label>
  <label>Исполнитель<select name="member" defaultValue={task?.member||member} required><option value="" disabled>Выберите участника</option>
   {members.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}
  </select></label>
  <label>Дедлайн<input type="date" name="deadline" required defaultValue={task?.deadline}/></label>
  <button className="btn">Сохранить</button>
 </form>
}
function TaskDialog({data,task,member,run,close,busy,error}){
 const dialog=useRef(null)
 const [editing,setEditing]=useState(!task)
 const {members,user}=data
 const assignee=members.find(m=>m.id===task?.member)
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
    {editing?<TaskForm members={members} task={task} member={member} run={run} close={dismiss}/>:<>
     <dl>
      <div><dt>Исполнитель</dt><dd>{assignee?.name||'Без исполнителя'}</dd></div>
      <div><dt>Дедлайн</dt><dd><time dateTime={task.deadline}>{date(task.deadline)}</time></dd></div>
      <div><dt id="task-status">Статус</dt><dd>
       {user.admin||user.id===task.member?<select aria-labelledby="task-status" value={task.status} onChange={e=>run({action:'status',id:task.id,status:e.target.value})}>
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
function Tasks({data,home,run,busy,error,report}){
 const [member,setMember]=useState(''),[selected,select]=useState(null)
 const {members,user,tasks}=data
 const people=Object.fromEntries(members.map(m=>[m.id,m.name]))
 const visible=tasks.filter(t=>home?t.status!=='done':!member||t.member===member)
 const done=home?tasks.length-visible.length:0
 const current=tasks.find(t=>t.id===selected)
 function open(id){report('');select(id)}
 return <>
  {home?<><div className="progressBox">
   <div><h2>Прогресс команды</h2><span>Открыто {visible.length} · Завершено {done} из {tasks.length}</span></div>
   <strong>{tasks.length?Math.round(done/tasks.length*100):0}%</strong>
   <progress aria-label="Завершено задач" max={tasks.length||1} value={done}/>
  </div>
  <h2>Открытые задачи</h2></>:<div className="taskTools">
   <label>Исполнитель<select value={member} onChange={e=>setMember(e.target.value)}>
    <option value="">Вся команда</option>
    {members.map(m=><option value={m.id} key={m.id}>{m.name}</option>)}
   </select></label>
   {user.admin&&<button className="btn" aria-haspopup="dialog" onClick={()=>open('new')}><PlusIcon size={18} aria-hidden="true"/>Новая задача</button>}
  </div>}
  {!visible.length?<p>{home?'Нет открытых задач.':'Задач пока нет.'}</p>:<div className="taskCards">
   {visible.map(t=><TaskCard key={t.id} task={t} name={people[t.member]||'Без исполнителя'} onOpen={()=>open(t.id)}/>)}
  </div>}
  {(current||selected==='new')&&<TaskDialog {...{data,member,run,busy,error}} task={current} close={()=>open(null)}/>}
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
     {m.id!==user.id&&(tasks.some(t=>t.member===m.id)?<p>Перед отзывом доступа переназначьте задачи участника.</p>:<button className="plain" onClick={()=>confirm('Отозвать доступ для '+m.name+'?')&&run({action:'remove',id:m.id})}>Отозвать доступ</button>)}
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
export default function Admin(){
 const [data,setData]=useState(null),[tab,setTab]=useState('home')
 const [mode,setMode]=useState('login'),[invite,setInvite]=useState('')
 const [busy,setBusy]=useState(false),[error,report]=useState(''),[items,setItems]=useState(null)
 const user=data?.user
 const pendingCount=data?.pending?.filter(m=>!(m.invite_until>Date.now())).length
 useEffect(()=>{
  if(location.hash.startsWith('#invite=')){
   setInvite(location.hash.slice(8));setMode('activate')
   setData({user:null})
  }else if(new URLSearchParams(location.search).has('request')){
   setMode('request');setData({user:null})
  }else request('/api?team').then(setData).catch(e=>{report(e.message);setData({user:null})})
 },[])
 async function run(payload,after){
  setBusy(true);report('')
  try{
   const result=await request('/api?team',payload)
   after?.(result)
   if(user&&!['logout','changePassword'].includes(payload.action))setData(await request('/api?team'))
  }catch(e){report(e.message)}
  finally{setBusy(false)}
 }
 const endpoint=tab==='leads'?'/api?leads':tab==='projects'?'/api':null
 useEffect(()=>{
  if(!endpoint||!user?.admin)return
  let active=true
  request(endpoint).then(list=>{if(active)setItems(list)}).catch(e=>{if(active)report(e.message)})
  return ()=>{active=false}
 },[endpoint,user?.admin])
 if(!data)return <main className="wrap"><Skeleton type="rows"/></main>
 if(!user)return <Entry firebase={data.firebase} {...{mode,setMode,invite,run,busy,error,report}}/>
 async function navigate(next){
  if(next===tab&&next==='projects')return
  setBusy(true);report('')
  try{
   const fresh=await request('/api?team')
   setData(fresh)
   if(next===tab&&next==='leads')setItems(await request('/api?leads'))
   else if(next!==tab)setItems(null)
   setTab(fresh.user?.admin||['home','tasks','people','password'].includes(next)?next:'home')
   if(next!==tab)window.scrollTo(0,0)
  }catch(e){report(e.message)}
  finally{setBusy(false)}
 }
 return <div className="workspace">
  <Sidebar {...{tab,navigate,busy,pendingCount}} admin={user.admin}/>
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
   {(tab==='home'||tab==='tasks')&&<Tasks key={tab} home={tab==='home'} {...{data,run,busy,error,report}}/>}
   {tab==='people'&&<People {...{data,run}}/>}
   {user.admin&&tab==='access'&&<Access pending={data.pending} run={run}/>}
   {user.admin&&endpoint&&(!items?!error&&<Skeleton type="rows"/>:tab==='leads'?<Leads leads={items}/>:<Projects list={items} reload={async()=>setItems(await request('/api'))} report={report}/>)}
  </fieldset>
  </main>
 </div>
}
