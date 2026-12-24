// File: C:\dev\Corebit-Studio\app\[locale]\layout.tsx
import '@/app/zod-init';
import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import '@/app/globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CookieBanner from '@/components/CookieBanner';
import AnalyticsConsentProvider from '@/components/AnalyticsConsentProvider';
import FloatingWidgets from '@/components/FloatingWidgets';
import { getDictionary, Locale } from '@/i18n/getDictionary';
import { searchLanguageTags, searchOrganizationId, searchSiteUrl as SITE_URL, searchWebsiteId } from '@/i18n/searchUrls';
import { studioContact } from '@/content/studioContact';
import { socialMetadata } from '@/i18n/socialMetadata';
import { AiSalesWidget } from '@/components/LazyWidgets';

const inter = Inter({
  subsets: ['latin', 'cyrillic'],
  display: 'swap',
  weight: ['400', '500', '700'],
  fallback: ['system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
  adjustFontFallback: true,
  preload: true,
});

// ── Per-locale metadata registry ─────────────────────────────────────────────
// Each entry drives title, description, OG image, and Twitter card for its route.
const LOCALE_META: Record<
  string,
  { title: string; description: string; keywords: string[] }
> = {
  en: {
    title:       "Corebit Studio | Website development, web apps and automation in Montenegro",
    description: "Web studio in Tivat. We build websites, web applications, AI integration and data automation. Basic websites from €360 with full upfront payment.",
    keywords:    ['hotel web design montenegro', 'restaurant booking software budva', 'it services tivat', 'web development montenegro', 'Corebit Studio'],
  },
  ru: {
    title:       "Corebit Studio | Разработка сайтов и автоматизация в Черногории",
    description: "Веб-студия в Тивате. Создаём сайты, веб-приложения, ИИ-помощников и автоматизацию. Базовый сайт от 360 € при предоплате.",
    keywords:    ['разработка сайтов для отелей черногория', 'автоматизация ресторанов будва тиват', 'ит услуги черногория', 'создание сайтов черногория', 'Corebit Studio'],
  },
  cnr: {
    title:       "Corebit Studio | Izrada sajtova, veb aplikacije i automatizacija u Crnoj Gori",
    description: "Veb studio u Tivtu. Izrađujemo sajtove, veb aplikacije, AI integracije i automatizaciju. Osnovni sajt od 360 € uz punu uplatu.",
    keywords:    ['izrada sajtova za hotele crna gora', 'automatizacija restorana budva tivat', 'it usluge crna gora', 'veb dizajn crna gora', 'Corebit Studio'],
  },
  srb: {
    title:       "Corebit Studio | Izrada sajtova, veb aplikacije i automatizacija",
    description: "Veb studio u Tivtu. Izrađujemo sajtove, veb aplikacije, AI integracije i automatizaciju. Osnovni sajt od 360 € uz punu uplatu.",
    keywords:    ['izrada sajtova za restorane srbija', 'automatizacija auto servisa beograd', 'it usluge srbija', 'veb dizajn beograd novi sad', 'Corebit Studio'],
  },
  sq: {
    title:       "Corebit Studio | Zhvillim faqesh, aplikacione web dhe automatizim",
    description: "Studio uebi në Tivat. Ndërtojmë faqe, aplikacione web, integrime AI dhe automatizim. Faqe bazë nga 360 € me parapagim.",
    keywords:    ['zhvillim uebfaqesh per hotele mal i zi', 'automatizim restorantesh budva', 'sherbime it mal i zi', 'dizajn ueb mal i zi', 'Corebit Studio'],
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const meta     = LOCALE_META[locale] ?? LOCALE_META.en;

  return {
    metadataBase: new URL(SITE_URL),
    verification: {
      google: 'G8PO2v-HeIoMTxZXUb8qNopkCV6sQPH4Cd0VEftJyVQ',
      other: {
        'yandex-verification': '41ee1bc24c5e3a3e',
        'msvalidate.01': '313628409F2DAD61CADA8822F8BEC4AA',
      },
    },
    icons: {
      icon: '/icon.png',
      shortcut: '/favicon.ico',
      apple: '/apple-icon.png',
    },
    manifest: '/manifest.json',

    title:       meta.title,
    description: meta.description,



    ...socialMetadata(locale, `${SITE_URL}/${locale}`, meta.title, meta.description),


    // ── Robots ────────────────────────────────────────────────────────────
    robots: {
      index:     true,
      follow:    true,
      googleBot: {
        index:               true,
        follow:              true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet':       -1,
      },
    },

    keywords:  meta.keywords,
    authors:   [{ name: 'Corebit Studio', url: SITE_URL }],
    creator:   'Corebit Studio',
    publisher: 'Corebit Studio',
  };
}

// ── Viewport — must be a separate export in Next.js 14+ ──────────────────────
export const generateViewport = (): Viewport => ({
  width:        'device-width',
  initialScale: 1,
  maximumScale: 5,
});


// ── Strict dictionary typing for Header / Footer ──────────────────────────
interface LayoutDict {
  nav: {
    services: string;
    portfolio: string;
    pricing:  string;
    contact?: string;
  };
  hero: {
    cta: string;
    discussion_cta: string;
  };
  footer: {
    cta_btn: string;
    rights:  string;
  };
  policies?: {
    back_btn: string;
    privacy_title: string;
    cookie_title: string;
    terms_title: string;
  };
  cookie: {
    text: string;
    accept: string;
    link: string;
    reject?: string;
  };
}

export async function generateStaticParams() {
  return [
    { locale: 'en' },
    { locale: 'ru' },
    { locale: 'cnr' },
    { locale: 'srb' },
    { locale: 'sq' }
  ];
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const rawDict = await getDictionary(locale as Locale);
  const dict    = rawDict as unknown as LayoutDict;

  const organizationLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": searchOrganizationId,
    "name": "Corebit Studio",
    "url": SITE_URL,
    "logo": `${SITE_URL}/apple-icon.png`,
    "telephone": studioContact.telephone,
    "email": studioContact.email,
    "address": {
      "@type": "PostalAddress",
      "addressLocality": "Tivat",
      "addressCountry": "ME"
    },
    "parentOrganization": {
      "@type": "Organization",
      "name": "Corebit Systems",
      "@id": "https://corebitsystems.io/#organization",
      "url": "https://corebitsystems.io"
    },
    "contactPoint": {
      "@type": "ContactPoint",
      "contactType": "WhatsApp",
      "telephone": studioContact.whatsappLabel.replaceAll(" ", ""),
      "url": studioContact.whatsappUrl,
    },
  };

  const websiteLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": searchWebsiteId,
    "name": "Corebit Studio",
    "alternateName": ["Corebit Studio Montenegro", "Corebit"],
    "inLanguage": Object.values(searchLanguageTags),
    "url": SITE_URL,
    "publisher": { "@id": searchOrganizationId }
  };

  return (
    <html lang={searchLanguageTags[locale as Locale] ?? 'en'} className="dark scroll-smooth">
      <head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteLd) }} />
      </head>
      <body
        className={`${inter.className} bg-[#050506] text-white antialiased min-h-screen selection:bg-white/20 selection:text-white flex flex-col overflow-x-hidden`}
      >
        <div className="fixed inset-0 z-[-1] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-neutral-900/40 via-[#050506] to-[#050506]" />

        <Header dict={dict} locale={locale} />

        <main className="relative z-10 flex flex-col items-center w-full flex-grow pt-20 sm:pt-24">
          {children}
        </main>

        <Footer dict={dict} locale={locale} />

        {/* Global Compliance & Consent management */}
        <CookieBanner dict={dict.cookie} locale={locale} />

        {/* Vercel telemetry — loaded only after affirmative cookie consent (GDPR/ePrivacy) */}
        <AnalyticsConsentProvider locale={locale} />

        {/* Global floating user utilities (FAB contact menu + Scroll-to-top) */}
        <FloatingWidgets locale={locale as Locale} />

        {/* Dynamic AI Sales widget */}
        <AiSalesWidget locale={locale} />
      </body>
    </html>
  );
}
