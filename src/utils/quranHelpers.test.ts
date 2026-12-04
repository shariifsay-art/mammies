import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatSurahNumber,
  buildAudioUrl,
  formatAudioTime,
  calculateProgress,
  filterSurahs,
  stripBismillahPrefix,
  SurahItem,
} from './quranHelpers';

test('formatSurahNumber correctly pads single, double and triple digits', () => {
  assert.equal(formatSurahNumber(1), '001');
  assert.equal(formatSurahNumber(78), '078');
  assert.equal(formatSurahNumber(114), '114');
  assert.equal(formatSurahNumber(-5), '001');
});

test('buildAudioUrl creates correct CDN streaming URL for MP3Quran', () => {
  const cdn = 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r3/';
  assert.equal(buildAudioUrl(cdn, 1), 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r3/001.mp3');
  assert.equal(buildAudioUrl(cdn, 114), 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r3/114.mp3');

  // Should handle trailing slash gracefully
  const cdnNoSlash = 'https://cdn.mp3quran.net/audio/husayni-azazi/r1';
  assert.equal(buildAudioUrl(cdnNoSlash, 67), 'https://cdn.mp3quran.net/audio/husayni-azazi/r1/067.mp3');
});

test('formatAudioTime formats seconds to mm:ss correctly', () => {
  assert.equal(formatAudioTime(0), '0:00');
  assert.equal(formatAudioTime(5), '0:05');
  assert.equal(formatAudioTime(65), '1:05');
  assert.equal(formatAudioTime(130), '2:10');
  assert.equal(formatAudioTime(NaN), '0:00');
  assert.equal(formatAudioTime(-10), '0:00');
});

test('calculateProgress returns correct clamped percentage', () => {
  assert.equal(calculateProgress(0, 38), 0);
  assert.equal(calculateProgress(19, 38), 50);
  assert.equal(calculateProgress(38, 38), 100);
  assert.equal(calculateProgress(50, 38), 100);
  assert.equal(calculateProgress(5, 0), 0);
});

test('filterSurahs filters by juz and search query correctly', () => {
  const sampleSurahs: SurahItem[] = [
    { number: 1, name: 'سُورَةُ الفَاتِحَةِ', englishName: 'Al-Faatiha', numberOfAyahs: 7, juz: 'fatihah', type: 'مكية' },
    { number: 67, name: 'سُورَةُ المُلْكِ', englishName: 'Al-Mulk', numberOfAyahs: 30, juz: 'tabarak', type: 'مكية' },
    { number: 78, name: 'سُورَةُ النَّبَإِ', englishName: 'An-Naba', numberOfAyahs: 40, juz: 'amma', type: 'مكية' },
    { number: 114, name: 'سُورَةُ النَّاسِ', englishName: 'An-Naas', numberOfAyahs: 6, juz: 'amma', type: 'مكية' },
  ];

  // Amma filter includes Al-Fatihah + Amma
  const ammaResult = filterSurahs(sampleSurahs, 'amma', '');
  assert.equal(ammaResult.length, 3);
  assert.deepEqual(ammaResult.map((s) => s.number), [1, 78, 114]);

  // Tabarak filter
  const tabarakResult = filterSurahs(sampleSurahs, 'tabarak', '');
  assert.equal(tabarakResult.length, 1);
  assert.equal(tabarakResult[0].number, 67);

  // Search by Arabic name
  const searchName = filterSurahs(sampleSurahs, 'all', 'الملك');
  assert.equal(searchName.length, 1);
  assert.equal(searchName[0].number, 67);

  // Search by English name
  const searchEnglish = filterSurahs(sampleSurahs, 'all', 'naba');
  assert.equal(searchEnglish.length, 1);
  assert.equal(searchEnglish[0].number, 78);
});

test('stripBismillahPrefix strips Bismillah only for verse 1 of non-Fatihah surahs', () => {
  // Standard script
  const anNaasVerse1 = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ قُلْ أَعُوذُ بِرَبِّ النَّاسِ';
  assert.equal(stripBismillahPrefix(anNaasVerse1, 114, 0), 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ');

  // Uthmanic script as returned by alquran.cloud API
  const uthmanicVerse1 = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَـٰنِ ٱلرَّحِیمِ قُلۡ أَعُوذُ بِرَبِّ ٱلنَّاسِ\n';
  assert.equal(stripBismillahPrefix(uthmanicVerse1, 114, 0), 'قُلۡ أَعُوذُ بِرَبِّ ٱلنَّاسِ');

  // Second verse should remain untouched
  const anNaasVerse2 = 'مَلِكِ النَّاسِ';
  assert.equal(stripBismillahPrefix(anNaasVerse2, 114, 1), 'مَلِكِ النَّاسِ');

  // Surah Al-Fatihah (1) should preserve its Bismillah as verse 1
  const fatihahVerse1 = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';
  assert.equal(stripBismillahPrefix(fatihahVerse1, 1, 0), 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ');
});

