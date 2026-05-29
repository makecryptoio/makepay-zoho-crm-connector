# Security Policy

## Reporting

Report suspected vulnerabilities privately to security@makepay.io.

## Credential Handling

- Store Zoho refresh tokens and MakePay keys in a secret manager.
- Do not expose MakePay key secrets to browser custom widgets or Zoho client
  scripts.
- Use server-side endpoints for payment-link creation.
- Verify every MakePay webhook with `X-MakePay-Signature`.
- Rotate Zoho OAuth credentials and MakePay keys if logs or payload exports are
  accidentally shared.

