export function zohoAccountsBaseUrl(env) {
  return (env.ZOHO_ACCOUNTS_BASE_URL || 'https://accounts.zoho.com').replace(/\/+$/, '');
}

export function zohoApiBaseUrl(env) {
  return (env.ZOHO_API_BASE_URL || 'https://www.zohoapis.com').replace(/\/+$/, '');
}

export async function refreshZohoAccessToken(env, fetchImpl = fetch) {
  for (const key of ['ZOHO_CLIENT_ID', 'ZOHO_CLIENT_SECRET', 'ZOHO_REFRESH_TOKEN']) {
    if (!env[key]) {
      throw new Error(`${key} is required to refresh a Zoho access token.`);
    }
  }

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    client_id: env.ZOHO_CLIENT_ID,
    client_secret: env.ZOHO_CLIENT_SECRET,
    refresh_token: env.ZOHO_REFRESH_TOKEN,
  });

  const response = await fetchImpl(`${zohoAccountsBaseUrl(env)}/oauth/v2/token`, {
    method: 'POST',
    headers: { accept: 'application/json' },
    body,
  });
  const json = await response.json();
  if (!response.ok || !json.access_token) {
    throw new Error(`Zoho token refresh failed: ${JSON.stringify(json)}`);
  }

  return json.access_token;
}

export async function getZohoAccessToken(env, fetchImpl = fetch) {
  if (env.ZOHO_ACCESS_TOKEN) {
    return env.ZOHO_ACCESS_TOKEN;
  }

  return refreshZohoAccessToken(env, fetchImpl);
}

export async function zohoRequest(env, path, options = {}, fetchImpl = fetch) {
  const accessToken = await getZohoAccessToken(env, fetchImpl);
  const response = await fetchImpl(`${zohoApiBaseUrl(env)}${path}`, {
    ...options,
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      ...(options.headers || {}),
      Authorization: `Zoho-oauthtoken ${accessToken}`,
    },
  });
  const text = await response.text();
  const body = text ? JSON.parse(text) : {};
  if (!response.ok) {
    throw new Error(`Zoho CRM returned HTTP ${response.status}: ${JSON.stringify(body)}`);
  }

  return body;
}

export async function getZohoDeal(env, dealId, fetchImpl = fetch) {
  const fields = [
    env.ZOHO_DEAL_NAME_FIELD || 'Deal_Name',
    env.ZOHO_DEAL_AMOUNT_FIELD || 'Amount',
    env.ZOHO_DEAL_CURRENCY_FIELD || 'Currency',
  ].join(',');
  const body = await zohoRequest(env, `/crm/v8/Deals/${encodeURIComponent(dealId)}?fields=${encodeURIComponent(fields)}`, {}, fetchImpl);
  const deal = body.data?.[0];
  if (!deal) {
    throw new Error(`Zoho Deal ${dealId} was not found.`);
  }

  return deal;
}

export async function updateZohoDealWithPaymentLink(env, dealId, paymentLink, fetchImpl = fetch) {
  const urlField = env.ZOHO_PAYMENT_LINK_FIELD || 'MakePay_Payment_Link';
  const uidField = env.ZOHO_PAYMENT_LINK_UID_FIELD || 'MakePay_Payment_Link_UID';
  const record = {
    id: dealId,
    [urlField]: paymentLink.url,
    [uidField]: paymentLink.uid,
  };

  return zohoRequest(env, `/crm/v8/Deals/${encodeURIComponent(dealId)}`, {
    method: 'PUT',
    body: JSON.stringify({ data: [record] }),
  }, fetchImpl);
}

export function buildPaymentLinkPayload(deal, override = {}) {
  const nameField = override.nameField || 'Deal_Name';
  const amountField = override.amountField || 'Amount';
  const currencyField = override.currencyField || 'Currency';
  const dealId = String(deal.id || override.dealId || '');

  return {
    title: override.title || deal[nameField] || `Zoho Deal ${dealId}`,
    amount: String(override.amount || deal[amountField] || ''),
    currency: override.currency || deal[currencyField] || 'USD',
    returnUrl: override.returnUrl,
    successUrl: override.successUrl || override.returnUrl,
    failureUrl: override.failureUrl || override.returnUrl,
    metadata: {
      source: 'zoho-crm',
      zohoDealId: dealId,
    },
  };
}

