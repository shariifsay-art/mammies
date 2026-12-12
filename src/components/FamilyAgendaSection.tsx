import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  Calendar,
  Check,
  Cloud,
  Copy,
  Edit3,
  HeartHandshake,
  MessageSquareQuote,
  NotebookPen,
  Pin,
  Plus,
  Search,
  Sparkles,
  Stethoscope,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useFirebase } from '../contexts/FirebaseContext';
import { Language, Theme } from '../utils/translations';
import {
  buildGuestDefaultEntries,
  buildGuestDefaultMembers,
  buildMemberArchiveExportText,
  extractAvailableArchiveMonths,
  FAMILY_AGENDA_LIMITS,
  FamilyJournalEntry,
  FamilyMemberBox,
  FamilyMemberColor,
  FamilyMemberRelation,
  filterAndSortJournalEntries,
  formatArchiveDateLabel,
  formatArchiveMonthLabel,
  getTodayIsoDate,
  JOURNAL_CATEGORY_META,
  JOURNAL_TONE_META,
  JournalCategory,
  JournalTone,
  MEMBER_COLOR_CLASSES,
  RELATION_LABELS,
  sanitizeJournalEntryInput,
  sanitizeMemberInput,
} from '../utils/familyAgenda';

const GUEST_MEMBERS_KEY = 'mammies_family_agenda_members_v1';
const GUEST_ENTRIES_KEY = 'mammies_family_agenda_entries_v1';

const EMOJI_CHOICES = ['🧒', '👧', '👶', '👩', '👨', '🧕', '🎓', '🌟', '🏡'];
const COLOR_CHOICES: FamilyMemberColor[] = ['orange', 'emerald', 'blue', 'rose', 'amber', 'violet'];

interface FamilyAgendaSectionProps {
  language: Language;
  theme?: Theme;
  onOpenAIChatWithMessage?: (prompt: string) => void;
}

function generateLocalDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function readGuestMembers(): FamilyMemberBox[] {
  try {
    const raw = localStorage.getItem(GUEST_MEMBERS_KEY);
    if (!raw) return buildGuestDefaultMembers();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : buildGuestDefaultMembers();
  } catch {
    return buildGuestDefaultMembers();
  }
}

function readGuestEntries(): FamilyJournalEntry[] {
  try {
    const raw = localStorage.getItem(GUEST_ENTRIES_KEY);
    if (!raw) return buildGuestDefaultEntries();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : buildGuestDefaultEntries();
  } catch {
    return buildGuestDefaultEntries();
  }
}

