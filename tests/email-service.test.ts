import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CONTACT_EMAIL,
  DEFAULT_FROM_EMAIL,
  DEFAULT_REPLY_TO,
  getEmailConfig,
  isCorporateAddress,
  STUDIO_WEBSITE_URL,
} from '../lib/email/config';
import {
  checkSlidingWindowRateLimit,
  encodeHtml,
  encodeMultilineHtml,
  maskEmail,
  readJsonBodyWithLimit,
  sanitizeHeaderValue,
} from '../lib/email/security';
import {
  renderClientAcknowledgement,
  renderCorporateEmail,
  type SupportedLocale,
} from '../lib/email/templates';
import {
  getEmailStatus,
  sendBusinessReply,
  sendClientAcknowledgement,
  sendContactNotification,
  sendEmail,
  sendFollowUp,
  sendProposal,
} from '../lib/email/service';

test('config: loads corporate defaults and rejects non-corporate EMAIL_FROM', () => {
  const prevFrom = process.env.EMAIL_FROM;
  delete process.env.EMAIL_FROM;

  const cfg = getEmailConfig();
  assert.equal(cfg.from, DEFAULT_FROM_EMAIL);
  assert.equal(cfg.replyTo, DEFAULT_REPLY_TO);
  assert.equal(cfg.contactEmail, DEFAULT_CONTACT_EMAIL);
  assert.equal(isCorporateAddress('Corebit Studio <corebitstudio@corebitsystems.io>'), true);
  assert.equal(isCorporateAddress('attacker@gmail.com'), false);

  process.env.EMAIL_FROM = 'Spoof <attacker@gmail.com>';
  assert.throws(() => getEmailConfig(), /corebitsystems\.io/);

  if (prevFrom === undefined) delete process.env.EMAIL_FROM;
  else process.env.EMAIL_FROM = prevFrom;
});

