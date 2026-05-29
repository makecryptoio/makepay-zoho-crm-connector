# Setup

## 1. Create Zoho OAuth Client

Create a Zoho API client and generate a refresh token with the CRM scopes
needed to read and update Deals. The connector uses Zoho CRM API v8.

Recommended minimum permissions:

- Read Deal records.
- Update Deal records.

Zoho OAuth and CRM API docs:

- https://www.zoho.com/crm/developer/docs/api/v8/oauth-overview.html
- https://www.zoho.com/crm/developer/docs/api/v8/update-records.html

## 2. Create Zoho Fields

Create Deal fields for the MakePay checkout URL and UID, or configure existing
field API names:

```bash
ZOHO_PAYMENT_LINK_FIELD=MakePay_Payment_Link
ZOHO_PAYMENT_LINK_UID_FIELD=MakePay_Payment_Link_UID
```

## 3. Configure Environment

```bash
ZOHO_CLIENT_ID=...
ZOHO_CLIENT_SECRET=...
ZOHO_REFRESH_TOKEN=...
ZOHO_ACCOUNTS_BASE_URL=https://accounts.zoho.com
ZOHO_API_BASE_URL=https://www.zohoapis.com

MAKEPAY_KEY_ID=...
MAKEPAY_KEY_SECRET=...
MAKEPAY_WEBHOOK_SECRET=...
```

Use the right Zoho domains for the account data center.

## 4. Run Connector

```bash
npm start
```

Create a payment link for a Deal:

```bash
curl -X POST http://localhost:8787/zoho/deals/123456789/payment-link \
  -H 'content-type: application/json' \
  -d '{"returnUrl":"https://example.com/thanks"}'
```

## 5. Configure Webhook

Point MakePay webhooks at:

```text
https://your-connector.example.com/makepay/webhooks
```

The connector validates `X-MakePay-Signature` before accepting the event.

