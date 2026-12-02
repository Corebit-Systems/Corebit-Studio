import { DEFAULT_REPLY_TO, STUDIO_WEBSITE_URL } from './config';
import { encodeHtml, encodeMultilineHtml, sanitizeHeaderValue } from './security';

export type SupportedLocale = 'en' | 'ru' | 'cnr' | 'srb' | 'sq';

export interface CorporateTemplateInput {
  subject: string;
  recipientName?: string;
  bodyParagraphs: string[];
  summaryItems?: Array<{ label: string; value: string }>;
  closingNote?: string;
}

export interface RenderedEmailContent {
  subject: string;
  html: string;
  text: string;
}

const SIGNATURE_TEXT = [
  'Kind regards,',
  'Corebit Studio',
  'Corebit Systems',
  DEFAULT_REPLY_TO,
  STUDIO_WEBSITE_URL,
].join('\n');

/**
 * Renders a minimal, mobile-friendly corporate business email compatible with
 * Gmail, Outlook, and Apple Mail. Contains zero tracking pixels or external trackers.
 */
export function renderCorporateEmail(input: CorporateTemplateInput): RenderedEmailContent {
  const safeSubject = sanitizeHeaderValue(input.subject);
  const greeting = input.recipientName
    ? `Hello ${sanitizeHeaderValue(input.recipientName)},`
    : undefined;

  const paragraphs = input.bodyParagraphs
    .map((p) => p.trim())
    .filter(Boolean);

  const summaryRowsHtml = input.summaryItems?.length
    ? `
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:20px 0;border-collapse:collapse;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;">
        <tbody>
          ${input.summaryItems
            .map(
              (item) => `
              <tr>
                <td style="padding:10px 14px;font-size:13px;font-weight:600;color:#475569;border-bottom:1px solid #e2e8f0;width:36%;vertical-align:top;">${encodeHtml(item.label)}</td>
                <td style="padding:10px 14px;font-size:14px;color:#0f172a;border-bottom:1px solid #e2e8f0;vertical-align:top;">${encodeMultilineHtml(item.value)}</td>
              </tr>`,
            )
            .join('')}
        </tbody>
      </table>`
    : '';

  const paragraphsHtml = paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;color:#1e293b;">${encodeMultilineHtml(p)}</p>`,
    )
    .join('\n');

  const closingHtml = input.closingNote
    ? `<p style="margin:16px 0 0 0;font-size:14px;line-height:1.6;color:#334155;">${encodeMultilineHtml(input.closingNote)}</p>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <title>${encodeHtml(safeSubject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;-webkit-font-smoothing:antialiased;">
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#f1f5f9;border-collapse:collapse;">
      <tr>
        <td align="center" style="padding:24px 12px;">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:8px;border-collapse:collapse;">
            <tr>
              <td style="padding:28px 28px 20px 28px;border-bottom:1px solid #e2e8f0;">
                <span style="font-size:16px;font-weight:700;letter-spacing:-0.01em;color:#0f172a;">Corebit Studio</span>
                <span style="font-size:13px;color:#64748b;"> &middot; Corebit Systems</span>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 28px;">
                ${greeting ? `<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#0f172a;">${encodeHtml(greeting)}</p>` : ''}
                ${paragraphsHtml}
                ${summaryRowsHtml}
                ${closingHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:20px 28px 28px 28px;border-top:1px solid #e2e8f0;font-size:13px;line-height:1.6;color:#475569;">
                <p style="margin:0;">
                  Kind regards,<br>
                  <strong style="color:#0f172a;">Corebit Studio</strong><br>
                  Corebit Systems<br>
                  <a href="mailto:${DEFAULT_REPLY_TO}" style="color:#0f172a;text-decoration:underline;">${DEFAULT_REPLY_TO}</a><br>
                  <a href="${STUDIO_WEBSITE_URL}" style="color:#0f172a;text-decoration:underline;">${STUDIO_WEBSITE_URL}</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const textParts: string[] = [];
  if (greeting) textParts.push(greeting, '');
  textParts.push(...paragraphs.map((p) => `${p}\n`));
  if (input.summaryItems?.length) {
    textParts.push(
      ...input.summaryItems.map((item) => `${item.label}: ${item.value}`),
      '',
    );
  }
  if (input.closingNote) {
    textParts.push(input.closingNote, '');
  }
  textParts.push(SIGNATURE_TEXT);

  return {
    subject: safeSubject,
    html,
    text: textParts.join('\n').trim(),
  };
}

