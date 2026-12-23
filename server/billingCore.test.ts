import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import {
  computeExpectedAmountEgp,
  getBillingStatus,
  handleXpayWebhookRequest,
  validateXpayActivationPayload,
  verifyXpayWebhookSignature,
} from './billingCore.ts';

test('getBillingStatus defaults to unconfigured when XPay env vars are absent', () => {
  const status = getBillingStatus({});
  assert.equal(status.provider, 'xpay');
  assert.equal(status.configured, false);
  assert.equal(status.mode, 'unconfigured');
  assert.equal(status.autoActivationReady, false);
  assert.equal(status.supportedPlans.length, 3);
});

test('computeExpectedAmountEgp matches agreed 99/150/200 + 50 extra pricing', () => {
  assert.deepEqual(computeExpectedAmountEgp('pro_1', 0), {
    valid: true,
    amountEgp: 99,
    devicesLimit: 1,
  });
  assert.deepEqual(computeExpectedAmountEgp('pro_2', 0), {
    valid: true,
    amountEgp: 150,
    devicesLimit: 2,
  });
  assert.deepEqual(computeExpectedAmountEgp('pro_3', 2), {
    valid: true,
    amountEgp: 300,
    devicesLimit: 5,
  });
  assert.equal(computeExpectedAmountEgp('unknown_plan', 0).valid, false);
});

test('verifyXpayWebhookSignature accepts valid HMAC-SHA256 and rejects tampering', () => {
  const secret = 'unit-test-secret-value';
  const payload = JSON.stringify({ transaction_status: 'SUCCESSFUL', amountEgp: 150 });
  const validSig = crypto.createHmac('sha256', secret).update(payload, 'utf8').digest('hex');

  assert.equal(verifyXpayWebhookSignature(payload, validSig, secret), true);
  assert.equal(verifyXpayWebhookSignature(payload, `sha256=${validSig}`, secret), true);
  assert.equal(verifyXpayWebhookSignature(payload + ' ', validSig, secret), false);
  assert.equal(verifyXpayWebhookSignature(payload, validSig, ''), false);
});

test('validateXpayActivationPayload rejects wrong amount or non-successful status', () => {
  const tamperedAmount = validateXpayActivationPayload({
    transaction_status: 'SUCCESSFUL',
    planId: 'pro_2',
    extraDevices: 0,
    amountEgp: 50,
    userUid: 'uid_123456',
    transactionRef: 'txn_abc123',
  });
  assert.equal(tamperedAmount.ok, false);

  const failedStatus = validateXpayActivationPayload({
    transaction_status: 'FAILED',
    planId: 'pro_2',
    extraDevices: 0,
    amountEgp: 150,
    userUid: 'uid_123456',
    transactionRef: 'txn_abc123',
  });
  assert.equal(failedStatus.ok, false);

  const valid = validateXpayActivationPayload({
    transaction_status: 'SUCCESSFUL',
    planId: 'pro_3',
    extraDevices: 1,
    amountEgp: 250,
    userUid: 'uid_123456',
    transactionRef: 'txn_abc123',
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.devicesLimit, 4);
  assert.equal(valid.expectedAmountEgp, 250);
});

test('handleXpayWebhookRequest fails closed with 503 when unconfigured and 401 on bad signature', async () => {
  const payload = {
    transaction_status: 'SUCCESSFUL',
    planId: 'pro_1',
    extraDevices: 0,
    amountEgp: 99,
    userUid: 'uid_123456',
    transactionRef: 'txn_0001',
  };

  const unconfigured = await handleXpayWebhookRequest({
    headers: {},
    body: payload,
    env: {},
  });
  assert.equal(unconfigured.status, 503);

  const badSig = await handleXpayWebhookRequest({
    headers: { 'x-xpay-signature': '0'.repeat(64) },
    body: payload,
    env: { XPAY_WEBHOOK_SECRET: 'secret-123' },
  });
  assert.equal(badSig.status, 401);

  const rawBody = JSON.stringify(payload);
  const goodSig = crypto.createHmac('sha256', 'secret-123').update(rawBody, 'utf8').digest('hex');
  const verified = await handleXpayWebhookRequest({
    headers: { 'x-xpay-signature': goodSig },
    body: payload,
    rawBody,
    env: { XPAY_WEBHOOK_SECRET: 'secret-123' },
  });
  assert.equal(verified.status, 202);
  assert.equal(verified.body.ok, true);
});
