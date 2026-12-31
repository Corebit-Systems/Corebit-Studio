'use server';

import { z } from 'zod';
import { headers, cookies } from 'next/headers';
import { randomUUID } from 'crypto';
import {
  contactEmailMaxLength,
  contactFields,
  contactMessageMinLength,
  contactNameMaxLength,
  contactNamePattern,
  hasContactMarkup,
} from '@/components/contactFields';
import { paymentOptions, pricingPlans } from '@/components/pricingInquiry';
import {
  isProjectReference,
  projectReferences,
  type ProjectReferenceId,
} from '@/components/projectReference';
import { getEmailConfig } from '@/lib/email/config';
import { checkSlidingWindowRateLimit, getClientIp } from '@/lib/email/security';
import { sendClientAcknowledgement, sendContactNotification } from '@/lib/email/service';
import type { SupportedLocale } from '@/lib/email/templates';
import slugMap from '@/i18n/slug-map.json';
import { searchSiteUrl } from '@/i18n/searchUrls';
import { isCommercialLandingPath } from '@/i18n/commercialServices';

// ── In-memory sliding-window rate limiter ────────────────────────────────────
// This limiter and the browser cooldown complement platform-level rate limits.
const ipCache = new Map<string, number[]>();
const WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const MAX_HITS = 3;
const COOLDOWN_MS = 60 * 1000; // 60 seconds

// ── Zod schema — strict structural validation ────────────────────────────────
const ContactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(contactNameMaxLength, 'Name too long')
    // Unicode-safe: allows Latin, Cyrillic, Albanian, Serbian, Montenegrin chars
    .regex(contactNamePattern, 'Name contains invalid characters'),
  email: z
    .string()
    .trim()
    .email('Invalid email format')
    .max(contactEmailMaxLength, 'Email too long')
    .refine((val) => !/[\r\n\0]/.test(val), 'Invalid email format')
    .toLowerCase(),
  message: z
    .string()
    .trim()
    .min(contactMessageMinLength, 'Message too short')
    .max(2000, 'Message too long')
    // Hard reject any HTML/script tags inside the message body
    .refine((val) => !hasContactMarkup(val), {
      message: 'HTML markup is not allowed in messages',
    }),
  locale: z
    .string()
    .trim()
    .regex(/^(en|ru|cnr|srb|sq)$/, 'Invalid locale')
    .optional()
    .default('en'),
  bot_field: z.literal('').optional(),
  consent: z.literal('accepted'),
  reference: z.custom<ProjectReferenceId>(isProjectReference).optional(),
  pricing: z
    .object({
      plan: z.enum(pricingPlans),
      payment: z.enum(paymentOptions),
    })
    .optional(),
});

// ── Data Retention: compute ISO expiry date (12 months from now) ─────────────
function retentionExpiry(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().split('T')[0]; // YYYY-MM-DD
}