interface AcknowledgementCopy {
  subject: string;
  greeting: (name: string) => string;
  received: string;
  contextPrefix: string;
  nextStep: string;
}

const ACK_COPY: Record<SupportedLocale, AcknowledgementCopy> = {
  en: {
    subject: 'We received your inquiry — Corebit Studio',
    greeting: (name) => `Hello ${name},`,
    received: 'Thank you for contacting Corebit Studio. We have received your message and will review the details carefully.',
    contextPrefix: 'Reference',
    nextStep: 'We respond in writing with clear next steps and clarifying questions if needed. You can reply directly to this email to add more details.',
  },
  ru: {
    subject: 'Мы получили вашу заявку — Corebit Studio',
    greeting: (name) => `Здравствуйте, ${name}!`,
    received: 'Спасибо за обращение в Corebit Studio. Мы получили ваше сообщение и внимательно изучим детали запроса.',
    contextPrefix: 'Контекст запроса',
    nextStep: 'Мы ответим вам письменно с предложением дальнейших шагов и уточняющими вопросами при необходимости. Вы можете ответить прямо на это письмо, чтобы дополнить информацию.',
  },
  cnr: {
    subject: 'Primili smo Vaš upit — Corebit Studio',
    greeting: (name) => `Poštovani/a ${name},`,
    received: 'Hvala Vam što ste kontaktirali Corebit Studio. Primili smo Vašu poruku i pažljivo ćemo pregledati detalje.',
    contextPrefix: 'Referenca',
    nextStep: 'Odgovorićemo Vam pisanim putem sa jasnim sljedećim koracima. Možete odgovoriti direktno na ovaj e-mail ako želite da dodate detalje.',
  },
  srb: {
    subject: 'Primili smo Vaš upit — Corebit Studio',
    greeting: (name) => `Poštovani/a ${name},`,
    received: 'Hvala Vam što ste kontaktirali Corebit Studio. Primili smo Vašu poruku i pažljivo ćemo pregledati detalje.',
    contextPrefix: 'Referenca',
    nextStep: 'Odgovorićemo Vam pisanim putem sa jasnim sledećim koracima. Možete odgovoriti direktno na ovaj e-mail ako želite da dodate detalje.',
  },
  sq: {
    subject: 'Kemi marrë kërkesën tuaj — Corebit Studio',
    greeting: (name) => `Përshëndetje ${name},`,
    received: 'Faleminderit që kontaktuat Corebit Studio. E kemi marrë mesazhin tuaj dhe do t’i shqyrtojmë me kujdes detajet.',
    contextPrefix: 'Referenca',
    nextStep: 'Do t’ju përgjigjemi me shkrim me hapat e qartë në vijim. Mund të përgjigjeni direkt në këtë email për të shtuar detaje.',
  },
};

/**
 * Renders a localized client acknowledgement email for contact form submissions.
 */
export function renderClientAcknowledgement(input: {
  name: string;
  locale?: SupportedLocale;
  inquiryContext?: string;
}): RenderedEmailContent {
  const locale = input.locale && input.locale in ACK_COPY ? input.locale : 'en';
  const copy = ACK_COPY[locale];
  const safeName = sanitizeHeaderValue(input.name);

  const paragraphs = [copy.received];
  if (input.inquiryContext) {
    paragraphs.push(`${copy.contextPrefix}: ${sanitizeHeaderValue(input.inquiryContext)}`);
  }
  paragraphs.push(copy.nextStep);

  const rendered = renderCorporateEmail({
    subject: copy.subject,
    bodyParagraphs: [copy.greeting(safeName), ...paragraphs],
  });

  return rendered;
}
