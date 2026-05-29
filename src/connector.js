import { createMakePayPaymentLink } from './makepay.js';
import { buildPaymentLinkPayload, getZohoDeal, updateZohoDealWithPaymentLink } from './zoho.js';

export async function createPaymentLinkForZohoDeal(env, dealId, override = {}, fetchImpl = fetch) {
  const deal = await getZohoDeal(env, dealId, fetchImpl);
  const payload = buildPaymentLinkPayload(deal, override);
  const paymentLink = await createMakePayPaymentLink(env, payload, fetchImpl);
  const zohoUpdate = await updateZohoDealWithPaymentLink(env, dealId, paymentLink, fetchImpl);

  return {
    dealId,
    payload,
    paymentLink,
    zohoUpdate,
  };
}

