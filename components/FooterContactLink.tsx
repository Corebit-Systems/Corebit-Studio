'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { commercialContactHref } from '@/i18n/commercialServices';
import slugMap from '@/i18n/slug-map.json';
import { searchLocales } from '@/i18n/searchUrls';

export default function FooterContactLink({ locale, className, children }: { locale: string; className: string; children: ReactNode }) {
  const pathname = usePathname();
  const home = `/${locale}`;
  // Only registered city/industry pages have their own attributed enquiry form.
  // Never accept a visitor-supplied URL or match a slug from a different locale.
  const language = searchLocales.find(candidate => candidate === locale);
  const isLocalLanding = language !== undefined && slugMap.some(entry => pathname === `/${language}/${entry.slugs[language]}`);
  const href = commercialContactHref(locale, pathname) ?? (pathname === home || isLocalLanding ? '#contact' : `${home}#contact`);
  return <Link href={href} className={className}>{children}</Link>;
}
