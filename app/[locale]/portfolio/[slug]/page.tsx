// File: c:\dev\Corebit-Studio\app\[locale]\portfolio\[slug]\page.tsx
import type { Metadata } from 'next';
import { interfaceCopy } from '@/i18n/interfaceCopy';
import { getDictionary, Locale } from '@/i18n/getDictionary';
import { polakoEvidence } from '@/i18n/polakoEvidence';
import { getProjectServiceLink } from '@/i18n/serviceSearchContent';
import { socialMetadata } from '@/i18n/socialMetadata';
import { searchAlternates, searchLanguageTags, searchOrganizationId, searchSiteUrl as SITE_URL, searchWebsiteId } from '@/i18n/searchUrls';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, CalendarCheck, CheckCircle2, ClipboardList, Cpu, Table2, ArrowUpRight, Database, ShieldCheck, MessageCircle, Languages, Zap, Search } from 'lucide-react';
import { notFound } from 'next/navigation';
import ProjectFlowPreview, { type ProjectPreviewCopy } from '@/components/ProjectFlowPreview';
import UmamiTablePlan from '@/components/UmamiTablePlan';
import WorkshopSchedule from '@/components/WorkshopSchedule';
import RoastOrderPreview from '@/components/RoastOrderPreview';
import AuraVisitPlanner from '@/components/AuraVisitPlanner';
import { readPricingSelection, type PricingSearchParams } from '@/components/pricingInquiry';
import { isProjectReference, projectReferenceQuery, projectWorkflowAnchor, projectReferences, type ProjectReferenceId } from '@/components/projectReference';

const PORTFOLIO_DETAILS: Partial<Record<ProjectReferenceId, {
  ratingValue:   number;
  industry:      string;
  reviews:       Array<{ author: string; rating: number; body: string; date: string }>;
}>> = {
  'cupertino-roast': {
    ratingValue: 4.9,
    industry:    'Coffee Shop & Café',
    reviews: [
      { author: 'Marco Ferretti', rating: 5, body: 'Online orders increased 3× within the first month. Stunning design and blazing speed.', date: '2024-11-15' },
      { author: 'Lena Kovač',     rating: 5, body: 'The reservation calendar alone saved us 4 hours per week. Zero complaints from guests.', date: '2024-12-02' },
    ],
  },
  'shift-drive': {
    ratingValue: 4.8,
    industry:    'Automotive Service Center',
    reviews: [
      { author: 'Ivan Petrović',   rating: 5, body: 'All service bookings now come through the site. Zero phone calls for appointments.', date: '2024-10-20' },
      { author: 'Dragan Milosav', rating: 5, body: 'SMS notifications for car pickups — clients love it. ROI in 6 weeks.', date: '2024-11-10' },
    ],
  },
  'umami-bistro': {
    ratingValue: 5.0,
    industry:    'Restaurant & Bistro',
    reviews: [
      { author: 'Sofia Đurić',   rating: 5, body: 'Live table map with SVG is brilliant. Tourists book directly without calling.', date: '2025-01-08' },
      { author: 'Alen Bešić',    rating: 5, body: 'Revenue from online reservations grew by 40% in the first quarter. Exceptional work.', date: '2025-02-14' },
    ],
  },
  'aura-wellness': {
    ratingValue: 4.9,
    industry:    'Beauty Salon & Wellness Center',
    reviews: [
      { author: 'Milena Stanić',  rating: 5, body: 'Step-by-step booking reduced no-shows by 80%. Clients actually complete the form.', date: '2025-03-05' },
      { author: 'Ana Jovanović',  rating: 5, body: 'Premium feel, zero bugs. Our clients think we hired a Silicon Valley team.', date: '2025-03-20' },
    ],
  },
};

