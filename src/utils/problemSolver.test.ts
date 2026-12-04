import test from 'node:test';
import assert from 'node:assert/strict';
import { CHILD_PROBLEMS, DEFAULT_TASKS } from './problemSolverData';
import { TRANSLATIONS } from './translations';

test('CHILD_PROBLEMS covers all required age groups (toddler, school, teen)', () => {
  const groups = new Set(CHILD_PROBLEMS.map((p) => p.ageGroup));
  assert.equal(groups.has('toddler'), true);
  assert.equal(groups.has('school'), true);
  assert.equal(groups.has('teen'), true);
  assert.ok(CHILD_PROBLEMS.length >= 6);
});

test('CHILD_PROBLEMS items have both Arabic and English fields populated', () => {
  for (const item of CHILD_PROBLEMS) {
    assert.ok(item.titleAr.length > 0, `titleAr missing for ${item.id}`);
    assert.ok(item.titleEn.length > 0, `titleEn missing for ${item.id}`);
    assert.ok(item.psychologyAr.length > 0, `psychologyAr missing for ${item.id}`);
    assert.ok(item.psychologyEn.length > 0, `psychologyEn missing for ${item.id}`);
    assert.ok(item.immediateStepsAr.length >= 2, `stepsAr too short for ${item.id}`);
    assert.ok(item.immediateStepsEn.length >= 2, `stepsEn too short for ${item.id}`);
    assert.ok(item.magicScriptAr.length > 0, `magicScriptAr missing for ${item.id}`);
    assert.ok(item.magicScriptEn.length > 0, `magicScriptEn missing for ${item.id}`);
    assert.ok(item.whatToAvoidAr.length > 0, `whatToAvoidAr missing for ${item.id}`);
    assert.ok(item.whatToAvoidEn.length > 0, `whatToAvoidEn missing for ${item.id}`);
  }
});

test('DEFAULT_TASKS reward system has valid point values and bilingual descriptions', () => {
  assert.ok(DEFAULT_TASKS.length >= 4);
  for (const task of DEFAULT_TASKS) {
    assert.ok(task.points > 0);
    assert.ok(task.taskAr.length > 5);
    assert.ok(task.taskEn.length > 5);
  }
});

test('TRANSLATIONS dictionary contains matching keys for both AR and EN', () => {
  const arKeys = Object.keys(TRANSLATIONS.ar).sort();
  const enKeys = Object.keys(TRANSLATIONS.en).sort();
  assert.deepEqual(arKeys, enKeys);
  assert.ok(TRANSLATIONS.ar.appName.includes('ماميز'));
  assert.ok(TRANSLATIONS.en.appName.includes('Mammies'));
  assert.ok(TRANSLATIONS.ar.socialSpecialist.includes('سلمى'));
  assert.ok(TRANSLATIONS.en.socialSpecialist.includes('Salma'));
  assert.ok(TRANSLATIONS.ar.darkMode.includes('الوضع'));
  assert.ok(TRANSLATIONS.ar.lightMode.includes('الوضع'));
});
