import { createHmac, timingSafeEqual } from 'node:crypto';

export async function createMakePayPaymentLink(env, payload, fetchImpl = fetch) {
  if (!env.MAKEPAY_KEY_ID || !env.MAKEPAY_KEY_SECRET) {
    throw new Error('MAKEPAY_KEY_ID and MAKEPAY_KEY_SECRET are required.');
  }

  const baseUrl = (env.MAKEPAY_BASE_URL || 'https://www.makecrypto.io').replace(/\/+$/, '');
  const response = await fetchImpl(`${baseUrl}/api/partner/v1/makepay/payment-links`, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'X-MakeCrypto-Key-Id': env.MAKEPAY_KEY_ID,
      'X-MakeCrypto-Key-Secret': env.MAKEPAY_KEY_SECRET,
    },
    body: JSON.stringify({
      status: 'active',
      sendPaymentRequestEmail: false,
      payload,
    }),
  });

  const text = await response.text();
  const body = text ? JSON.parse(text) : {};
  if (!response.ok) {
    throw new Error(`MakePay returned HTTP ${response.status}: ${JSON.stringify(body)}`);
  }

  return normalizePaymentLink(body);
}

export function normalizePaymentLink(response) {
  const paymentLink = response.paymentLink || response;
  return {
    uid: paymentLink.uid || paymentLink.id || '',
    url: paymentLink.url || paymentLink.checkoutUrl || paymentLink.paymentUrl || '',
    raw: response,
  };
}

export function verifyMakePayWebhook(rawBody, signatureHeader, secret, nowSeconds = Math.floor(Date.now() / 1000), toleranceSeconds = 300) {
  if (!rawBody || !signatureHeader || !secret) {
    return false;
  }

  const parts = Object.fromEntries(
    String(signatureHeader)
      .split(',')
      .map((part) => part.trim().split('=', 2))
      .filter((part) => part.length === 2),
  );
  const timestamp = Number(parts.t);
  const signature = String(parts.v1 || '').toLowerCase();
  if (!Number.isFinite(timestamp) || timestamp <= 0 || !/^[0-9a-f]+$/i.test(signature)) {
    return false;
  }

  if (Math.abs(nowSeconds - timestamp) > toleranceSeconds) {
    return false;
  }

  const expected = createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex');
  const expectedBuffer = Buffer.from(expected, 'hex');
  const signatureBuffer = Buffer.from(signature, 'hex');
  return expectedBuffer.length === signatureBuffer.length && timingSafeEqual(expectedBuffer, signatureBuffer);
}

