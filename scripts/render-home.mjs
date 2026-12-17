import {sections} from '../app/admin-tabs.mjs'
import assert from 'node:assert/strict'
import {globSync,readFileSync,writeFileSync} from 'node:fs'
import {Miniflare} from 'miniflare'

// Only public shells are rendered here. Projects and admin data load in the browser.
const root='dist/server'
const config=JSON.parse(readFileSync(root+'/wrangler.json','utf8'))
const files=['index.js',...globSync('**/*.js',{cwd:root}).filter(path=>path!=='index.js')]
const worker=new Miniflare({
 modulesRoot:root,modules:files.map(path=>({type:'ESModule',path:root+'/'+path})),
 compatibilityDate:config.compatibility_date,compatibilityFlags:config.compatibility_flags,
 cf:false
})
try{
 for(const page of ['','projects','services','process','about','contact','demo','websites','commerce','systems','design','admin',...sections.map(id=>'admin-'+id)]){
  const response=await worker.dispatchFetch('https://example.org/'+page)
  assert.equal(response.status,200)
  const html=await response.text()
  assert.match(html,/<main[ >]/)
  assert.match(html,/<\/html>/)
  if(!page||page==='projects')assert.match(html,/class="skeleton grid"/)
  writeFileSync('dist/client/'+(page||'index')+'.html',html)
 }
}finally{
 await worker.dispose()
}
