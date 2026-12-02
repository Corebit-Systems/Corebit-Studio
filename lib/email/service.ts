import { Resend } from 'resend';
import { randomUUID } from 'crypto';
import { z } from 'zod';
import {
  getEmailConfig,
  isCorporateAddress,
  MAX_ATTACHMENT_BYTES,
  MAX_TOTAL_ATTACHMENTS_BYTES,
} from './config';
import { encodeHtml, encodeMultilineHtml, maskEmail, sanitizeHeaderValue } from './security';
import {
  renderClientAcknowledgement,
  renderCorporateEmail,
  type SupportedLocale,
} from './templates';

// ── Validation schemas ───────────────────────────────────────────────────────
const SingleEmailSchema = z
  .string()
  .trim()
  .email('Invalid email address')
  .max(254, 'Email address too long')
  .refine((val) => !/[\r\n\0]/.test(val), 'Invalid characters in email address')
  .transform((val) => val.toLowerCase());

const EmailListSchema = z.union([
  SingleEmailSchema,
  z.array(SingleEmailSchema).min(1).max(20),
]);

const AttachmentSchema = z.object({
  filename: z
    .string()
    .trim()
    .min(1, 'Attachment filename is required')
    .max(180, 'Attachment filename too long')
    .refine((val) => !/[/\\\r\n\0]/.test(val), 'Invalid attachment filename'),
  content: z.union([z.instanceof(Buffer), z.string().min(1)]),
  contentType: z.string().trim().max(120).optional(),
}).strict();

const SendEmailInputSchema = z.object({
  to: EmailListSchema,
  subject: z.string().trim().min(1, 'Subject is required').max(250, 'Subject too long'),
  html: z.string().min(1).optional(),
  text: z.string().min(1).optional(),
  replyTo: EmailListSchema.optional(),
  cc: EmailListSchema.optional(),
  bcc: EmailListSchema.optional(),
  headers: z.record(z.string(), z.string()).optional(),
  attachments: z.array(AttachmentSchema).max(10).optional(),
  idempotencyKey: z.string().trim().min(1).max(256).optional(),
}).refine((data) => Boolean(data.html || data.text), {
  message: 'Either html or text body is required',
});

export type EmailAttachmentInput = z.infer<typeof AttachmentSchema>;

export interface SendEmailInput {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  replyTo?: string | string[];
  cc?: string | string[];
  bcc?: string | string[];
  headers?: Record<string, string>;
  attachments?: EmailAttachmentInput[];
  idempotencyKey?: string;
}

export type EmailDeliveryStatus =
  | 'ACCEPTED'
  | 'SENT'
  | 'DELIVERED'
  | 'DELIVERY_DELAYED'
  | 'BOUNCED'
  | 'COMPLAINED'
  | 'FAILED'
  | 'SUPPRESSED'
  | 'UNKNOWN';

export interface SendEmailResult {
  success: boolean;
  status?: 'ACCEPTED';
  id?: string;
  idempotencyKey: string;
  errorCode?: string;
  errorMessage?: string;
}

export interface EmailStatusResult {
  success: boolean;
  id: string;
  status: EmailDeliveryStatus;
  lastEvent?: string;
  errorCode?: string;
  errorMessage?: string;
}

export interface ContactNotificationInput {
  leadId: string;
  dsrId: string;
  name: string;
  email: string;
  message: string;
  locale: SupportedLocale;
  retention: string;
  projectTitle?: string;
  packageDetails?: string;
  inquiryContext?: string;
  source?: string;
  idempotencyKey?: string;
}

export interface ClientAcknowledgementInput {
  name: string;
  email: string;
  locale: SupportedLocale;
  inquiryContext?: string;
  idempotencyKey?: string;
}

export interface BusinessReplyInput {
  to: string;
  recipientName?: string;
  subject: string;
  bodyParagraphs: string[];
  closingNote?: string;
  inReplyTo?: string;
  references?: string[];
  attachments?: EmailAttachmentInput[];
  idempotencyKey?: string;
}

export interface ProposalInput {
  to: string;
  recipientName?: string;
  subject: string;
  bodyParagraphs: string[];
  summaryItems?: Array<{ label: string; value: string }>;
  closingNote?: string;
  attachments?: EmailAttachmentInput[];
  inReplyTo?: string;
  references?: string[];
  idempotencyKey?: string;
}

