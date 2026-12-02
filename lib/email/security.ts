/**
 * Shared security helpers for email endpoints and server actions.
 */

/**
 * Strips CR, LF, and NUL bytes to prevent SMTP/email header injection.
 */
export function sanitizeHeaderValue(input: string): string {
  return input.replace(/[\r\n\0]+/g, ' ').trim();
}

/**
 * Encodes HTML special characters to prevent HTML/XSS injection in email bodies.
 */
export function encodeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .trim();
}

/**
 * Encodes multiline text for safe HTML rendering with <br> line breaks.
 */
export function encodeMultilineHtml(input: string): string {
  return input
    .split(/\r\n|\n|\r/)
    .map(encodeHtml)
    .join('<br>');
}

/**
 * Masks an email address for safe structured logging (no full PII in logs).
 */
export function maskEmail(email: string): string {
  const clean = email.trim().toLowerCase();
  const atIndex = clean.indexOf('@');
  if (atIndex <= 1) return '***';
  const local = clean.slice(0, atIndex);
  const domain = clean.slice(atIndex + 1);
  return `${local[0]}***@${domain}`;
}

/**
 * Sliding-window in-memory rate limiter.
 */
export function checkSlidingWindowRateLimit(
  cache: Map<string, number[]>,
  key: string,
  windowMs: number,
  maxHits: number,
  now = Date.now(),
): boolean {
  const timestamps = cache.get(key) || [];
  const recent = timestamps.filter((t) => now - t < windowMs);
  if (recent.length >= maxHits) {
    cache.set(key, recent);
    return false;
  }
  recent.push(now);
  cache.set(key, recent);
  return true;
}

/**
 * Extracts bounded client IP from request headers.
 */
export function getClientIp(headerGetter: { get(name: string): string | null }): string {
  const rawIp = headerGetter.get('x-forwarded-for') || headerGetter.get('x-real-ip') || '127.0.0.1';
  return rawIp.split(',')[0].trim().slice(0, 45);
}

/**
 * Validates CSRF Origin header for public POST endpoints in production.
 */
export function isAllowedOrigin(request: Request, allowedOrigins: Set<string>): boolean {
  const origin = request.headers.get('origin') ?? '';
  const isDev = process.env.NODE_ENV === 'development';
  if (isDev || !origin) return true;
  return allowedOrigins.has(origin);
}

/**
 * Reads and parses JSON request body while enforcing a strict byte size limit.
 */
export async function readJsonBodyWithLimit(
  request: Request,
  maxBytes: number,
): Promise<{ ok: true; data: unknown } | { ok: false; status: 400 | 413; error: string }> {
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      return { ok: false, status: 413, error: 'Payload too large' };
    }
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return { ok: false, status: 400, error: 'Invalid request body' };
  }

  if (Buffer.byteLength(rawText, 'utf8') > maxBytes) {
    return { ok: false, status: 413, error: 'Payload too large' };
  }

  try {
    return { ok: true, data: JSON.parse(rawText) };
  } catch {
    return { ok: false, status: 400, error: 'Invalid request body' };
  }
}
