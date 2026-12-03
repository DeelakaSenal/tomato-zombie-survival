import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { isEmailJsConfigured, sendVerificationEmail } from '../../frontend/assets/js/emailjs.js';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('EmailJS configuration reports the configured public settings', () => {
  assert.equal(isEmailJsConfigured(), true);
});

test('sendVerificationEmail posts the expected template data', async () => {
  let request;
  globalThis.fetch = async (...args) => {
    request = args;
    return { ok: true };
  };

  await sendVerificationEmail({
    email: 'tomato@example.com',
    name: 'Tomato',
    verificationLink: 'https://example.test/verify?token=abc'
  });

  assert.equal(request[0], 'https://api.emailjs.com/api/v1.0/email/send');
  assert.equal(request[1].method, 'POST');
  assert.equal(request[1].headers['Content-Type'], 'application/json');
  const body = JSON.parse(request[1].body);
  assert.equal(body.service_id, 'service_fuzahj7');
  assert.equal(body.template_id, 'template_sdvuuik');
  assert.equal(body.template_params.to_email, 'tomato@example.com');
  assert.equal(body.template_params.to_name, 'Tomato');
  assert.equal(body.template_params.verification_link, 'https://example.test/verify?token=abc');
});

test('sendVerificationEmail rejects a failed service response', async () => {
  globalThis.fetch = async () => ({ ok: false });

  await assert.rejects(
    sendVerificationEmail({ email: 'tomato@example.com', name: 'Tomato', verificationLink: 'link' }),
    /EmailJS could not send/
  );
});
