import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';

const origin = process.env.COREBIT_BRIEF_URL ?? 'http://127.0.0.1:3196';
const browser = await puppeteer.launch({ channel: 'chrome', headless: true });
const routes = {
  en: 'restaurant-website-podgorica',
  ru: 'restoran-sajt-podgorica',
  cnr: 'restoran-sajt-podgorica',
  srb: 'izrada-sajta-restoran-podgorica',
  sq: 'webfaqe-restorant-podgorica',
};

try {
  for (const [locale, slug] of Object.entries(routes)) {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844 });
    await page.evaluateOnNewDocument(() => localStorage.setItem('cookie_consent_rejected', 'true'));
    await page.setRequestInterception(true);
    let submits = 0;
    page.on('request', request => {
      if (request.method() !== 'GET') { submits++; return request.abort(); }
      return request.url().startsWith(origin) || request.url().startsWith('data:') || request.url().startsWith('blob:') ? request.continue() : request.abort();
    });
    const path = '/' + locale + '/' + slug;
    const canonical = 'https://studio.corebitsystems.io' + path;
    const response = await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
    assert.equal(response?.status(), 200, path);
    await page.waitForSelector('#contact');
    const quote = 'a[href*="plan=business"][href*="#contact"]';
    await page.$eval(quote, el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.click(quote);
    const genericLink = '#contact a[data-whatsapp-source="contact_form"]:not([data-brief-whatsapp])';
    await page.waitForFunction(() => location.search.includes('plan=business'));
    const generic = await page.$eval(genericLink, el => new URL(el.href).searchParams.get('text'));
    const context = generic.split('\n').slice(-3);
    assert.equal(context.at(-1), canonical);
    const brief = '[data-project-brief]';
    await page.$eval(brief, el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.click(brief + ' button[aria-expanded]');
    await page.waitForSelector('[data-brief-niche]');
    await page.select('[data-brief-niche]', await page.$eval('[data-brief-niche] option:nth-child(2)', el => el.value));
    for (let step = 1; step <= 3; step++) {
      await page.$eval('[data-brief-next]', el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.click('[data-brief-next]');
      await page.waitForFunction(n => document.querySelector('[data-project-brief] [aria-live=polite]')?.textContent.includes(String(n)), {}, step + 1);
      if (step < 3) {
        await page.waitForSelector('[data-brief-choice="0"]');
        await page.click('[data-brief-choice="0"]');
      }
    }
    await page.type('[data-brief-notes]', 'Synthetic QA draft - not sent');
    await page.click('[data-brief-next]');
    await page.waitForSelector('[data-brief-summary]');
    const preview = await page.$eval('[data-brief-summary]', el => el.innerText);
    assert.ok(preview.endsWith(context.join('\n')), locale + ' context missing from preview');
    assert.equal(await page.$$eval('[data-brief-whatsapp]', els => els.length), 0);
    await page.click('[data-brief-consent]');
    const share = await page.$eval('[data-brief-whatsapp]', el => new URL(el.href).searchParams.get('text'));
    assert.equal(share, preview, locale + ' draft differs from preview');
    assert.ok(share.includes('Synthetic QA draft - not sent'));
    await page.click('[data-brief-complete]');
    await page.waitForFunction(() => document.querySelector('#message').value.includes('Synthetic QA draft - not sent'));
    assert.ok(!(await page.$eval('#message', el => el.value)).includes(canonical), locale + ' duplicated context in form text');
    assert.equal((await page.$eval(genericLink, el => new URL(el.href).searchParams.get('text'))), generic);
    assert.equal(submits, 0, 'No inquiry submitted');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.close();
    console.log('PASS', locale, 'consent, brief preview, draft, and existing form context');
  }
} finally {
  await browser.close();
}
