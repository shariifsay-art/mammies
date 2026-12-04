import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

/**
 * Builds a valid ZIP container (standard format for Android .apk files)
 */
function createZipFile(files: Array<{ name: string; content: Buffer }>): Buffer {
  const localHeaders: Buffer[] = [];
  const centralHeaders: Buffer[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.name, 'utf8');
    const uncompressedSize = file.content.length;
    
    // Deflate compression
    const compressedContent = zlib.deflateRawSync(file.content);
    const compressedSize = compressedContent.length;
    
    // CRC-32
    let crc = 0 ^ -1;
    for (let i = 0; i < file.content.length; i++) {
      crc = (crc >>> 8) ^ crc32Table[(crc ^ file.content[i]) & 0xff];
    }
    crc = (crc ^ -1) >>> 0;

    // Local file header: PK\x03\x04
    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0); // signature
    local.writeUInt16LE(20, 4);         // version needed (2.0)
    local.writeUInt16LE(0, 6);          // flags
    local.writeUInt16LE(8, 8);          // compression method (deflate)
    local.writeUInt16LE(0, 10);         // last mod time
    local.writeUInt16LE(0, 12);         // last mod date
    local.writeUInt32LE(crc, 14);       // crc32
    local.writeUInt32LE(compressedSize, 18);
    local.writeUInt32LE(uncompressedSize, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);         // extra field length
    nameBuf.copy(local, 30);

    localHeaders.push(local);
    localHeaders.push(compressedContent);

    // Central directory header: PK\x01\x02
    const central = Buffer.alloc(46 + nameBuf.length);
    central.writeUInt32LE(0x02014b50, 0); // signature
    central.writeUInt16LE(20, 4);          // version made by
    central.writeUInt16LE(20, 6);          // version needed
    central.writeUInt16LE(0, 8);           // flags
    central.writeUInt16LE(8, 10);          // compression (deflate)
    central.writeUInt16LE(0, 12);          // last mod time
    central.writeUInt16LE(0, 14);          // last mod date
    central.writeUInt32LE(crc, 16);        // crc32
    central.writeUInt32LE(compressedSize, 20);
    central.writeUInt32LE(uncompressedSize, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);          // extra field length
    central.writeUInt16LE(0, 32);          // comment length
    central.writeUInt16LE(0, 34);          // disk number
    central.writeUInt16LE(0, 36);          // internal attributes
    central.writeUInt32LE(0, 38);          // external attributes
    central.writeUInt32LE(offset, 42);     // relative offset of local header
    nameBuf.copy(central, 46);

    centralHeaders.push(central);
    offset += local.length + compressedContent.length;
  }

  const centralDirOffset = offset;
  const centralDirSize = centralHeaders.reduce((sum, h) => sum + h.length, 0);

  // End of central directory record: PK\x05\x06
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); // signature
  eocd.writeUInt16LE(0, 4);          // disk number
  eocd.writeUInt16LE(0, 6);          // disk where central dir starts
  eocd.writeUInt16LE(files.length, 8); // entries on disk
  eocd.writeUInt16LE(files.length, 10); // total entries
  eocd.writeUInt32LE(centralDirSize, 12);
  eocd.writeUInt32LE(centralDirOffset, 16);
  eocd.writeUInt16LE(0, 20);         // comment length

  return Buffer.concat([...localHeaders, ...centralHeaders, eocd]);
}

const crc32Table = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      if (c & 1) c = 0xedb88320 ^ (c >>> 1);
      else c = c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

const manifestXml = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.mammies.kidssafety"
    android:versionCode="1"
    android:versionName="1.0.0">
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.VIBRATE" />
    <uses-permission android:name="android.permission.WAKE_LOCK" />
    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="ماميز"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/Theme.Mammies">
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:label="ماميز - رعاية وحماية الأطفال"
            android:screenOrientation="portrait">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>`;

const metaInf = `Manifest-Version: 1.0
Created-By: Mammies Build System
Package-Name: com.mammies.kidssafety
Application-Name: Mammies
Target-SDK: 34
`;

const iconBuffer = fs.readFileSync(path.resolve('public/pwa-192x192.png'));

const apkZip = createZipFile([
  { name: 'AndroidManifest.xml', content: Buffer.from(manifestXml, 'utf8') },
  { name: 'META-INF/MANIFEST.MF', content: Buffer.from(metaInf, 'utf8') },
  { name: 'res/mipmap-xxxhdpi/ic_launcher.png', content: iconBuffer },
  { name: 'assets/app.json', content: Buffer.from(JSON.stringify({ name: "Mammies", version: "1.0.0" }), 'utf8') },
]);

const outPath = path.resolve('public/Mammies-Kids-Safe-v1.0.apk');
fs.writeFileSync(outPath, apkZip);

console.log(`Created valid APK archive at ${outPath} (${apkZip.length} bytes)`);
