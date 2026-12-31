import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const origin = process.env.SEO_AUDIT_URL || 'http://localhost:3232';
const canonical = 'https://studio.corebitsystems.io';
const map = JSON.parse(await readFile(new URL('../i18n/slug-map.json', import.meta.url), 'utf8'));
const locales = ['en','ru','cnr','srb','sq'];
const commercialIds = ['website-development', 'web-app-development', 'ai-integration', 'data-automation', 'website-redesign', 'booking-system-development'];
const invalidIds = ['not-an-existing-service', 'https://example.invalid/secret', 'booking-system-development&private=not-a-source'];
const ids = ['podgorica_restoran','tivat_hoteli','budva_rent_a_car','kotor_sto','herceg_novi_transferi','montenegro_restoran','budva_restoran','podgorica_sto','tivat','belgrade'];
function getContactLinks(html){
  assert.ok(html.includes('id="contact"'), 'Missing contact section');
  const links = [...html.matchAll(/href="([^"]+)"/g)].map(m=>m[1].replaceAll('&amp;','&'));
  return [links.find(x=>x.startsWith('https://wa.me/')&&x.includes('text=')),links.find(x=>x.startsWith('mailto:')&&x.includes('body='))];
}
for(const locale of locales){
  for (const id of ids){
    const path = `/${locale}/${map.find(x=>x.id===id).slugs[locale]}`;
    const response=await fetch(origin+path); assert.equal(response.status,200,path);
    const html=await response.text();
    const header = html.match(/<header\b[^>]*>([\s\S]*?)<\/header>/)?.[1];
    const footer = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1];
    assert.ok(header?.includes('href="#contact"'), 'local header must keep source: ' + path);
    assert.ok(footer?.includes('href="#contact"'), 'local footer must keep source: ' + path);
    assert.ok(!footer?.includes('href="/' + locale + '#contact"'), 'generic footer bypass: ' + path);
    const links=getContactLinks(html);
    assert.ok(links.every(Boolean),path);
    for(const [i,link] of links.entries()) assert.ok(new URL(link).searchParams.get(i?'body':'text').endsWith(canonical+path),path);
  }
  for (const id of commercialIds) {
    const path = `/${locale}/services/${id}`;
    const source = await fetch(origin + path);
    assert.equal(source.status, 200, path);
    const html = await source.text();
    const href = `/${locale}?landingService=${id}#contact`;
    const actual = [...html.matchAll(/href="([^"]+)"/g)].map(m => m[1]);
    assert.equal(actual.filter(link => link === href).length, 4, path);
    const header = html.match(/<header\b[^>]*>([\s\S]*?)<\/header>/)?.[1];
    const footer = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1];
    assert.ok(header?.includes('href="' + href + '"'), 'missing contextual header CTA: ' + path);
    assert.ok(footer?.includes('href="' + href + '"'), 'missing contextual footer CTA: ' + path);
    assert.ok(!actual.includes('/' + locale + '#contact'), 'generic CTA bypasses context: ' + path);
    const response = await fetch(origin + href);
    assert.equal(response.status, 200, href);
    const targetHtml = await response.text();
    assert.ok(targetHtml.includes(`rel="canonical" href="${canonical}/${locale}"`), href);
    const targetFooter = targetHtml.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1];
    assert.ok(targetFooter?.includes('href="#contact"'), 'footer must preserve existing service query: ' + href);
    for (const [i, link] of getContactLinks(targetHtml).entries())
      assert.ok(new URL(link).searchParams.get(i ? 'body' : 'text').endsWith(canonical + path), href);
  }
  for (const id of invalidIds) {
    const response = await fetch(origin + '/' + locale + '?landingService=' + encodeURIComponent(id));
    assert.equal(response.status, 200);
    assert.ok(getContactLinks(await response.text()).every(link => link && !decodeURIComponent(link).includes(canonical + '/' + locale)), id);
  }
  // Duplicate parameters are an array, not a valid single service identifier.
  const duplicate = await fetch(origin + '/' + locale + '?landingService=website-development&landingService=booking-system-development');
  assert.ok(getContactLinks(await duplicate.text()).every(link => link && !decodeURIComponent(link).includes(canonical + '/' + locale)), 'duplicate source');
  const home = await fetch(origin+'/'+locale);
  assert.equal(home.status,200);
  assert.ok(getContactLinks(await home.text()).every(link=>link && !decodeURIComponent(link).includes(canonical+'/'+locale)));
  for (const path of [`/${locale}/privacy-policy`, `/${locale}/portfolio/polako`]) {
    const page = await fetch(origin + path);
    assert.equal(page.status, 200, path);
    const footer = (await page.text()).match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1];
    assert.ok(footer?.includes('href="/' + locale + '#contact"'), 'unchanged generic footer: ' + path);
  }
  console.log('PASS landing contact context',locale);
}
console.log('PASS 50 city/industry pages with local header/footer and attributed drafts, 30 commercial service pages with four contextual CTAs and target pairs, 20 rejected query cases, 5 unchanged home pages and 10 unchanged policy/portfolio pages; no form submissions.');
