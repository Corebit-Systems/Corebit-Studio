import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = p => readFile(new URL(p, import.meta.url), 'utf8');
const locales = ['en', 'ru', 'cnr', 'srb', 'sq'];
const serviceKeys = ['rent', 'sto', 'restoran', 'salon', 'nekretnine', 'hoteli', 'charter', 'klinike', 'ciscenje', 'transferi'];
const place = id => {
  const parts = id.split('_');
  const index = parts.findIndex(part => serviceKeys.includes(part));
  return index > 0 ? parts.slice(0, index).join('_') : id;
};
const dictionaries = {};
for (const locale of locales) dictionaries[locale] = JSON.parse(await read('../i18n/dictionaries/' + locale + '.json'));
const routes = JSON.parse(await read('../i18n/slug-map.json'));

test('every configured regional route has a localized service tagline', () => {
  let checked = 0;
  for (const locale of locales) {
    const dict = dictionaries[locale];
    assert.match(dict.automation.seo_tagline, /\{geo\.where\}/);
    for (const route of routes) {
      if (!route.slugs[locale]) continue;
      const target = place(route.id);
      const geo = dict.geo[target];
      assert.ok(geo?.where, locale + '/' + route.slugs[locale]);
      const label = dict.automation.seo_tagline.replace('{geo.where}', geo.where);
      assert.ok(label.includes(geo.where));
      assert.ok(!label.includes('{geo.where}'));
      checked++;
    }
  }
  assert.ok(checked >= 1500, 'checked all sitemap locales: ' + checked);
  console.log('Regional tagline combinations:', checked);
});

test('regional and home routes replace the geographic placeholder before rendering', async () => {
  for (const path of ['../app/[locale]/page.tsx','../app/[locale]/[...slug]/page.tsx']) {
    const code = await read(path);
    assert.ok(code.includes('.replace(/{(?:geo\\.)?where}/g, activeGeo.where)'));
    assert.ok(code.includes('<AutomationModules dict={dict.automation} locale={locale} />'));
  }
});

const origin = process.env.COREBIT_TEST_URL?.replace(/\/$/, '');
test('HTTP smoke test: Croatia and Sarajevo in their five language versions', {skip: !origin}, async () => {
  const check = [];
  for (const locale of locales) {
    const dict = dictionaries[locale];
    for (const target of ['croatia','sarajevo']) {
      for (const id of [target, target + '_restoran']) {
        const entry = routes.find(route => route.id === id);
        assert.ok(entry);
        const url = origin + '/' + locale + '/' + entry.slugs[locale];
        check.push({url, label: dict.automation.seo_tagline.replace('{geo.where}', dict.geo[target].where), geo: dict.geo[target].name, base: id === target});
      }
    }
  }
  for (let i=0; i<check.length; i+=4) await Promise.all(check.slice(i,i+4).map(async ({url,label,geo,base}) => {
    const res = await fetch(url);
    assert.equal(res.status, 200, url);
    const html = await res.text();
    const section = html.match(/<section[^>]+id="modules"[^>]*>[\s\S]*?<\/section>/)?.[0];
    assert.ok(section?.includes(label), url + ' localized automation block');
    assert.doesNotMatch(section, /\{geo\.where\}/);
    const ld = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
      .map(m => { try {return JSON.parse(m[1])} catch {return {}} })
      .find(data => data['@type'] === 'Service');
    assert.equal(ld?.areaServed, geo, url + ' Service area');
    if (base) assert.equal(ld?.name, label, url + ' Service name');
  }));
  console.log('Live regional pages:', check.length);
});
