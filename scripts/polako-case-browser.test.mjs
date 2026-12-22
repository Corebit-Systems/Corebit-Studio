import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import puppeteer from 'puppeteer';
import fs from 'node:fs';
const locales=['en','ru','cnr','srb','sq'];
const socket=createServer();
await new Promise(r=>socket.listen(0,'127.0.0.1',r));
const {port}=socket.address();
await new Promise(r=>socket.close(r));
const origin='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',String(port)],{windowsHide:true,stdio:'ignore'});
let browser;
try{
 for(let n=0;n<100;n++){
  try{if((await fetch(origin+'/en')).ok)break}catch{}
  if(n===99)throw Error('Local build unavailable');
  await new Promise(r=>setTimeout(r,250));
 }
 browser=await puppeteer.launch({headless:true,channel:'chrome'});
 const sitemap=await (await fetch(origin+'/sitemap.xml')).text();
 for(const locale of locales){
  const path='/'+locale+'/portfolio/polako';
  const d=JSON.parse(fs.readFileSync('i18n/dictionaries/'+locale+'.json','utf8'));
  const raw=await fetch(origin+path);
  assert.equal(raw.status,200);
  const html=await raw.text();
  assert.ok(html.includes('https://studio.corebitsystems.io'+path));
  assert.ok(sitemap.includes('https://studio.corebitsystems.io'+path));
  for(const lang of locales)assert.ok(html.includes('https://studio.corebitsystems.io/'+lang+'/portfolio/polako'));
  for(const width of [320,1440]){
   const page=await browser.newPage();
   await page.setViewport({width,height:900,deviceScaleFactor:1});
   const errors=[];page.on('pageerror',e=>errors.push(page.url()+' '+width+' '+e.message));
   await page.goto(origin+'/'+locale,{waitUntil:'domcontentloaded'});
   await page.waitForSelector('#portfolio a[href="'+path+'#project-workflow"]');
   const link=await page.$('#portfolio a[href="'+path+'#project-workflow"]');
   assert.ok(link);
   if(width===1440){
    await page.click('#portfolio button[aria-haspopup="dialog"]');
    await page.waitForSelector('dialog[open]');
    assert.equal(await page.$eval('dialog[open] h2',el=>el.textContent),'POLAKO');
    assert.ok(await page.$('dialog[open] a[href="'+path+'#project-workflow"]'));
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
   }
   await page.goto(origin+path,{waitUntil:'networkidle0'});
   await page.waitForSelector('#polako-title');
   assert.equal(await page.$eval('h1',el=>el.textContent.trim()),'POLAKO');
   assert.equal(await page.$eval('#polako-title',el=>el.textContent),d.portfolio_page.polako_case.heading);
   assert.equal(await page.$eval('#polako-architecture-title',el=>el.textContent),d.portfolio_page.polako_case.architecture.title);
   assert.ok((await page.$eval('#project-workflow',el=>el.textContent)).includes('€15,000+'));
   assert.ok((await page.$eval('[aria-labelledby="polako-architecture-title"]',el=>el.textContent)).includes(d.portfolio_page.polako_case.architecture.items[5][0]));
   assert.ok(await page.$('#project-workflow a[href="https://www.mypolako.app/"]'));
   assert.ok(await page.$('#project-workflow a[href*="pagespeed.web.dev/analysis"]'));
   assert.ok(await page.$('#project-workflow a[href*="example=polako"]'));
   assert.ok(await page.evaluate(()=>[...document.querySelectorAll('#project-workflow img')].every(img=>img.complete&&img.naturalWidth>0)));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow: '+path+' at '+width);
   assert.deepEqual(errors,[]);
   if(process.env.POLAKO_CASE_SCREENSHOTS==='1'&&locale==='en'&&width===1440)await page.screenshot({path:'polako-case-local-desktop.png',fullPage:true});
   if(process.env.POLAKO_CASE_SCREENSHOTS==='1'&&locale==='ru'&&width===320)await page.screenshot({path:'polako-case-local-mobile.png',fullPage:true});
   await page.close();
  }
  console.log(locale+' portfolio card, gallery, case, sitemap, desktop and 320px passed');
 }
} finally{await browser?.close();server.kill()}