export const FamilyAgendaSection: React.FC<FamilyAgendaSectionProps> = ({
  language,
  onOpenAIChatWithMessage,
}) => {
  const { user, userProfile, authReady, openAuthModal } = useFirebase();
  const isAr = language === 'ar';

  const [members, setMembers] = useState<FamilyMemberBox[]>(() => (user ? [] : readGuestMembers()));
  const [entries, setEntries] = useState<FamilyJournalEntry[]>(() => (user ? [] : readGuestEntries()));
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [loadingCloud, setLoadingCloud] = useState<boolean>(false);

  // Member Box Form State
  const [showMemberForm, setShowMemberForm] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [memberName, setMemberName] = useState('');
  const [memberRelation, setMemberRelation] = useState<FamilyMemberRelation>('child');
  const [memberAgeLabel, setMemberAgeLabel] = useState('');
  const [memberColor, setMemberColor] = useState<FamilyMemberColor>('orange');
  const [memberEmoji, setMemberEmoji] = useState('🧒');
  const [memberBioNote, setMemberBioNote] = useState('');
  const [memberError, setMemberError] = useState<string | null>(null);
  const [savingMember, setSavingMember] = useState(false);
  const [confirmDeleteMemberId, setConfirmDeleteMemberId] = useState<string | null>(null);

  // Journal Entry Composer State
  const [showEntryComposer, setShowEntryComposer] = useState(true);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [entryCategory, setEntryCategory] = useState<JournalCategory>('behavior');
  const [entryTone, setEntryTone] = useState<JournalTone>('positive');
  const [entryTitle, setEntryTitle] = useState('');
  const [entryContent, setEntryContent] = useState('');
  const [entryActionTaken, setEntryActionTaken] = useState('');
  const [entryDate, setEntryDate] = useState<string>(getTodayIsoDate);
  const [entryPinned, setEntryPinned] = useState(false);
  const [entryError, setEntryError] = useState<string | null>(null);
  const [savingEntry, setSavingEntry] = useState(false);

  // Archive Filters & Feedback
  const [filterCategory, setFilterCategory] = useState<JournalCategory | 'all' | 'pinned'>('all');
  const [filterMonth, setFilterMonth] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedArchive, setCopiedArchive] = useState(false);
  const [confirmDeleteEntryId, setConfirmDeleteEntryId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [syncingGuestToCloud, setSyncingGuestToCloud] = useState(false);

  // Subscribe to Firestore when authenticated, or localStorage for guests
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      const localM = readGuestMembers();
      const localE = readGuestEntries();
      setMembers(localM);
      setEntries(localE);
      setSelectedMemberId((prev) => (localM.some((m) => m.id === prev) ? prev : localM[0]?.id || ''));
      setLoadingCloud(false);
      return;
    }

    setLoadingCloud(true);
    const membersPath = `users/${user.uid}/familyMembers`;
    const entriesPath = `users/${user.uid}/journalEntries`;

    const unsubMembers = onSnapshot(
      query(collection(db, 'users', user.uid, 'familyMembers'), orderBy('createdAt', 'asc'), limit(30)),
      (snap) => {
        const list: FamilyMemberBox[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId || user.uid),
            name: String(data.name || ''),
            relation: (data.relation as FamilyMemberRelation) || 'child',
            ageLabel: data.ageLabel ? String(data.ageLabel) : '',
            colorTheme: (data.colorTheme as FamilyMemberColor) || 'orange',
            emoji: String(data.emoji || '🧒'),
            bioNote: data.bioNote ? String(data.bioNote) : '',
            createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : 0,
          };
        });
        setMembers(list);
        setSelectedMemberId((prev) => (list.some((m) => m.id === prev) ? prev : list[0]?.id || ''));
        setLoadingCloud(false);
      },
      (err) => {
        setLoadingCloud(false);
        handleFirestoreError(err, OperationType.LIST, membersPath);
      }
    );

    const unsubEntries = onSnapshot(
      query(collection(db, 'users', user.uid, 'journalEntries'), orderBy('eventDate', 'desc'), limit(200)),
      (snap) => {
        const list: FamilyJournalEntry[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: String(data.userId || user.uid),
            memberId: String(data.memberId || ''),
            category: (data.category as JournalCategory) || 'event',
            moodOrTone: (data.moodOrTone as JournalTone) || 'neutral',
            title: String(data.title || ''),
            content: String(data.content || ''),
            actionTaken: data.actionTaken ? String(data.actionTaken) : '',
            eventDate: String(data.eventDate || getTodayIsoDate()),
            pinned: Boolean(data.pinned),
            createdAtMs: data.createdAt?.toMillis ? data.createdAt.toMillis() : 0,
          };
        });
        setEntries(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, entriesPath);
      }
    );

    return () => {
      unsubMembers();
      unsubEntries();
    };
  }, [authReady, user]);

  // Persist guest changes in localStorage
  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(GUEST_MEMBERS_KEY, JSON.stringify(members));
      localStorage.setItem(GUEST_ENTRIES_KEY, JSON.stringify(entries));
    } catch {}
  }, [members, entries, user]);

  const activeMember = useMemo(
    () => members.find((m) => m.id === selectedMemberId) || members[0] || null,
    [members, selectedMemberId]
  );

  const memberStatsMap = useMemo(() => {
    const map = new Map<string, { total: number; behavior: number; pinned: number }>();
    for (const e of entries) {
      const current = map.get(e.memberId) || { total: 0, behavior: 0, pinned: 0 };
      current.total += 1;
      if (e.category === 'behavior') current.behavior += 1;
      if (e.pinned) current.pinned += 1;
      map.set(e.memberId, current);
    }
    return map;
  }, [entries]);

  const activeMemberAllEntries = useMemo(
    () => (activeMember ? entries.filter((e) => e.memberId === activeMember.id) : []),
    [entries, activeMember]
  );

  const availableMonths = useMemo(
    () => extractAvailableArchiveMonths(activeMemberAllEntries),
    [activeMemberAllEntries]
  );

  const visibleEntries = useMemo(() => {
    if (!activeMember) return [];
    return filterAndSortJournalEntries(entries, {
      memberId: activeMember.id,
      category: filterCategory,
      monthFilter: filterMonth,
      searchQuery,
    });
  }, [entries, activeMember, filterCategory, filterMonth, searchQuery]);

  const activeMemberStats = activeMember
    ? memberStatsMap.get(activeMember.id) || { total: 0, behavior: 0, pinned: 0 }
    : { total: 0, behavior: 0, pinned: 0 };

  const flashNotice = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 3200);
  };

  const resetMemberForm = () => {
    setEditingMemberId(null);
    setMemberName('');
    setMemberRelation('child');
    setMemberAgeLabel('');
    setMemberColor('orange');
    setMemberEmoji('🧒');
    setMemberBioNote('');
    setMemberError(null);
    setShowMemberForm(false);
  };

  const openEditMember = (member: FamilyMemberBox) => {
    setEditingMemberId(member.id);
    setMemberName(member.name);
    setMemberRelation(member.relation);
    setMemberAgeLabel(member.ageLabel || '');
    setMemberColor(member.colorTheme);
    setMemberEmoji(member.emoji);
    setMemberBioNote(member.bioNote || '');
    setMemberError(null);
    setShowMemberForm(true);
  };

  const resetEntryForm = () => {
    setEditingEntryId(null);
    setEntryCategory('behavior');
    setEntryTone('positive');
    setEntryTitle('');
    setEntryContent('');
    setEntryActionTaken('');
    setEntryDate(getTodayIsoDate());
    setEntryPinned(false);
    setEntryError(null);
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemberError(null);
    const validated = sanitizeMemberInput({
      name: memberName,
      relation: memberRelation,
      ageLabel: memberAgeLabel,
      colorTheme: memberColor,
      emoji: memberEmoji,
      bioNote: memberBioNote,
    });
    if (!validated.ok) {
      setMemberError(isAr ? validated.errorAr : validated.errorEn);
      return;
    }

    if (!user) {
      if (editingMemberId) {
        setMembers((prev) =>
          prev.map((m) => (m.id === editingMemberId ? { ...m, ...validated.data } : m))
        );
        flashNotice(isAr ? 'تم تحديث صندوق الفرد محلياً.' : 'Family member box updated locally.');
      } else {
        const newId = generateLocalDocId('box');
        const created: FamilyMemberBox = {
          id: newId,
          userId: 'guest',
          ...validated.data,
          createdAtMs: Date.now(),
        };
        setMembers((prev) => [...prev, created]);
        setSelectedMemberId(newId);
        flashNotice(isAr ? 'تم إنشاء صندوق جديد للفرد.' : 'New family box created.');
      }
      resetMemberForm();
      return;
    }

    setSavingMember(true);
    try {
      if (editingMemberId) {
        const path = `users/${user.uid}/familyMembers/${editingMemberId}`;
        try {
          await updateDoc(doc(db, 'users', user.uid, 'familyMembers', editingMemberId), {
            ...validated.data,
            updatedAt: serverTimestamp(),
          });
          flashNotice(isAr ? 'تم تحديث بيانات الصندوق سحابياً.' : 'Box updated in cloud.');
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        const newId = generateLocalDocId('box');
        const path = `users/${user.uid}/familyMembers/${newId}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'familyMembers', newId), {
            userId: user.uid,
            ...validated.data,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setSelectedMemberId(newId);
          flashNotice(isAr ? 'تم إنشاء صندوق الفرد وحفظه سحابياً.' : 'Member box saved to cloud.');
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      resetMemberForm();
    } finally {
      setSavingMember(false);
    }
  };

  const handleCreateStarterCloudBoxes = async () => {
    if (!user) return;
    setSavingMember(true);
    const childId = generateLocalDocId('box');
    const momId = generateLocalDocId('box');
    const childName = (userProfile?.babyName || 'طفلي').slice(0, 60);
    const childAge =
      typeof userProfile?.babyAgeMonths === 'number'
        ? userProfile.babyAgeMonths >= 12
          ? `${Math.floor(userProfile.babyAgeMonths / 12)} سنوات`
          : `${userProfile.babyAgeMonths} شهور`
        : '';

    const path = `users/${user.uid}/familyMembers`;
    try {
      await setDoc(doc(db, 'users', user.uid, 'familyMembers', childId), {
        userId: user.uid,
        name: childName,
        relation: 'child',
        ageLabel: childAge,
        colorTheme: 'orange',
        emoji: '🧒',
        bioNote: 'سجلات التربية والسلوك وأرشيف المواقف اليومية',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'users', user.uid, 'familyMembers', momId), {
        userId: user.uid,
        name: (userProfile?.displayName?.split(' ')[0] || 'ماما').slice(0, 60),
        relation: 'mom',
        ageLabel: 'أجندة الأم',
        colorTheme: 'rose',
        emoji: '👩',
        bioNote: 'ملاحظات الأم، خطط الأسرة، وأحداث الأيام المميزة',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSelectedMemberId(childId);
      flashNotice(isAr ? 'تم تجهيز صناديق الأسرة بنجاح!' : 'Starter family boxes created!');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    } finally {
      setSavingMember(false);
    }
  };

  const handleSyncGuestDraftsToCloud = async () => {
    if (!user) return;
    setSyncingGuestToCloud(true);
    const guestMembers = readGuestMembers();
    const guestEntries = readGuestEntries();
    const idMap = new Map<string, string>();
    const basePath = `users/${user.uid}/familyMembers`;

    try {
      for (const gm of guestMembers.slice(0, 10)) {
        const sanitized = sanitizeMemberInput({
          name: gm.name,
          relation: gm.relation,
          ageLabel: gm.ageLabel,
          colorTheme: gm.colorTheme,
          emoji: gm.emoji,
          bioNote: gm.bioNote,
        });
        if (!sanitized.ok) continue;
        const newMemberId = generateLocalDocId('box');
        idMap.set(gm.id, newMemberId);
        await setDoc(doc(db, 'users', user.uid, 'familyMembers', newMemberId), {
          userId: user.uid,
          ...sanitized.data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const ge of guestEntries.slice(0, 20)) {
        const mappedMemberId = idMap.get(ge.memberId);
        if (!mappedMemberId) continue;
        const sanitized = sanitizeJournalEntryInput({
          memberId: mappedMemberId,
          category: ge.category,
          moodOrTone: ge.moodOrTone,
          title: ge.title,
          content: ge.content,
          actionTaken: ge.actionTaken,
          eventDate: ge.eventDate,
          pinned: ge.pinned,
        });
        if (!sanitized.ok) continue;
        const newEntryId = generateLocalDocId('entry');
        await setDoc(doc(db, 'users', user.uid, 'journalEntries', newEntryId), {
          userId: user.uid,
          ...sanitized.data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const firstNewId = Array.from(idMap.values())[0];
      if (firstNewId) setSelectedMemberId(firstNewId);
      flashNotice(isAr ? 'تمت مزامنة المسودات مع حسابكِ السحابي!' : 'Drafts synced to your cloud account!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, basePath);
    } finally {
      setSyncingGuestToCloud(false);
    }
  };

  const handleDeleteMember = async (memberId: string) => {
    if (!user) {
      const remainingMembers = members.filter((m) => m.id !== memberId);
      setMembers(remainingMembers);
      setEntries((prev) => prev.filter((e) => e.memberId !== memberId));
      if (selectedMemberId === memberId) {
        setSelectedMemberId(remainingMembers[0]?.id || '');
      }
      setConfirmDeleteMemberId(null);
      flashNotice(isAr ? 'تم حذف الصندوق وسجلاته.' : 'Member box deleted.');
      return;
    }

    const memberPath = `users/${user.uid}/familyMembers/${memberId}`;
    try {
      const memberEntries = entries.filter((e) => e.memberId === memberId);
      if (memberEntries.length > 0) {
        const batch = writeBatch(db);
        for (const entry of memberEntries.slice(0, 450)) {
          batch.delete(doc(db, 'users', user.uid, 'journalEntries', entry.id));
        }
        batch.delete(doc(db, 'users', user.uid, 'familyMembers', memberId));
        await batch.commit();
      } else {
        await deleteDoc(doc(db, 'users', user.uid, 'familyMembers', memberId));
      }
      setConfirmDeleteMemberId(null);
      flashNotice(isAr ? 'تم حذف الصندوق وسجلاته من السحابة.' : 'Member box deleted from cloud.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, memberPath);
    }
  };

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMember) return;
    setEntryError(null);

    const validated = sanitizeJournalEntryInput({
      memberId: activeMember.id,
      category: entryCategory,
      moodOrTone: entryTone,
      title: entryTitle,
      content: entryContent,
      actionTaken: entryActionTaken,
      eventDate: entryDate,
      pinned: entryPinned,
    });
    if (!validated.ok) {
      setEntryError(isAr ? validated.errorAr : validated.errorEn);
      return;
    }

    if (!user) {
      if (editingEntryId) {
        setEntries((prev) =>
          prev.map((item) => (item.id === editingEntryId ? { ...item, ...validated.data } : item))
        );
        flashNotice(isAr ? 'تم تعديل السطر بنجاح.' : 'Entry updated.');
      } else {
        const newEntry: FamilyJournalEntry = {
          id: generateLocalDocId('entry'),
          userId: 'guest',
          ...validated.data,
          createdAtMs: Date.now(),
        };
        setEntries((prev) => [newEntry, ...prev]);
        flashNotice(isAr ? 'تمت إضافة السطر إلى الأرشيف.' : 'Added to archive.');
      }
      resetEntryForm();
      return;
    }

    setSavingEntry(true);
    try {
      if (editingEntryId) {
        const path = `users/${user.uid}/journalEntries/${editingEntryId}`;
        try {
          await updateDoc(doc(db, 'users', user.uid, 'journalEntries', editingEntryId), {
            category: validated.data.category,
            moodOrTone: validated.data.moodOrTone,
            title: validated.data.title,
            content: validated.data.content,
            actionTaken: validated.data.actionTaken || '',
            eventDate: validated.data.eventDate,
            pinned: validated.data.pinned,
            updatedAt: serverTimestamp(),
          });
          flashNotice(isAr ? 'تم حفظ التعديل في السحابة.' : 'Changes saved to cloud.');
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        const newId = generateLocalDocId('entry');
        const path = `users/${user.uid}/journalEntries/${newId}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'journalEntries', newId), {
            userId: user.uid,
            ...validated.data,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          flashNotice(isAr ? 'تمت إضافة السطر إلى أرشيف الفرد.' : 'Entry archived to cloud.');
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
      resetEntryForm();
    } finally {
      setSavingEntry(false);
    }
  };

  const handleEditEntry = (entry: FamilyJournalEntry) => {
    setEditingEntryId(entry.id);
    setEntryCategory(entry.category);
    setEntryTone(entry.moodOrTone);
    setEntryTitle(entry.title);
    setEntryContent(entry.content);
    setEntryActionTaken(entry.actionTaken || '');
    setEntryDate(entry.eventDate);
    setEntryPinned(entry.pinned);
    setEntryError(null);
    setShowEntryComposer(true);
  };

  const handleTogglePinEntry = async (entry: FamilyJournalEntry) => {
    const nextPinned = !entry.pinned;
    if (!user) {
      setEntries((prev) => prev.map((e) => (e.id === entry.id ? { ...e, pinned: nextPinned } : e)));
      return;
    }

    const path = `users/${user.uid}/journalEntries/${entry.id}`;
    try {
      await updateDoc(doc(db, 'users', user.uid, 'journalEntries', entry.id), {
        pinned: nextPinned,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const handleDeleteEntry = async (entryId: string) => {
    if (!user) {
      setEntries((prev) => prev.filter((e) => e.id !== entryId));
      setConfirmDeleteEntryId(null);
      flashNotice(isAr ? 'تم حذف السجل.' : 'Entry removed.');
      return;
    }

    const path = `users/${user.uid}/journalEntries/${entryId}`;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'journalEntries', entryId));
      setConfirmDeleteEntryId(null);
      flashNotice(isAr ? 'تم حذف السجل من الأرشيف.' : 'Entry removed from cloud archive.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleCopyMemberArchive = async () => {
    if (!activeMember) return;
    const text = buildMemberArchiveExportText(activeMember, entries, isAr);
    try {
      await navigator.clipboard?.writeText(text);
      setCopiedArchive(true);
      setTimeout(() => setCopiedArchive(false), 2400);
    } catch {
      flashNotice(isAr ? 'تعذر النسخ التلقائي على هذا المتصفح.' : 'Clipboard copy unavailable.');
    }
  };

  const renderCategoryIcon = (category: JournalCategory) => {
    switch (category) {
      case 'behavior':
        return <HeartHandshake className="w-4 h-4 text-[#FF7900]" strokeWidth={2.2} />;
      case 'speech':
        return <MessageSquareQuote className="w-4 h-4 text-[#FF7900]" strokeWidth={2.2} />;
      case 'milestone':
        return <Trophy className="w-4 h-4 text-[#FF7900]" strokeWidth={2.2} />;
      case 'memory':
        return <Archive className="w-4 h-4 text-[#FF7900]" strokeWidth={2.2} />;
      default:
        return <Calendar className="w-4 h-4 text-[#FF7900]" strokeWidth={2.2} />;
    }
  };

  const activeColor = activeMember
    ? MEMBER_COLOR_CLASSES[activeMember.colorTheme] || MEMBER_COLOR_CLASSES.orange
    : MEMBER_COLOR_CLASSES.orange;

  return (
    <section
      id="family-agenda"
      className="py-6 sm:py-8 px-3 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-5 overflow-x-clip"
    >
      {/* 1. Section Header Card */}
      <div className="rounded-2xl sm:rounded-3xl orange-luxury-card p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-black text-[#FF7900]">
            <NotebookPen className="w-4 h-4 shrink-0" strokeWidth={2.3} />
            <span>{isAr ? 'مذكرة وأرشيف الأسرة الشخصي' : 'Personal Family Agenda & Archive'}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white leading-snug [text-wrap:balance]">
            {isAr
              ? 'أجندة ومذكرة لكل فرد في الأسرة — سجلات التربية والأحداث'
              : 'Family Agenda & Memory Notebook — One Box per Member'}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
            {isAr
              ? 'صندوق خاص ومرتب لكل طفل ولكل فرد في الأسرة: سجّلي مواقف التربية والسلوكيات، أول الكلمات، المواقف المضحكة، والأحداث اليومية في أرشيف دائم ترجعين له في أي وقت.'
              : 'Organize a dedicated box for each child or family member: track parenting behavior logs, spoken quotes, milestones, and daily events in a searchable archive.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {user ? (
            <div className="min-h-[42px] px-3.5 rounded-xl bg-white/10 border border-white/15 text-xs font-bold text-emerald-300 flex items-center gap-2">
              <Cloud className="w-4 h-4 shrink-0" />
              <span>{isAr ? 'مزامنة سحابية آمنة' : 'Cloud Sync Active'}</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal()}
              className="min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-white text-xs font-black flex items-center gap-2 transition cursor-pointer whitespace-nowrap"
            >
              <Cloud className="w-4 h-4 text-[#FF7900] shrink-0" />
              <span>{isAr ? 'سجّلي مجاناً لحفظ الأرشيف سحابياً' : 'Sign in free for cloud sync'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              resetMemberForm();
              setShowMemberForm(true);
            }}
            className="min-h-[44px] px-4 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs sm:text-sm font-black flex items-center gap-2 transition cursor-pointer whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'إضافة صندوق فرد' : 'Add Member Box'}</span>
          </button>
        </div>
      </div>

      {/* Live Status Feedback */}
      {statusNotice && (
        <div
          role="status"
          className="rounded-xl bg-emerald-600/12 border border-emerald-600/35 px-4 py-2.5 text-xs sm:text-sm font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-2"
        >
          <Check className="w-4 h-4 shrink-0" />
          <span>{statusNotice}</span>
        </div>
      )}

      {/* 2. Add / Edit Family Member Box Form */}
      {showMemberForm && (
        <form
          onSubmit={handleSaveMember}
          className="rounded-2xl sm:rounded-3xl orange-surface-card p-4 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-white/10">
            <h2 className="text-base sm:text-lg font-black text-[#111114] dark:text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-[#FF7900]" />
              <span>
                {editingMemberId
                  ? isAr
                    ? 'تعديل صندوق الفرد'
                    : 'Edit Member Box'
                  : isAr
                  ? 'إنشاء صندوق أجندة لفرد جديد'
                  : 'Create New Family Member Box'}
              </span>
            </h2>
            <button
              type="button"
              onClick={resetMemberForm}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="min-w-[40px] min-h-[40px] rounded-xl bg-neutral-100 dark:bg-white/10 flex items-center justify-center text-neutral-600 dark:text-neutral-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block">
                {isAr ? 'اسم الفرد *' : 'Name *'}
              </label>
              <input
                type="text"
                required
                maxLength={FAMILY_AGENDA_LIMITS.MEMBER_NAME_MAX}
                value={memberName}
                onChange={(e) => setMemberName(e.target.value)}
                placeholder={isAr ? 'مثال: آدم، ليلى، ماما...' : 'e.g. Adam, Mom...'}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/15 text-sm text-[#111114] dark:text-white focus:outline-none focus:border-[#FF7900]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block">
                {isAr ? 'الصفة في الأسرة' : 'Family Role'}
              </label>
              <select
                value={memberRelation}
                onChange={(e) => {
                  const nextRel = e.target.value as FamilyMemberRelation;
                  setMemberRelation(nextRel);
                  if (!editingMemberId) {
                    setMemberEmoji(RELATION_LABELS[nextRel].defaultEmoji);
                  }
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/15 text-sm text-[#111114] dark:text-white focus:outline-none focus:border-[#FF7900]"
              >
                {(['child', 'mom', 'dad', 'family'] as FamilyMemberRelation[]).map((rel) => (
                  <option key={rel} value={rel}>
                    {isAr ? RELATION_LABELS[rel].ar : RELATION_LABELS[rel].en}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block">
                {isAr ? 'العمر أو الوصف المختصر' : 'Age / Subtitle'}
              </label>
              <input
                type="text"
                maxLength={FAMILY_AGENDA_LIMITS.MEMBER_AGE_LABEL_MAX}
                value={memberAgeLabel}
                onChange={(e) => setMemberAgeLabel(e.target.value)}
                placeholder={isAr ? 'مثال: 6 سنوات / الصف الأول' : 'e.g. 6 years old'}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/15 text-sm text-[#111114] dark:text-white focus:outline-none focus:border-[#FF7900]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block">
                {isAr ? 'لون الصندوق' : 'Box Color'}
              </label>
              <div className="flex items-center gap-2 min-h-[44px]">
                {COLOR_CHOICES.map((colorKey) => {
                  const cfg = MEMBER_COLOR_CLASSES[colorKey];
                  const selected = memberColor === colorKey;
                  return (
                    <button
                      key={colorKey}
                      type="button"
                      onClick={() => setMemberColor(colorKey)}
                      aria-label={cfg.labelAr}
                      className={`w-8 h-8 rounded-full ${cfg.dot} cursor-pointer transition flex items-center justify-center ${
                        selected ? 'ring-2 ring-offset-2 ring-[#111114] dark:ring-white scale-110' : 'opacity-75 hover:opacity-100'
                      }`}
                    >
                      {selected && <Check className="w-4 h-4 text-white" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
            <div className="lg:col-span-5 space-y-1">
              <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block">
                {isAr ? 'أيقونة الصندوق' : 'Box Icon'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {EMOJI_CHOICES.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setMemberEmoji(em)}
                    className={`w-10 h-10 rounded-xl text-lg flex items-center justify-center border cursor-pointer transition ${
                      memberEmoji === em
                        ? 'border-[#FF7900] bg-[#FF7900]/15'
                        : 'border-neutral-200 dark:border-white/15 bg-[#F5F5F7] dark:bg-[#111114]'
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 space-y-1">
              <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block">
                {isAr ? 'نبذة عن الصندوق (اختياري)' : 'Box Note (Optional)'}
              </label>
              <input
                type="text"
                maxLength={FAMILY_AGENDA_LIMITS.MEMBER_BIO_NOTE_MAX}
                value={memberBioNote}
                onChange={(e) => setMemberBioNote(e.target.value)}
                placeholder={
                  isAr
                    ? 'مثال: سجل المتابعة السلوكية وأجمل المواقف والكلمات اليومية'
                    : 'e.g. Behavior log & daily milestones'
                }
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/15 text-sm text-[#111114] dark:text-white focus:outline-none focus:border-[#FF7900]"
              />
            </div>
          </div>

          {memberError && <p className="text-xs font-bold text-rose-600">{memberError}</p>}

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={resetMemberForm}
              className="min-h-[42px] px-4 rounded-xl bg-neutral-100 dark:bg-white/10 text-neutral-700 dark:text-neutral-200 text-xs font-bold cursor-pointer"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={savingMember}
              className="min-h-[42px] px-5 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs sm:text-sm font-black cursor-pointer disabled:opacity-60"
            >
              {savingMember
                ? isAr
                  ? 'جارٍ الحفظ...'
                  : 'Saving...'
                : editingMemberId
                ? isAr
                  ? 'حفظ تعديل الصندوق'
                  : 'Save Changes'
                : isAr
                ? 'حفظ الصندوق'
                : 'Create Box'}
            </button>
          </div>
        </form>
      )}

      {/* 3. Family Member Boxes Grid (صندوق لكل فرد في الأسرة) */}
      {loadingCloud ? (
        <div className="rounded-2xl orange-surface-card p-8 flex items-center justify-center gap-3 text-sm font-bold text-neutral-500">
          <div className="w-5 h-5 border-2 border-[#FF7900]/30 border-t-[#FF7900] rounded-full animate-spin" />
          <span>{isAr ? 'جارٍ تحميل صناديق الأسرة...' : 'Loading family boxes...'}</span>
        </div>
      ) : members.length === 0 ? (
        <div className="rounded-2xl sm:rounded-3xl orange-surface-card p-6 sm:p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FF7900]/12 text-[#FF7900] flex items-center justify-center">
            <Users className="w-7 h-7" />
          </div>
          <div className="space-y-1 max-w-lg mx-auto">
            <h2 className="text-lg font-black text-[#111114] dark:text-white">
              {isAr ? 'ابدئي بتجهيز صناديق الأسرة' : 'Start Creating Your Family Boxes'}
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {isAr
                ? 'أنشئي صندوقاً مستقلاً لكل طفل ولكل فرد في الأسرة لتسجيل التربية والسلوكيات وأرشيف الأحداث.'
                : 'Create a dedicated box for each child and family member to record parenting behavior notes and memories.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {user && (
              <button
                type="button"
                disabled={savingMember}
                onClick={handleCreateStarterCloudBoxes}
                className="min-h-[44px] px-5 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs sm:text-sm font-black flex items-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>{isAr ? 'تجهيز صندوق الطفل والأم تلقائياً' : 'Create Mom & Child Boxes'}</span>
              </button>
            )}

            {user && readGuestEntries().length > 0 && (
              <button
                type="button"
                disabled={syncingGuestToCloud}
                onClick={handleSyncGuestDraftsToCloud}
                className="min-h-[44px] px-4 rounded-xl bg-[#111114] dark:bg-white/10 text-white text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer"
              >
                <Cloud className="w-4 h-4 text-[#FF7900] shrink-0" />
                <span>
                  {syncingGuestToCloud
                    ? isAr
                      ? 'جارٍ المزامنة...'
                      : 'Syncing...'
                    : isAr
                    ? 'نقل مسوداتي المحلية للحساب السحابي'
                    : 'Sync Local Drafts'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                resetMemberForm();
                setShowMemberForm(true);
              }}
              className="min-h-[44px] px-4 rounded-xl bg-neutral-100 dark:bg-white/10 hover:bg-neutral-200 dark:hover:bg-white/15 text-[#111114] dark:text-white text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#FF7900]" />
              <span>{isAr ? 'إضافة فرد يدوياً' : 'Add Member Manually'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-black text-[#111114] dark:text-white">
              {isAr ? `صناديق أفراد الأسرة (${members.length})` : `Family Member Boxes (${members.length})`}
            </h2>
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              {isAr ? 'اضغطي على الصندوق لفتح أجندته وأرشيفه' : 'Tap a box to open its notebook & archive'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {members.map((member) => {
              const isSelected = activeMember?.id === member.id;
              const stats = memberStatsMap.get(member.id) || { total: 0, behavior: 0, pinned: 0 };
              const colorCfg = MEMBER_COLOR_CLASSES[member.colorTheme] || MEMBER_COLOR_CLASSES.orange;
              const relText = isAr ? RELATION_LABELS[member.relation].ar : RELATION_LABELS[member.relation].en;

              return (
                <div
                  key={member.id}
                  className={`rounded-2xl p-4 transition border flex flex-col justify-between gap-3 ${
                    isSelected
                      ? `orange-surface-card ${colorCfg.ring} ring-2 ring-[#FF7900]/30`
                      : 'orange-surface-card hover:border-[#FF7900]/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMemberId(member.id);
                      setConfirmDeleteMemberId(null);
                      setFilterMonth('all');
                    }}
                    className="w-full text-start flex items-start gap-3 cursor-pointer"
                  >
                    <span
                      className={`w-12 h-12 rounded-2xl ${colorCfg.softBg} flex items-center justify-center text-2xl shrink-0`}
                    >
                      {member.emoji}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-black text-[#111114] dark:text-white truncate">
                          {member.name}
                        </h3>
                        {isSelected && (
                          <span className="text-[11px] font-black text-[#FF7900] whitespace-nowrap shrink-0">
                            {isAr ? 'مفتوح الآن' : 'Open'}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 flex flex-wrap items-center gap-1.5">
                        <span>{relText}</span>
                        {member.ageLabel && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{member.ageLabel}</span>
                          </>
                        )}
                      </div>
                      <div className="text-xs font-bold text-neutral-700 dark:text-neutral-200 tabular-nums pt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span>{isAr ? `${stats.total} سجل بالأرشيف` : `${stats.total} archived`}</span>
                        <span aria-hidden="true">·</span>
                        <span className={colorCfg.text}>
                          {isAr ? `${stats.behavior} تربية وسلوك` : `${stats.behavior} behavior`}
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Box Controls */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-neutral-200/80 dark:border-white/10">
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                      {member.bioNote || (isAr ? 'صندوق ذكريات وسجلات التربية' : 'Parenting & memory box')}
                    </span>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditMember(member)}
                        aria-label={isAr ? `تعديل صندوق ${member.name}` : `Edit ${member.name}`}
                        className="min-w-[36px] min-h-[36px] rounded-lg hover:bg-neutral-100 dark:hover:bg-white/10 text-neutral-500 hover:text-[#111114] dark:hover:text-white flex items-center justify-center cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      {confirmDeleteMemberId === member.id ? (
                        <button
                          type="button"
                          onClick={() => handleDeleteMember(member.id)}
                          className="min-h-[36px] px-2.5 rounded-lg bg-rose-600 text-white text-[11px] font-black cursor-pointer whitespace-nowrap"
                        >
                          {isAr ? 'تأكيد الحذف' : 'Confirm'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteMemberId(member.id)}
                          aria-label={isAr ? `حذف صندوق ${member.name}` : `Delete ${member.name}`}
                          className="min-w-[36px] min-h-[36px] rounded-lg hover:bg-rose-500/10 text-neutral-400 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Active Member's Notebook + Behavior Log + Events Archive */}
      {activeMember && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left / Start Column (5 cols on lg): Write New Line / Behavior / Event */}
          <div className="lg:col-span-5 rounded-2xl sm:rounded-3xl orange-surface-card p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-neutral-200 dark:border-white/10">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={`w-10 h-10 rounded-xl ${activeColor.softBg} flex items-center justify-center text-xl shrink-0`}>
                  {activeMember.emoji}
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-black text-[#111114] dark:text-white truncate">
                    {editingEntryId
                      ? isAr
                        ? `تعديل سطر في صندوق ${activeMember.name}`
                        : `Edit entry in ${activeMember.name}'s box`
                      : isAr
                      ? `اكتبي سطراً في أجندة ${activeMember.name}`
                      : `Write in ${activeMember.name}'s Agenda`}
                  </h2>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {isAr
                      ? 'سجّلي سلوكاً تربوياً، كلاماً للذكرى، أو حدثاً يومياً'
                      : 'Record behavior, speech quote, or daily event'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowEntryComposer((s) => !s)}
                className="lg:hidden min-h-[38px] px-3 rounded-xl bg-neutral-100 dark:bg-white/10 text-xs font-bold text-[#111114] dark:text-white cursor-pointer"
              >
                {showEntryComposer ? (isAr ? 'إخفاء' : 'Hide') : isAr ? 'كتابة سطر' : 'Write'}
              </button>
            </div>

            {showEntryComposer && (
              <form onSubmit={handleSaveEntry} className="space-y-3.5">
                {/* Category Buttons */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block">
                    {isAr ? 'نوع السجل داخل الصندوق' : 'Entry Type'}
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {(['behavior', 'event', 'speech', 'milestone', 'memory'] as JournalCategory[]).map((cat) => {
                      const active = entryCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setEntryCategory(cat)}
                          className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#FF7900] text-white border-[#FF7900]'
                              : 'bg-[#F5F5F7] dark:bg-[#111114] text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-white/15 hover:border-[#FF7900]/60'
                          }`}
                        >
                          <span>{isAr ? JOURNAL_CATEGORY_META[cat].shortAr : JOURNAL_CATEGORY_META[cat].shortEn}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Tone & Event Date */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block">
                      {isAr ? 'حالة الموقف / السلوك' : 'Tone / Status'}
                    </label>
                    <select
                      value={entryTone}
                      onChange={(e) => setEntryTone(e.target.value as JournalTone)}
                      className="w-full min-h-[42px] px-3 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/15 text-xs font-bold text-[#111114] dark:text-white focus:outline-none focus:border-[#FF7900]"
                    >
                      {(['positive', 'proud', 'needs_followup', 'neutral'] as JournalTone[]).map((tone) => (
                        <option key={tone} value={tone}>
                          {isAr ? JOURNAL_TONE_META[tone].ar : JOURNAL_TONE_META[tone].en}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block">
                      {isAr ? 'تاريخ الحدث (للأرشيف)' : 'Event Date'}
                    </label>
                    <input
                      type="date"
                      value={entryDate}
                      onChange={(e) => setEntryDate(e.target.value)}
                      className="w-full min-h-[42px] px-3 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/15 text-xs font-bold text-[#111114] dark:text-white focus:outline-none focus:border-[#FF7900]"
                    />
                  </div>
                </div>

                {/* Title */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block">
                    {isAr ? 'عنوان السطر أو الحدث *' : 'Headline *'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FAMILY_AGENDA_LIMITS.ENTRY_TITLE_MAX}
                    value={entryTitle}
                    onChange={(e) => setEntryTitle(e.target.value)}
                    placeholder={
                      entryCategory === 'behavior'
                        ? isAr
                          ? 'مثال: موقف عناد وقت الواجب أو تعاون رائع'
                          : 'e.g. Bedtime routine cooperation'
                        : entryCategory === 'speech'
                        ? isAr
                          ? 'مثال: كلمة مضحكة أو سؤال ذكي قاله النهارده'
                          : 'e.g. Funny quote today'
                        : isAr
                        ? 'مثال: يوم مميز في المدرسة أو الأسرة'
                        : 'e.g. Memorable family event'
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/15 text-sm text-[#111114] dark:text-white focus:outline-none focus:border-[#FF7900]"
                  />
                </div>

                {/* Multi-line Journal Content */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                      {isAr ? 'السطور والتفاصيل والكلام *' : 'Lines & Details *'}
                    </label>
                    <span className="text-[11px] text-neutral-400 tabular-nums">
                      {entryContent.length}/{FAMILY_AGENDA_LIMITS.ENTRY_CONTENT_MAX}
                    </span>
                  </div>
                  <textarea
                    required
                    rows={4}
                    maxLength={FAMILY_AGENDA_LIMITS.ENTRY_CONTENT_MAX}
                    value={entryContent}
                    onChange={(e) => setEntryContent(e.target.value)}
                    placeholder={
                      isAr
                        ? 'اكتبي السطور كاملة هنا... إيه اللي حصل، إزاي اتصرف، أو الجملة اللي قالها للذكرى...'
                        : 'Write the lines, behavior observations, or memory details...'
                    }
                    className="w-full p-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/15 text-sm text-[#111114] dark:text-white leading-relaxed focus:outline-none focus:border-[#FF7900]"
                  />
                </div>

                {/* Action Taken / Parenting Outcome */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 block">
                    {isAr ? 'التصرف التربوي أو النتيجة (اختياري)' : 'Parenting Action / Outcome (Optional)'}
                  </label>
                  <input
                    type="text"
                    maxLength={FAMILY_AGENDA_LIMITS.ENTRY_ACTION_TAKEN_MAX}
                    value={entryActionTaken}
                    onChange={(e) => setEntryActionTaken(e.target.value)}
                    placeholder={
                      isAr
                        ? 'مثال: هدّأت الموقف بالحوار واتفقنا على نجمة مكافأة'
                        : 'e.g. Talked calmly and agreed on a star reward'
                    }
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/15 text-xs text-[#111114] dark:text-white focus:outline-none focus:border-[#FF7900]"
                  />
                </div>

                {/* Pin Checkbox */}
                <label className="flex items-center gap-2 text-xs font-bold text-neutral-700 dark:text-neutral-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={entryPinned}
                    onChange={(e) => setEntryPinned(e.target.checked)}
                    className="w-4 h-4 accent-[#FF7900] rounded"
                  />
                  <span>{isAr ? 'تثبيت في أعلى أرشيف الصندوق كذكرى أو متابعة مهمة' : 'Pin to top of archive'}</span>
                </label>

                {entryError && <p className="text-xs font-bold text-rose-600">{entryError}</p>}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={savingEntry}
                    className="flex-1 min-h-[44px] px-4 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <NotebookPen className="w-4 h-4 shrink-0" />
                    <span>
                      {savingEntry
                        ? isAr
                          ? 'جارٍ الحفظ...'
                          : 'Saving...'
                        : editingEntryId
                        ? isAr
                          ? 'حفظ التعديل'
                          : 'Save Edit'
                        : isAr
                        ? 'حفظ في الأجندة والأرشيف'
                        : 'Save to Agenda Archive'}
                    </span>
                  </button>

                  {editingEntryId && (
                    <button
                      type="button"
                      onClick={resetEntryForm}
                      className="min-h-[44px] px-3.5 rounded-xl bg-neutral-100 dark:bg-white/10 text-neutral-700 dark:text-neutral-200 text-xs font-bold cursor-pointer"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>

          {/* Right / End Column (7 cols on lg): Member's Behavior Logs & Archive Timeline */}
          <div className="lg:col-span-7 rounded-2xl sm:rounded-3xl orange-surface-card p-4 sm:p-6 space-y-4">
            {/* Archive Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-white/10">
              <div>
                <h2 className="text-base sm:text-lg font-black text-[#111114] dark:text-white flex items-center gap-2">
                  <span>{activeMember.emoji}</span>
                  <span>
                    {isAr ? `أرشيف وسجلات ${activeMember.name}` : `${activeMember.name}'s Archive & Logs`}
                  </span>
                </h2>
                <div className="text-xs text-neutral-500 dark:text-neutral-400 flex flex-wrap items-center gap-2 mt-0.5 tabular-nums">
                  <span>{isAr ? `الإجمالي: ${activeMemberStats.total} سجل` : `Total: ${activeMemberStats.total}`}</span>
                  <span aria-hidden="true">·</span>
                  <span>{isAr ? `تربية وسلوك: ${activeMemberStats.behavior}` : `Behavior: ${activeMemberStats.behavior}`}</span>
                  <span aria-hidden="true">·</span>
                  <span>{isAr ? `مثبّتة: ${activeMemberStats.pinned}` : `Pinned: ${activeMemberStats.pinned}`}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyMemberArchive}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] hover:border-[#FF7900] border border-neutral-200 dark:border-white/15 text-xs font-bold text-[#111114] dark:text-white flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap"
              >
                {copiedArchive ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#FF7900]" />
                )}
                <span>
                  {copiedArchive
                    ? isAr
                      ? 'تم نسخ الأرشيف'
                      : 'Archive Copied'
                    : isAr
                    ? 'نسخ سجل الفرد'
                    : 'Copy Archive'}
                </span>
              </button>
            </div>

            {/* Search + Month Filter */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-8 relative">
                <Search className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isAr ? 'ابحثي في سطور هذا الصندوق أو السلوكيات...' : 'Search entries in this box...'}
                  className="w-full min-h-[42px] ps-10 pe-3.5 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/15 text-xs text-[#111114] dark:text-white focus:outline-none focus:border-[#FF7900]"
                />
              </div>

              <div className="sm:col-span-4">
                <select
                  value={filterMonth}
                  onChange={(e) => setFilterMonth(e.target.value)}
                  aria-label={isAr ? 'تصفية بالشهر' : 'Filter by month'}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/15 text-xs font-bold text-[#111114] dark:text-white focus:outline-none focus:border-[#FF7900]"
                >
                  <option value="all">{isAr ? 'كل الشهور والأرشيف' : 'All Months'}</option>
                  {availableMonths.map((ym) => (
                    <option key={ym} value={ym}>
                      {formatArchiveMonthLabel(ym, isAr)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', ar: 'الكل', en: 'All' },
                  { id: 'behavior', ar: 'التربية والسلوك', en: 'Behavior' },
                  { id: 'event', ar: 'الأحداث اليومية', en: 'Events' },
                  { id: 'speech', ar: 'كلام ومواقف', en: 'Quotes' },
                  { id: 'milestone', ar: 'الإنجازات', en: 'Milestones' },
                  { id: 'memory', ar: 'الذكريات', en: 'Memories' },
                  { id: 'pinned', ar: 'المثبّتة', en: 'Pinned' },
                ] as const
              ).map((tab) => {
                const active = filterCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterCategory(tab.id)}
                    className={`min-h-[36px] px-3 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#111114] dark:bg-[#FF7900] text-white'
                        : 'bg-[#F5F5F7] dark:bg-[#111114] text-neutral-600 dark:text-neutral-300 hover:text-[#111114] dark:hover:text-white'
                    }`}
                  >
                    {isAr ? tab.ar : tab.en}
                  </button>
                );
              })}
            </div>

            {/* Entries Timeline List */}
            {visibleEntries.length === 0 ? (
              <div className="rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 p-6 text-center space-y-2">
                <BookOpen className="w-7 h-7 text-[#FF7900] mx-auto" />
                <div className="text-sm font-black text-[#111114] dark:text-white">
                  {isAr ? 'لا توجد سطور مطابقة هنا بعد' : 'No matching entries yet'}
                </div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {isAr
                    ? `اكتبي أول سطر سلوكي أو ذكرى داخل صندوق ${activeMember.name} من النموذج المجاور.`
                    : `Write the first behavior note or memory for ${activeMember.name}.`}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-neutral-200 dark:divide-white/10">
                {visibleEntries.map((entry) => {
                  const catLabel = isAr
                    ? JOURNAL_CATEGORY_META[entry.category].ar
                    : JOURNAL_CATEGORY_META[entry.category].en;
                  const toneLabel = isAr
                    ? JOURNAL_TONE_META[entry.moodOrTone].ar
                    : JOURNAL_TONE_META[entry.moodOrTone].en;
                  const toneColorClass =
                    entry.moodOrTone === 'needs_followup'
                      ? 'text-amber-700 dark:text-amber-300'
                      : entry.moodOrTone === 'proud'
                      ? 'text-[#FF7900]'
                      : entry.moodOrTone === 'positive'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-neutral-500 dark:text-neutral-400';

                  return (
                    <article key={entry.id} className="py-4 first:pt-1 last:pb-1 space-y-2">
                      {/* Top Clean Metadata Row (Zero static pill capsules) */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                          {renderCategoryIcon(entry.category)}
                          <span className="font-bold text-[#111114] dark:text-neutral-200">{catLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{formatArchiveDateLabel(entry.eventDate, isAr)}</span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-bold ${toneColorClass}`}>{toneLabel}</span>
                          {entry.pinned && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-black text-[#FF7900]">
                                {isAr ? 'مثبّت في الأرشيف' : 'Pinned'}
                              </span>
                            </>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleTogglePinEntry(entry)}
                            aria-label={isAr ? 'تثبيت' : 'Pin'}
                            title={isAr ? 'تثبيت أو إلغاء التثبيت' : 'Toggle pin'}
                            className={`min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center cursor-pointer transition ${
                              entry.pinned
                                ? 'bg-[#FF7900]/15 text-[#FF7900]'
                                : 'text-neutral-400 hover:bg-neutral-100 dark:hover:bg-white/10'
                            }`}
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleEditEntry(entry)}
                            aria-label={isAr ? 'تعديل' : 'Edit'}
                            className="min-w-[36px] min-h-[36px] rounded-lg text-neutral-400 hover:text-[#111114] dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer transition"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          {confirmDeleteEntryId === entry.id ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteEntry(entry.id)}
                              className="min-h-[36px] px-2.5 rounded-lg bg-rose-600 text-white text-[11px] font-black cursor-pointer"
                            >
                              {isAr ? 'تأكيد' : 'Delete'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteEntryId(entry.id)}
                              aria-label={isAr ? 'حذف' : 'Delete'}
                              className="min-w-[36px] min-h-[36px] rounded-lg text-neutral-400 hover:text-rose-600 hover:bg-rose-500/10 flex items-center justify-center cursor-pointer transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <h3 className="text-sm sm:text-base font-black text-[#111114] dark:text-white leading-snug">
                        {entry.title}
                      </h3>

                      <p className="text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed whitespace-pre-line">
                        {entry.content}
                      </p>

                      {entry.actionTaken && (
                        <div className="text-xs text-neutral-600 dark:text-neutral-300 bg-[#F5F5F7] dark:bg-[#111114] rounded-xl px-3.5 py-2.5 border border-neutral-200/80 dark:border-white/10">
                          <strong className="text-[#FF7900] me-1">
                            {isAr ? 'التصرف التربوي / النتيجة:' : 'Action / Outcome:'}
                          </strong>
                          <span>{entry.actionTaken}</span>
                        </div>
                      )}

                      {onOpenAIChatWithMessage && (entry.category === 'behavior' || entry.moodOrTone === 'needs_followup') && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenAIChatWithMessage(
                                `أريد استشارة تربوية بخصوص ${activeMember.name}${
                                  activeMember.ageLabel ? ` (${activeMember.ageLabel})` : ''
                                }:\nالعنوان: ${entry.title}\nالتفاصيل: ${entry.content}${
                                  entry.actionTaken ? `\nما فعلته: ${entry.actionTaken}` : ''
                                }`
                              )
                            }
                            className="min-h-[38px] px-3 rounded-xl bg-[#FF7900]/10 hover:bg-[#FF7900]/20 text-[#FF7900] text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition"
                          >
                            <Stethoscope className="w-3.5 h-3.5" />
                            <span>{isAr ? 'اسألي د. مريم عن هذا السلوك' : 'Consult Dr. Mariam'}</span>
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
