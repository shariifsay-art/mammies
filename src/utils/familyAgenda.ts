export type FamilyMemberRelation = 'child' | 'mom' | 'dad' | 'family';
export type FamilyMemberColor = 'orange' | 'emerald' | 'blue' | 'rose' | 'amber' | 'violet';
export type JournalCategory = 'behavior' | 'event' | 'memory' | 'speech' | 'milestone';
export type JournalTone = 'positive' | 'proud' | 'needs_followup' | 'neutral';

export const FAMILY_AGENDA_LIMITS = {
  MEMBER_NAME_MIN: 1,
  MEMBER_NAME_MAX: 60,
  MEMBER_AGE_LABEL_MAX: 40,
  MEMBER_EMOJI_MIN: 1,
  MEMBER_EMOJI_MAX: 16,
  MEMBER_BIO_NOTE_MAX: 200,
  ENTRY_TITLE_MIN: 1,
  ENTRY_TITLE_MAX: 120,
  ENTRY_CONTENT_MIN: 1,
  ENTRY_CONTENT_MAX: 2000,
  ENTRY_ACTION_TAKEN_MAX: 400,
  ENTRY_EVENT_DATE_MIN: 4,
  ENTRY_EVENT_DATE_MAX: 20,
  EVENT_DATE_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
} as const;

export interface FamilyMemberBox {
  id: string;
  userId: string;
  name: string;
  relation: FamilyMemberRelation;
  ageLabel?: string;
  colorTheme: FamilyMemberColor;
  emoji: string;
  bioNote?: string;
  createdAtMs?: number;
}

export interface FamilyJournalEntry {
  id: string;
  userId: string;
  memberId: string;
  category: JournalCategory;
  moodOrTone: JournalTone;
  title: string;
  content: string;
  actionTaken?: string;
  eventDate: string; // YYYY-MM-DD
  pinned: boolean;
  createdAtMs?: number;
}

export interface MemberInput {
  name: string;
  relation: FamilyMemberRelation;
  ageLabel?: string;
  colorTheme: FamilyMemberColor;
  emoji: string;
  bioNote?: string;
}

export interface JournalEntryInput {
  memberId: string;
  category: JournalCategory;
  moodOrTone: JournalTone;
  title: string;
  content: string;
  actionTaken?: string;
  eventDate: string;
  pinned?: boolean;
}

export const RELATION_LABELS: Record<FamilyMemberRelation, { ar: string; en: string; defaultEmoji: string }> = {
  child: { ar: 'طفل / ابن', en: 'Child', defaultEmoji: '🧒' },
  mom: { ar: 'الأم', en: 'Mom', defaultEmoji: '👩' },
  dad: { ar: 'الأب', en: 'Dad', defaultEmoji: '👨' },
  family: { ar: 'فرد أسرة', en: 'Family', defaultEmoji: '🏡' },
};

export const JOURNAL_CATEGORY_META: Record<
  JournalCategory,
  { ar: string; en: string; shortAr: string; shortEn: string }
> = {
  behavior: {
    ar: 'التربية والسلوكيات',
    en: 'Behavior & Parenting',
    shortAr: 'تربية وسلوك',
    shortEn: 'Behavior',
  },
  event: {
    ar: 'حدث يومي وموقف',
    en: 'Daily Event',
    shortAr: 'حدث يومي',
    shortEn: 'Event',
  },
  speech: {
    ar: 'كلام ومقولات للذكرى',
    en: 'Quotes & Speech',
    shortAr: 'كلام ومقولات',
    shortEn: 'Quotes',
  },
  milestone: {
    ar: 'إنجاز وتطور جديد',
    en: 'Milestone',
    shortAr: 'إنجاز',
    shortEn: 'Milestone',
  },
  memory: {
    ar: 'أرشيف الذكريات',
    en: 'Memory Archive',
    shortAr: 'ذكرى',
    shortEn: 'Memory',
  },
};

export const JOURNAL_TONE_META: Record<JournalTone, { ar: string; en: string }> = {
  positive: { ar: 'إيجابي وجميل', en: 'Positive' },
  proud: { ar: 'فخر وإنجاز', en: 'Proud' },
  needs_followup: { ar: 'يحتاج متابعة تربوية', en: 'Needs Follow-up' },
  neutral: { ar: 'ملاحظة عادية', en: 'General Note' },
};

