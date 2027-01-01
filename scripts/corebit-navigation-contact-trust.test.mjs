import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read=p=>readFile(new URL(p, import.meta.url),'utf8');
const locales={"en":["Services","Projects","Calls (Montenegro)","WhatsApp (Bulgarian number)"],"ru":["Услуги","Проекты","Звонки (Черногория)","WhatsApp (болгарский номер)"],"cnr":["Usluge","Projekti","Pozivi (Crna Gora)","WhatsApp (bugarski broj)"],"srb":["Usluge","Projekti","Pozivi (Crna Gora)","WhatsApp (bugarski broj)"],"sq":["Shërbimet","Projektet","Telefonata (Mali i Zi)","WhatsApp (numër bullgar)"]};
test('navigation and existing contact methods are clearly labelled in every locale',async()=>{
  const contact=await read('../content/studioContact.ts');
  assert.ok(contact.includes('+382 68 914 816'));
  assert.ok(contact.includes('+359 88 290 5657'));
  const labels=await read('../i18n/interfaceCopy.ts');
  for(const [locale,[services,projects,phone,whatsapp]] of Object.entries(locales)){
    const d=JSON.parse(await read('../i18n/dictionaries/'+locale+'.json'));
    assert.equal(d.nav.services, services);
    assert.equal(d.nav.portfolio, projects);
    assert.ok(labels.includes(JSON.stringify(phone)));
    assert.ok(labels.includes(JSON.stringify(whatsapp)));
    assert.deepEqual([d.pricing.tier1.price,d.pricing.tier2.price,d.pricing.tier3.price],[400,1200,null]);
  }
  const footer=await read('../components/Footer.tsx');
  assert.ok(footer.includes('contactCopy.phoneCalls'));
  assert.ok(footer.includes('contactCopy.whatsAppNumber'));
  assert.ok(footer.includes('studioContact.telephone') && footer.includes('studioContact.whatsappUrl'));
});

test('language disclosure supports Escape, focus-out, and selected language semantics',async()=>{
  const switcher=await read('../components/LangSwitcher.tsx');
  assert.ok(switcher.includes("event.key !== 'Escape' || !isOpen"));
  assert.ok(switcher.includes('triggerRef.current?.focus()'));
  assert.ok(switcher.includes('!event.currentTarget.contains(event.relatedTarget)'));
  assert.ok(switcher.includes('aria-controls={isOpen ? menuId : undefined}'));
  assert.ok(switcher.includes('id={menuId}'));
  assert.ok(switcher.includes("aria-current={currentLocale === loc.code ? 'true' : undefined}"));
});

test('mobile navigation closes on Escape and desktop breakpoint, restoring scroll through existing state',async()=>{
  const header=await read('../components/Header.tsx');
  assert.ok(header.includes("event.key !== 'Escape' || event.defaultPrevented"));
  assert.ok(header.includes('menuTriggerRef.current?.focus()'));
  assert.ok(header.includes("window.matchMedia('(min-width: 768px)')"));
  assert.ok(header.includes("desktop.removeEventListener('change', closeOnDesktop)"));
  assert.ok(header.includes('aria-controls={isOpen ? mobileMenuId : undefined}'));
});

test('mobile menu reserves real consent banner space without changing consent choices', async () => {
  const header = await read('../components/Header.tsx');
  const banner = await read('../components/CookieBanner.tsx');
  assert.ok(header.includes('h-[calc(100dvh-var(--cookie-banner-clearance,0px))]'));
  assert.ok(banner.includes('new ResizeObserver(update)'));
  assert.ok(banner.includes("root.style.removeProperty('--cookie-banner-clearance')"));
  assert.ok(banner.includes('max-h-[50dvh] md:max-h-none'));
  assert.ok(banner.includes('onClick={handleReject}') && banner.includes('onClick={handleAccept}'));
});

test('collapsed review form cannot receive focus and disclosure restores focus', async () => {
  const reviews = await read('../components/ReviewsAccordion.tsx');
  assert.ok(reviews.includes("inert={!isFormOpen || status === 'success'}"));
  assert.ok(reviews.includes('aria-controls="review-submission"'));
  assert.ok(reviews.includes('(isFormOpen ? reviewCloseRef : reviewTriggerRef).current?.focus()'));
});


test('floating contact disclosure gets keyboard focus in reading order and closes on Escape', async () => {
  const widget = await read('../components/FloatingWidgets.tsx');
  assert.ok(widget.indexOf('aria-expanded={menuOpen}') < widget.indexOf('data-whatsapp-source="floating_widget"'));
  assert.ok(widget.includes('flex-col-reverse'));
  assert.ok(widget.includes('aria-controls={menuOpen ? contactMenuId : undefined}'));
  assert.ok(widget.includes("event.key !== 'Escape'"));
  assert.ok(widget.includes('triggerRef.current?.focus()'));
  assert.ok(!widget.includes('onMouseEnter={() => setMenuOpen(true)}'));
});

test('portable pricing quote links carry only explicit validated selection and local contact restores it', async () => {
  const pricing = await read('../components/PricingSection.tsx');
  const contact = await read('../components/ContactForm.tsx');
  const inquiry = await read('../components/pricingInquiry.ts');
  const local = await read('../app/[locale]/[...slug]/page.tsx');
  assert.ok(pricing.includes('new URLSearchParams({ plan, payment })'));
  assert.ok(pricing.includes('href={quoteHref(plan)}'));
  assert.ok(contact.includes('pricingSelectionFromSearch(window.location.search)'));
  assert.ok(inquiry.includes("params.getAll('plan').length === 1"));
  assert.ok(local.includes('pricingLabels={dict.pricing}'));
});


test('header recovery links use the localized homepage for unknown routes', async () => {
  const header = await read('../components/Header.tsx');
  assert.ok(header.includes('slugMap.some(entry => pathname === `/${language}/${entry.slugs[language]}`)'));
  assert.ok(header.includes("const sectionBase = pathname === homeHref || isLocalLanding ? '' : homeHref"));
  assert.ok(header.includes('commercialContactHref(locale, pathname) ?? `${sectionBase}#contact`'));
});
