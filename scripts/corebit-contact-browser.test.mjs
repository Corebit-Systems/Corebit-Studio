import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
const origin=process.env.COREBIT_BRIEF_URL??'http://127.0.0.1:3196';
const browser=await puppeteer.launch({channel:'chrome',headless:true});
const localeCopy={
 en:{cookie:'Privacy & cookies',reject:'Reject optional'},
 ru:{cookie:'Конфиденциальность и cookie',reject:'Отклонить'},
 cnr:{cookie:'Privatnost i kolačići',reject:'Odbij opcione'},
 srb:{cookie:'Privatnost i kolačići',reject:'Odbij opcione'},
 sq:{cookie:'Privatësia dhe cookies',reject:'Refuzo opsionalet'}
};
try {
 for(const [locale,copy] of Object.entries(localeCopy)) {
  for(const width of [320,1440]) {
   const context=await browser.createBrowserContext();const page=await context.newPage();await page.setViewport({width,height:900});
   await page.setRequestInterception(true);
   let submitAttempts=0;let actionHeader='';
   page.on('request', async req=>{
    if(req.url().startsWith(origin) && req.method()==='POST'){
     submitAttempts++;actionHeader=req.headers()['next-action']??'';
     return req.abort();
    }
    return req.url().startsWith(origin)||req.url().startsWith('data:')||req.url().startsWith('blob:')?req.continue():req.abort();
   });
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   let response=await page.goto(origin+'/'+locale,{waitUntil:'domcontentloaded'});assert.equal(response?.status(),200);
   await page.waitForFunction(label=>Array.from(document.querySelectorAll('h3')).some(x=>x.textContent===label),{},copy.cookie);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'cookie layout overflow '+locale+' '+width);
   const reject=await page.evaluateHandle(label=>Array.from(document.querySelectorAll('button')).find(x=>x.textContent?.trim()===label),copy.reject);
   await reject.asElement().click();
   await page.waitForFunction(()=>localStorage.getItem('cookie_consent_rejected')==='true');
   assert.ok(await page.$('#studio-about-title'));
   assert.ok(await page.$('footer a[href^="mailto:corebitstudio@corebitsystems.io"]'));
   assert.ok(await page.$('footer a[href^="https://wa.me/"]'));
   await page.$eval('[data-project-brief]',el=>el.scrollIntoView({behavior:'instant'}));
   await page.click('[data-project-brief] button[aria-expanded]');
   await page.waitForSelector('[data-brief-niche]');
   assert.ok(await page.$eval('[data-brief-next]',el=>el.disabled));
   await page.select('[data-brief-niche]',await page.$eval('[data-brief-niche] option:nth-child(2)',el=>el.value));
   await page.waitForFunction(()=>document.querySelector('[data-brief-next]')?.disabled===false);
   await page.$eval('[data-brief-next]',el=>el.scrollIntoView({block:'center',behavior:'instant'}));
   await page.click('[data-brief-next]');
   await page.waitForFunction(n=>document.querySelector('[data-project-brief] [aria-live=polite]')?.textContent.includes(String(n)),{},2);
   await page.waitForSelector('[data-brief-choice]');
   await page.click('[data-brief-choice="0"]');
   await page.waitForFunction(()=>document.querySelector('[data-brief-next]')?.disabled===false);
   await page.$eval('[data-brief-next]',el=>el.scrollIntoView({block:'center',behavior:'instant'}));
   await page.click('[data-brief-next]');
   await page.waitForFunction(n=>document.querySelector('[data-project-brief] [aria-live=polite]')?.textContent.includes(String(n)),{},3);
   await page.waitForSelector('[data-brief-choice]');
   await page.click('[data-brief-choice="1"]');
   await page.waitForFunction(()=>document.querySelector('[data-brief-next]')?.disabled===false);
   await page.$eval('[data-brief-next]',el=>el.scrollIntoView({block:'center',behavior:'instant'}));
   await page.click('[data-brief-next]');
   await page.waitForFunction(()=>document.querySelector('[data-project-brief] [aria-live=polite]')?.textContent.includes('4'));
   await page.waitForSelector('[data-brief-site]');
   await page.type('[data-brief-site]','not a url');
   assert.ok(await page.$eval('[data-brief-next]',el=>el.disabled));
   await page.$eval('[data-brief-site]',el=>{el.focus();el.setSelectionRange(0,el.value.length);});
   await page.keyboard.type('https://example.invalid/');
   await page.type('[data-brief-notes]','Local browser test (not sent)');
   await page.$eval('[data-brief-next]',el=>el.scrollIntoView({block:'center',behavior:'instant'}));
   await page.click('[data-brief-next]');
   await page.waitForSelector('[data-brief-summary]');
   assert.ok(await page.$eval('[data-brief-summary]',el=>el.textContent.includes('https://example.invalid/')));
   assert.equal(await page.$$eval('[data-brief-whatsapp]',els=>els.length),0);
   await page.click('[data-brief-consent]');
   assert.match(await page.$eval('[data-brief-whatsapp]',el=>el.getAttribute('href')), /^https:\/\/wa\.me\//);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'brief layout overflow '+locale+' '+width);
   await page.click('[data-brief-complete]');
   await page.waitForFunction(()=>document.querySelector('#message').value.includes('Local browser test'));
   assert.ok(await page.$eval('#message',el=>el.value.includes('https://example.invalid/')));
   assert.equal(submitAttempts,0,'draft entry must not submit');
   if(locale==='en'&&width===1440){
    await page.type('#name','Browser Test');
    await page.type('#email','local-test@example.invalid');
    assert.ok(await page.$eval('#gdpr-consent',el=>!el.checked));
    await page.click('#gdpr-consent');
    const v=await page.$eval('#contact form',f=>Object.fromEntries(new FormData(f)));
    assert.equal(v.consent,'accepted');assert.equal(v.email,'local-test@example.invalid');assert.match(v.message,/Local browser test/);
    await page.click('#contact form button[type=submit]');
    for(let i=0;!submitAttempts&&i<50;i++)await new Promise(r=>setTimeout(r,100));
    assert.equal(submitAttempts,1,'contact action should submit only after explicit form consent');
    assert.ok(actionHeader,'intercepted Next Server Action; FormData verified above');
   }
   assert.ok(!await page.evaluate(()=>/telegram/i.test(document.body.innerText)||Array.from(document.querySelectorAll('a')).some(a=>/t\.me\//i.test(a.href))));
   for(const route of ['privacy-policy','terms-of-service']){
    response=await page.goto(origin+'/'+locale+'/'+route,{waitUntil:'domcontentloaded'});
    assert.equal(response?.status(),200);
    assert.ok(!await page.evaluate(()=>/telegram/i.test(document.querySelector('main')?.innerText??document.body.innerText)),locale+' '+route);
   }
   assert.deepEqual(errors,[],locale+' '+width);
   console.log('OK contact brief, cookie and legal',locale,width);
   await context.close();
  }
 }
} finally {await browser.close();}
