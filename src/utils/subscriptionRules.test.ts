import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SUBSCRIPTION_PLANS,
  computeTrialStatus,
  computeMaxAllowedDevices,
  canPairNewDevice,
  buildSubscriptionWhatsAppMessage,
} from './subscriptionRules';

test('SUBSCRIPTION_PLANS configures free marketing tier and 99 / 150 / 200 EGP planned tiers', () => {
  assert.equal(SUBSCRIPTION_PLANS.free.priceEgp, 0);
  assert.equal(SUBSCRIPTION_PLANS.free.devicesLimit, 2);
  assert.equal(SUBSCRIPTION_PLANS.free.isTrial, true);

  assert.equal(SUBSCRIPTION_PLANS.pro_1.priceEgp, 99);
  assert.equal(SUBSCRIPTION_PLANS.pro_1.devicesLimit, 1);

  assert.equal(SUBSCRIPTION_PLANS.pro_2.priceEgp, 150);
  assert.equal(SUBSCRIPTION_PLANS.pro_2.devicesLimit, 2);

  assert.equal(SUBSCRIPTION_PLANS.pro_3.priceEgp, 200);
  assert.equal(SUBSCRIPTION_PLANS.pro_3.devicesLimit, 3);
});

test('computeTrialStatus calculates remaining hours accurately within 24 hours', () => {
  const now = Date.now();
  const created2HoursAgo = new Date(now - 2 * 60 * 60 * 1000);

  const status = computeTrialStatus(created2HoursAgo, 24, now);
  assert.equal(status.isTrialExpired, false);
  assert.equal(status.trialRemainingHours, 22);
  assert.equal(status.elapsedHours, 2);
});

test('computeTrialStatus marks trial as expired after 24 hours', () => {
  const now = Date.now();
  const created26HoursAgo = new Date(now - 26 * 60 * 60 * 1000);

  const status = computeTrialStatus(created26HoursAgo, 24, now);
  assert.equal(status.isTrialExpired, true);
  assert.equal(status.trialRemainingHours, 0);
  assert.equal(status.elapsedHours, 26);
});

test('computeMaxAllowedDevices respects trial, pro_1, pro_2 and admin limits', () => {
  // 1. Fresh user within trial gets 2 devices
  assert.equal(computeMaxAllowedDevices('free', false, false), 2);

  // 2. User with expired trial gets 0 devices (blocked)
  assert.equal(computeMaxAllowedDevices('free', true, false), 0);

  // 3. User on pro_1 gets exactly 1 device
  assert.equal(computeMaxAllowedDevices('pro_1', false, false), 1);
  assert.equal(computeMaxAllowedDevices('pro_1', true, false), 1); // Paid subscription never affected by trial expiry

  // 4. User on pro_2 gets exactly 2 devices
  assert.equal(computeMaxAllowedDevices('pro_2', false, false), 2);
  assert.equal(computeMaxAllowedDevices('pro_2', true, false), 2);

  // 5. Admin / Owner gets admin max quota (10)
  assert.equal(computeMaxAllowedDevices('free', true, true, 10), 10);
});

test('canPairNewDevice enforces device limits and provides friendly Arabic reasons', () => {
  // Trial active (2 devices quota)
  assert.deepEqual(canPairNewDevice(0, 2), { allowed: true });
  assert.deepEqual(canPairNewDevice(1, 2), { allowed: true });
  assert.equal(canPairNewDevice(2, 2).allowed, false);
  assert.ok(canPairNewDevice(2, 2).reason?.includes('باقتك'));

  // Trial expired (0 quota)
  const expiredAttempt = canPairNewDevice(0, 0);
  assert.equal(expiredAttempt.allowed, false);
  assert.ok(expiredAttempt.reason?.includes('فترة التجربة'));

  // Single phone subscriber (1 device quota)
  assert.deepEqual(canPairNewDevice(0, 1), { allowed: true });
  const singlePlanExceeded = canPairNewDevice(1, 1);
  assert.equal(singlePlanExceeded.allowed, false);
  assert.ok(singlePlanExceeded.reason?.includes('1 جهاز'));
});

test('buildSubscriptionWhatsAppMessage generates correct text with pricing and account details', () => {
  const msg = buildSubscriptionWhatsAppMessage({
    planTitle: 'هاتف الأم + هاتف الابن',
    amountEgp: 99,
    email: 'mother@example.com',
    name: 'سارة أحمد',
    phone: '01012345678',
    refNumber: 'TXN-9988',
  });

  assert.match(msg, /99 ج.م/);
  assert.match(msg, /هاتف الأم \+ هاتف الابن/);
  assert.match(msg, /mother@example.com/);
  assert.match(msg, /01012345678/);
  assert.match(msg, /TXN-9988/);
});
