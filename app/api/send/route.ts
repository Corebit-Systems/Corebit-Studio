import { NextResponse } from 'next/server';
import { z } from 'zod';
import { randomUUID } from 'crypto';
import { getDictionary, Locale } from '@/i18n/getDictionary';
import { ALLOWED_ORIGINS, MAX_REQUEST_BODY_BYTES } from '@/lib/email/config';
import {
  checkSlidingWindowRateLimit,
  getClientIp,
  isAllowedOrigin,
  readJsonBodyWithLimit,
} from '@/lib/email/security';
import { sendContactNotification } from '@/lib/email/service';
import type { SupportedLocale } from '@/lib/email/templates';

// ── Sliding window IP rate limiter cache ─────────────────────────────────────
const ipCache = new Map<string, number[]>();
const WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const MAX_HITS = 3;

// ── Zod validation schema ────────────────────────────────────────────────────
const SendSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(100, 'Name too long')
    .refine((val) => !/<[^>]+>/.test(val), { message: 'HTML is not allowed' }),
  email: z
    .string()
    .trim()
    .email('Invalid email format')
    .max(254, 'Email too long')
    .refine((val) => !/[\r\n\0]/.test(val), { message: 'Invalid email' })
    .toLowerCase(),
  message: z
    .string()
    .trim()
    .min(10, 'Message too short')
    .max(2000, 'Message too long')
    .refine((val) => !/<[^>]+>/.test(val), { message: 'HTML is not allowed' }),
  service_type: z
    .string()
    .trim()
    .max(60)
    .optional()
    .default('general_inquiry'),
  source: z.string().trim().max(60).optional().default('form'),
  locale: z
    .string()
    .regex(/^(en|ru|cnr|srb|sq)$/, 'Invalid locale')
    .optional()
    .default('en'),
  b_trap: z.literal('').optional(),
});

function retentionExpiry(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().split('T')[0];
}

export async function POST(request: Request) {
  try {
    // 1. CSRF — Origin check
    if (!isAllowedOrigin(request, ALLOWED_ORIGINS)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // 2. Parse body with strict size limit
    const bodyResult = await readJsonBodyWithLimit(request, MAX_REQUEST_BODY_BYTES);
    if (!bodyResult.ok) {
      return NextResponse.json({ error: bodyResult.error }, { status: bodyResult.status });
    }

    const rawBody = bodyResult.data as Record<string, unknown>;
    if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    // 3. Honeypot — silent 200 to fool bots
    if (rawBody.b_trap) {
      return NextResponse.json({ success: true });
    }

    // 4. IP Rate Limiting
    const firstIp = getClientIp(request.headers);
    if (!checkSlidingWindowRateLimit(ipCache, firstIp, WINDOW_MS, MAX_HITS)) {
      const dict = (await getDictionary((rawBody.locale as Locale) || 'en')) as any;
      const errorMsg = dict.contact_form?.error_rate || 'Too many requests. Please try again later.';
      return NextResponse.json({ error: errorMsg }, { status: 429 });
    }

    // 5. Zod structural validation
    const parsed = SendSchema.safeParse(rawBody);
    if (!parsed.success) {
      const isSpamLike = parsed.error.issues.some(
        (i) => i.path[0] === 'email' || i.message.includes('HTML') || i.message.includes('Invalid email'),
      );
      const dict = (await getDictionary((rawBody.locale as Locale) || 'en')) as any;
      const errorMsg = isSpamLike
        ? (dict.contact_form?.error_spam || 'Security check failed.')
        : (dict.contact_form?.error_general || 'Validation failed. Please check your input.');
      return NextResponse.json({ error: errorMsg }, { status: 400 });
    }

    const { name, email, message, service_type, source, locale } = parsed.data;
    const leadId = randomUUID();
    const dsrId = `R-${leadId.slice(0, 4).toUpperCase()}`;
    const retention = retentionExpiry();

    // 6. Structured audit log — partial IP only, no full PII
    console.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        event: 'lead_form_submission',
        lead_id: leadId,
        service_type,
        locale,
        source,
        messageLength: message.length,
        ipPartial: firstIp.slice(0, 8) + '***',
        retention_until: retention,
      }),
    );

    const result = await sendContactNotification({
      leadId,
      dsrId,
      name,
      email,
      message,
      locale: locale as SupportedLocale,
      retention,
      inquiryContext: service_type,
      source,
    });

    if (!result.success) {
      const status = result.errorCode === 'missing_api_key' ? 503 : 502;
      return NextResponse.json({ error: 'Email service unavailable' }, { status });
    }

    return NextResponse.json({ success: true, lead_id: leadId });
  } catch (error: unknown) {
    console.error('[api/send] Unhandled error:', error instanceof Error ? error.name : 'unknown');
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
