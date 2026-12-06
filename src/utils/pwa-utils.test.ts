import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectDevice,
  getInstallSteps,
  validateManifestSummary,
  generatePairingCode,
  verifyPairingCode,
  calculateSafeZoneStatus,
  calculateScreenTime,
  normalizeApkDownloadUrl,
} from './pwa-utils';

test('detectDevice identifies iPhone userAgent correctly', () => {
  const iphoneUa = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
  const info = detectDevice(iphoneUa, false);
  assert.equal(info.platform, 'ios');
  assert.equal(info.isIOS, true);
  assert.equal(info.isAndroid, false);
  assert.equal(info.isMobile, true);
  assert.equal(info.browserName, 'Safari');
});

test('detectDevice identifies Android Chrome correctly', () => {
  const androidUa = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
  const info = detectDevice(androidUa, false);
  assert.equal(info.platform, 'android');
  assert.equal(info.isIOS, false);
  assert.equal(info.isAndroid, true);
  assert.equal(info.isMobile, true);
  assert.equal(info.browserName, 'Chrome');
});

test('generatePairingCode generates code starting with MOM- and length 8', () => {
  const code = generatePairingCode();
  assert.ok(code.startsWith('MOM-'));
  assert.equal(code.length, 8);
  assert.equal(verifyPairingCode(code), true);
});

test('verifyPairingCode validates valid and invalid codes', () => {
  assert.equal(verifyPairingCode('MOM-7890'), true);
  assert.equal(verifyPairingCode('ABC123'), true);
  assert.equal(verifyPairingCode(''), false);
  assert.equal(verifyPairingCode('123'), false);
});

test('calculateSafeZoneStatus correctly assigns zones based on distance', () => {
  const home = calculateSafeZoneStatus(30);
  assert.equal(home.zone, 'home');
  assert.equal(home.isSafe, true);

  const school = calculateSafeZoneStatus(200);
  assert.equal(school.zone, 'school');
  assert.equal(school.isSafe, true);

  const outside = calculateSafeZoneStatus(1200);
  assert.equal(outside.zone, 'unknown_area');
  assert.equal(outside.isSafe, false);
});

test('calculateScreenTime handles usage limits and locks device when expired', () => {
  const active = calculateScreenTime(120, 60);
  assert.equal(active.remainingMinutes, 60);
  assert.equal(active.percentUsed, 50);
  assert.equal(active.isLocked, false);

  const expired = calculateScreenTime(120, 130);
  assert.equal(expired.remainingMinutes, 0);
  assert.equal(expired.percentUsed, 100);
  assert.equal(expired.isLocked, true);
});

test('validateManifestSummary validates short_name length and icons', () => {
  const validManifest = {
    short_name: 'ماميز',
    display: 'standalone',
    icons: [
      { sizes: '192x192' },
      { sizes: '512x512' }
    ]
  };
  const result = validateManifestSummary(validManifest);
  assert.equal(result.isValid, true);
  assert.equal(result.issues.length, 0);
});

test('normalizeApkDownloadUrl converts GitHub release tag URL into direct APK download URL', () => {
  assert.equal(
    normalizeApkDownloadUrl('https://github.com/shariifsay-art/mammies/releases/tag/latest-apk'),
    'https://github.com/shariifsay-art/mammies/releases/download/latest-apk/mammies-unified-v1.1.apk'
  );
  assert.equal(
    normalizeApkDownloadUrl('https://github.com/shariifsay-art/mammies/releases/download/latest-apk/mammies-unified-v1.1.apk'),
    'https://github.com/shariifsay-art/mammies/releases/download/latest-apk/mammies-unified-v1.1.apk'
  );
  assert.equal(normalizeApkDownloadUrl('http://insecure.example/app.apk'), '');
  assert.equal(normalizeApkDownloadUrl(''), '');
});
