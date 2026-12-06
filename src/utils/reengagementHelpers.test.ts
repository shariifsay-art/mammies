import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ANNOUNCEMENT_BODY_MAX,
  ANNOUNCEMENT_TITLE_MAX,
  buildBulkBccMailto,
  buildRelaunchAnnouncementPreset,
  buildRelaunchSocialPost,
  detectInstapayTypo,
  extractUniqueRegisteredEmails,
} from './reengagementHelpers';

test('detectInstapayTypo catches common instapay misspellings and accepts valid handles', () => {
  const typo = detectInstapayTypo('sharif01100@inastbay');
  assert.ok(typo && typo.includes('sharif01100@instapay'));

  assert.equal(detectInstapayTypo('sharif01100@instapay'), null);
  assert.equal(detectInstapayTypo('01100460241'), null);
});

test('extractUniqueRegisteredEmails deduplicates and excludes admin/owner', () => {
  const emails = extractUniqueRegisteredEmails(
    [
      { email: 'ShariifSay@gmail.com', role: 'admin' },
      { email: 'Mom1@example.com', role: 'mom' },
      { email: 'mom1@example.com', role: 'mom' },
    ],
    [{ visitorEmail: 'mom2@example.com' }, { visitorEmail: 'mom1@example.com' }]
  );

  assert.deepEqual(emails, ['mom1@example.com', 'mom2@example.com']);
});

test('buildRelaunchAnnouncementPreset respects Firestore size limits', () => {
  const preset = buildRelaunchAnnouncementPreset();
  assert.ok(preset.title.length > 10 && preset.title.length <= ANNOUNCEMENT_TITLE_MAX);
  assert.ok(preset.body.length > 20 && preset.body.length <= ANNOUNCEMENT_BODY_MAX);
});

test('buildRelaunchSocialPost and buildBulkBccMailto include clean app URL', () => {
  const post = buildRelaunchSocialPost('https://mammies-4iq7.vercel.app/?foo=bar');
  assert.ok(post.includes('https://mammies-4iq7.vercel.app?utm_source=relaunch_update'));

  const mail = buildBulkBccMailto(['a@b.com', 'c@d.com'], 'https://mammies-4iq7.vercel.app');
  assert.ok(mail.mailtoUrl.startsWith('mailto:?bcc='));
  assert.ok(mail.mailtoUrl.includes('a%40b.com%2Cc%40d.com'));
  assert.ok(mail.bodyText.includes('https://mammies-4iq7.vercel.app'));
});
