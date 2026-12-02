import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  ALLOWED_ORIGINS,
  DEFAULT_REPLY_TO,
  MAX_REQUEST_BODY_BYTES,
  STUDIO_WEBSITE_URL,
} from '@/lib/email/config';
import {
  checkSlidingWindowRateLimit,
  encodeHtml,
  getClientIp,
  isAllowedOrigin,
  readJsonBodyWithLimit,
} from '@/lib/email/security';
import { sendEmail } from '@/lib/email/service';
import type { SupportedLocale } from '@/lib/email/templates';

// ── Sliding window IP rate limiter cache ─────────────────────────────────────
const ipCache = new Map<string, number[]>();
const WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const MAX_HITS = 5;

// ── Zod validation schema ────────────────────────────────────────────────────
const ChecklistSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Invalid email format')
    .max(254, 'Email too long')
    .refine((val) => !/[\r\n\0]/.test(val), 'Invalid email format')
    .toLowerCase(),
  selectedItems: z
    .array(
      z
        .string()
        .trim()
        .min(1)
        .max(200)
        .refine((val) => !/<[^>]+>/.test(val), 'HTML is not allowed'),
    )
    .min(1, 'Please select at least one item')
    .max(10, 'Too many items selected'),
  locale: z
    .string()
    .regex(/^(en|ru|cnr|srb|sq)$/, 'Invalid locale')
    .optional()
    .default('en'),
  b_trap: z.literal('').optional(),
});

const CHECKLIST_COPY: Record<
  SupportedLocale,
  { subject: string; title: string; intro: string; button: string; footer: string }
> = {
  en: {
    subject: 'Your Architectural Checklist 2026 — Corebit Studio',
    title: 'Architectural Checklist 2026',
    intro:
      'Thank you for requesting our architectural checklist. Below are the areas you selected to evaluate your system readiness:',
    button: 'Download PDF Checklist',
    footer: 'This email was sent automatically by Corebit Studio.',
  },
  ru: {
    subject: 'Ваш архитектурный чек-лист 2026 — Corebit Studio',
    title: 'Архитектурный чек-лист 2026',
    intro:
      'Спасибо за проявленный интерес к нашему архитектурному чек-листу. Ниже приведены выбранные вами технологии для оценки готовности вашей системы:',
    button: 'Скачать PDF Чек-лист',
    footer: 'Это автоматическое письмо от Corebit Studio.',
  },
  cnr: {
    subject: 'Vaša arhitektonska kontrolna lista 2026 — Corebit Studio',
    title: 'Arhitektonski ček-list 2026',
    intro:
      'Hvala što ste preuzeli naš arhitektonski ček-list. U nastavku su izabrane tehnologije za provjeru spremnosti Vašeg sistema:',
    button: 'Preuzmite PDF Ček-list',
    footer: 'Ovaj e-mail je automatski poslat od strane Corebit Studio.',
  },
  srb: {
    subject: 'Vaša arhitektonska kontrolna lista 2026 — Corebit Studio',
    title: 'Arhitektonski ček-list 2026',
    intro:
      'Hvala što ste preuzeli naš arhitektonski ček-list. U nastavku su izabrane tehnologije za proveru spremnosti Vašeg sistema:',
    button: 'Preuzmite PDF Ček-list',
    footer: 'Ovaj e-mail je automatski poslat od strane Corebit Studio.',
  },
  sq: {
    subject: 'Lista juaj e kontrollit arkitekturor 2026 — Corebit Studio',
    title: 'Lista e Kontrollit Arkitekturor 2026',
    intro:
      'Faleminderit që shkarkuat listën tonë arkitekturore. Më poshtë janë teknologjitë e zgjedhura për të vlerësuar gatishmërinë e sistemit tuaj:',
    button: 'Shkarkoni PDF Listën',
    footer: 'Ky email u dërgua automatikisht nga Corebit Studio.',
  },
};