export interface FollowUpInput {
  to: string;
  recipientName?: string;
  subject: string;
  bodyParagraphs: string[];
  closingNote?: string;
  inReplyTo?: string;
  references?: string[];
  idempotencyKey?: string;
}

const TRANSIENT_ERROR_NAMES = new Set([
  'rate_limit_exceeded',
  'application_error',
  'internal_server_error',
]);

let cachedResendClient: Resend | null = null;
let cachedApiKey: string | undefined;

function getResendClient(apiKey: string): Resend {
  if (!cachedResendClient || cachedApiKey !== apiKey) {
    cachedResendClient = new Resend(apiKey);
    cachedApiKey = apiKey;
  }
  return cachedResendClient;
}

/**
 * Returns the transmitted byte size accounting for Base64 encoding overhead (~33%).
 */
function getAttachmentEncodedByteSize(content: Buffer | string): number {
  if (Buffer.isBuffer(content)) {
    return Math.ceil(content.byteLength / 3) * 4;
  }
  return Buffer.byteLength(content, 'utf8');
}

function sanitizeCustomHeaders(headers?: Record<string, string>): Record<string, string> | undefined {
  if (!headers) return undefined;
  const sanitized: Record<string, string> = {};
  for (const [key, value] of Object.entries(headers)) {
    const cleanKey = sanitizeHeaderValue(key);
    const cleanValue = sanitizeHeaderValue(value);
    if (cleanKey && cleanValue) {
      sanitized[cleanKey] = cleanValue;
    }
  }
  return Object.keys(sanitized).length > 0 ? sanitized : undefined;
}

