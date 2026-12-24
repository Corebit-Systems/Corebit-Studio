import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
const origin=process.env.HERO_TEST_URL ?? 'http://127.0.0.1:3218';
const browser=await puppeteer.launch({headless:true,channel:'chrome'});
try {
 for(const [width,height,reduced] of [[1440,900,false],[390,844,false],[390,844,true]]) {
  const context=await browser.createBrowserContext(); const page=await context.newPage();
  await page.setViewport({width,height,deviceScaleFactor:1,isMobile:width<500,hasTouch:width<500});
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}]);
  await page.evaluateOnNewDocument(()=>{localStorage.setItem('cookie_consent_rejected','true'); window.motionEvents=[]; document.addEventListener('animationstart',e=>window.motionEvents.push(e.animationName),true)});
  const c=await page.createCDPSession(); await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions',{offline:false,latency:200,downloadThroughput:180000,uploadThroughput:80000}); await c.send('Emulation.setCPUThrottlingRate',{rate:6});
  let release; const gate=new Promise(r=>release=r); await page.setRequestInterception(true);
  page.on('request',r=>{if(r.resourceType()==='script'&&r.url().startsWith(origin))gate.then(()=>r.continue().catch(()=>{}));else r.continue().catch(()=>{})});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const navigation=page.goto(origin+'/ru',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForSelector('.hero-core-poster img');
  await page.waitForFunction(()=>{const img=document.querySelector('.hero-core-poster img');return img.complete&&img.naturalWidth>0});
  const before=await page.evaluate(()=>({ready:document.querySelector('.hero-artwork').dataset.coreReady,poster:getComputedStyle(document.querySelector('.hero-core-poster')).opacity,old:!!document.querySelector('.hero-artwork-scroll'),gradient:getComputedStyle(document.querySelector('.hero-artwork'),'::after').backgroundImage,overflow:document.documentElement.scrollWidth-innerWidth}));
  assert.equal(before.ready,'false');assert.equal(before.poster,'1');assert.equal(before.old,false);assert.ok(before.overflow<=1);
  await page.screenshot({path:`after-first-${width}-${reduced}.png`});
  release();await navigation;
  if(!reduced){await page.waitForFunction(()=>document.querySelector('.hero-artwork').dataset.coreReady==='true',{timeout:60000});await page.waitForFunction(()=>getComputedStyle(document.querySelector('.hero-core-poster')).opacity==='0');}
  else {await new Promise(r=>setTimeout(r,1000));assert.equal(await page.$eval('.hero-artwork',el=>el.dataset.coreReady),'false');}
  await new Promise(r=>setTimeout(r,1200));
  const after=await page.evaluate(()=>({ready:document.querySelector('.hero-artwork').dataset.coreReady,poster:getComputedStyle(document.querySelector('.hero-core-poster')).opacity,gradient:getComputedStyle(document.querySelector('.hero-artwork'),'::after').backgroundImage,events:window.motionEvents}));
  assert.equal(before.gradient,after.gradient);assert.equal(after.poster,reduced?'1':'0');if(width===390&&!reduced)assert.ok(after.events.includes('mobile-core-settle'));assert.deepEqual(errors,[]);
  await page.screenshot({path:`after-final-${width}-${reduced}.png`}); console.log(JSON.stringify({width,reduced,before,after}));await context.close();
 }
}finally{await browser.close()}
