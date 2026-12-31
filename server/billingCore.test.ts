import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import {
  buildXpayCheckoutPayload,
  computeExpectedAmountEgp,
  getBillingStatus,
  handleVerifyXpaySessionsRequest,
  handleXpayWebhookRequest,
  sanitizeFirestoreDocId,
  validateXpayActivationPayload,
  verifyXpayWebhookSignature,
} from './billingCore.ts';

test('getBillingStatus defaults to unconfigured when XPay env vars are absent', () => {
  const status = getBillingStatus({});
  assert.equal(status.provider, 'xpay');
  assert.equal(status.configured, false);
  assert.equal(status.mode, 'unconfigured');
  assert.equal(status.checkoutReady, false);
  assert.equal(status.autoActivationReady, false);
  assert.equal(status.supportedPlans.length, 3);
});

test('getBillingStatus detects live mode from sk_live_ secret key without Firebase Admin key', () => {
  const status = getBillingStatus({
    XPAY_SECRET_KEY: 'sk_live_dummy_key',
    XPAY_WEBHOOK_SECRET: 'whsec_dummy',
  });
  assert.equal(status.configured, true);
  assert.equal(status.mode, 'live');
  assert.equal(status.checkoutReady, true);
  assert.equal(status.autoActivationReady, true);
  assert.equal(status.activationMode, 'xpay_session_verify');
});

test('computeExpectedAmountEgp matches agreed 99/150/200 + 50 extra pricing', () => {
  assert.deepEqual(computeExpectedAmountEgp('pro_1', 0), {
    valid: true,
    amountEgp: 99,
    devicesLimit: 1,
    extraDevices: 0,
  });
  assert.deepEqual(computeExpectedAmountEgp('pro_2', 0), {
    valid: true,
    amountEgp: 150,
    devicesLimit: 2,
    extraDevices: 0,
  });
  assert.deepEqual(computeExpectedAmountEgp('pro_3', 2), {
    valid: true,
    amountEgp: 300,
    devicesLimit: 5,
    extraDevices: 2,
  });
  assert.equal(computeExpectedAmountEgp('unknown_plan', 0).valid, false);
});

test('verifyXpayWebhookSignature supports modern t=...,v1=... format and rejects stale replay', () => {
  const secret = 'whsec_unit_test_secret';
  const payload = JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed' });
  const nowSec = 1750000000;
  const sigHex = crypto
    .createHmac('sha256', secret)
    .update(`${nowSec}.${payload}`, 'utf8')
    .digest('hex');

  assert.equal(
    verifyXpayWebhookSignature(payload, `t=${nowSec},v1=${sigHex}`, secret, { nowSec }),
    true
  );
  assert.equal(
    verifyXpayWebhookSignature(payload, `t=${nowSec},v1=${'a'.repeat(64)},v1=${sigHex}`, secret, { nowSec }),
    true
  );
  // Stale replay (>5 min) rejected
  assert.equal(
    verifyXpayWebhookSignature(payload, `t=${nowSec - 600},v1=${sigHex}`, secret, { nowSec }),
    false
  );
  // Tampered body rejected
  assert.equal(
    verifyXpayWebhookSignature(payload + ' ', `t=${nowSec},v1=${sigHex}`, secret, { nowSec }),
    false
  );
});

test('verifyXpayWebhookSignature supports raw hex and sha256= fallback', () => {
  const secret = 'unit-test-secret-value';
  const payload = JSON.stringify({ transaction_status: 'SUCCESSFUL', amountEgp: 150 });
  const validSig = crypto.createHmac('sha256', secret).update(payload, 'utf8').digest('hex');

  assert.equal(verifyXpayWebhookSignature(payload, validSig, secret), true);
  assert.equal(verifyXpayWebhookSignature(payload, `sha256=${validSig}`, secret), true);
  assert.equal(verifyXpayWebhookSignature(payload + ' ', validSig, secret), false);
  assert.equal(verifyXpayWebhookSignature(payload, validSig, ''), false);
});