const PORTFOLIO_REVIEW_COPY: Partial<Record<Locale, Partial<Record<ProjectReferenceId, [string, string, string]>>>> = {
  "ru": {
    "cupertino-roast": [
      "Кофейня и кафе",
      "За первый месяц онлайн-заказы выросли в три раза. Потрясающий дизайн и молниеносная скорость.",
      "Один только календарь бронирования экономит нам четыре часа в неделю. Ни одной жалобы от гостей."
    ],
    "shift-drive": [
      "Автосервис",
      "Все записи на обслуживание теперь поступают через сайт. Ни одного телефонного звонка для записи.",
      "SMS-уведомления о готовности автомобилей очень нравятся клиентам. Окупаемость за шесть недель."
    ],
    "umami-bistro": [
      "Ресторан и бистро",
      "Интерактивная схема столов на SVG просто великолепна. Туристы бронируют напрямую, без звонков.",
      "Выручка от онлайн-бронирований выросла на 40% за первый квартал. Исключительная работа."
    ],
    "aura-wellness": [
      "Салон красоты и велнес-центр",
      "Пошаговое бронирование сократило число неявок на 80%. Клиенты действительно заполняют форму до конца.",
      "Премиальный вид и ни одной ошибки. Наши клиенты думают, что мы наняли команду из Кремниевой долины."
    ]
  },
  "cnr": {
    "cupertino-roast": [
      "Kafić i kafeterija",
      "Onlajn porudžbine porasle su tri puta tokom prvog mjeseca. Odličan dizajn i izuzetna brzina.",
      "Samo kalendar rezervacija štedi nam četiri sata nedjeljno. Nijedna žalba gostiju."
    ],
    "shift-drive": [
      "Auto-servis",
      "Sva zakazivanja servisa sada dolaze preko sajta. Nema telefonskih poziva za zakazivanje.",
      "Klijentima se dopadaju SMS obavještenja o preuzimanju automobila. Povrat investicije za šest nedjelja."
    ],
    "umami-bistro": [
      "Restoran i bistro",
      "Interaktivni SVG plan stolova je sjajan. Turisti rezervišu direktno, bez poziva.",
      "Prihod od onlajn rezervacija porastao je za 40% tokom prvog kvartala. Izuzetan rad."
    ],
    "aura-wellness": [
      "Salon ljepote i velnes centar",
      "Zakazivanje korak po korak smanjilo je broj nedolazaka za 80%. Klijenti zaista popunjavaju cijeli formular.",
      "Premijum izgled, bez grešaka. Naši klijenti misle da smo angažovali tim iz Silicijumske doline."
    ]
  },
  "srb": {
    "cupertino-roast": [
      "Kafić i kafeterija",
      "Onlajn porudžbine porasle su tri puta tokom prvog meseca. Odličan dizajn i izuzetna brzina.",
      "Samo kalendar rezervacija štedi nam četiri sata nedeljno. Nijedna žalba gostiju."
    ],
    "shift-drive": [
      "Auto-servis",
      "Sva zakazivanja servisa sada dolaze preko sajta. Nema telefonskih poziva za zakazivanje.",
      "Klijentima se dopadaju SMS obaveštenja o preuzimanju automobila. Povrat investicije za šest nedelja."
    ],
    "umami-bistro": [
      "Restoran i bistro",
      "Interaktivni SVG plan stolova je sjajan. Turisti rezervišu direktno, bez poziva.",
      "Prihod od onlajn rezervacija porastao je za 40% tokom prvog kvartala. Izuzetan rad."
    ],
    "aura-wellness": [
      "Salon lepote i velnes centar",
      "Zakazivanje korak po korak smanjilo je broj nedolazaka za 80%. Klijenti zaista popunjavaju ceo formular.",
      "Premijum izgled, bez grešaka. Naši klijenti misle da smo angažovali tim iz Silicijumske doline."
    ]
  },
  "sq": {
    "cupertino-roast": [
      "Kafene",
      "Porositë në internet u trefishuan gjatë muajit të parë. Dizajn i shkëlqyer dhe shpejtësi mbresëlënëse.",
      "Vetëm kalendari i rezervimeve na kursen katër orë në javë. Asnjë ankesë nga klientët."
    ],
    "shift-drive": [
      "Autoservis",
      "Të gjitha rezervimet për shërbim tani vijnë nga faqja. Asnjë telefonatë për të caktuar orar.",
      "Klientëve u pëlqejnë njoftimet SMS për marrjen e makinave. Kthimi i investimit për gjashtë javë."
    ],
    "umami-bistro": [
      "Restorant dhe bistro",
      "Plani interaktiv i tavolinave me SVG është fantastik. Turistët rezervojnë drejtpërdrejt, pa telefonuar.",
      "Të ardhurat nga rezervimet në internet u rritën me 40% në tremujorin e parë. Punë e jashtëzakonshme."
    ],
    "aura-wellness": [
      "Sallon bukurie dhe qendër mirëqenieje",
      "Rezervimi hap pas hapi uli mungesat me 80%. Klientët e plotësojnë formularin deri në fund.",
      "Pamje premium, pa gabime. Klientët tanë mendojnë se kemi punësuar një ekip nga Silicon Valley."
    ]
  }
};