function buildThreadHeaders(inReplyTo?: string, references?: string[]): Record<string, string> | undefined {
  const headers: Record<string, string> = {};
  if (inReplyTo) {
    const cleanReplyTo = sanitizeHeaderValue(inReplyTo);
    if (cleanReplyTo) headers['In-Reply-To'] = cleanReplyTo;
  }
  if (references?.length) {
    const cleanRefs = references.map(sanitizeHeaderValue).filter(Boolean);
    if (cleanRefs.length > 0) headers['References'] = cleanRefs.join(' ');
  }
  return Object.keys(headers).length > 0 ? headers : undefined;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Core server-side email dispatch function using Resend.
 * Enforces corporate From address, attachment size limits, header sanitization,
 * idempotency keys, and bounded single retry on transient errors.
 */
export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const idempotencyKey = input.idempotencyKey?.trim() || `cb-${randomUUID()}`;

  let config;
  try {
    config = getEmailConfig();
  } catch (err) {
    return {
      success: false,
      idempotencyKey,
      errorCode: 'configuration_error',
      errorMessage: err instanceof Error ? err.message : 'Invalid email configuration',
    };
  }

  if (!config.apiKey) {
    console.warn('[email/service] RESEND_API_KEY not set — email not dispatched.');
    return {
      success: false,
      idempotencyKey,
      errorCode: 'missing_api_key',
      errorMessage: 'Email service is not configured',
    };
  }

  if (!isCorporateAddress(config.from)) {
    return {
      success: false,
      idempotencyKey,
      errorCode: 'invalid_from_address',
      errorMessage: 'Sender address must belong to corebitsystems.io',
    };
  }

  const parsed = SendEmailInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      idempotencyKey,
      errorCode: 'validation_error',
      errorMessage: parsed.error.issues[0]?.message || 'Invalid email parameters',
    };
  }

  const data = parsed.data;

  // Validate Base64-encoded attachment sizes without throwing
  let totalAttachmentBytes = 0;
  const mappedAttachments: Array<{ filename: string; content: Buffer | string; contentType?: string }> = [];
  if (data.attachments) {
    for (const att of data.attachments) {
      const encodedSize = getAttachmentEncodedByteSize(att.content);
      if (encodedSize > MAX_ATTACHMENT_BYTES) {
        return {
          success: false,
          idempotencyKey,
          errorCode: 'invalid_attachment',
          errorMessage: `Attachment "${att.filename}" exceeds ${MAX_ATTACHMENT_BYTES / (1024 * 1024)} MB encoded limit`,
        };
      }
      totalAttachmentBytes += encodedSize;
      if (totalAttachmentBytes > MAX_TOTAL_ATTACHMENTS_BYTES) {
        return {
          success: false,
          idempotencyKey,
          errorCode: 'invalid_attachment',
          errorMessage: `Total attachments exceed ${MAX_TOTAL_ATTACHMENTS_BYTES / (1024 * 1024)} MB encoded limit`,
        };
      }
      mappedAttachments.push({
        filename: att.filename,
        content: att.content,
        contentType: att.contentType,
      });
    }
  }

  const payload = {
    from: config.from,
    to: data.to,
    subject: sanitizeHeaderValue(data.subject),
    replyTo: data.replyTo ?? config.replyTo,
    cc: data.cc,
    bcc: data.bcc,
    headers: sanitizeCustomHeaders(data.headers),
    html: data.html,
    text: data.text,
    attachments: mappedAttachments.length ? mappedAttachments : undefined,
    react: undefined,
  };

  const resend = getResendClient(config.apiKey);
  const recipients = Array.isArray(data.to) ? data.to.map(maskEmail) : [maskEmail(data.to)];

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await resend.emails.send(
        payload as Parameters<Resend['emails']['send']>[0],
        { idempotencyKey },
      );

      if (response.data?.id && !response.error) {
        console.log(
          JSON.stringify({
            event: 'email_dispatched',
            email_id: response.data.id,
            idempotency_key: idempotencyKey,
            recipients,
            attempt,
          }),
        );
        return {
          success: true,
          status: 'ACCEPTED',
          id: response.data.id,
          idempotencyKey,
        };
      }

      const errorCode = response.error?.name || 'resend_rejected';
      const isTransient = TRANSIENT_ERROR_NAMES.has(errorCode);

      if (attempt === 1 && isTransient) {
        await sleep(300);
        continue;
      }

      console.error(
        JSON.stringify({
          event: 'email_rejected',
          idempotency_key: idempotencyKey,
          recipients,
          reason: errorCode,
          attempt,
        }),
      );
      return {
        success: false,
        idempotencyKey,
        errorCode,
        errorMessage: response.error?.message || 'Email delivery rejected',
      };
    } catch (err) {
      if (attempt === 1) {
        await sleep(300);
        continue;
      }
      const reason = err instanceof Error ? err.name : 'unknown';
      console.error(
        JSON.stringify({
          event: 'email_failed',
          idempotency_key: idempotencyKey,
          recipients,
          reason,
          attempt,
        }),
      );
      return {
        success: false,
        idempotencyKey,
        errorCode: 'network_error',
        errorMessage: 'Failed to communicate with email provider',
      };
    }
  }

  return {
    success: false,
    idempotencyKey,
    errorCode: 'unknown_error',
    errorMessage: 'Email dispatch failed',
  };
}

/**
 * Sends internal GDPR-compliant lead notification to Corebit Studio.
 * Uses the validated client email in Reply-To while keeping From strictly corporate.
 */
