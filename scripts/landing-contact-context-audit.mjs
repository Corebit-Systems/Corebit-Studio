import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const origin = process.env.SEO_AUDIT_URL || 'http://localhost:3232';
const canonical = 'https://studio.corebitsystems.io';
const map = JSON.parse(await readFile(new URL('../i18n/slug-map.json', import.meta.url), 'utf8'));
const locales = ['en','ru','cnr','srb','sq'];
const ids = ['podgorica_restoran','tivat_hoteli','budva_rent_a_car','kotor_sto','herceg_novi_transferi'];
function getContactLinks(html){
  assert.ok(html.includes('id="contact"'), 'Missing contact section');
  const links = [...html.matchAll(/href="([^"]+)"/g)].map(m=>m[1].replaceAll('&amp;','&'));
  return [links.find(x=>x.startsWith('https://wa.me/')&&x.includes('text=')),links.find(x=>x.startsWith('mailto:')&&x.includes('body='))];
}
for(const locale of locales){
  for (const id of ids){
    const path = `/${locale}/${map.find(x=>x.id===id).slugs[locale]}`;
    const response=await fetch(origin+path); assert.equal(response.status,200,path);
    const links=getContactLinks(await response.text());
    assert.ok(links.every(Boolean),path);
    for(const [i,link] of links.entries()) assert.ok(new URL(link).searchParams.get(i?'body':'text').endsWith(canonical+path),path);
  }
  const home = await fetch(origin+'/'+locale);
  assert.equal(home.status,200);
  assert.ok(getContactLinks(await home.text()).every(link=>link && !decodeURIComponent(link).includes(canonical+'/'+locale)));
  console.log('PASS landing contact context',locale);
}
console.log('PASS 25 commercial pages and 5 unchanged home pages; no form submissions.');
