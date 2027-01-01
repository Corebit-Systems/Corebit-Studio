import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import puppeteer from 'puppeteer';

const origin = process.env.SEO_AUDIT_URL ?? 'http://localhost:3207';
const locales = ['en', 'ru', 'cnr', 'srb', 'sq'];
const plans = [
  { id: 'starter', base: 400, upfront: 360, saving: 40, half: 200 },
  { id: 'business', base: 1200, upfront: 1080, saving: 120, half: 600 },
];
const amount = text => Number(text.replace(/[^0-9]/g, ''));
const cardSelector = plan => '#pricing [data-pricing-plan="' + plan + '"]';
const browser = await puppeteer.launch({headless: true, channel: 'chrome'});
try {
  for (const locale of locales) {
    const dict = JSON.parse(await readFile(new URL('../i18n/dictionaries/' + locale + '.json', import.meta.url)));
    for (const width of [390, 1024, 1440]) {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.setViewport({width, height:900, deviceScaleFactor:1});
      await page.evaluateOnNewDocument(() => localStorage.setItem('cookie_consent_rejected', 'true'));
      await page.setRequestInterception(true);
      page.on('request', req => {
        if (req.url().startsWith(origin) || /^(data|blob):/.test(req.url())) void req.continue();
        else void req.abort();
      });
      async function expectPrices(full) {
        for (const plan of plans) {
          const card = cardSelector(plan.id);
          const value = await page.$eval(card + ' > div:first-child > p:first-of-type', e=>e.innerText);
          assert.equal(amount(value), full ? plan.upfront : plan.base, locale + ' ' + plan.id + ' primary');
          assert.ok(value.startsWith(dict.pricing.price_from));
          const alternate = await page.$eval(card + ' > div:first-child ' + (full ? 's' : 'strong'), e=>e.innerText);
          assert.equal(amount(alternate), full ? plan.base : plan.upfront);
          const savings = await page.$eval(card + ' > div:first-child span.block', e=>e.innerText);
          assert.ok(savings.includes(String(plan.saving)) && savings.includes('10%'));
          const milestones = await page.$$eval(card+' dl dd', es=>es.map(e=>e.innerText));
          assert.deepEqual(milestones.map(amount), full ? [] : [plan.half, plan.half]);
          const rsd = await page.$eval(card,e=>e.innerText.includes('RSD'));
          assert.equal(rsd, locale === 'srb');
        }
        const custom = cardSelector('enterprise');
        assert.equal(await page.$eval(custom+' > div:first-child > p:first-of-type', e=>e.innerText), dict.pricing.custom_price);
        assert.ok((await page.$eval(custom+' > div:first-child',e=>e.innerText)).includes(dict.pricing.custom_payment));
        assert.equal(await page.$(custom+' dl'), null);
        assert.ok(!(await page.$eval(custom+' > div:first-child',e=>e.innerText)).includes('RSD'));
      }
      const response = await page.goto(origin+'/'+locale,{waitUntil:'networkidle0'});
      assert.equal(response.status(),200);
      await page.waitForSelector('#pricing');
      async function expectAlignment() {
        const geometry = await page.$$eval('#pricing [data-pricing-plan]', cards => cards.map(card => ({
          card: card.getBoundingClientRect().top,
          rows: [...card.children].map(child => child.getBoundingClientRect().top),
          bottom: card.getBoundingClientRect().bottom,
        })));
        assert.equal(geometry.length, 3);
        if (width >= 1024) {
          for (const card of geometry.slice(1)) {
            assert.ok(Math.abs(card.card - geometry[0].card) <= 1, 'card top');
            assert.ok(Math.abs(card.bottom - geometry[0].bottom) <= 1, 'card bottom');
            card.rows.forEach((top, index) => assert.ok(Math.abs(top - geometry[0].rows[index]) <= 1, `${locale} ${width} row ${index}: ${top} vs ${geometry[0].rows[index]}`));
          }
        } else {
          assert.ok(geometry[1].card > geometry[0].bottom && geometry[2].card > geometry[1].bottom, 'mobile cards stack');
        }
      }
      const tags = {en:'en',ru:'ru',cnr:'sr-ME',srb:'sr-RS',sq:'sq-AL'};
      const expectedAmount = new Intl.NumberFormat(tags[locale], {style:'currency',currency:'EUR',minimumFractionDigits:0,maximumFractionDigits:0}).format(1200);
      const normalizeCurrency = text=>text.trim().replace(/\s/g,' ');
      assert.equal(normalizeCurrency(await page.$eval('#loss-calculator output', el=>el.innerText)), normalizeCurrency(expectedAmount));
      assert.ok(normalizeCurrency(await page.$eval('#loss-calculator',el=>el.innerText)).includes(normalizeCurrency(dict.roi.result_desc.replace('{amount}',expectedAmount))));
      await expectPrices(false);
      await expectAlignment();
      if (width === 390) {
        await page.$eval('#faq details summary', el=>el.click());
        const faq = await page.$eval('#faq details', e=>e.innerText);
        assert.ok(faq.includes(dict.faq.items[0].a));
      }
      await page.$eval('#pricing button[aria-pressed="false"]', el=>el.click());
      await page.waitForFunction(() => document.querySelector('#pricing button')?.getAttribute('aria-pressed')==='true');
      await expectPrices(true);
      await expectAlignment();
      // Portfolio -> same plan and payment mode in the contact form.
      if (width===390) {
        const href = await page.$eval(cardSelector('business')+' a[href*="/portfolio/"]',e=>e.getAttribute('href'));
        assert.match(href,/plan=business&payment=full/);
        const r = await page.goto(origin+href,{waitUntil:'networkidle0'});
        assert.equal(r.status(),200);
        const a = await page.$$eval('a[href*="#contact"]',es=>es.map(e=>e.getAttribute('href')).find(h=>h.includes('plan=business')&&h.includes('payment=full')));
        assert.ok(a);
        await page.goto(origin+a,{waitUntil:'networkidle0'});
        await page.waitForSelector('#contact');
        assert.ok((await page.$eval('#contact',e=>e.innerText)).includes(dict.pricing.toggle_full));
        await page.$eval(cardSelector('enterprise')+" [data-pricing-quote]",e=>e.click());
        await page.waitForFunction(note=>document.querySelector('#contact')?.innerText.includes(note),{},dict.pricing.custom_payment);
        assert.ok((await page.$eval('#contact',e=>e.innerText)).includes(dict.pricing.tier3.title));
        // Normal click updates the shareable address without navigating away.
        assert.match(page.url(), /plan=enterprise&payment=full/);
        await page.reload({waitUntil:'networkidle0'});
        await page.waitForFunction(title=>document.querySelector('#contact')?.innerText.includes(title),{},dict.pricing.tier3.title);
        // Portable direct quote keeps the selected plan without activating a real submission.
        const quote = await page.$eval(cardSelector('business')+' [data-pricing-quote]', el=>el.href);
        assert.match(quote,/plan=business&payment=full/);
        await page.goto(quote,{waitUntil:'networkidle0'});
        await page.waitForFunction(title=>document.querySelector('#contact')?.innerText.includes(title),{},dict.pricing.tier2.title);
        // Calculator allows no missed bookings and does not claim actual ROI.
        await page.$eval('#roi-lost-clients',el=>{el.focus();});
        await page.keyboard.press('Home');
        await page.waitForFunction(()=>document.querySelector('#roi-lost-clients')?.value==='0');
        const result = await page.$eval('#loss-calculator output',e=>e.innerText.trim());
        assert.equal(amount(result),0);
        assert.ok(!/^[-−]/.test(result), 'zero should not appear as a loss');
      }
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),locale+' overflow');
      assert.deepEqual(errors,[],locale+' page errors');
      await page.close();
      console.log('OK pricing', locale, width);
    }
  }
  const page=await browser.newPage();
  await page.setViewport({width:390,height:900});
  await page.evaluateOnNewDocument(()=>localStorage.setItem('cookie_consent_rejected','true'));
  const resp=await page.goto(origin+'/en/yacht-charter-website-tivat',{waitUntil:'networkidle0'});
  assert.equal(resp.status(),200);
  assert.equal(amount(await page.$eval(cardSelector('starter')+' > div:first-child > p:first-of-type',e=>e.innerText)),400);
  assert.ok((await page.$eval('main',e=>e.innerText)).includes('with 50/50 payments'));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  console.log('OK pSEO pricing');
  await page.close();
} finally { await browser.close(); }
