/**
 * Pure helper functions for Quran audio playback, Arabic search normalization,
 * time formatting, and child memorization tracking.
 */

export interface SurahItem {
  number: number;
  name: string;
  englishName: string;
  numberOfAyahs: number;
  juz: 'amma' | 'tabarak' | 'fatihah';
  type: 'مكية' | 'مدنية';
}

/**
 * Normalizes Arabic text by stripping diacritics (tashkeel),
 * normalizing variants of alef (أ، إ، آ -> ا), and unifying taa marbuta and yaa.
 */
export function normalizeArabic(text: string): string {
  if (!text) return '';
  return text
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // Remove tashkeel & tatweel
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .trim();
}

export function formatSurahNumber(surahNumber: number): string {
  if (surahNumber < 1) return '001';
  return String(surahNumber).padStart(3, '0');
}

export function buildAudioUrl(baseUrl: string, surahNumber: number): string {
  const formatted = formatSurahNumber(surahNumber);
  const cleanBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return `${cleanBase}${formatted}.mp3`;
}

export function formatAudioTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export function calculateProgress(memorizedCount: number, totalCount: number): number {
  if (totalCount <= 0) return 0;
  const ratio = (memorizedCount / totalCount) * 100;
  return Math.min(100, Math.max(0, Math.round(ratio)));
}

export function filterSurahs(
  surahs: SurahItem[],
  juz: 'all' | 'amma' | 'tabarak',
  searchQuery: string
): SurahItem[] {
  const normalizedQuery = normalizeArabic(searchQuery);

  return surahs.filter((s) => {
    const matchesJuz =
      juz === 'all'
        ? true
        : juz === 'amma'
        ? s.juz === 'amma' || s.number === 1
        : s.juz === 'tabarak';

    if (!matchesJuz) return false;

    if (!normalizedQuery) return true;

    const normalizedName = normalizeArabic(s.name);
    const englishName = s.englishName.toLowerCase();

    return (
      normalizedName.includes(normalizedQuery) ||
      englishName.includes(normalizedQuery) ||
      String(s.number) === normalizedQuery
    );
  });
}

/**
 * Strips the Bismillah prefix from Ayah 1 of any surah except Al-Fatihah (1) and At-Tawbah (9),
 * preventing double Bismillah display when a separate decorative Bismillah header is shown.
 */
export function stripBismillahPrefix(
  ayahText: string,
  surahNumber: number,
  ayahIndex: number
): string {
  if (ayahIndex !== 0 || surahNumber === 1 || surahNumber === 9) {
    return ayahText.trim();
  }
  return ayahText
    .replace(/^[\s\S]*?(?:الرَّحِيمِ|ٱلرَّحِیمِ|الرحيم|ٱلرحیم)\s*/u, '')
    .trim();
}

