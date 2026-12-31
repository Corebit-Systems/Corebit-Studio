import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import type { Locale } from '@/i18n/getDictionary';
import { commercialServiceIds, commercialServiceCopy, commercialServiceLinks } from '@/i18n/commercialServices';
import { searchAlternates, searchLocales, searchOrganizationId, searchSiteUrl } from '@/i18n/searchUrls';
import { socialMetadata } from '@/i18n/socialMetadata';
import { localSearchIds, localSearchCopy } from '@/i18n/localSearchContent';
import { getBookingServiceSearchLinks } from '@/i18n/serviceSearchContent';

type Params = { locale: Locale; service: string };
export const dynamicParams = false;

export function generateStaticParams() {
  return searchLocales.flatMap(locale => commercialServiceIds.map(service => ({ locale, service })));
}

function resolve({ locale, service }: Params) {
  const index = commercialServiceIds.findIndex(id => id === service);
  if (!searchLocales.includes(locale) || index < 0) notFound();
  const copy = commercialServiceCopy[locale];
  const [title, summary, intro, deliverables, estimate] = copy.items[index];
  const url = searchSiteUrl + '/' + locale + '/services/' + service;
  return { copy, title, summary, intro, deliverables, estimate, url };
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { locale, service } = await params;
  const { title, summary, url } = resolve({ locale, service });
  const metaTitle = title + ' | Corebit Studio';
  return {
    title: metaTitle,
    description: summary,
    alternates: { canonical: url, languages: searchAlternates(language => '/' + language + '/services/' + service) },
    ...socialMetadata(locale, url, metaTitle, summary),
  };
}

export default async function CommercialServicePage({ params }: { params: Promise<Params> }) {
  const { locale, service } = await params;
  const { copy, title, summary, intro, deliverables, estimate, url } = resolve({ locale, service });
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: title,
    description: summary,
    url,
    provider: { '@id': searchOrganizationId },
  };
  const home = '/' + locale;
  const contactHref = home + '?landingService=' + service + '#contact';
  const bookingGuides = service === 'booking-system-development' ? getBookingServiceSearchLinks(locale) : undefined;
  const linkClass = 'inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-emerald-300 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400';
  return (
    <article className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 sm:py-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      <div className="text-sm font-semibold text-emerald-300">Corebit Studio · {copy.heading}</div>
      <h1 className="mt-5 max-w-4xl text-4xl font-bold tracking-tight sm:text-6xl">{title}</h1>
      <p className="mt-6 max-w-3xl text-lg leading-relaxed text-neutral-300 sm:text-xl">{summary}</p>
      <div className="mt-8 flex flex-wrap gap-4">
        <Link href={contactHref} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 font-semibold text-black hover:bg-neutral-200">{copy.cta}<ArrowRight aria-hidden="true" size={18}/></Link>
        <Link href={home + '/portfolio/polako'} className={linkClass}>{copy.case}<ArrowRight aria-hidden="true" size={16}/></Link>
      </div>
      <div className="mt-16 space-y-8">
        <p className="max-w-3xl text-base leading-relaxed text-neutral-300">{intro}</p>
        <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-9">
          <h2 className="text-2xl font-semibold tracking-tight">{copy.scope}</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-3">
            {deliverables.map(text => <li key={text} className="flex items-start gap-3 text-neutral-200"><CheckCircle2 aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-emerald-400"/>{text}</li>)}
          </ul>
        </section>
        <section className="border-b border-white/10 py-6">
          <h2 className="text-2xl font-semibold tracking-tight">{copy.quote}</h2>
          <p className="mt-4 max-w-3xl leading-relaxed text-neutral-300">{estimate}</p>
          {service === 'website-development' && <Link className={linkClass} href={home + '#pricing'}>{copy.price}<ArrowRight aria-hidden="true" size={16}/></Link>}
        </section>
        {bookingGuides && (
          <section aria-labelledby="booking-industry-guides-title" className="pb-6">
            <h2 id="booking-industry-guides-title" className="text-xl font-semibold">{bookingGuides.title}</h2>
            <ul className="mt-4 grid gap-2">
              {bookingGuides.links.map(({ href, title }) => (
                <li key={href}><Link href={href} className={linkClass}>{title}<ArrowRight aria-hidden="true" size={16}/></Link></li>
              ))}
            </ul>
          </section>
        )}
        <section className="pb-6">
          <h2 className="text-xl font-semibold">{copy.related}</h2>
          <ul className="mt-4 grid gap-2">
            {commercialServiceLinks(locale).filter(link => link.id !== service).map(link => <li key={link.id}><Link href={link.href} className={linkClass}>{link.title}<ArrowRight aria-hidden="true" size={16}/></Link></li>)}
            {service === 'website-development' && localSearchIds.map(id => <li key={id}><Link href={home + '/' + id} className={linkClass}>{localSearchCopy[locale][id][0]}<ArrowRight aria-hidden="true" size={16}/></Link></li>)}
          </ul>
        </section>
        <Link href={contactHref} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-white px-5 py-3 font-semibold text-black hover:bg-neutral-200">{copy.cta}</Link>
      </div>
    </article>
  );
}
