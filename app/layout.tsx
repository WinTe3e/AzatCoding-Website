import './globals.css'
import './story.css'
import './theme.css'
export const metadata={title:'Azat Coding — сайты и веб-сервисы',description:'Проектируем и разрабатываем сайты, интернет-магазины и сервисы для бизнеса в Казахстане.',icons:{icon:'/favicon.svg'}}
export default function Layout({children}:{children: React.ReactNode}){return <html lang="ru" suppressHydrationWarning><head>
<link rel="apple-touch-icon" href="/azat-192.png"/>
<link rel="preload" as="font" type="font/woff2" href="/files/manrope-cyrillic-wght-normal.woff2" crossOrigin="anonymous"/>
<script dangerouslySetInnerHTML={{__html:"try{const admin=location.pathname==='/admin'||location.pathname==='/admin/'||location.pathname.startsWith('/admin-');document.documentElement.dataset.theme=((admin&&localStorage.getItem('azat-admin-theme'))||localStorage.getItem('azat-theme'))==='light'?'light':'dark'}catch{}"}}/></head><body>{children}</body></html>}
import './motion.css'
