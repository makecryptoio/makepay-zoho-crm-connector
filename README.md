# MakePay Zoho CRM Connector

Node connector for creating MakePay payment links from Zoho CRM Deals and
writing the hosted checkout URL back to Zoho CRM.

## Features

- Refreshes Zoho OAuth access tokens from a stored refresh token.
- Reads Zoho CRM v8 Deal records.
- Creates MakePay hosted payment links from Deal name, amount, currency, and
  metadata.
- Updates configurable Zoho CRM Deal fields with the MakePay URL and UID.
- Verifies MakePay webhooks with `X-MakePay-Signature`.
- Exposes a small HTTP service for CRM buttons, workflow functions, or internal
  automation.

## Configuration

```bash
ZOHO_CLIENT_ID=...
ZOHO_CLIENT_SECRET=...
ZOHO_REFRESH_TOKEN=...
ZOHO_ACCOUNTS_BASE_URL=https://accounts.zoho.com
ZOHO_API_BASE_URL=https://www.zohoapis.com
ZOHO_PAYMENT_LINK_FIELD=MakePay_Payment_Link
ZOHO_PAYMENT_LINK_UID_FIELD=MakePay_Payment_Link_UID

MAKEPAY_KEY_ID=...
MAKEPAY_KEY_SECRET=...
MAKEPAY_WEBHOOK_SECRET=...
MAKEPAY_BASE_URL=https://www.makecrypto.io
```

For a short-lived local run, `ZOHO_ACCESS_TOKEN` can be supplied instead of the
refresh-token variables.

## HTTP Server

```bash
npm start
```

Routes:

- `POST /zoho/deals/:dealId/payment-link`
- `POST /makepay/webhooks`

## Zoho API Direction

This connector targets Zoho CRM API v8:

- [Zoho CRM v8 APIs](https://www.zoho.com/crm/developer/docs/api/v8/)
- [OAuth 2.0 overview](https://www.zoho.com/crm/developer/docs/api/v8/oauth-overview.html)
- [Update Records](https://www.zoho.com/crm/developer/docs/api/v8/update-records.html)
- [Create Webhook](https://www.zoho.com/crm/developer/docs/api/v8/create-webhook.html)

## Development

```bash
npm test
npm run validate
```

