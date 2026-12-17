import {origin,pages} from '../seo.mjs'
import {database} from '../database'

export async function GET(){
 const db=await database()
 const {results}=await db.prepare("SELECT id FROM entries WHERE kind='project' ORDER BY created DESC").all()
 const paths=[...Object.keys(pages),...results.map(row=>encodeURIComponent(row.id))]
 const urls=paths.map(page=>`  <url><loc>${origin}/${page}</loc></url>`)
 return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>\n`,{headers:{"Content-Type":"application/xml; charset=utf-8"}})
}
