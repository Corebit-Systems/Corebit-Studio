import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const origin=process.env.SEO_AUDIT_URL||'http://localhost:3233';
const map=JSON.parse(await readFile(new URL('../i18n/slug-map.json',import.meta.url),'utf8'));
const locales=['en','ru','cnr','srb','sq'];
function normalize(html){ return html.replace(/<[^>]+>/g,'').replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#x27;',"'").replaceAll('&#39;',"'").replace(/\s+/g,' ').trim(); }
for(const locale of locales){
 const dict=JSON.parse(await readFile(new URL(`../i18n/dictionaries/${locale}.json`,import.meta.url),'utf8'));
 const entries=map.filter(e=>Object.hasOwn(dict.geo,e.id)); assert.equal(entries.length,35);
 const headings=new Set();
 for(const item of entries){
  const path=`/${locale}/${item.slugs[locale]}`;
  const r=await fetch(origin+path,{redirect:'manual'}); assert.equal(r.status,200,path);
  const html=await r.text();
  const h1=[...html.matchAll(/<h1(?:\s[^>]*)?>([\s\S]*?)<\/h1>/g)]; assert.equal(h1.length,1,path);
  const heading=normalize(h1[0][1]);
  const title=normalize(html.match(/<title>([\s\S]*?)<\/title>/)?.[1]??'').replace(/ \| Corebit Studio$/,'');
  assert.equal(heading,title,path+' mismatched title/H1');
  assert.ok(!headings.has(heading),path+' duplicate H1'); headings.add(heading);
 }
 console.log('PASS',locale,headings.size,'unique geo headings matching titles');
}
console.log('PASS all 175 city/country pages');
