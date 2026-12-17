import {sections} from '../app/admin-tabs.mjs'
import {origin,pages} from '../app/seo.mjs'
import assert from 'node:assert/strict'
import {globSync,readFileSync,writeFileSync} from 'node:fs'
import {Miniflare} from 'miniflare'

// Only public shells are rendered here. Project lists and admin data load in the browser.
const root='dist/server'
const config=JSON.parse(readFileSync(root+'/wrangler.json','utf8'))
const files=['index.js',...globSync('**/*.js',{cwd:root}).filter(path=>path!=='index.js')]
const worker=new Miniflare({
 modulesRoot:root,modules:files.map(path=>({type:'ESModule',path:root+'/'+path})),
 compatibilityDate:config.compatibility_date,compatibilityFlags:config.compatibility_flags,
 d1Databases:['DB'],cf:false
})
try{
 const demo=await worker.dispatchFetch(origin+'/demo',{redirect:'manual'})
 assert.equal(demo.status,308)
 assert.equal(demo.headers.get('location'),'/services')
 const db=await worker.getD1Database('DB')
 await db.exec(readFileSync('drizzle/0001.sql','utf8').trim())
 const id=crypto.randomUUID(),lead=crypto.randomUUID()
 const data=JSON.stringify({name:'Test project',brief:'Test brief',image:id})
 await db.prepare("INSERT INTO entries(id,kind,data) VALUES (?,'project',?),(?,'lead','{}')").bind(id,data,lead).run()
 const sitemap=await worker.dispatchFetch(origin+'/sitemap.xml')
 assert.match(sitemap.headers.get('content-type'),/application\/xml/)
 const xml=await sitemap.text()
 assert.ok(xml.includes(origin+'/'+id)&&!xml.includes(lead))
 const project=await worker.dispatchFetch(origin+'/'+id,{headers:{'User-Agent':'Twitterbot'}})
 const body=await project.text()
 assert.ok(body.includes('<h1>Test project</h1>')&&body.includes('<title>Test project'))
 assert.equal((await worker.dispatchFetch(origin+'/'+lead,{headers:{'User-Agent':'Twitterbot'}})).status,404)
 for(const page of [...Object.keys(pages),'admin',...sections.map(id=>'admin-'+id)]){
  // Ask vinext to include metadata in the initial head instead of streaming it later.
  const response=await worker.dispatchFetch(origin+'/'+page,{headers:{'User-Agent':'Twitterbot'}})
  assert.equal(response.status,200)
  const html=await response.text()
  assert.match(html,/<main[ >]/)
  assert.match(html,/<\/html>/)
  const head=html.split('</head>')[0]
  if(Object.hasOwn(pages,page)){
   assert.equal(html.match(/<h1[ >]/g)?.length,1,page)
   assert.equal(head.match(/<title>/g)?.length,1,page)
   assert.ok(head.includes(`rel="canonical" href="${origin}/${page}"`),page)
   assert.ok(head.includes(pages[page][1]),page)
   assert.ok(!html.includes('href="/demo"'))
  }else assert.ok(head.includes('noindex'),page)
  if(!page||page==='projects')assert.match(html,/class="skeleton grid"/)
  writeFileSync('dist/client/'+(page||'index')+'.html',html)
 }
}finally{
 await worker.dispose()
}