export async function sendContactNotification(
  input: ContactNotificationInput,
): Promise<SendEmailResult> {
  const config = getEmailConfig();
  const dateStr = new Date().toLocaleString('en-US', { timeZone: 'UTC' }) + ' UTC';
  const safeName = encodeHtml(sanitizeHeaderValue(input.name));
  const safeEmail = encodeHtml(sanitizeHeaderValue(input.email));
  const safeMessage = encodeMultilineHtml(input.message);
  const replyHref = `mailto:${encodeURIComponent(input.email).replace('%40', '@')}`;

  const html = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #050506; color: #f4f4f5; margin: 0; padding: 0; -webkit-font-smoothing: antialiased; }
      .wrap { max-width: 600px; margin: 0 auto; padding: 24px; box-sizing: border-box; }
      .card { background: #0d0d11; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; padding: 32px; box-shadow: 0 8px 30px rgba(0,0,0,0.3); }
      .header { border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 20px; margin-bottom: 24px; }
      .brand { font-size: 20px; font-weight: 700; color: #fff; letter-spacing: -0.02em; }
      .badge { display: inline-block; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: #10b981; background: rgba(16,185,129,0.1); padding: 6px 12px; border-radius: 9999px; margin-top: 8px; }
      .label { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em; color: #71717a; margin-top: 20px; margin-bottom: 6px; }
      .value { font-size: 15px; color: #e4e4e7; line-height: 1.5; }
      .msg-box { background: #16161e; border: 1px solid rgba(255,255,255,0.04); border-radius: 10px; padding: 18px; font-size: 14px; color: #d4d4d8; overflow-wrap: anywhere; line-height: 1.6; margin-top: 6px; }
      .retention { margin-top: 28px; padding: 14px; background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.2); border-radius: 10px; font-size: 12px; color: #fca5a5; }
      .footer { margin-top: 24px; font-size: 11px; color: #52525b; text-align: center; }
    </style>
  </head>
  <body>
    <div class="wrap">
      <div class="card">
        <div class="header">
          <div class="brand">Corebit Studio</div>
          <div class="badge">Secure Internal Record</div>
        </div>

        <div class="label">Client Name</div>
        <div class="value">${safeName}</div>

        <div class="label">Contact Email</div>
        <div class="value">${safeEmail}</div>
        <a href="${replyHref}" style="display:inline-block;margin-top:12px;padding:11px 16px;border-radius:8px;background:#047857;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;">Reply to client</a>

        ${input.projectTitle ? `
          <div class="label">Reference Project</div>
          <div class="value">${encodeHtml(input.projectTitle)}</div>
        ` : ''}

        ${input.packageDetails ? `
          <div class="label">Selected Package</div>
          <div class="value">${encodeHtml(input.packageDetails)}</div>
        ` : ''}

        ${input.source ? `
          <div class="label">Source</div>
          <div class="value">${encodeHtml(input.source)}</div>
        ` : ''}

        <div class="label">Project Details</div>
        <div class="msg-box">${safeMessage}</div>

        <div class="label">Locale and submission time</div>
        <div class="value">${encodeHtml(input.locale)} &middot; ${dateStr}</div>

        <div class="label">Lead ID (Secure Reference)</div>
        <div class="value" style="font-family:monospace;color:#34d399;">${encodeHtml(input.leadId)}</div>

        <div class="retention">
          &#x26A0;&#xFE0F; GDPR Compliance Notice &#x2014; Data Retention Policy<br><br>
          This record constitutes the secure internal data store under GDPR Article 32.<br>
          <strong>Retention Expiry:</strong> ${encodeHtml(input.retention)} (12 months from submission).<br>
          <strong>Data Subject Request ID:</strong> ${encodeHtml(input.dsrId)}<br><br>
          This record must be anonymized or permanently deleted by the expiry date.
          For Right to Erasure (Article 17) requests, reference the Lead ID or DSR ID above.
        </div>
      </div>
      <div class="footer">
        Automated &#x2014; studio.corebitsystems.io &#xB7; Internal Use Only &#xB7; Do Not Forward
      </div>
    </div>
  </body>
</html>`;

  const text = [
    'Corebit Studio — New inquiry',
    `Client: ${sanitizeHeaderValue(input.name)}`,
    `Reply to: ${sanitizeHeaderValue(input.email)}`,
    input.projectTitle ? `Reference project: ${input.projectTitle}` : undefined,
    input.packageDetails ? `Selected package: ${input.packageDetails}` : undefined,
    input.source ? `Source: ${input.source}` : undefined,
    '',
    'Project details',
    input.message,
    '',
    `Locale: ${input.locale} · Submitted: ${dateStr}`,
    `Lead ID: ${input.leadId}`,
    `Data Subject Request ID: ${input.dsrId}`,
    `Retention expiry: ${input.retention}. Anonymize or delete this record by the expiry date.`,
    'Internal use only. Do not forward.',
  ]
    .filter((line): line is string => line !== undefined)
    .join('\n');

  const contextSuffix = input.inquiryContext ? ` · ${sanitizeHeaderValue(input.inquiryContext)}` : '';
  const subject = `[Lead #${input.leadId.slice(0, 8)}] New Inquiry${contextSuffix} · ${input.dsrId} · Retention until ${input.retention}`;

  return sendEmail({
    to: config.contactEmail,
    replyTo: input.email,
    subject,
    html,
    text,
    idempotencyKey: input.idempotencyKey || `lead-notify-${input.leadId}`,
  });
}

/**
 * Sends a localized acknowledgement email to a visitor who submitted a contact inquiry.
 */
export async function sendClientAcknowledgement(
  input: ClientAcknowledgementInput,
): Promise<SendEmailResult> {
  const config = getEmailConfig();
  const rendered = renderClientAcknowledgement({
    name: input.name,
    locale: input.locale,
    inquiryContext: input.inquiryContext,
  });

  return sendEmail({
    to: input.email,
    replyTo: config.replyTo,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
    idempotencyKey: input.idempotencyKey || `lead-ack-${randomUUID()}`,
  });
}

/**
 * Sends an individual corporate reply to a client from Corebit Studio.
 * Supports email threading via In-Reply-To and References headers.
 */
export async function sendBusinessReply(input: BusinessReplyInput): Promise<SendEmailResult> {
  const config = getEmailConfig();
  const rendered = renderCorporateEmail({
    subject: input.subject,
    recipientName: input.recipientName,
    bodyParagraphs: input.bodyParagraphs,
    closingNote: input.closingNote,
  });

  return sendEmail({
    to: input.to,
    replyTo: config.replyTo,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
    headers: buildThreadHeaders(input.inReplyTo, input.references),
    attachments: input.attachments,
    idempotencyKey: input.idempotencyKey,
  });
}

/**
 * Sends a commercial proposal email with optional structured summary and PDF attachments.
 */
export async function sendProposal(input: ProposalInput): Promise<SendEmailResult> {
  const config = getEmailConfig();
  const rendered = renderCorporateEmail({
    subject: input.subject,
    recipientName: input.recipientName,
    bodyParagraphs: input.bodyParagraphs,
    summaryItems: input.summaryItems,
    closingNote: input.closingNote,
  });

  return sendEmail({
    to: input.to,
    replyTo: config.replyTo,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
    headers: buildThreadHeaders(input.inReplyTo, input.references),
    attachments: input.attachments,
    idempotencyKey: input.idempotencyKey,
  });
}

/**
 * Sends a follow-up email to a client, preserving thread headers when provided.
 */
export async function sendFollowUp(input: FollowUpInput): Promise<SendEmailResult> {
  const config = getEmailConfig();
  const rendered = renderCorporateEmail({
    subject: input.subject,
    recipientName: input.recipientName,
    bodyParagraphs: input.bodyParagraphs,
    closingNote: input.closingNote,
  });

  return sendEmail({
    to: input.to,
    replyTo: config.replyTo,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
    headers: buildThreadHeaders(input.inReplyTo, input.references),
    idempotencyKey: input.idempotencyKey,
  });
}

const EVENT_STATUS_MAP: Record<string, EmailDeliveryStatus> = {
  delivered: 'DELIVERED',
  sent: 'SENT',
  delivery_delayed: 'DELIVERY_DELAYED',
  bounced: 'BOUNCED',
  complained: 'COMPLAINED',
  failed: 'FAILED',
  suppressed: 'SUPPRESSED',
  queued: 'ACCEPTED',
  scheduled: 'ACCEPTED',
};

/**
 * Retrieves the actual delivery status from Resend for an accepted Email ID.
 * Distinguishes ACCEPTED, SENT, and DELIVERED based on Resend last_event.
 */
export async function getEmailStatus(emailId: string): Promise<EmailStatusResult> {
  const cleanId = emailId.trim();
  if (!cleanId) {
    return {
      success: false,
      id: cleanId,
      status: 'UNKNOWN',
      errorCode: 'validation_error',
      errorMessage: 'Email ID is required',
    };
  }

  const config = getEmailConfig();
  if (!config.apiKey) {
    return {
      success: false,
      id: cleanId,
      status: 'UNKNOWN',
      errorCode: 'missing_api_key',
      errorMessage: 'Email service is not configured',
    };
  }

  const resend = getResendClient(config.apiKey);
  const { data, error } = await resend.emails.get(cleanId);
  if (error || !data) {
    return {
      success: false,
      id: cleanId,
      status: 'UNKNOWN',
      errorCode: error?.name || 'not_found',
      errorMessage: error?.message || 'Unable to retrieve email status',
    };
  }

  const lastEvent = data.last_event || undefined;
  const status = (lastEvent && EVENT_STATUS_MAP[lastEvent]) || 'ACCEPTED';

  return {
    success: true,
    id: data.id,
    status,
    lastEvent,
  };
}