export const MEMBER_COLOR_CLASSES: Record<
  FamilyMemberColor,
  { ring: string; softBg: string; text: string; dot: string; labelAr: string }
> = {
  orange: {
    ring: 'border-[#FF7900]',
    softBg: 'bg-[#FF7900]/12',
    text: 'text-[#FF7900]',
    dot: 'bg-[#FF7900]',
    labelAr: 'برتقالي',
  },
  emerald: {
    ring: 'border-emerald-600',
    softBg: 'bg-emerald-500/12',
    text: 'text-emerald-700 dark:text-emerald-400',
    dot: 'bg-emerald-600',
    labelAr: 'أخضر',
  },
  blue: {
    ring: 'border-blue-600',
    softBg: 'bg-blue-500/12',
    text: 'text-blue-700 dark:text-blue-400',
    dot: 'bg-blue-600',
    labelAr: 'أزرق',
  },
  rose: {
    ring: 'border-rose-600',
    softBg: 'bg-rose-500/12',
    text: 'text-rose-700 dark:text-rose-400',
    dot: 'bg-rose-600',
    labelAr: 'وردي',
  },
  amber: {
    ring: 'border-amber-600',
    softBg: 'bg-amber-500/12',
    text: 'text-amber-700 dark:text-amber-400',
    dot: 'bg-amber-600',
    labelAr: 'ذهبي',
  },
  violet: {
    ring: 'border-violet-600',
    softBg: 'bg-violet-500/12',
    text: 'text-violet-700 dark:text-violet-400',
    dot: 'bg-violet-600',
    labelAr: 'بنفسجي',
  },
};

export function getTodayIsoDate(): string {
  try {
    return new Date().toISOString().slice(0, 10);
  } catch {
    return '2026-12-11';
  }
}

export function sanitizeMemberInput(input: MemberInput):
  | { ok: true; data: Omit<FamilyMemberBox, 'id' | 'userId' | 'createdAtMs'> }
  | { ok: false; errorAr: string; errorEn: string } {
  const name = String(input.name || '').trim().slice(0, FAMILY_AGENDA_LIMITS.MEMBER_NAME_MAX);
  if (name.length < FAMILY_AGENDA_LIMITS.MEMBER_NAME_MIN) {
    return {
      ok: false,
      errorAr: 'يرجى كتابة اسم الفرد (مثال: آدم أو ماما).',
      errorEn: 'Please enter a member name.',
    };
  }

  const relation: FamilyMemberRelation = ['child', 'mom', 'dad', 'family'].includes(input.relation)
    ? input.relation
    : 'child';

  const colorTheme: FamilyMemberColor = ['orange', 'emerald', 'blue', 'rose', 'amber', 'violet'].includes(
    input.colorTheme
  )
    ? input.colorTheme
    : 'orange';

  const emoji = (String(input.emoji || '').trim() || RELATION_LABELS[relation].defaultEmoji).slice(
    0,
    FAMILY_AGENDA_LIMITS.MEMBER_EMOJI_MAX
  );
  const ageLabel = String(input.ageLabel || '').trim().slice(0, FAMILY_AGENDA_LIMITS.MEMBER_AGE_LABEL_MAX);
  const bioNote = String(input.bioNote || '').trim().slice(0, FAMILY_AGENDA_LIMITS.MEMBER_BIO_NOTE_MAX);

  return {
    ok: true,
    data: {
      name,
      relation,
      ageLabel,
      colorTheme,
      emoji,
      bioNote,
    },
  };
}

