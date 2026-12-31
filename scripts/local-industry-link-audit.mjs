import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const base = process.env.SEO_AUDIT_URL || 'http://localhost:3000';
const map = JSON.parse(await readFile(new URL('../i18n/slug-map.json',import.meta.url),'utf8'));
const cityIds = ['podgorica','tivat','budva','kotor','herceg_novi'];
const locales = ['en','ru','cnr','srb','sq'];
const types = ['restoran','hoteli','rent_a_car','sto','salon','nekretnine','charter','klinike','ciscenje','transferi'];
function route(id,locale) {
  const slug = map.find(entry => entry.id === id)?.slugs[locale];
  assert.ok(slug, 'Missing mapped route: '+id+' '+locale);
  return '/'+locale+'/'+slug;
}
function anchors(html) {
  const nav=html.match(/<nav aria-labelledby="local-industry-links-title"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(nav, 'Localized industry navigation absent');
  return [...nav.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);
}
async function page(path){
 const r=await fetch(base+path,{redirect:'manual'});
 assert.equal(r.status,200,path);
 const html=await r.text();
 assert.ok(html.includes('https://studio.corebitsystems.io'+path),path+' missing canonical');
 return html;
}
let count=0;
for(const locale of locales) {
 for(const city of cityIds) {
  const parent=route(city,locale);
  const children=types.map(type=>route(city+'_'+type,locale));
  const html=await page(parent);
  assert.deepEqual(new Set(anchors(html)),new Set(children),parent);
  await Promise.all(children.map(async child=>assert.deepEqual(anchors(await page(child)),[parent],child)));
  count+=children.length+1;
 }
 console.log('PASS local clusters',locale);
}
assert.equal(count,275);
console.log('Verified reciprocal local industry navigation on',count,'routes.');
