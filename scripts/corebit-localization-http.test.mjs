import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const origin=process.env.COREBIT_TEST_URL || 'http://127.0.0.1:3198';
const readJson=relative=>JSON.parse(readFileSync(new URL(relative,import.meta.url),'utf8'));
const locales={
  en:['Free technical resource','Download free checklist','Change language'],
  ru:['Бесплатный технический материал','Скачать бесплатный чек-лист','Изменить язык'],
  cnr:['Besplatan tehnički materijal','Preuzmite besplatnu kontrolnu listu','Promijeni jezik'],
  srb:['Besplatan tehnički materijal','Preuzmite besplatnu kontrolnu listu','Promeni jezik'],
  sq:['Material teknik falas','Shkarkoni listën falas','Ndrysho gjuhën'],
};
const slugMap=readJson('../i18n/slug-map.json');
const paths=['','/portfolio/polako','/portfolio/umami-bistro','/portfolio/shift-drive','/portfolio/aura-wellness','/portfolio/cupertino-roast','/privacy-policy','/cookie-policy','/terms-of-service','/services/website-development','/services/web-app-development','/services/ai-integration','/services/data-automation','/services/website-redesign','/services/booking-system-development'];
function flatten(value,prefix=''){return value&&typeof value==='object'?Object.entries(value).flatMap(([k,v])=>flatten(v,`${prefix}.${k}`)):[prefix];}
const english=flatten(readJson('../i18n/dictionaries/en.json'));
const cases=[];
const englishPortfolioLeaks=['Coffee Shop & Café','Automotive Service Center','Restaurant & Bistro','Beauty Salon & Wellness Center','Online orders increased 3×','All service bookings now come through','Live table map with SVG is brilliant','Step-by-step booking reduced no-shows'];
for(const [locale,expected] of Object.entries(locales)){
 const d=readJson(`../i18n/dictionaries/${locale}.json`);
 const keys=new Set(flatten(d));assert.ok(english.every(key=>keys.has(key)),`${locale}: missing dictionary entries`);
 for(const p of new Set([...paths,...slugMap.flatMap(x=>x.slugs[locale]?['/'+x.slugs[locale]]:[])]))cases.push({locale,p,expected});
 cases.push({locale,p:'/portfolio/i18n-test-missing',expected,title:d.not_found.title});
}
let checked=0;
for(let i=0;i<cases.length;i+=8){await Promise.all(cases.slice(i,i+8).map(async ({locale,p,expected,title})=>{
 const url=origin+'/'+locale+p;const r=await fetch(url);const html=await r.text();
 assert.equal(r.status,title?404:200,url);
 if(title)assert.ok(html.includes(title),`${url}: 404 language`);
 else{assert.ok(html.includes(`aria-label="${expected[2]}"`),`${url}: localized language switcher`);if(!p)for(const label of expected)assert.ok(html.includes(label),`${url}: missing ${label}`);}
 if(locale!=='en'&&p.startsWith('/portfolio/')&&!title){const visible=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');for(const phrase of englishPortfolioLeaks)assert.ok(!visible.includes(phrase),`${url}: English review leak: ${phrase}`);}
 assert.ok(!html.includes('Free Technical Resource')&&!html.includes('Download Free Blueprint'),`${url}: old English labels`);
 checked++;
}));}
console.log(`PASS ${checked} localized HTTP routes and all five dictionary key sets`);