export function sanitizeJournalEntryInput(input: JournalEntryInput):
  | { ok: true; data: Omit<FamilyJournalEntry, 'id' | 'userId' | 'createdAtMs'> }
  | { ok: false; errorAr: string; errorEn: string } {
  const memberId = String(input.memberId || '').trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(memberId)) {
    return {
      ok: false,
      errorAr: 'يرجى اختيار صندوق الفرد أولاً.',
      errorEn: 'Please choose a family member box first.',
    };
  }

  const title = String(input.title || '').trim().slice(0, FAMILY_AGENDA_LIMITS.ENTRY_TITLE_MAX);
  if (title.length < FAMILY_AGENDA_LIMITS.ENTRY_TITLE_MIN) {
    return {
      ok: false,
      errorAr: 'يرجى كتابة عنوان مختصر للحدث أو السلوك.',
      errorEn: 'Please enter a short title.',
    };
  }

  const content = String(input.content || '').trim().slice(0, FAMILY_AGENDA_LIMITS.ENTRY_CONTENT_MAX);
  if (content.length < FAMILY_AGENDA_LIMITS.ENTRY_CONTENT_MIN) {
    return {
      ok: false,
      errorAr: 'يرجى كتابة سطور الحدث أو الملاحظة التربوية.',
      errorEn: 'Please write the details or note lines.',
    };
  }

  const category: JournalCategory = ['behavior', 'event', 'memory', 'speech', 'milestone'].includes(
    input.category
  )
    ? input.category
    : 'event';

  const moodOrTone: JournalTone = ['positive', 'proud', 'needs_followup', 'neutral'].includes(input.moodOrTone)
    ? input.moodOrTone
    : 'neutral';

  const rawDate = String(input.eventDate || '').trim();
  const eventDate = FAMILY_AGENDA_LIMITS.EVENT_DATE_PATTERN.test(rawDate)
    ? rawDate
    : getTodayIsoDate();

  const actionTaken = String(input.actionTaken || '')
    .trim()
    .slice(0, FAMILY_AGENDA_LIMITS.ENTRY_ACTION_TAKEN_MAX);

  return {
    ok: true,
    data: {
      memberId,
      category,
      moodOrTone,
      title,
      content,
      actionTaken,
      eventDate,
      pinned: Boolean(input.pinned),
    },
  };
}

