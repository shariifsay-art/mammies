import test from 'node:test';
import assert from 'node:assert/strict';
import { parseVisitorLeadContact } from './visitorTracking';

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