export async function POST(request: Request) {
  try {
    // 1. CSRF — Origin check
    if (!isAllowedOrigin(request, ALLOWED_ORIGINS)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // 2. Parse body with size limit
    const bodyResult = await readJsonBodyWithLimit(request, MAX_REQUEST_BODY_BYTES);
    if (!bodyResult.ok) {
      return NextResponse.json({ error: bodyResult.error }, { status: bodyResult.status });
    }

    const rawBody = bodyResult.data as Record<string, unknown>;
    if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    // 3. Honeypot — silent 200
    if (rawBody.b_trap) {
      return NextResponse.json({ success: true });
    }

    // 4. IP Rate Limiting
    const firstIp = getClientIp(request.headers);
    if (!checkSlidingWindowRateLimit(ipCache, firstIp, WINDOW_MS, MAX_HITS)) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429 },
      );
    }

    // 5. Zod structural validation
    const parsed = ChecklistSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Validation failed.' },
        { status: 400 },
      );
    }

    const { email, selectedItems, locale } = parsed.data;
    const copy = CHECKLIST_COPY[(locale as SupportedLocale) in CHECKLIST_COPY ? (locale as SupportedLocale) : 'en'];
    const pdfUrl = `${STUDIO_WEBSITE_URL}/api/download-checklist`;

    const listItemsHtml = selectedItems
      .map((item) => `<li style="margin-bottom: 8px; color: #e4e4e7;">${encodeHtml(item)}</li>`)
      .join('');

    const emailHtml = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #050506; color: #f4f4f5; margin: 0; padding: 0; }
      .wrap { max-width: 600px; margin: 0 auto; padding: 24px; }
      .card { background: #0d0d11; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 32px; }
      .title { font-size: 20px; font-weight: 700; color: #fff; margin-bottom: 12px; }
      .intro { font-size: 15px; color: #a1a1aa; line-height: 1.6; margin-bottom: 20px; }
      .list-box { background: #16161e; border: 1px solid rgba(255,255,255,0.04); border-radius: 10px; padding: 20px; margin-bottom: 24px; }
      .btn-wrap { text-align: center; margin-top: 28px; margin-bottom: 16px; }
      .btn { background: #10b981; color: #000 !important; border-radius: 8px; font-weight: bold; text-decoration: none; padding: 12px 24px; display: inline-block; font-size: 15px; }
      .footer { margin-top: 24px; font-size: 12px; color: #52525b; text-align: center; }
    </style>
  </head>
  <body>
    <div class="wrap">
      <div class="card">
        <div style="font-size:14px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;color:#10b981;margin-bottom:8px;">Corebit Studio</div>
        <div class="title">${encodeHtml(copy.title)}</div>
        <div class="intro">${encodeHtml(copy.intro)}</div>
        <div class="list-box">
          <ul style="margin: 0; padding-left: 20px;">
            ${listItemsHtml}
          </ul>
        </div>
        <div class="btn-wrap">
          <a href="${pdfUrl}" class="btn">${encodeHtml(copy.button)}</a>
        </div>
      </div>
      <div class="footer">
        ${encodeHtml(copy.footer)}<br>
        studio.corebitsystems.io &middot; ${DEFAULT_REPLY_TO}
      </div>
    </div>
  </body>
</html>`;

    const emailText = [
      `Corebit Studio — ${copy.title}`,
      '',
      copy.intro,
      '',
      ...selectedItems.map((item) => `- ${item}`),
      '',
      `${copy.button}: ${pdfUrl}`,
      '',
      copy.footer,
      `Reply-To: ${DEFAULT_REPLY_TO}`,
    ].join('\n');

    const result = await sendEmail({
      to: email,
      replyTo: DEFAULT_REPLY_TO,
      subject: copy.subject,
      html: emailHtml,
      text: emailText,
    });

    if (!result.success) {
      const status = result.errorCode === 'missing_api_key' ? 503 : 502;
      return NextResponse.json({ error: 'Email service unavailable' }, { status });
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error('[api/checklist] Unhandled error:', error instanceof Error ? error.name : 'unknown');
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
