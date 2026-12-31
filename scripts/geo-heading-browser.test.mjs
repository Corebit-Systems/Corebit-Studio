import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
const origin=process.env.SEO_AUDIT_URL||'http://localhost:3233';
const browser=await puppeteer.launch({headless:true,channel:'chrome'});
try{
 for(const width of [390,1440]){
   const page=await browser.newPage(); await page.setViewport({width,height:900});
   for(const path of ['/en/bar','/ru/belgrade','/sq/tirana','/cnr/bosnia_herzegovina','/srb/north_macedonia']){
    const response=await page.goto(origin+path,{waitUntil:'domcontentloaded'}); assert.equal(response.status(),200,path);
    const result=await page.evaluate(()=>{const h=document.querySelector('h1'); const c=document.querySelector('a[href="#contact"]');return {heading:h?.textContent?.trim(),fits:document.documentElement.scrollWidth<=innerWidth+1,cta:!!c&&!!document.getElementById('contact')};});
    assert.ok(result.heading&&result.fits&&result.cta,JSON.stringify({path,width,result}));
    console.log('PASS browser',width,path);
   }
   await page.close();
 }
}finally{await browser.close();}
