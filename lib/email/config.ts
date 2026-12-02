/**
 * Server-only email configuration for Corebit Studio.
 * Never import this module in Client Components.
 */

export const CORPORATE_DOMAIN = 'corebitsystems.io';
export const DEFAULT_FROM_EMAIL = 'Corebit Studio <corebitstudio@corebitsystems.io>';
export const DEFAULT_REPLY_TO = 'corebitstudio@corebitsystems.io';
export const DEFAULT_CONTACT_EMAIL = 'corebitstudio@corebitsystems.io';
export const CORPORATE_WEBSITE_URL = 'https://corebitsystems.io';
export const STUDIO_WEBSITE_URL = 'https://studio.corebitsystems.io';

export const ALLOWED_ORIGINS = new Set([
  'https://studio.corebitsystems.io',
  'https://www.studio.corebitsystems.io',
]);

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10 MB per file
export const MAX_TOTAL_ATTACHMENTS_BYTES = 10 * 1024 * 1024; // 10 MB total per email
export const MAX_REQUEST_BODY_BYTES = 32 * 1024; // 32 KB max for public form JSON payloads

export interface EmailConfig {
  apiKey: string | undefined;
  from: string;
  replyTo: string;
  contactEmail: string;
  contactAckEnabled: boolean;
}

/**
 * Extracts the bare email address from either "Name <email>" or "email".
 */
export function extractEmailAddress(value: string): string {
  const match = value.match(/<([^>]+)>/);
  return (match ? match[1] : value).trim().toLowerCase();
}

/**
 * Ensures an email address belongs to the verified corporate domain.
 */
export function isCorporateAddress(address: string): boolean {
  const bare = extractEmailAddress(address);
  const atIndex = bare.lastIndexOf('@');
  if (atIndex <= 0) return false;
  const domain = bare.slice(atIndex + 1);
  return domain === CORPORATE_DOMAIN;
}

/**
 * Loads email configuration from environment variables with safe corporate defaults.
 * Throws if executed in a browser environment or if EMAIL_FROM uses an unverified domain.
 */
export function getEmailConfig(): EmailConfig {
  if (typeof window !== 'undefined') {
    throw new Error('Email configuration must only be accessed on the server.');
  }

  const from = (process.env.EMAIL_FROM || DEFAULT_FROM_EMAIL).trim();
  if (!isCorporateAddress(from)) {
    throw new Error(`EMAIL_FROM must use the verified @${CORPORATE_DOMAIN} domain.`);
  }

  const replyTo = (process.env.EMAIL_REPLY_TO || DEFAULT_REPLY_TO).trim();
  const contactEmail = (process.env.CONTACT_EMAIL || DEFAULT_CONTACT_EMAIL).trim();
  const apiKey = process.env.RESEND_API_KEY?.trim() || undefined;
  const contactAckEnabled = process.env.CONTACT_ACK_ENABLED === 'true';

  return {
    apiKey,
    from,
    replyTo,
    contactEmail,
    contactAckEnabled,
  };
}
