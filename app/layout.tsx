import './globals.css'
import './story.css'
import './theme.css'
export const metadata={title:'Azat Coding — сайты и веб-сервисы',description:'Проектируем и разрабатываем сайты, интернет-магазины и сервисы для бизнеса в Казахстане.',icons:{icon:'/favicon.svg'}}
export default function Layout({children}:{children: React.ReactNode}){return <html lang="ru" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:"try{document.documentElement.dataset.theme=localStorage.getItem('azat-theme')==='light'?'light':'dark'}catch{}"}}/></head><body>{children}</body></html>}
import './motion.css'
