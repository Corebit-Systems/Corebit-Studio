import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const origin=process.env.SEO_AUDIT_URL||'http://localhost:3234';
const site='https://studio.corebitsystems.io';
const map=JSON.parse(await readFile(new URL('../i18n/slug-map.json',import.meta.url),'utf8'));
const locales=['en','ru','cnr','srb','sq'];
const priority=new Set(['podgorica_restoran','tivat_restoran','kotor_restoran','herceg_novi_restoran','tivat_sto','budva_sto','kotor_sto','herceg_novi_sto']);
const curated=new Set(['budva_restoran','podgorica_sto']);
const wording={en:['table reservation requests','workshop appointment requests'],ru:['бронирование столиков','запись в мастерскую'],cnr:['rezervaciju stola','termin u radionici'],srb:['rezervaciju stola','termin u radionici'],sq:['rezervim tavoline','takim në servis']};
let checked=0;
for(const locale of locales){
 const items=map.filter(e=>e.id.endsWith('_restoran')||e.id.endsWith('_sto')); assert.equal(items.length,70);
 for (let i=0;i<items.length;i+=8){
  await Promise.all(items.slice(i,i+8).map(async item=>{
   const path=`/${locale}/${item.slugs[locale]}`;
   const r=await fetch(origin+path,{redirect:'manual'}); assert.equal(r.status,200,path);
   const html=await r.text();
   const subtitle=html.match(/<p[^>]*hero-enter-detail[^>]*>([\s\S]*?)<\/p>/)?.[1];
   const description=html.match(/<meta name="description" content="([^"]+)"/)?.[1];
   assert.ok(subtitle&&description,path+' missing copy');
   assert.ok(html.includes(`rel="canonical" href="${site}${path}"`),path+' canonical');
   if(curated.has(item.id)||priority.has(item.id)){
    assert.ok(html.includes('id="service-answer-title"')&&html.includes('id="service-quote-title"'),path+' missing intent/brief');
   }
   if(!curated.has(item.id)){
    const phrase=wording[locale][item.id.endsWith('_sto')?1:0];
    assert.ok(subtitle.includes(phrase),path+' missing industry-specific subtitle');
    assert.ok(description.includes(phrase),path+' missing industry-specific metadata');
   }
   checked++;
  }));
 }
 console.log('PASS',locale,items.length,'restaurant and workshop pages');
}
assert.equal(checked,350);console.log('PASS 350 routes, including 40 priority and 10 existing curated intent/quote pages');