const REVIEWS_LABEL: Record<string, string> = {
  en: 'Reviews',
  ru: 'Отзывов',
  cnr: 'Recenzije',
  srb: 'Recenzije',
  sq: 'Rishikime',
};

const CLIENT_REVIEWS_TITLE: Record<string, string> = {
  en: 'Client Reviews',
  ru: 'Отзывы клиентов',
  cnr: 'Recenzije klijenata',
  srb: 'Recenzije klijenata',
  sq: 'Rishikimet e klientëve',
};

export async function generateStaticParams() {
  const locales = ['en', 'ru', 'cnr', 'srb', 'sq'];
  const slugs   = Object.keys(projectReferences);
  return locales.flatMap((locale) => slugs.map((slug) => ({ locale, slug })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const rawDict = await getDictionary(locale as any);
  const dict    = rawDict as unknown as PageDict;
  const project = isProjectReference(slug) ? dict.portfolio?.items?.[slug] : undefined;
  if (!project) return {};

  const title = `${project.title} | Corebit Studio`;
  const description = project.desc;
  const canonical = `${SITE_URL}/${locale}/portfolio/${slug}`;

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: searchAlternates(language => `/${language}/portfolio/${slug}`),
    },
    ...socialMetadata(locale, canonical, title, description),
  };
}

interface PortfolioItem { title: string; desc: string }
interface TechData      { stack: string[]; features: string[] }
interface PortfolioPageDict {
  tech_stack: string;
  features: string;
  back: string;
  similar_project: string;
  preview_label: string;
  polako_case: { label: string; heading: string; brief: string; live: string; view: string; metrics: string[]; report: string; desktop: string; mobile: string; architecture: { title: string; intro: string; items: [string, string][]; result: string }; priceLabel: string; priceNote: string };
  previews: Partial<Record<ProjectReferenceId, ProjectPreviewCopy>>;
  umami_booking: {
    title: string;
    steps: { title: string; description: string }[];
    cta: string;
  };
}

const bookingIcons = [Table2, CalendarCheck, ClipboardList];
const polakoArchitectureIcons = [Database, ShieldCheck, MessageCircle, Languages, Zap, Search];
interface PageDict {
  portfolio:      { items: Record<string, PortfolioItem | undefined> };
  portfolio_page: PortfolioPageDict;
  portfolio_tech: Record<string, TechData | undefined>;
}

