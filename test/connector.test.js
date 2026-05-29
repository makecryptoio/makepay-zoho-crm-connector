import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import test from 'node:test';
import { createPaymentLinkForZohoDeal } from '../src/connector.js';
import { verifyMakePayWebhook } from '../src/makepay.js';
import { buildPaymentLinkPayload, refreshZohoAccessToken } from '../src/zoho.js';

const env = {
  ZOHO_ACCESS_TOKEN: 'zoho_access_token',
  ZOHO_API_BASE_URL: 'https://www.zohoapis.com',
  MAKEPAY_KEY_ID: 'makepay_key_id',
  MAKEPAY_KEY_SECRET: 'makepay_key_secret',
};

test('builds MakePay payload from a Zoho Deal', () => {
  const payload = buildPaymentLinkPayload({
    id: '123',
    Deal_Name: 'Enterprise rollout',
    Amount: 4200,
    Currency: 'EUR',
  });

  assert.equal(payload.title, 'Enterprise rollout');
  assert.equal(payload.amount, '4200');
  assert.equal(payload.currency, 'EUR');
  assert.deepEqual(payload.metadata, { source: 'zoho-crm', zohoDealId: '123' });
});

test('refreshes a Zoho OAuth access token', async () => {
  const calls = [];
  const token = await refreshZohoAccessToken({
    ZOHO_CLIENT_ID: 'client',
    ZOHO_CLIENT_SECRET: 'secret',
    ZOHO_REFRESH_TOKEN: 'refresh',
  }, async (url, options) => {
    calls.push({ url, options });
    return jsonResponse({ access_token: 'new_access_token' });
  });

  assert.equal(token, 'new_access_token');
  assert.equal(calls[0].url, 'https://accounts.zoho.com/oauth/v2/token');
  assert.equal(calls[0].options.method, 'POST');
});

test('creates MakePay link and updates the Zoho Deal fields', async () => {
  const calls = [];
  const result = await createPaymentLinkForZohoDeal(env, '123', { returnUrl: 'https://example.com/thanks' }, async (url, options = {}) => {
    calls.push({ url, options });
    if (url.includes('/crm/v8/Deals/123?')) {
      return textResponse({ data: [{ id: '123', Deal_Name: 'Deal A', Amount: 50, Currency: 'USD' }] });
    }
    if (url.includes('/api/partner/v1/makepay/payment-links')) {
      assert.equal(options.headers['X-MakeCrypto-Key-Id'], 'makepay_key_id');
      return textResponse({ paymentLink: { uid: 'plink_123', url: 'https://pay.example/plink_123' } });
    }
    if (url.endsWith('/crm/v8/Deals/123')) {
      assert.equal(options.method, 'PUT');
      assert.equal(options.headers.Authorization, 'Zoho-oauthtoken zoho_access_token');
      const body = JSON.parse(options.body);
      assert.equal(body.data[0].MakePay_Payment_Link, 'https://pay.example/plink_123');
      return textResponse({ data: [{ code: 'SUCCESS' }] });
    }
    throw new Error(`Unexpected URL ${url}`);
  });

  assert.equal(result.paymentLink.uid, 'plink_123');
  assert.equal(calls.length, 3);
});

test('verifies MakePay webhook signatures', () => {
  const rawBody = '{"type":"payment.succeeded"}';
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHmac('sha256', 'webhook_secret').update(`${timestamp}.${rawBody}`).digest('hex');

  assert.equal(verifyMakePayWebhook(rawBody, `t=${timestamp},v1=${signature}`, 'webhook_secret', timestamp), true);
  assert.equal(verifyMakePayWebhook(rawBody, `t=${timestamp},v1=${signature}`, 'wrong_secret', timestamp), false);
});

function textResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  };
}

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

