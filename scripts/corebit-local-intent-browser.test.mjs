import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
const origin=process.env.SEO_AUDIT_URL ?? 'http://localhost:3198';
const browser=await puppeteer.launch({headless:true,channel:'chrome'});
try {
 for(const width of [390,1440]){
  const page=await browser.newPage(); await page.setViewport({width,height:900});
  await page.evaluateOnNewDocument(()=>localStorage.setItem('cookie_consent_rejected','true'));
  for(const [route,phrase] of [
   ['/en/yacht-charter-website-tivat','What should a yacht charter website include?'],
   ['/ru/sajt-stomatologii-podgorica','Как организовать запись на приём через сайт клиники?'],
   ['/en/portfolio/polako','Published site snapshot, 24 December 2026'],
   ['/en','Workshop visit scheduling'],
  ]){
   const errors=[];const listener=e=>errors.push(e.message);page.on('pageerror',listener);
   const res=await page.goto(origin+route,{waitUntil:'networkidle0'});assert.equal(res.status(),200,route);
   assert.ok((await page.$eval('main',el=>el.innerText)).includes(phrase),route);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route);
   assert.deepEqual(errors,[],route);
   page.off('pageerror',listener); console.log('PASS',width,route);
  }
  await page.close();
 }
}finally{await browser.close()}
