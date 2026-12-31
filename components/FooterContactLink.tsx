'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { commercialContactHref } from '@/i18n/commercialServices';

export default function FooterContactLink({ locale, className, children }: { locale: string; className: string; children: ReactNode }) {
  const pathname = usePathname();
  const home = `/${locale}`;
  const href = commercialContactHref(locale, pathname) ?? (pathname === home ? '#contact' : `${home}#contact`);
  return <Link href={href} className={className}>{children}</Link>;
}
