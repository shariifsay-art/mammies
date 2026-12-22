import test from 'node:test';
import assert from 'node:assert/strict';
import { isLikelyBotUserAgent, parseVisitorLeadContact } from './visitorTracking';

test('parseVisitorLeadContact normalizes Egyptian mobile numbers for WhatsApp', () => {
  assert.deepEqual(parseVisitorLeadContact('01012345678'), {
    contact: '201012345678',
    contactType: 'whatsapp',
  });
  assert.deepEqual(parseVisitorLeadContact('+20 110 046 0241'), {
    contact: '201100460241',
    contactType: 'whatsapp',
  });
});

test('parseVisitorLeadContact handles international phone numbers and emails', () => {
  assert.deepEqual(parseVisitorLeadContact('+966 55 123 4567'), {
    contact: '966551234567',
    contactType: 'whatsapp',
  });
  assert.deepEqual(parseVisitorLeadContact('Mama.Care@Example.COM '), {
    contact: 'mama.care@example.com',
    contactType: 'email',
  });
});

test('parseVisitorLeadContact rejects invalid or too-short strings', () => {
  assert.equal(parseVisitorLeadContact('12345'), null);
  assert.equal(parseVisitorLeadContact('not-an-email@'), null);
  assert.equal(parseVisitorLeadContact('   '), null);
});

test('isLikelyBotUserAgent flags crawlers and allows real mobile browsers', () => {
  assert.equal(isLikelyBotUserAgent('facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)'), true);
  assert.equal(isLikelyBotUserAgent('Mozilla/5.0 (compatible; Googlebot/2.1)'), true);
  assert.equal(isLikelyBotUserAgent('HeadlessChrome/120.0'), true);
  assert.equal(isLikelyBotUserAgent('Mozilla/5.0 (Linux; Android 13; SM-A525F) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36'), false);
  assert.equal(isLikelyBotUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'), false);
});
