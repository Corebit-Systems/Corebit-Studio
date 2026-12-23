import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
const origin = process.env.SEO_AUDIT_URL ?? 'http://localhost:3198';
const browser = await puppeteer.launch({headless:true,channel:'chrome'});
try {
 for(const width of [390,1440]) {
  const page = await browser.newPage();
  await page.setViewport({width,height:900,deviceScaleFactor:1});
  await page.evaluateOnNewDocument(() => localStorage.setItem('cookie_consent_rejected','true'));
  const cases = [
   ['/ru',async () => {
    await page.$eval('#faq',el=>el.scrollIntoView({behavior:'instant'}));
    await page.click('#faq details summary');
    assert.ok(await page.$eval('#faq details',el=>el.open && el.innerText.includes('360') && el.innerText.includes('1 080')));
   }],
   ['/en/portfolio/umami-bistro',async () => {
    assert.match(await page.$eval('main', el=>el.innerText), /Interactive demo/);
    assert.doesNotMatch(await page.$eval('main', el=>el.innerText), /Client Reviews|Revenue from online reservations grew by 40%/);
   }],
   ['/en/portfolio/polako',async () => {
    const txt=await page.$eval('#project-workflow',el=>el.innerText);
    assert.ok(txt.includes('98/100')&&txt.includes('100/100')&&txt.includes('15,000+'));
    assert.ok(await page.$('a[href="https://www.mypolako.app/"]'));
   }],
   ['/cnr/services/website-development',async () => {
    assert.ok(await page.$('a[href="/cnr/kotor"]'));
    assert.ok(await page.$('a[href="/cnr/podgorica"]'));
   }],
  ];
  for(const [path,check] of cases) {
   const errors=[]; const listener=e=>errors.push(e.message); page.on('pageerror',listener);
   const response=await page.goto(origin+path,{waitUntil:'networkidle0'});
   assert.equal(response.status(),200,path);
   await check();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' layout overflow');
   assert.deepEqual(errors,[],path);
   page.off('pageerror',listener);
   console.log('OK browser',width,path);
  }
  await page.close();
 }
} finally {await browser.close();}
