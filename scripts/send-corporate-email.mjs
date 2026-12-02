#!/usr/bin/env node
/**
 * Corebit Studio — Local Corporate Email CLI
 *
 * Sends individual business replies, commercial proposals (with PDF attachments),
 * and follow-ups from Corebit Studio <corebitstudio@corebitsystems.io> via Resend.
 *
 * Safety:
 * - Runs locally only (never exposed as a public HTTP endpoint).
 * - Requires explicit `--send` flag; otherwise runs in `--dry-run` preview mode.
 * - Never prints RESEND_API_KEY.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Resend } from 'resend';

const CORPORATE_DOMAIN = 'corebitsystems.io';
const DEFAULT_FROM = 'Corebit Studio <corebitstudio@corebitsystems.io>';
const DEFAULT_REPLY_TO = 'corebitstudio@corebitsystems.io';
const CORPORATE_URL = 'https://studio.corebitsystems.io';
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function parseArgs(argv) {
  const args = { attach: [], send: false, mode: 'reply' };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--send') {
      args.send = true;
    } else if (arg === '--dry-run') {
      args.send = false;
    } else if (arg === '--attach' && argv[i + 1]) {
      args.attach.push(argv[++i]);
    } else if (arg.startsWith('--') && argv[i + 1]) {
      const key = arg.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      args[key] = argv[++i];
    }
  }
  return args;
}

function sanitizeHeader(val) {
  return String(val || '').replace(/[\r\n\0]+/g, ' ').trim();
}

function encodeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

function encodeMultilineHtml(str) {
  return str.split(/\r\n|\n|\r/).map(encodeHtml).join('<br>');
}

function renderCorporateHtml({ subject, recipientName, paragraphs, replyTo }) {
  const greeting = recipientName ? `Hello ${sanitizeHeader(recipientName)},` : '';
  const bodyHtml = paragraphs
    .map((p) => `<p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;color:#1e293b;">${encodeMultilineHtml(p)}</p>`)
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${encodeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#f1f5f9;border-collapse:collapse;">
      <tr>
        <td align="center" style="padding:24px 12px;">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:600px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:8px;border-collapse:collapse;">
            <tr>
              <td style="padding:28px 28px 20px 28px;border-bottom:1px solid #e2e8f0;">
                <span style="font-size:16px;font-weight:700;color:#0f172a;">Corebit Studio</span>
                <span style="font-size:13px;color:#64748b;"> &middot; Corebit Systems</span>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 28px;">
                ${greeting ? `<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#0f172a;">${encodeHtml(greeting)}</p>` : ''}
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:20px 28px 28px 28px;border-top:1px solid #e2e8f0;font-size:13px;line-height:1.6;color:#475569;">
                <p style="margin:0;">
                  Kind regards,<br>
                  <strong style="color:#0f172a;">Corebit Studio</strong><br>
                  Corebit Systems<br>
                  <a href="mailto:${encodeHtml(replyTo)}" style="color:#0f172a;text-decoration:underline;">${encodeHtml(replyTo)}</a><br>
                  <a href="${CORPORATE_URL}" style="color:#0f172a;text-decoration:underline;">${CORPORATE_URL}</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function renderCorporateText({ recipientName, paragraphs, replyTo }) {
  const parts = [];
  if (recipientName) parts.push(`Hello ${sanitizeHeader(recipientName)},`, '');
  for (const p of paragraphs) {
    parts.push(p, '');
  }
  parts.push('Kind regards,', 'Corebit Studio', 'Corebit Systems', replyTo, CORPORATE_URL);
  return parts.join('\n').trim();
}

async function main() {
  loadEnvLocal();
  const args = parseArgs(process.argv.slice(2));

  if (args.status) {
    const apiKey = process.env.RESEND_API_KEY?.trim();
    if (!apiKey) {
      console.error('Error: RESEND_API_KEY is not set in environment or .env.local.');
      process.exit(1);
    }
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.get(String(args.status).trim());
    if (error || !data) {
      console.error('Failed to fetch email status:', error?.name || 'unknown', error?.message || '');
      process.exit(1);
    }
    const statusMap = {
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
    const mapped = statusMap[data.last_event] || 'ACCEPTED';
    console.log(JSON.stringify({ id: data.id, status: mapped, last_event: data.last_event, created_at: data.created_at }));
    return;
  }

  if (!args.to || !args.subject || (!args.body && !args.bodyFile)) {
    console.error(
      'Usage:\n  node scripts/send-corporate-email.mjs --to <email> --subject <subject> (--body <text> | --body-file <path>) [--name <name>] [--mode reply|proposal|followup] [--in-reply-to <msgId>] [--references <id1,id2>] [--attach <file.pdf>] [--send]\n  node scripts/send-corporate-email.mjs --status <emailId>',
    );
    process.exit(1);
  }

  const from = (process.env.EMAIL_FROM || DEFAULT_FROM).trim();
  const replyTo = (process.env.EMAIL_REPLY_TO || DEFAULT_REPLY_TO).trim();

  if (!from.toLowerCase().includes(`@${CORPORATE_DOMAIN}`)) {
    console.error(`Refusing to send: EMAIL_FROM must belong to @${CORPORATE_DOMAIN}`);
    process.exit(1);
  }

  const rawBody = args.bodyFile
    ? fs.readFileSync(path.resolve(process.cwd(), args.bodyFile), 'utf8')
    : args.body;

  const paragraphs = rawBody
    .split(/\r?\n\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length === 0) {
    console.error('Error: Email body is empty.');
    process.exit(1);
  }

  const subject = sanitizeHeader(args.subject);
  const to = sanitizeHeader(args.to).toLowerCase();

  const headers = {};
  if (args.inReplyTo) headers['In-Reply-To'] = sanitizeHeader(args.inReplyTo);
  if (args.references) {
    headers['References'] = args.references
      .split(',')
      .map(sanitizeHeader)
      .filter(Boolean)
      .join(' ');
  }

  const attachments = [];
  let totalEncodedBytes = 0;
  for (const filePath of args.attach) {
    const resolved = path.resolve(process.cwd(), filePath);
    const stat = fs.statSync(resolved);
    if (!stat.isFile()) {
      console.error(`Error: Attachment "${filePath}" is not a regular file.`);
      process.exit(1);
    }
    const content = fs.readFileSync(resolved);
    const encodedSize = Math.ceil(content.byteLength / 3) * 4;
    totalEncodedBytes += encodedSize;
    if (encodedSize > MAX_ATTACHMENT_BYTES || totalEncodedBytes > MAX_ATTACHMENT_BYTES) {
      console.error(`Error: Attachment "${filePath}" exceeds 10 MB Base64-encoded limit.`);
      process.exit(1);
    }
    attachments.push({
      filename: path.basename(resolved),
      content,
    });
  }

  const html = renderCorporateHtml({ subject, recipientName: args.name, paragraphs, replyTo });
  const text = renderCorporateText({ recipientName: args.name, paragraphs, replyTo });
  const idempotencyKey = `cb-cli-${crypto.randomUUID()}`;

  console.log('--- Corporate Email Preview ---');
  console.log(`Mode: ${args.mode}`);
  console.log(`From: ${from}`);
  console.log(`To: ${to}`);
  console.log(`Reply-To: ${replyTo}`);
  console.log(`Subject: ${subject}`);
  if (Object.keys(headers).length) console.log(`Headers: ${JSON.stringify(headers)}`);
  if (attachments.length) console.log(`Attachments: ${attachments.map((a) => `${a.filename} (${a.content.byteLength} B)`).join(', ')}`);
  console.log(`Idempotency-Key: ${idempotencyKey}`);
  console.log('--- Plain Text Body ---');
  console.log(text);
  console.log('-----------------------');

  if (!args.send) {
    console.log('Dry-run complete. Re-run with --send to dispatch via Resend.');
    return;
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.error('Error: RESEND_API_KEY is not set in environment or .env.local.');
    process.exit(1);
  }

  const resend = new Resend(apiKey);
  const { data, error } = await resend.emails.send(
    {
      from,
      to,
      replyTo,
      subject,
      html,
      text,
      headers: Object.keys(headers).length ? headers : undefined,
      attachments: attachments.length ? attachments : undefined,
    },
    { idempotencyKey },
  );

  if (error || !data?.id) {
    console.error('Resend rejected email:', error?.name || 'unknown', error?.message || '');
    process.exit(1);
  }

  console.log(`Email accepted by Resend. Email ID: ${data.id}`);
}

main().catch((err) => {
  console.error('Fatal error:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
