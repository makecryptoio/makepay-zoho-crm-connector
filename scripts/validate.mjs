import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const requiredFiles = [
  'README.md',
  'package.json',
  'src/connector.js',
  'src/makepay.js',
  'src/server.js',
  'src/zoho.js',
  'test/connector.test.js',
  'docs/SETUP.md',
  'docs/ROADMAP.md',
  'docs/REPOSITORY_PROTECTION.md',
  'SECURITY.md',
  'CONTRIBUTING.md',
  'LICENSE',
  '.github/workflows/validate.yml',
  '.github/dependabot.yml',
];

const forbidden = [
  new RegExp('Jo' + 'zef', 'i'),
  new RegExp('orange' + 'btc', 'i'),
  new RegExp('vcp' + '_[A-Za-z0-9]+'),
  new RegExp('sbp' + '_[A-Za-z0-9]+'),
  new RegExp('Payments' + '2025'),
];

function fail(message) {
  console.error(`validate: ${message}`);
  process.exitCode = 1;
}

function walk(dir) {
  const entries = [];
  for (const name of readdirSync(dir)) {
    if (['.git', 'node_modules'].includes(name)) {
      continue;
    }

    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) {
      entries.push(...walk(path));
    } else {
      entries.push(path);
    }
  }
  return entries;
}

for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) {
    fail(`missing ${file}`);
  }
}

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
if (pkg.name !== '@makepay/zoho-crm-connector') {
  fail('unexpected package name');
}

const zoho = readFileSync(join(root, 'src/zoho.js'), 'utf8');
for (const expected of ['/crm/v8/Deals', 'Zoho-oauthtoken', 'oauth/v2/token', 'PUT']) {
  if (!zoho.includes(expected)) {
    fail(`zoho.js missing ${expected}`);
  }
}

const makepay = readFileSync(join(root, 'src/makepay.js'), 'utf8');
for (const expected of ['X-MakeCrypto-Key-Id', 'X-MakeCrypto-Key-Secret', '/api/partner/v1/makepay/payment-links', 'createHmac']) {
  if (!makepay.includes(expected)) {
    fail(`makepay.js missing ${expected}`);
  }
}

const server = readFileSync(join(root, 'src/server.js'), 'utf8');
for (const expected of ['zoho', '/makepay/webhooks', 'verifyMakePayWebhook']) {
  if (!server.includes(expected)) {
    fail(`server.js missing ${expected}`);
  }
}

for (const path of walk(root)) {
  const rel = relative(root, path);
  const content = readFileSync(path, 'utf8');
  for (const pattern of forbidden) {
    if (pattern.test(content)) {
      fail(`${rel} contains forbidden pattern ${pattern}`);
    }
  }
}

if (process.exitCode) {
  process.exit();
}

console.log('validate: Zoho CRM connector metadata and safety checks passed');
