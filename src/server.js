import { createServer } from 'node:http';
import { createPaymentLinkForZohoDeal } from './connector.js';
import { verifyMakePayWebhook } from './makepay.js';

export function createMakePayZohoServer(env = process.env, fetchImpl = fetch) {
  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
      const createMatch = request.method === 'POST' && /^\/zoho\/deals\/([^/]+)\/payment-link$/.exec(url.pathname);

      if (createMatch) {
        const body = await readJson(request);
        const result = await createPaymentLinkForZohoDeal(env, decodeURIComponent(createMatch[1]), body, fetchImpl);
        writeJson(response, 200, result);
        return;
      }

      if (request.method === 'POST' && url.pathname === '/makepay/webhooks') {
        const rawBody = await readText(request);
        const valid = verifyMakePayWebhook(rawBody, request.headers['x-makepay-signature'], env.MAKEPAY_WEBHOOK_SECRET);
        if (!valid) {
          writeJson(response, 401, { error: 'Invalid MakePay signature.' });
          return;
        }

        writeJson(response, 202, { received: true });
        return;
      }

      writeJson(response, 404, { error: 'Not found.' });
    } catch (error) {
      writeJson(response, 500, { error: error.message });
    }
  });
}

async function readJson(request) {
  const text = await readText(request);
  return text ? JSON.parse(text) : {};
}

async function readText(request) {
  const chunks = [];
  for await (const chunk of request) {
    chunks.push(chunk);
  }

  return Buffer.concat(chunks).toString('utf8');
}

function writeJson(response, statusCode, body) {
  response.writeHead(statusCode, { 'content-type': 'application/json' });
  response.end(JSON.stringify(body));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const port = Number(process.env.PORT || 8787);
  createMakePayZohoServer().listen(port, () => {
    console.log(`MakePay Zoho CRM connector listening on :${port}`);
  });
}