test('security: header injection sanitization, HTML escaping, and PII masking', () => {
  assert.equal(sanitizeHeaderValue('Hello\r\nBcc: evil@example.com\0'), 'Hello Bcc: evil@example.com');
  assert.equal(encodeHtml('<script>alert("xss")</script>'), '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
  assert.equal(encodeMultilineHtml('Line 1\nLine 2'), 'Line 1<br>Line 2');
  assert.equal(maskEmail('philipp@web-avenue.ch'), 'p***@web-avenue.ch');
});

test('security: sliding window rate limiter enforces max hits and resets', () => {
  const cache = new Map<string, number[]>();
  const t0 = 1_000_000;
  assert.equal(checkSlidingWindowRateLimit(cache, '1.2.3.4', 60_000, 3, t0), true);
  assert.equal(checkSlidingWindowRateLimit(cache, '1.2.3.4', 60_000, 3, t0 + 1000), true);
  assert.equal(checkSlidingWindowRateLimit(cache, '1.2.3.4', 60_000, 3, t0 + 2000), true);
  assert.equal(checkSlidingWindowRateLimit(cache, '1.2.3.4', 60_000, 3, t0 + 3000), false);
  // After window expires
  assert.equal(checkSlidingWindowRateLimit(cache, '1.2.3.4', 60_000, 3, t0 + 61_000), true);
});

test('security: readJsonBodyWithLimit rejects oversized and invalid JSON payloads', async () => {
  const bigBody = JSON.stringify({ message: 'x'.repeat(200) });
  const bigReq = new Request('https://studio.corebitsystems.io/api/send', {
    method: 'POST',
    body: bigBody,
  });
  const bigRes = await readJsonBodyWithLimit(bigReq, 100);
  assert.equal(bigRes.ok, false);
  if (!bigRes.ok) assert.equal(bigRes.status, 413);

  const badReq = new Request('https://studio.corebitsystems.io/api/send', {
    method: 'POST',
    body: '{invalid-json',
  });
  const badRes = await readJsonBodyWithLimit(badReq, 1024);
  assert.equal(badRes.ok, false);
  if (!badRes.ok) assert.equal(badRes.status, 400);
});

test('templates: corporate template includes signature, escapes XSS, and has no tracking pixels', () => {
  const rendered = renderCorporateEmail({
    subject: 'Re: beauty booking platform\r\nInjected: bad',
    recipientName: 'Philipp <script>',
    bodyParagraphs: ['Thank you for reaching out.', '<b>We can help</b>'],
  });

  assert.equal(rendered.subject, 'Re: beauty booking platform Injected: bad');
  assert.match(rendered.html, /&lt;script&gt;/);
  assert.match(rendered.html, /&lt;b&gt;We can help&lt;\/b&gt;/);
  assert.doesNotMatch(rendered.html, /<img/i);
  assert.match(rendered.text, /Kind regards,\nCorebit Studio\nCorebit Systems/);
  assert.ok(rendered.text.includes(DEFAULT_REPLY_TO));
  assert.ok(rendered.text.includes(STUDIO_WEBSITE_URL));
});

test('templates: client acknowledgement supports all 5 locales', () => {
  const locales: SupportedLocale[] = ['en', 'ru', 'cnr', 'srb', 'sq'];
  for (const locale of locales) {
    const res = renderClientAcknowledgement({
      name: 'Philipp',
      locale,
      inquiryContext: 'Business',
    });
    assert.ok(res.subject.length > 5);
    assert.ok(res.html.includes('Philipp'));
    assert.ok(res.text.includes('Corebit Studio'));
  }
});

test('service: rejects missing API key, invalid emails, and path-traversal attachments', async () => {
  const prevKey = process.env.RESEND_API_KEY;
  delete process.env.RESEND_API_KEY;

  const missingKeyRes = await sendEmail({
    to: 'test@example.com',
    subject: 'Test',
    text: 'Hello',
  });
  assert.equal(missingKeyRes.success, false);
  assert.equal(missingKeyRes.errorCode, 'missing_api_key');

  process.env.RESEND_API_KEY = 're_test_dummy_key_123';

  const invalidEmailRes = await sendEmail({
    to: 'bad\r\n@example.com',
    subject: 'Test',
    text: 'Hello',
  });
  assert.equal(invalidEmailRes.success, false);
  assert.equal(invalidEmailRes.errorCode, 'validation_error');

  const badAttachmentRes = await sendEmail({
    to: 'test@example.com',
    subject: 'Test',
    text: 'Hello',
    attachments: [{ filename: '../etc/passwd', content: Buffer.from('abc') }],
  });
  assert.equal(badAttachmentRes.success, false);
  assert.equal(badAttachmentRes.errorCode, 'validation_error');

  // 8 MB raw buffer exceeds 10 MB after Base64 encoding (~10.67 MB)
  const oversizedAttachmentRes = await sendEmail({
    to: 'test@example.com',
    subject: 'Test',
    text: 'Hello',
    attachments: [{ filename: 'large.pdf', content: Buffer.alloc(8 * 1024 * 1024) }],
  });
  assert.equal(oversizedAttachmentRes.success, false);
  assert.equal(oversizedAttachmentRes.errorCode, 'invalid_attachment');

  if (prevKey === undefined) delete process.env.RESEND_API_KEY;
  else process.env.RESEND_API_KEY = prevKey;
});

test('service: sends via Resend with corporate From, Idempotency-Key, threading headers, and bounded retry', async () => {
  const prevKey = process.env.RESEND_API_KEY;
  const prevFetch = globalThis.fetch;
  process.env.RESEND_API_KEY = 're_test_dummy_key_123';

  const capturedCalls: Array<{ url: string; headers: Record<string, string>; body: Record<string, unknown> }> = [];
  let callCount = 0;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    callCount++;
    const reqHeaders: Record<string, string> = {};
    if (init?.headers) {
      const h = new Headers(init.headers);
      h.forEach((v, k) => {
        reqHeaders[k.toLowerCase()] = v;
      });
    }
    capturedCalls.push({
      url: String(input),
      headers: reqHeaders,
      body: JSON.parse(String(init?.body || '{}')),
    });

    // First call simulates transient 429 rate limit; second call succeeds
    if (callCount === 1) {
      return new Response(
        JSON.stringify({ name: 'rate_limit_exceeded', message: 'Rate limited', statusCode: 429 }),
        { status: 429, headers: { 'content-type': 'application/json' } },
      );
    }

    return new Response(JSON.stringify({ id: 'email_mock_123' }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    const replyRes = await sendBusinessReply({
      to: 'info@web-avenue.ch',
      recipientName: 'Philipp Kretzschmar',
      subject: 'Re: beauty booking platform',
      bodyParagraphs: ['Thank you for your inquiry regarding the beauty booking platform.'],
      inReplyTo: '<orig-msg-1@web-avenue.ch>',
      references: ['<orig-msg-1@web-avenue.ch>'],
      idempotencyKey: 'test-idem-key-1',
    });

    assert.equal(replyRes.success, true);
    assert.equal(replyRes.status, 'ACCEPTED');
    assert.equal(replyRes.id, 'email_mock_123');
    assert.equal(replyRes.idempotencyKey, 'test-idem-key-1');
    assert.equal(callCount, 2); // 1 transient retry + 1 success

    const lastCall = capturedCalls[1];
    assert.equal(lastCall.headers['idempotency-key'], 'test-idem-key-1');
    assert.equal(lastCall.body.from, DEFAULT_FROM_EMAIL);
    assert.equal(lastCall.body.reply_to, DEFAULT_REPLY_TO);
    assert.deepEqual(lastCall.body.headers, {
      'In-Reply-To': '<orig-msg-1@web-avenue.ch>',
      References: '<orig-msg-1@web-avenue.ch>',
    });

    // Test contact notification, acknowledgement, proposal with PDF, and follow-up
    const notifyRes = await sendContactNotification({
      leadId: '11111111-2222-3333-4444-555555555555',
      dsrId: 'R-1111',
      name: 'Alice',
      email: 'alice@example.com',
      message: 'Need a booking platform.',
      locale: 'en',
      retention: '2027-12-02',
    });
    assert.equal(notifyRes.success, true);

    const ackRes = await sendClientAcknowledgement({
      name: 'Alice',
      email: 'alice@example.com',
      locale: 'en',
    });
    assert.equal(ackRes.success, true);

    const proposalRes = await sendProposal({
      to: 'info@web-avenue.ch',
      recipientName: 'Philipp',
      subject: 'Proposal: Beauty Booking Platform',
      bodyParagraphs: ['Please find our initial scope and timeline attached.'],
      summaryItems: [{ label: 'Timeline', value: '6-8 weeks' }],
      attachments: [{ filename: 'proposal.pdf', content: Buffer.from('%PDF-1.4 mock') }],
    });
    assert.equal(proposalRes.success, true);

    const followUpRes = await sendFollowUp({
      to: 'info@web-avenue.ch',
      recipientName: 'Philipp',
      subject: 'Follow-up: beauty booking platform',
      bodyParagraphs: ['Checking in on our previous message.'],
    });
    assert.equal(followUpRes.success, true);
  } finally {
    globalThis.fetch = prevFetch;
    if (prevKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = prevKey;
  }
});

test('service: getEmailStatus distinguishes ACCEPTED, SENT, and DELIVERED', async () => {
  const prevKey = process.env.RESEND_API_KEY;
  const prevFetch = globalThis.fetch;
  process.env.RESEND_API_KEY = 're_test_dummy_key_123';

  let nextEvent = 'queued';
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ id: 'email_123', last_event: nextEvent }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })) as typeof fetch;

  try {
    nextEvent = 'queued';
    assert.equal((await getEmailStatus('email_123')).status, 'ACCEPTED');
    nextEvent = 'sent';
    assert.equal((await getEmailStatus('email_123')).status, 'SENT');
    nextEvent = 'delivered';
    assert.equal((await getEmailStatus('email_123')).status, 'DELIVERED');
  } finally {
    globalThis.fetch = prevFetch;
    if (prevKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = prevKey;
  }
});
