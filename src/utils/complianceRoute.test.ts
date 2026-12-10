import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveComplianceRoute } from './complianceRoute.ts';

test('resolveComplianceRoute resolves direct CBE compliance paths and query params', () => {
  assert.equal(resolveComplianceRoute('/contact'), 'contact');
  assert.equal(resolveComplianceRoute('/pricing/'), 'pricing');
  assert.equal(resolveComplianceRoute('/refund'), 'refund');
  assert.equal(resolveComplianceRoute('/terms'), 'terms');
  assert.equal(resolveComplianceRoute('/privacy'), 'privacy');
  assert.equal(resolveComplianceRoute('/', '?page=refund'), 'refund');
  assert.equal(resolveComplianceRoute('/'), null);
});