test('validateXpayActivationPayload handles modern checkout.session.completed envelope in piasters', () => {
  const event = {
    id: 'evt_test_123',
    type: 'checkout.session.completed',
    data: {
      object: {
        id: 'cs_live_987654',
        paymentStatus: 'paid',
        currency: 'EGP',
        amountTotal: 25000, // 250.00 EGP
        metadata: {
          userUid: 'uid_mom_123456',
          planId: 'pro_3',
          extraDevices: '1',
          email: 'mom@example.com',
          name: 'أم عمر',
        },
      },
    },
  };

  const valid = validateXpayActivationPayload(event);
  assert.equal(valid.ok, true);
  assert.equal(valid.ignored, undefined);
  assert.equal(valid.planId, 'pro_3');
  assert.equal(valid.extraDevices, 1);
  assert.equal(valid.devicesLimit, 4);
  assert.equal(valid.expectedAmountEgp, 250);
  assert.equal(valid.transactionRef, 'cs_live_987654');
  assert.equal(valid.userUid, 'uid_mom_123456');

  // Unpaid Fawry voucher should be ignored safely until settled
  const unpaid = validateXpayActivationPayload({
    ...event,
    data: { object: { ...event.data.object, paymentStatus: 'unpaid' } },
  });
  assert.equal(unpaid.ok, true);
  assert.equal(unpaid.ignored, true);

  // Tampered amount rejected
  const tampered = validateXpayActivationPayload({
    ...event,
    data: { object: { ...event.data.object, amountTotal: 9900 } },
  });
  assert.equal(tampered.ok, false);
});

test('validateXpayActivationPayload rejects wrong amount or non-successful direct status', () => {
  assert.equal(
    validateXpayActivationPayload({
      transaction_status: 'SUCCESSFUL',
      planId: 'pro_2',
      extraDevices: 0,
      amountEgp: 50,
      userUid: 'uid_123456',
      transactionRef: 'txn_abc123',
    }).ok,
    false
  );

  assert.equal(
    validateXpayActivationPayload({
      transaction_status: 'FAILED',
      planId: 'pro_2',
      extraDevices: 0,
      amountEgp: 150,
      userUid: 'uid_123456',
      transactionRef: 'txn_abc123',
    }).ok,
    false
  );
});

test('handleXpayWebhookRequest fails closed, verifies t/v1 signature, and calls activator', async () => {
  const secret = 'whsec_test_live';
  const event = {
    id: 'evt_live_001',
    type: 'checkout.session.completed',
    data: {
      object: {
        id: 'cs_live_001',
        paymentStatus: 'paid',
        currency: 'EGP',
        amountTotal: 15000,
        metadata: {
          userUid: 'uid_mom_999999',
          planId: 'pro_2',
          extraDevices: '0',
          email: 'mom@example.com',
        },
      },
    },
  };

  const unconfigured = await handleXpayWebhookRequest({
    headers: {},
    body: event,
    env: {},
  });
  assert.equal(unconfigured.status, 503);

  const rawBody = JSON.stringify(event);
  const nowSec = Math.floor(Date.now() / 1000);
  const sig = crypto
    .createHmac('sha256', secret)
    .update(`${nowSec}.${rawBody}`, 'utf8')
    .digest('hex');

  const badSig = await handleXpayWebhookRequest({
    headers: { 'xpay-signature': `t=${nowSec},v1=${'0'.repeat(64)}` },
    body: event,
    rawBody,
    env: { XPAY_WEBHOOK_SECRET: secret },
  });
  assert.equal(badSig.status, 401);

  let activatedUid = '';
  const activated = await handleXpayWebhookRequest({
    headers: { 'xpay-signature': `t=${nowSec},v1=${sig}` },
    body: event,
    rawBody,
    env: { XPAY_WEBHOOK_SECRET: secret },
    activate: async ({ validation }) => {
      activatedUid = validation.userUid;
      return { activated: true, alreadyProcessed: false, requestDocId: 'xpay_cs_live_001' };
    },
  });
  assert.equal(activated.status, 200);
  assert.equal(activated.body.code, 'SUBSCRIPTION_ACTIVATED');
  assert.equal(activatedUid, 'uid_mom_999999');
});

