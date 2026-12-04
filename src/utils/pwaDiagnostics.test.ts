/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isBypassSwActive,
  formatDiagnosticReport,
  PwaLogEntry,
  PwaEnvironmentStatus,
} from './pwaDiagnostics';

test('isBypassSwActive detects query parameters correctly', () => {
  assert.equal(isBypassSwActive(''), false);
  assert.equal(isBypassSwActive('?foo=bar'), false);
  assert.equal(isBypassSwActive('?bypass_sw=1'), true);
  assert.equal(isBypassSwActive('?clean_cache=173000000'), true);
  assert.equal(isBypassSwActive('?foo=1&safe_mode=1'), true);
});

test('formatDiagnosticReport formats empty log list gracefully', () => {
  const env: PwaEnvironmentStatus = {
    isServiceWorkerSupported: true,
    isCachesSupported: true,
    isOnline: true,
    isStandalone: false,
    isBypassActive: false,
    url: 'https://ais-dev-obampj54pi7vnt7hbelqfw-229593597629.europe-west2.run.app',
  };

  const report = formatDiagnosticReport([], env);
  assert.ok(report.includes('تقرير تشخيص وأخطاء تطبيق ماميز'));
  assert.ok(report.includes('عدد سجلات الأخطاء والإنذارات: 0'));
  assert.ok(report.includes('لا توجد أخطاء مسجلة حالياً'));
});

test('formatDiagnosticReport includes error details and timestamps', () => {
  const env: PwaEnvironmentStatus = {
    isServiceWorkerSupported: true,
    isCachesSupported: true,
    isOnline: false,
    isStandalone: true,
    isBypassActive: true,
    url: 'https://example.com/app',
  };

  const sampleLogs: PwaLogEntry[] = [
    {
      timestamp: '2026-11-17T10:00:00.000Z',
      type: 'watchdog',
      message: 'Loading stalled at 100%',
      details: { stage: 'mount_timeout' },
    },
    {
      timestamp: '2026-11-17T10:00:05.000Z',
      type: 'error',
      message: 'Failed to fetch resource',
      details: 'TypeError: network failure',
    },
  ];

  const report = formatDiagnosticReport(sampleLogs, env);
  assert.ok(report.includes('عدد سجلات الأخطاء والإنذارات: 2'));
  assert.ok(report.includes('WATCHDOG'));
  assert.ok(report.includes('Loading stalled at 100%'));
  assert.ok(report.includes('ERROR'));
  assert.ok(report.includes('Failed to fetch resource'));
  assert.ok(report.includes('غير متصل (Offline)'));
});
