import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import puppeteer from 'puppeteer';
const socket=createServer();
await new Promise(r=>socket.listen(0,'127.0.0.1',r));
const {port}=socket.address();
await new Promise(r=>socket.close(r));
const origin='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',String(port)],{windowsHide:true,stdio:'ignore'});
let browser;
try {
 for(let n=0;n<120;n++){
  try { if((await fetch(origin+'/en')).ok) break; } catch {}
  if(n===119)throw Error('Local build unavailable');
  await new Promise(r=>setTimeout(r,250));
 }
 browser=await puppeteer.launch({headless:true,channel:'chrome'});
 for(const locale of ['en','ru','cnr','srb','sq']) {
  const raw=await fetch(origin+'/'+locale);
  assert.equal(raw.status,200);
  const html=await raw.text();
  assert.ok(html.includes('process-tab-0'));
  assert.ok(html.includes('https://studio.corebitsystems.io/'+locale));
  for(const width of [320,390,1440]){
   const page=await browser.newPage();
   await page.setViewport({width,height:900,deviceScaleFactor:1});
   const errors=[]; page.on('pageerror',e=>errors.push(e.message));
   await page.evaluateOnNewDocument(()=>localStorage.setItem('cookie_consent_rejected','true'));
   await page.goto(origin+'/'+locale,{waitUntil:'networkidle0'});
   await page.waitForSelector('#development-process [role=tab]');
   assert.ok(await page.$eval('#featured-project', el=>el.getBoundingClientRect().top>=innerHeight-1),'First screen leaks second section: '+locale+' '+width);
   if(locale==='ru'&&(width===390||width===1440)) await page.screenshot({path:'motion-hero-'+width+'.png'});
   await page.evaluate(()=>document.querySelector('#development-process').scrollIntoView({block:'start',behavior:'instant'}));
   assert.equal(await page.$$eval('#development-process [role=tab]',x=>x.length),5);
   for(let n=0;n<5;n++) {
    await page.$eval('#process-tab-'+n,el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    await page.click('#process-tab-'+n);
    await page.waitForFunction(i=>document.querySelector('#process-tab-'+i)?.getAttribute('aria-selected')==='true'&&document.querySelector('[data-motion-stage]')?.getAttribute('data-motion-stage')===String(i)&&!document.querySelector('#process-panel-'+i)?.hidden,{},n);
    assert.equal(await page.$$eval('#development-process [role=tabpanel]:not([hidden])',x=>x.length),1);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow: '+locale+' '+width+' step '+n);
   }
   await page.waitForFunction(()=>[...document.querySelectorAll('[data-motion-stage] img')].length===2&&[...document.querySelectorAll('[data-motion-stage] img')].every(x=>x.complete&&x.naturalWidth>0));
   if(locale==='ru'&&(width===390||width===1440)) {
     await new Promise(r=>setTimeout(r,750));
     await page.screenshot({path:'motion-process-'+width+'.png'});
   }
   await page.focus('#process-tab-4'); await page.keyboard.press('Home');
   await page.waitForFunction(()=>document.activeElement?.id==='process-tab-0'&&document.querySelector('#process-tab-0')?.getAttribute('aria-selected')==='true');
   await page.keyboard.press('ArrowRight'); await page.waitForFunction(()=>document.activeElement?.id==='process-tab-1');
   await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
   await page.click('#process-tab-2');
   assert.equal(await page.$eval('[data-motion-stage] > div:nth-child(2)',el=>getComputedStyle(el).animationName),'none');
   const link='#portfolio a[href="/'+locale+'/portfolio/polako#project-workflow"]';
   await page.waitForSelector(link);
   await page.evaluate(sel=>document.querySelector(sel).scrollIntoView({block:'center',behavior:'instant'}),link);
   await page.waitForFunction(sel=>[...document.querySelectorAll(sel+' img')].length===2&&[...document.querySelectorAll(sel+' img')].every(x=>x.complete&&x.naturalWidth>0),{},link);
   if(locale==='ru'&&(width===390||width===1440)){
     await page.screenshot({path:'motion-portfolio-'+width+'.png'});
   }
   assert.ok(await page.$('a[href="#contact"]'));
   assert.deepEqual(errors,[]);
   await page.close();
  }
  console.log(locale+': 320/390/1440, five stages, keyboard, reduced motion, portfolio passed');
 }
} finally { await browser?.close();server.kill(); }