test('buildXpayCheckoutPayload uses authoritative server pricing in piasters and metadata', () => {
  const built = buildXpayCheckoutPayload({
    planId: 'pro_3',
    extraDevices: 1,
    user: { uid: 'uid_abc123', email: 'mom@example.com', displayName: 'سارة', emailVerified: true },
    originUrl: 'https://mammies-4iq7.vercel.app',
  });
  assert.equal(built.valid, true);
  assert.equal(built.pricing?.amountEgp, 250);
  const lineItems = (built.payload?.lineItems as Array<{ priceData: { unitAmount: number; currency: string } }>);
  assert.equal(lineItems[0].priceData.unitAmount, 25000);
  assert.equal(lineItems[0].priceData.currency, 'EGP');
  assert.equal(sanitizeFirestoreDocId('cs_live:123.45'), 'cs_live_123_45');
});

test('handleVerifyXpaySessionsRequest unlocks highest paid session belonging to member and rejects invalid ones', async () => {
  const mockSessions: Record<string, Record<string, unknown>> = {
    cs_live_paid_pro2: {
      id: 'cs_live_paid_pro2',
      paymentStatus: 'paid',
      currency: 'EGP',
      amountTotal: 15000,
      metadata: { userUid: 'uid_mom_777', planId: 'pro_2', extraDevices: '0' },
    },
    cs_live_unpaid: {
      id: 'cs_live_unpaid',
      paymentStatus: 'unpaid',
      currency: 'EGP',
      amountTotal: 20000,
      metadata: { userUid: 'uid_mom_777', planId: 'pro_3', extraDevices: '0' },
    },
    cs_live_other_user: {
      id: 'cs_live_other_user',
      paymentStatus: 'paid',
      currency: 'EGP',
      amountTotal: 20000,
      metadata: { userUid: 'uid_someone_else', planId: 'pro_3', extraDevices: '0' },
    },
    cs_live_wrong_amount: {
      id: 'cs_live_wrong_amount',
      paymentStatus: 'paid',
      currency: 'EGP',
      amountTotal: 5000,
      metadata: { userUid: 'uid_mom_777', planId: 'pro_3', extraDevices: '0' },
    },
    cs_live_paid_pro3_extra: {
      id: 'cs_live_paid_pro3_extra',
      paymentStatus: 'paid',
      currency: 'EGP',
      amountTotal: 25000,
      metadata: { userUid: 'uid_mom_777', planId: 'pro_3', extraDevices: '1' },
    },
  };

  const result = await handleVerifyXpaySessionsRequest({
    headers: { authorization: 'Bearer valid_token' },
    body: {
      sessionIds: [
        'cs_live_paid_pro2',
        'cs_live_unpaid',
        'cs_live_other_user',
        'cs_live_wrong_amount',
        'cs_live_paid_pro3_extra',
      ],
    },
    env: { XPAY_API_KEY: 'sk_live_test_key' },
    verifyTokenFn: async () => ({
      uid: 'uid_mom_777',
      email: 'mom@example.com',
      displayName: 'أم يوسف',
      emailVerified: true,
    }),
    fetchFn: async (input) => {
      const url = String(input);
      const id = url.split('/').pop() || '';
      const found = mockSessions[id];
      return new Response(JSON.stringify(found || {}), { status: found ? 200 : 404 });
    },
  });

  assert.equal(result.status, 200);
  assert.equal(result.body.verified, true);
  assert.equal((result.body.verifiedSessions as unknown[]).length, 2);
  const ent = result.body.entitlement as Record<string, unknown>;
  assert.equal(ent.planId, 'pro_3');
  assert.equal(ent.extraDevices, 1);
  assert.equal(ent.devicesLimit, 4);
  assert.equal(ent.amountEgp, 250);
  assert.equal(ent.sessionId, 'cs_live_paid_pro3_extra');
});

test('handleVerifyXpaySessionsRequest rejects unauthorized requests', async () => {
  const result = await handleVerifyXpaySessionsRequest({
    headers: {},
    body: { sessionIds: ['cs_live_paid_pro2'] },
    env: { XPAY_API_KEY: 'sk_live_test_key' },
    verifyTokenFn: async () => null,
  });
  assert.equal(result.status, 401);
});
