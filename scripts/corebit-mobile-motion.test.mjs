import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
const origin=process.env.MOTION_TEST_URL ?? 'http://localhost:3211';
const baseline=process.env.MOTION_BASELINE_URL;
const browser=await puppeteer.launch({headless:true,channel:'chrome'});
const scenarios=[[320,false],[390,false],[430,false],[390,true],[1440,false]];
async function measure(url,verify){
 const output=[];
 for(const [width,reduced] of scenarios){
  const context=await browser.createBrowserContext();
  const page=await context.newPage();
  const mobile=width<500;
  const height=width===320?740:width===390?844:width===430?932:900;
  await page.setViewport({width,height,deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
  await page.setCacheEnabled(false);
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}]);
  await page.evaluateOnNewDocument(()=>{
    localStorage.setItem('cookie_consent_rejected','true');
    window.motionEvents=[];window.largestPaint=0;window.shiftScore=0;
    document.addEventListener('animationstart',e=>window.motionEvents.push(e.animationName),true);
    new PerformanceObserver(l=>{for(const e of l.getEntries())window.largestPaint=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});
    new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.shiftScore+=e.value}).observe({type:'layout-shift',buffered:true});
  });
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const response=await page.goto(url+'/ru',{waitUntil:'networkidle0'});assert.equal(response.status(),200);
  await new Promise(r=>setTimeout(r,900));
  const info=await page.evaluate(()=>({
    viewport:innerHeight, featured:Math.round(document.querySelector('#featured-project').getBoundingClientRect().top),
    overflow:document.documentElement.scrollWidth-innerWidth, coreReady:document.querySelector('.hero-artwork').getAttribute('data-core-ready'),
    titleOpacity:getComputedStyle(document.querySelector('h1')).opacity,
    lcpMs:Math.round(window.largestPaint),cls:Number(window.shiftScore.toFixed(4)),
    jsBytes:performance.getEntriesByType('resource').filter(r=>r.name.startsWith(location.origin)&&r.name.includes('.js')).reduce((a,r)=>a+r.transferSize,0),
    domMs:Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd),
    events:[...window.motionEvents],
  }));
  assert.ok(info.featured>=info.viewport-1,'Hero no longer owns first screen');
  assert.ok(info.overflow<=1,'Horizontal overflow');
  assert.equal(info.titleOpacity,'1','Headline must remain visible');
  if(verify){
   if(mobile&&!reduced){
    assert.ok(info.events.includes('mobile-core-settle'),'No mobile core entrance');
    const y0=await page.$eval('.hero-core',el=>getComputedStyle(el).getPropertyValue('--mobile-core-offset'));
    await page.evaluate(()=>window.scrollTo({top:240,behavior:'instant'}));
    await new Promise(r=>setTimeout(r,180));
    const y1=await page.$eval('.hero-core',el=>getComputedStyle(el).getPropertyValue('--mobile-core-offset'));
    assert.notEqual(y0,y1,'No mobile scroll-linked movement');
    await page.$eval('[data-mobile-visual]',el=>el.scrollIntoView({behavior:'instant',block:'center'}));
    await page.waitForFunction(()=>document.querySelector('[data-mobile-visual]')?.getAttribute('data-mobile-visual')==='visible');
    await page.waitForFunction(()=>window.motionEvents.includes('mobile-portfolio-arrive'));
    await page.$eval('#process-tab-2',el=>el.scrollIntoView({behavior:'instant',block:'center'}));
    await page.tap('#process-tab-2');
    await page.waitForFunction(()=>document.querySelector('#process-tab-2')?.getAttribute('aria-selected')==='true'&&!document.querySelector('#process-panel-2')?.hidden);
   }else{
    assert.ok(!info.events.includes('mobile-core-settle'));
    await page.$eval('[data-mobile-visual]',el=>el.scrollIntoView({behavior:'instant',block:'center'}));
    await new Promise(r=>setTimeout(r,250));
    assert.ok(!(await page.evaluate(()=>window.motionEvents)).includes('mobile-portfolio-arrive'));
    if(reduced){
      assert.equal(info.coreReady,'false','Reduced motion must not autoplay the core');
      assert.ok(!info.events.some(x=>['ping','pulse','bounce','hero-enter','mobile-core-settle'].includes(x)),'Reduced motion must not autoplay decorative attention effects');
    }
   }
   assert.deepEqual(errors,[]);
  }
  console.log(JSON.stringify({variant:verify?'candidate':'baseline',width,reduced,...info}));
  if(verify&&width===390&&!reduced){
   await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
   await new Promise(r=>setTimeout(r,250));
   await page.screenshot({path:'mobile-motion-390.png'});
  }
  output.push({width,reduced,...info});
  await context.close();
 }
 return output;
}
try{
 const before=baseline?await measure(baseline,false):null,after=await measure(origin,true);
 if(before)console.log(JSON.stringify({mobileColdJsDelta:after.filter(x=>x.width<500&&!x.reduced).map(x=>({width:x.width,bytes:x.jsBytes-before.find(b=>b.width===x.width&&!b.reduced).jsBytes}))}));
}finally{await browser.close()}
