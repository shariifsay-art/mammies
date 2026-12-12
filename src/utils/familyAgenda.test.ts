import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FAMILY_AGENDA_LIMITS,
  sanitizeMemberInput,
  sanitizeJournalEntryInput,
  filterAndSortJournalEntries,
  extractAvailableArchiveMonths,
  buildMemberArchiveExportText,
  buildGuestDefaultMembers,
  buildGuestDefaultEntries,
} from './familyAgenda.ts';

test('sanitizeMemberInput validates required name and trims/clamps fields matching blueprint limits', () => {
  const invalid = sanitizeMemberInput({
    name: '   ',
    relation: 'child',
    colorTheme: 'orange',
    emoji: '🧒',
  });
  assert.equal(invalid.ok, false);

  const valid = sanitizeMemberInput({
    name: '  آدم محمد  ',
    relation: 'child',
    ageLabel: ' 6 سنوات ',
    colorTheme: 'emerald',
    emoji: '🧒',
    bioNote: ' '.padEnd(250, 'أ'),
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.name, 'آدم محمد');
    assert.equal(valid.data.ageLabel, '6 سنوات');
    assert.equal(valid.data.colorTheme, 'emerald');
    assert.ok((valid.data.bioNote || '').length <= FAMILY_AGENDA_LIMITS.MEMBER_BIO_NOTE_MAX);
  }
});

test('sanitizeJournalEntryInput enforces valid memberId, title, content, and YYYY-MM-DD eventDate', () => {
  const badMember = sanitizeJournalEntryInput({
    memberId: '../bad/id',
    category: 'behavior',
    moodOrTone: 'positive',
    title: 'عنوان',
    content: 'تفاصيل',
    eventDate: '2026-12-11',
  });
  assert.equal(badMember.ok, false);

  const badTitle = sanitizeJournalEntryInput({
    memberId: 'member_1',
    category: 'behavior',
    moodOrTone: 'positive',
    title: '   ',
    content: 'تفاصيل',
    eventDate: '2026-12-11',
  });
  assert.equal(badTitle.ok, false);

  const valid = sanitizeJournalEntryInput({
    memberId: 'member_1',
    category: 'speech',
    moodOrTone: 'proud',
    title: '  كلمة جديدة  ',
    content: 'س'.repeat(2500),
    actionTaken: 'تم التوثيق في الأرشيف',
    eventDate: 'invalid-date',
    pinned: true,
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.title, 'كلمة جديدة');
    assert.equal(valid.data.content.length, FAMILY_AGENDA_LIMITS.ENTRY_CONTENT_MAX);
    assert.match(valid.data.eventDate, FAMILY_AGENDA_LIMITS.EVENT_DATE_PATTERN);
    assert.equal(valid.data.pinned, true);
  }
});

test('filterAndSortJournalEntries sorts pinned first, then newest eventDate, and filters by member/category/search/month', () => {
  const entries = [
    {
      id: 'e1',
      userId: 'u1',
      memberId: 'm1',
      category: 'behavior' as const,
      moodOrTone: 'needs_followup' as const,
      title: 'عناد وقت المذاكرة',
      content: 'رفض كتابة الواجب ثم استجاب بعد استراحة 10 دقائق.',
      eventDate: '2026-11-10',
      pinned: false,
      createdAtMs: 100,
    },
    {
      id: 'e2',
      userId: 'u1',
      memberId: 'm1',
      category: 'memory' as const,
      moodOrTone: 'proud' as const,
      title: 'أول يوم في المدرسة',
      content: 'دخل الفصل مبتسماً.',
      eventDate: '2026-09-15',
      pinned: true,
      createdAtMs: 200,
    },
    {
      id: 'e3',
      userId: 'u1',
      memberId: 'm2',
      category: 'event' as const,
      moodOrTone: 'positive' as const,
      title: 'رحلة الحديقة',
      content: 'لعب مع العائلة.',
      eventDate: '2026-12-01',
      pinned: false,
      createdAtMs: 300,
    },
  ];

  const m1All = filterAndSortJournalEntries(entries, { memberId: 'm1' });
  assert.deepEqual(
    m1All.map((e) => e.id),
    ['e2', 'e1'] // e2 pinned comes first even with older eventDate
  );

  const searchRes = filterAndSortJournalEntries(entries, {
    memberId: 'm1',
    searchQuery: 'الواجب',
  });
  assert.deepEqual(searchRes.map((e) => e.id), ['e1']);

  const monthRes = filterAndSortJournalEntries(entries, {
    memberId: 'm1',
    monthFilter: '2026-11',
  });
  assert.deepEqual(monthRes.map((e) => e.id), ['e1']);

  const months = extractAvailableArchiveMonths(entries);
  assert.deepEqual(months, ['2026-12', '2026-11', '2026-09']);
});

test('buildMemberArchiveExportText and guest defaults format readable Arabic family archive', () => {
  const members = buildGuestDefaultMembers();
  const entries = buildGuestDefaultEntries();
  assert.equal(members.length, 2);
  assert.ok(entries.length >= 2);

  const exportText = buildMemberArchiveExportText(members[0], entries, true);
  assert.match(exportText, /آدم/);
  assert.match(exportText, /روتين النوم/);
});