export default async function PortfolioProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale; slug: string }>;
  searchParams?: Promise<PricingSearchParams>;
}) {
  const { locale, slug } = await params;
  if (!isProjectReference(slug)) notFound();
  const rawDict = await getDictionary(locale);
  const dict    = rawDict as unknown as PageDict;
  const project = dict.portfolio?.items?.[slug];

  if (!project) { notFound(); return null; }

  const details     = dict.portfolio_tech?.[slug];
  const originalSchema = PORTFOLIO_DETAILS[slug];
  const translatedReview = PORTFOLIO_REVIEW_COPY[locale]?.[slug];
  const schema = originalSchema && translatedReview ? {
    ...originalSchema,
    industry: translatedReview[0],
    reviews: originalSchema.reviews.map((review, index) => ({ ...review, body: translatedReview[index + 1] ?? review.body })),
  } : originalSchema;
  const polako = slug === 'polako' ? dict.portfolio_page.polako_case : undefined;
  const booking = slug === 'umami-bistro' ? dict.portfolio_page.umami_booking : undefined;
  const reference = slug;
  const preview = reference && !booking ? dict.portfolio_page.previews[reference] : undefined;
  const relatedService = getProjectServiceLink(locale, slug);
  const pricingSelection = readPricingSelection(await searchParams);
  const contactQuery = new URLSearchParams(pricingSelection);
  if (reference) contactQuery.set(projectReferenceQuery, reference);
  const contactHref = `/${locale}${contactQuery.size ? `?${contactQuery}` : ''}#contact`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    url: `${SITE_URL}/${locale}/portfolio/${slug}`,
    name: project.title,
    description: project.desc,
    inLanguage: searchLanguageTags[locale],
    isPartOf: { '@id': searchWebsiteId },
    mainEntity: {
      '@type': 'CreativeWork',
      name: project.title,
      description: project.desc,
      creator: { '@id': searchOrganizationId },
    },
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-16 md:py-24 flex flex-col gap-8 sm:gap-12 md:gap-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <Link
        href={`/${locale}`}
        className="inline-flex items-center gap-2 text-neutral-400 hover:text-white transition-colors w-fit min-h-[44px]"
      >
        <ArrowLeft size={20} /> {dict.portfolio_page.back}
      </Link>

      <div className="flex flex-col gap-4 sm:gap-6">
        <h1 className="text-3xl sm:text-5xl md:text-7xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-b from-white to-white/40 leading-tight">
          {project.title}
        </h1>
        <p className="text-base sm:text-xl text-neutral-400 max-w-3xl leading-relaxed">
          {project.desc}
        </p>
        {relatedService && (
          <Link
            href={relatedService.href}
            className="inline-flex min-h-11 w-fit items-center gap-2 text-sm font-medium text-emerald-300 underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400"
          >
            {relatedService.title}<ArrowRight aria-hidden="true" size={15} className="shrink-0" />
          </Link>
        )}
        {schema && (
          <div className="flex items-center gap-3 text-sm text-neutral-400">
            <span className="text-amber-400">{'★'.repeat(Math.round(schema.ratingValue))}</span>
            <span>{schema.ratingValue}/5</span>
            <span>·</span>
            <span>{REVIEWS_LABEL[locale] || 'Reviews'}: {schema.reviews.length}</span>
            <span>·</span>
            <span className="text-emerald-400">{schema.industry}</span>
          </div>
        )}
      </div>

      {polako && (
        <section id={projectWorkflowAnchor} aria-labelledby="polako-title" className="rounded-2xl border border-emerald-400/20 bg-gradient-to-br from-emerald-500/[0.07] to-white/[0.02] p-5 sm:rounded-3xl sm:p-8">
          <p className="text-sm font-semibold text-emerald-300">{polako.label}</p>
          <h2 id="polako-title" className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">{polako.heading}</h2>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-neutral-300">{polako.brief}</p>
          <div className="mt-6 grid items-start gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
            <Image src="/portfolio-scenes/polako.webp" alt={polako.desktop} width={1440} height={900} unoptimized className="w-full rounded-xl border border-white/15" />
            <Image src="/portfolio-scenes/polako-mobile.webp" alt={polako.mobile} width={430} height={920} unoptimized className="mx-auto w-full max-w-[260px] rounded-xl border border-white/15" />
          </div>
          <dl className="mt-6 grid gap-3 sm:grid-cols-3">
            {['7', '98/100', '100/100'].map((value, index) => <div key={index} className="rounded-xl border border-white/10 bg-white/[0.03] p-4"><dt className="text-sm text-neutral-300">{polako.metrics[index]}</dt><dd className="mt-1 text-3xl font-bold text-emerald-300">{value}</dd></div>)}
          </dl>
          <a href="https://pagespeed.web.dev/analysis/https-www-mypolako-app/ls4lry3b2k6c6ap2xiqevm?hl=ru&amp;form_factor=mobile" target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm text-neutral-300 underline underline-offset-4">{polako.report}</a>
          <div className="mt-5 text-sm leading-relaxed text-neutral-300">
            <p>{polakoEvidence[locale][0]}</p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              <a href="https://www.mypolako.app/sitemap.xml" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{polakoEvidence[locale][1]}</a>
              <a href="https://www.mypolako.app/sights" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{polakoEvidence[locale][2]}</a>
            </div>
          </div>
          <div className="mt-6 rounded-xl border border-emerald-300/25 bg-emerald-500/[0.06] p-4 sm:p-5">
            <p className="text-sm font-medium text-neutral-200">{polako.priceLabel}</p>
            <p className="mt-1 text-3xl font-bold text-emerald-300">€15,000+</p>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-300">{polako.priceNote}</p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="https://www.mypolako.app/" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-emerald-300 px-5 text-sm font-semibold text-emerald-950 hover:bg-emerald-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400">{polako.live}<ArrowUpRight aria-hidden="true" size={16} /></a>
            <Link href={contactHref} className="inline-flex min-h-12 items-center rounded-xl border border-white/25 px-5 text-sm font-semibold text-white hover:border-emerald-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400">{dict.portfolio_page.similar_project}</Link>
          </div>
        </section>
      )}

      {polako && (
        <section aria-labelledby="polako-architecture-title" className="flex flex-col gap-5 sm:gap-7">
          <div>
            <h2 id="polako-architecture-title" className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">{polako.architecture.title}</h2>
            <p className="mt-3 max-w-3xl text-base leading-relaxed text-neutral-300">{polako.architecture.intro}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 sm:gap-5">
            {polako.architecture.items.map(([title, description], index) => {
              const Icon = polakoArchitectureIcons[index];
              return <article key={title} className="rounded-2xl border border-white/10 bg-white/[0.025] p-5 sm:p-6">
                {Icon && <Icon aria-hidden="true" size={24} className="mb-3 text-emerald-300" />}
                <h3 className="text-lg font-semibold text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-300 sm:text-base">{description}</p>
              </article>
            })}
          </div>
          <p className="rounded-xl border-l-2 border-emerald-300 bg-emerald-400/[0.05] p-4 text-base leading-relaxed text-neutral-200 sm:p-5">{polako.architecture.result}</p>
        </section>
      )}

      {booking && (
        <section id={projectWorkflowAnchor} aria-labelledby="umami-booking-title" className="rounded-2xl border border-emerald-400/20 bg-gradient-to-br from-emerald-500/[0.07] to-white/[0.02] p-5 sm:rounded-3xl sm:p-8">
          <h2 id="umami-booking-title" className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            {booking.title}
          </h2>
          <ol className="mt-5 grid divide-y divide-white/10 md:grid-cols-3 md:divide-x md:divide-y-0">
            {booking.steps.map((step, index) => {
              const Icon = bookingIcons[index];
              return (
                <li key={step.title} className="min-w-0 py-4 md:px-5 md:first:pl-0 md:last:pr-0">
                  <Icon aria-hidden="true" size={22} className="mb-3 text-emerald-300" />
                  <h3 className="text-base font-semibold text-white">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-neutral-300">{step.description}</p>
                </li>
              );
            })}
          </ol>
          <Link
            href={contactHref}
            className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-white px-5 py-2.5 text-center text-sm font-semibold text-black transition-colors hover:bg-neutral-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400 sm:w-auto"
          >
            {booking.cta}
          </Link>
        </section>
      )}

      {booking && <UmamiTablePlan locale={locale} />}

      {preview && (
        <section
          id={projectWorkflowAnchor}
          aria-labelledby="project-preview-title"
          className="grid gap-5 rounded-2xl border border-emerald-400/20 bg-emerald-500/[0.04] p-5 sm:gap-6 sm:rounded-3xl sm:p-8 md:grid-cols-2 md:gap-x-10"
        >
          <div className="self-center">
            <h2 id="project-preview-title" className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">{preview.title}</h2>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-neutral-300 sm:text-base">{preview.description}</p>
          </div>
          <div className="w-full md:col-start-2 md:row-start-1 md:row-span-2">
            <ProjectFlowPreview copy={preview} label={dict.portfolio_page.preview_label} />
          </div>
          <Link
            href={contactHref}
            className="inline-flex min-h-12 items-center justify-center self-start rounded-xl bg-white px-5 py-2.5 text-center text-sm font-semibold text-black transition-colors hover:bg-neutral-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400 sm:justify-self-start"
          >
            {dict.portfolio_page.similar_project}
          </Link>
        </section>
      )}

      {slug === 'shift-drive' && <WorkshopSchedule locale={locale} />}
      {slug === 'cupertino-roast' && <RoastOrderPreview locale={locale} />}
      {slug === 'aura-wellness' && <AuraVisitPlanner locale={locale} />}

      {details ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 items-stretch">
          <div className="flex flex-col h-full p-5 sm:p-8 md:p-10 rounded-2xl sm:rounded-[2.5rem] border border-white/10 bg-white/[0.02] backdrop-blur-xl gap-4 sm:gap-6">
            <div className="flex items-center gap-3 text-emerald-400">
              <Cpu size={22} />
              <h3 className="text-xl sm:text-2xl font-semibold">{dict.portfolio_page.tech_stack}</h3>
            </div>
            <ul className="flex flex-col gap-3 sm:gap-4 mt-2 sm:mt-4">
              {details.stack.map((tech, i) => (
                <li key={i} className="flex items-center gap-3 text-neutral-300 font-medium text-sm sm:text-base">
                  <div className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" /> {tech}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col h-full p-5 sm:p-8 md:p-10 rounded-2xl sm:rounded-[2.5rem] border border-white/10 bg-white/[0.02] backdrop-blur-xl gap-4 sm:gap-6">
            <div className="flex items-center gap-3 text-white">
              <CheckCircle2 size={22} className="text-emerald-600" />
              <h3 className="text-xl sm:text-2xl font-semibold">{dict.portfolio_page.features}</h3>
            </div>
            <ul className="flex flex-col gap-3 sm:gap-4 mt-2 sm:mt-4">
              {details.features.map((feature, i) => (
                <li key={i} className="flex items-start gap-3 text-neutral-300 leading-relaxed text-sm sm:text-base">
                  <div className="w-2 h-2 rounded-full bg-white/20 mt-[6px] shrink-0" /> {feature}
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="p-6 rounded-2xl border border-white/10 bg-white/[0.02] text-neutral-400 text-center">
          {interfaceCopy(locale).technicalSoon}
        </div>
      )}

      {/* Client testimonials from schema (visible + structured) */}
      {schema && schema.reviews.length > 0 && (
        <div className="flex flex-col gap-4">
          <h2 className="text-xl sm:text-2xl font-semibold text-white">
            {CLIENT_REVIEWS_TITLE[locale] || 'Client Reviews'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {schema.reviews.map((r, i) => (
              <div key={i} className="p-5 sm:p-6 rounded-2xl border border-white/10 bg-white/[0.02] flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-amber-400 text-sm">{'★'.repeat(r.rating)}</span>
                  <span className="text-sm text-neutral-500">{r.date}</span>
                </div>
                <p className="text-sm sm:text-base text-neutral-300 leading-relaxed italic">"{r.body}"</p>
                <span className="text-xs text-neutral-500 font-medium">— {r.author}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {!booking && !preview && !polako && (
        <Link
          href={contactHref}
          className="inline-flex min-h-12 items-center justify-center self-start rounded-xl bg-white px-5 text-sm font-semibold text-black transition-colors hover:bg-neutral-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400"
        >
          {dict.portfolio_page.similar_project}
        </Link>
      )}
    </div>
  );
}
