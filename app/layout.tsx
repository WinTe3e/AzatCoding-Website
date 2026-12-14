import './globals.css'
import './story.css'
import './theme.css'
import './motion.css'
import Decode from './Decode'
export const metadata={title:'Azat Coding — сайты и веб-сервисы',description:'Проектируем и разрабатываем сайты, интернет-магазины и сервисы для бизнеса в Казахстане.',icons:{icon:'/favicon.svg'}}

const beforePaint = `
try {
  const root = document.documentElement
  root.dataset.theme = localStorage.getItem('azat-theme') === 'light' ? 'light' : 'dark'
  if (!sessionStorage.getItem('azat-intro')) {
    sessionStorage.setItem('azat-intro', '1')
    if (localStorage.getItem('azat-motion') !== 'off' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.dataset.intro = 'true'
    }
  }
} catch {}
`

function Intro(){
 return <div className="boot" aria-hidden="true">
  <div className="boot-field">
   {Array.from({length:96},(_,i)=><span key={i} style={{
    left:(i%12+.15+(i*37%67)/100)*100/12+'%',
    top:(Math.floor(i/12)+.1+(i*53%79)/100)*12.5+'%',
    animationDelay:-(i*137%970)+'ms'
   }}/>)}
  </div>
  <div className="boot-title">
   <Decode>AZAT CODING</Decode>
   <div className="boot-meter"/>
   <div className="boot-label"><span>[</span><Decode>DOWNLOAD</Decode><span>]</span></div>
  </div>
 </div>
}

export default function Layout({children}:{children: React.ReactNode}){
 return <html lang="ru" suppressHydrationWarning>
  <head><script dangerouslySetInnerHTML={{__html:beforePaint}}/></head>
  <body><Intro/>{children}</body>
 </html>
}
