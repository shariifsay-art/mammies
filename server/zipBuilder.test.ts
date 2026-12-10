import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { collectProjectSourceFiles, crc32, createZipBuffer } from './zipBuilder.ts';
import {
  computeGitBlobSha,
  isValidUtf8Text,
  parseRepoInput,
  sanitizeGitHubToken,
} from './sourceExportRoute.ts';

test('crc32 produces standard IEEE 802.3 checksum', () => {
  assert.equal(crc32(Buffer.from('123456789', 'utf8')), 0xcbf43926);
});

test('createZipBuffer generates valid ZIP readable by unzip -t with UTF-8 paths', () => {
  const zipBuf = createZipBuffer([
    {
      name: 'android-child-companion/README.txt',
      data: Buffer.from('مرحباً بك في تطبيق حماية الطفل\nLine 2\n', 'utf8'),
    },
    {
      name: 'empty.txt',
      data: Buffer.alloc(0),
    },
    {
      name: 'repeated.txt',
      data: Buffer.from('A'.repeat(2048), 'utf8'),
    },
  ]);

  assert.equal(zipBuf.readUInt32LE(0), 0x04034b50);

  const tmpZip = path.join(os.tmpdir(), `mammies_zip_test_${Date.now()}.zip`);
  fs.writeFileSync(tmpZip, zipBuf);
  try {
    const out = execFileSync('/usr/bin/unzip', ['-t', tmpZip], { encoding: 'utf8' });
    assert.match(out, /No errors detected in compressed data/);
  } finally {
    fs.rmSync(tmpZip, { force: true });
  }
});

test('collectProjectSourceFiles includes web + Android Kotlin files and strictly excludes secrets/generated dirs', () => {
  const rootDir = path.resolve(process.cwd());
  const entries = collectProjectSourceFiles(rootDir);
  const names = new Set(entries.map((e) => e.name));

  assert.ok(names.has('package.json'));
  assert.ok(names.has('src/App.tsx'));
  assert.ok(names.has('.env.example'));
  assert.ok(
    names.has('android-child-companion/app/src/main/java/com/mammies/kidssafety/MainActivity.kt')
  );
  assert.ok(
    names.has('android-child-companion/app/src/main/java/com/mammies/kidssafety/MomModeActivity.kt')
  );
  assert.ok(
    names.has('android-child-companion/app/src/main/java/com/mammies/kidssafety/LockScreenActivity.kt')
  );
  assert.ok(
    names.has('android-child-companion/app/src/main/java/com/mammies/kidssafety/BootReceiver.kt')
  );
  assert.ok(
    names.has('android-child-companion/app/src/main/java/com/mammies/kidssafety/UsageStatsHelper.kt')
  );
  assert.ok(
    names.has('android-child-companion/app/google-services.json')
  );
  assert.ok(
    names.has('.github/workflows/build-android-apk.yml')
  );
  assert.ok(
    names.has('child-monitor-android/app/src/main/java/com/mammies/childmonitor/MainActivity.kt')
  );

  for (const name of names) {
    assert.ok(!name.startsWith('node_modules/'), `Must exclude node_modules: ${name}`);
    assert.ok(!name.startsWith('dist/'), `Must exclude dist: ${name}`);
    assert.ok(!name.startsWith('dev-dist/'), `Must exclude dev-dist: ${name}`);
    assert.ok(!name.startsWith('.git/'), `Must exclude .git: ${name}`);
    assert.ok(!name.startsWith('.aistudio/'), `Must exclude .aistudio: ${name}`);
    assert.ok(
      name === '.env.example' || !/\/?\.env(\..+)?$/i.test(name),
      `Must exclude secret env file: ${name}`
    );
  }
});

test('parseRepoInput normalizes plain repo names and full GitHub URLs with queries or branches', () => {
  assert.deepEqual(parseRepoInput('mammies'), { repo: 'mammies' });
  assert.deepEqual(parseRepoInput('https://github.com/user1/mammies.git'), {
    owner: 'user1',
    repo: 'mammies',
  });
  assert.deepEqual(parseRepoInput('github.com/user1/mammies/tree/main?tab=repositories'), {
    owner: 'user1',
    repo: 'mammies',
  });
});

test('computeGitBlobSha matches standard git hash-object SHA-1 and isValidUtf8Text separates text from binaries', () => {
  assert.equal(
    computeGitBlobSha(Buffer.from('hello\n', 'utf8')),
    'ce013625030ba8dba906f756967f9e9ca394464a'
  );
  assert.equal(isValidUtf8Text(Buffer.from('{"name":"ماميز"}\n', 'utf8')), true);
  assert.equal(isValidUtf8Text(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00])), false);
});

test('sanitizeGitHubToken extracts valid tokens from mixed text and rejects Arabic-only strings', () => {
  const sampleToken = 'ghp_1234567890abcdefghijklmnopQRSTUV';
  assert.equal(sanitizeGitHubToken(`الكود هو: ${sampleToken} شكراً`), sampleToken);
  assert.equal(sanitizeGitHubToken('ظهور نص عربي بالخطأ'), null);
  assert.equal(sanitizeGitHubToken('   '), null);
});
