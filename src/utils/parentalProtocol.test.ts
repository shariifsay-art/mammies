import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFcmDataMessage,
  isRealFcmRegistrationToken,
  isValidCommandType,
  isValidPlatform,
  sanitizeBlockedApps,
} from './parentalProtocol.ts';

test('isValidCommandType validates supported parental commands and rejects unknown ones', () => {
  assert.equal(isValidCommandType('LOCK_SCREEN'), true);
  assert.equal(isValidCommandType('UNLOCK_SCREEN'), true);
  assert.equal(isValidCommandType('BLOCK_APPS'), true);
  assert.equal(isValidCommandType('SPY_CAMERA'), false);
  assert.equal(isValidCommandType(''), false);
});

test('isValidPlatform accepts only web, android, ios', () => {
  assert.equal(isValidPlatform('android'), true);
  assert.equal(isValidPlatform('web'), true);
  assert.equal(isValidPlatform('ios'), true);
  assert.equal(isValidPlatform('windows'), false);
});

test('sanitizeBlockedApps deduplicates, trims, and strips unsafe items up to 30 entries', () => {
  const cleaned = sanitizeBlockedApps([' youtube ', 'youtube', 'com.roblox.client', '<bad>', 'tiktok']);
  assert.deepEqual(cleaned, ['youtube', 'com.roblox.client', 'tiktok']);
});

test('isRealFcmRegistrationToken distinguishes local realtime fallback from real FCM device tokens', () => {
  assert.equal(isRealFcmRegistrationToken('web-realtime-abc1234567890'), false);
  assert.equal(isRealFcmRegistrationToken('short'), false);
  assert.equal(
    isRealFcmRegistrationToken('dK3x7Yz9PqR2sT4vW8aB1cD5eF6gH7iJ8kL9mN0oP1qR2sT3uV4wX5yZ6'),
    true
  );
});

test('buildFcmDataMessage generates valid high-priority FCM HTTP v1 Android & WebPush envelope', () => {
  const payload = buildFcmDataMessage({
    fcmToken: 'dK3x7Yz9PqR2sT4vW8aB1cD5eF6gH7iJ8kL9mN0oP1qR2sT3uV4wX5yZ6',
    commandId: 'cmd_12345',
    childId: 'parent1_child1',
    parentUid: 'parent1',
    commandType: 'LOCK_SCREEN',
    targetValue: 'true',
  });

  assert.equal(payload.message.android.priority, 'HIGH');
  assert.equal(payload.message.data.commandType, 'LOCK_SCREEN');
  assert.equal(payload.message.data.androidAction, 'DEVICE_ADMIN_LOCK_NOW');
  assert.equal(payload.message.data.childId, 'parent1_child1');
  assert.equal(payload.message.webpush.headers.Urgency, 'high');
});