// ── Server Action ────────────────────────────────────────────────────────────
export async function submitContactForm(formData: FormData) {
  // 1. Honeypot — silent reject; bots filling hidden fields are discarded first
  const honeypot = formData.get('bot_field') as string;
  const bTrap = formData.get('b_trap') as string;
  if (honeypot || bTrap) {
    return { success: true };
  }

  // 2. IP-based rate limiter: max MAX_HITS submissions within WINDOW_MS
  const headerList = await headers();
  const ip = getClientIp(headerList);
  const now = Date.now();

  if (!checkSlidingWindowRateLimit(ipCache, ip, WINDOW_MS, MAX_HITS, now)) {
    return { success: false, errorType: 'rate' };
  }

  // 3. Cookie-based rate limiter: max 1 submission per COOLDOWN_MS
  const cookieStore = await cookies();
  const lastSubmitCookie = cookieStore.get('sec_last_submit')?.value;
  if (lastSubmitCookie && now - parseInt(lastSubmitCookie, 10) < COOLDOWN_MS) {
    return { success: false, errorType: 'rate' };
  }

  // 4. Zod structural validation — rejects malformed, oversized, or HTML-injected input
  const plan = formData.get('plan');
  const payment = formData.get('payment');
  const raw = {
    name: formData.get('name'),
    email: formData.get('email'),
    message: formData.get('message'),
    locale: formData.get('locale') ?? 'en',
    bot_field: formData.get('bot_field') ?? '',
    consent: formData.get('consent'),
    reference: formData.get('reference') ?? undefined,
    pricing: plan === null && payment === null ? undefined : { plan, payment },
  };

  const parsed = ContactSchema.safeParse(raw);
  if (!parsed.success) {
    const invalidFields = contactFields.filter((field) =>
      parsed.error.issues.some((issue) => issue.path[0] === field),
    );
    if (invalidFields.length) {
      return { success: false, errorType: 'validation', invalidFields };
    }
    return { success: false, errorType: 'general' };
  }

  const { name, email, message, locale: userLocale, pricing, reference } = parsed.data;
  const submittedLanding = formData.get('landingPath');
  // Accept only known canonical, locale-matched paths, not arbitrary URL inputs.
  const landingPath = typeof submittedLanding === 'string' && (slugMap.some(entry =>
    submittedLanding === `/${userLocale}/${entry.slugs[userLocale as keyof typeof entry.slugs]}`
  ) || isCommercialLandingPath(userLocale, submittedLanding)) ? submittedLanding : undefined;
  const planNames = { starter: 'Starter', business: 'Business', enterprise: 'Enterprise' };
  const paymentNames = { full: 'Full payment (-10%)', split: 'Milestone payments (50/50)' };
  const projectTitle = reference ? projectReferences[reference] : undefined;
  const packageName = pricing ? planNames[pricing.plan] : undefined;
  const packageDetails = pricing ? (pricing.plan === 'enterprise' ? 'Custom development - individual quote and payment terms' : `${planNames[pricing.plan]} · ${paymentNames[pricing.payment]}`) : undefined;
  const inquiryContext = [packageName, projectTitle].filter(Boolean).join(' / ');

  // 5. Generate secure Lead ID — primary GDPR reference for this record
  const leadId = randomUUID();
  const dsrId = `R-${leadId.slice(0, 4).toUpperCase()}`;
  const retention = retentionExpiry();

  // Structured audit log — Lead ID only, no form content or PII
  console.log(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      event: 'contact_form_attempt',
      lead_id: leadId,
      dsr_id: dsrId,
      messageLength: message.length,
      replyLocale: userLocale,
      ipPartial: ip.slice(0, 8) + '***',
      retention_until: retention,
    }),
  );

  // 6. Dispatch internal record via centralized Resend Email Service
  const notifyResult = await sendContactNotification({
    leadId,
    dsrId,
    name,
    email,
    message,
    locale: userLocale as SupportedLocale,
    retention,
    projectTitle,
    packageDetails,
    inquiryContext: inquiryContext || undefined,
    source: landingPath ? `contact_form (${searchSiteUrl}${landingPath})` : 'contact_form',
  });

  if (!notifyResult.success) {
    console.error('Contact form delivery rejected', { leadId, reason: notifyResult.errorCode });
    return { success: false, errorType: 'general' };
  }

  // 7. Optional visitor acknowledgement (best-effort, never fails the primary inquiry)
  const { contactAckEnabled } = getEmailConfig();
  if (contactAckEnabled) {
    const ackResult = await sendClientAcknowledgement({
      name,
      email,
      locale: userLocale as SupportedLocale,
      inquiryContext: inquiryContext || undefined,
      idempotencyKey: `lead-ack-${leadId}`,
    });
    if (!ackResult.success) {
      console.warn('Contact acknowledgement not sent', { leadId, reason: ackResult.errorCode });
    }
  }

  cookieStore.set('sec_last_submit', Date.now().toString(), {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    maxAge: Math.ceil(COOLDOWN_MS / 1000),
  });

  return { success: true };
}