export function filterAndSortJournalEntries(
  entries: FamilyJournalEntry[],
  options: {
    memberId?: string;
    category?: JournalCategory | 'all' | 'pinned';
    searchQuery?: string;
    monthFilter?: string; // 'all' or 'YYYY-MM'
  }
): FamilyJournalEntry[] {
  const q = String(options.searchQuery || '').trim().toLowerCase();
  const filtered = entries.filter((entry) => {
    if (options.memberId && entry.memberId !== options.memberId) return false;
    if (options.category === 'pinned' && !entry.pinned) return false;
    if (
      options.category &&
      options.category !== 'all' &&
      options.category !== 'pinned' &&
      entry.category !== options.category
    ) {
      return false;
    }
    if (options.monthFilter && options.monthFilter !== 'all') {
      if (!entry.eventDate.startsWith(options.monthFilter)) return false;
    }
    if (q) {
      const haystack = `${entry.title} ${entry.content} ${entry.actionTaken || ''}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    const dateCmp = b.eventDate.localeCompare(a.eventDate);
    if (dateCmp !== 0) return dateCmp;
    return (b.createdAtMs || 0) - (a.createdAtMs || 0);
  });
}

export function extractAvailableArchiveMonths(entries: FamilyJournalEntry[]): string[] {
  const set = new Set<string>();
  for (const e of entries) {
    if (typeof e.eventDate === 'string' && /^[0-9]{4}-[0-9]{2}/.test(e.eventDate)) {
      set.add(e.eventDate.slice(0, 7));
    }
  }
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

export function formatArchiveDateLabel(isoDate: string, isAr: boolean): string {
  if (!FAMILY_AGENDA_LIMITS.EVENT_DATE_PATTERN.test(isoDate)) return isoDate;
  try {
    const [y, m, d] = isoDate.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    });
  } catch {
    return isoDate;
  }
}

export function formatArchiveMonthLabel(ym: string, isAr: boolean): string {
  if (!/^[0-9]{4}-[0-9]{2}$/.test(ym)) return ym;
  try {
    const [y, m] = ym.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, 1));
    return dt.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
      year: 'numeric',
      month: 'long',
      timeZone: 'UTC',
    });
  } catch {
    return ym;
  }
}

export function buildMemberArchiveExportText(
  member: FamilyMemberBox,
  entries: FamilyJournalEntry[],
  isAr: boolean
): string {
  const sorted = filterAndSortJournalEntries(entries, { memberId: member.id });
  const header = isAr
    ? `📒 أرشيف وأجندة: ${member.emoji} ${member.name}${member.ageLabel ? ` (${member.ageLabel})` : ''}`
    : `📒 Family Agenda Archive: ${member.emoji} ${member.name}${member.ageLabel ? ` (${member.ageLabel})` : ''}`;

  if (sorted.length === 0) {
    return `${header}\n${isAr ? 'لا توجد سطور مسجلة بعد.' : 'No entries recorded yet.'}`;
  }

  const lines = sorted.map((entry, idx) => {
    const cat = isAr ? JOURNAL_CATEGORY_META[entry.category].ar : JOURNAL_CATEGORY_META[entry.category].en;
    const tone = isAr ? JOURNAL_TONE_META[entry.moodOrTone].ar : JOURNAL_TONE_META[entry.moodOrTone].en;
    const pinMark = entry.pinned ? '⭐ ' : '';
    const actionLine = entry.actionTaken
      ? `\n   ${isAr ? 'التصرف/النتيجة:' : 'Action/Outcome:'} ${entry.actionTaken}`
      : '';
    return `${idx + 1}. ${pinMark}[${entry.eventDate} · ${cat} · ${tone}] ${entry.title}\n   ${entry.content}${actionLine}`;
  });

  return `${header}\n${'—'.repeat(28)}\n${lines.join('\n\n')}`;
}

export function buildGuestDefaultMembers(): FamilyMemberBox[] {
  return [
    {
      id: 'guest_child_adam',
      userId: 'guest',
      name: 'آدم',
      relation: 'child',
      ageLabel: '6 سنوات',
      colorTheme: 'orange',
      emoji: '🧒',
      bioNote: 'صندوق التربية والسلوك وأجمل مواقف المدرسة والبيت',
      createdAtMs: 1700000001000,
    },
    {
      id: 'guest_mom_box',
      userId: 'guest',
      name: 'ماما',
      relation: 'mom',
      ageLabel: 'مفكرتي الخاصة',
      colorTheme: 'rose',
      emoji: '👩',
      bioNote: 'ملاحظات الأم، خطط الأسبوع، وأحداث العائلة المهمة',
      createdAtMs: 1700000000000,
    },
  ];
}

export function buildGuestDefaultEntries(): FamilyJournalEntry[] {
  const today = getTodayIsoDate();
  return [
    {
      id: 'guest_entry_1',
      userId: 'guest',
      memberId: 'guest_child_adam',
      category: 'behavior',
      moodOrTone: 'positive',
      title: 'استجابة رائعة لروتين النوم بدون عناد',
      content: 'رتّب ألعابه بنفسه قبل النوم وقرأنا قصة قصيرة قبل إطفاء النور.',
      actionTaken: 'شجّعته بحضن وكلمة تقدير + نجمة في لوحة المكافآت.',
      eventDate: today,
      pinned: true,
      createdAtMs: 1700000003000,
    },
    {
      id: 'guest_entry_2',
      userId: 'guest',
      memberId: 'guest_child_adam',
      category: 'speech',
      moodOrTone: 'proud',
      title: 'جملة مضحكة وذكية النهارده',
      content: 'قال لي: "يا ماما أنا بطاريتي خلصت زي الموبايل، محتاج أشحن بعصير!"',
      actionTaken: 'محفوظة في أرشيف الكلام والذكريات.',
      eventDate: today,
      pinned: false,
      createdAtMs: 1700000002000,
    },
    {
      id: 'guest_entry_3',
      userId: 'guest',
      memberId: 'guest_mom_box',
      category: 'event',
      moodOrTone: 'neutral',
      title: 'تنظيم جدول الأسرة الأسبوعي',
      content: 'تخصيص ساعة يومياً للرسم والقراءة مع الأولاد بعيداً عن الشاشات.',
      actionTaken: 'متابعة الالتزام نهاية الأسبوع.',
      eventDate: today,
      pinned: false,
      createdAtMs: 1700000001000,
    },
  ];
}
