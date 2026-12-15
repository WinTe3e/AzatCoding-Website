import assert from 'node:assert/strict'
import {globSync,readFileSync,writeFileSync} from 'node:fs'
import {Miniflare} from 'miniflare'

// Serve the public homepage as a static asset. Projects load from /api in the browser.
const root='dist/server'
const config=JSON.parse(readFileSync(root+'/wrangler.json','utf8'))
const files=['index.js',...globSync('**/*.js',{cwd:root}).filter(path=>path!=='index.js')]
const worker=new Miniflare({
 modulesRoot:root,modules:files.map(path=>({type:'ESModule',path:root+'/'+path})),
 compatibilityDate:config.compatibility_date,compatibilityFlags:config.compatibility_flags,
 cf:false
})
try{
 const response=await worker.dispatchFetch('https://example.org/')
 assert.equal(response.status,200)
 const html=await response.text()
 assert.match(html,/<h1[ >]/)
 assert.match(html,/<\/html>/)
 writeFileSync('dist/client/index.html',html)
}finally{
 await worker.dispose()
}
