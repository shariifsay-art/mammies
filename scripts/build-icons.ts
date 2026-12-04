import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

async function main() {
  const root = process.cwd();
  const publicDir = path.join(root, 'public');
  const svgPath = path.join(publicDir, 'icon.svg');
  const svgMaskablePath = path.join(publicDir, 'icon-maskable.svg');
  const aiImagePath = path.join(root, 'src/assets/images/mammies_app_icon_1794803847237.jpg');

  console.log('Rendering high-res Mammies icons...');

  // Ensure directories exist
  const androidRes = path.join(root, 'child-monitor-android/app/src/main/res');
  const mipmapDirs = [
    'mipmap-mdpi',
    'mipmap-hdpi',
    'mipmap-xhdpi',
    'mipmap-xxhdpi',
    'mipmap-xxxhdpi',
    'mipmap-anydpi-v26',
    'drawable'
  ];

  for (const dir of mipmapDirs) {
    fs.mkdirSync(path.join(androidRes, dir), { recursive: true });
  }

  // 1. Generate PWA and Web Icons from master SVG (or 3D art)
  // 512x512 PWA / Google Play Icon
  await sharp(svgPath)
    .resize(512, 512)
    .png({ quality: 100, compressionLevel: 9 })
    .toFile(path.join(publicDir, 'pwa-512x512.png'));

  // Google Play Store official 512x512 graphic
  await sharp(svgPath)
    .resize(512, 512)
    .png({ quality: 100 })
    .toFile(path.join(publicDir, 'google-play-icon-512.png'));

  // 192x192 PWA Icon
  await sharp(svgPath)
    .resize(192, 192)
    .png({ quality: 100 })
    .toFile(path.join(publicDir, 'pwa-192x192.png'));

  // 512x512 Maskable PWA Icon
  await sharp(svgMaskablePath)
    .resize(512, 512)
    .png({ quality: 100 })
    .toFile(path.join(publicDir, 'pwa-maskable-512x512.png'));

  // 180x180 Apple Touch Icon
  await sharp(svgPath)
    .resize(180, 180)
    .png({ quality: 100 })
    .toFile(path.join(publicDir, 'apple-touch-icon.png'));

  // Favicons
  await sharp(svgPath)
    .resize(32, 32)
    .png()
    .toFile(path.join(publicDir, 'favicon-32x32.png'));

  await sharp(svgPath)
    .resize(16, 16)
    .png()
    .toFile(path.join(publicDir, 'favicon-16x16.png'));

  // If AI generated image exists, also save 3D variants in public/assets/icons/
  const iconsAssetDir = path.join(publicDir, 'assets/icons');
  fs.mkdirSync(iconsAssetDir, { recursive: true });

  if (fs.existsSync(aiImagePath)) {
    await sharp(aiImagePath)
      .resize(512, 512)
      .png({ quality: 100 })
      .toFile(path.join(iconsAssetDir, 'mammies-3d-playstore-512.png'));

    await sharp(aiImagePath)
      .resize(192, 192)
      .png({ quality: 100 })
      .toFile(path.join(iconsAssetDir, 'mammies-3d-launcher-192.png'));
  }

  // 2. Android Mipmap Icons
  const mipmapSizes: Record<string, number> = {
    'mipmap-mdpi': 48,
    'mipmap-hdpi': 72,
    'mipmap-xhdpi': 96,
    'mipmap-xxhdpi': 144,
    'mipmap-xxxhdpi': 192
  };

  for (const [dir, size] of Object.entries(mipmapSizes)) {
    const targetDir = path.join(androidRes, dir);

    // Standard squircle / adaptive launcher
    await sharp(svgPath)
      .resize(size, size)
      .png()
      .toFile(path.join(targetDir, 'ic_launcher.png'));

    // Round launcher with circular mask
    const circleBuffer = Buffer.from(
      `<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#000"/></svg>`
    );

    await sharp(svgPath)
      .resize(size, size)
      .composite([{ input: circleBuffer, blend: 'dest-in' }])
      .png()
      .toFile(path.join(targetDir, 'ic_launcher_round.png'));
  }

  // 3. Android Adaptive XML Vector Drawables
  const adaptiveLauncherXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@drawable/ic_launcher_foreground"/>
    <monochrome android:drawable="@drawable/ic_launcher_monochrome"/>
</adaptive-icon>
`;

  fs.writeFileSync(path.join(androidRes, 'mipmap-anydpi-v26/ic_launcher.xml'), adaptiveLauncherXml);
  fs.writeFileSync(path.join(androidRes, 'mipmap-anydpi-v26/ic_launcher_round.xml'), adaptiveLauncherXml);

  // Background color resource
  const colorsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#B83B5E</color>
</resources>
`;
  fs.writeFileSync(path.join(androidRes, 'values/ic_launcher_colors.xml'), colorsXml);

  console.log('✅ All icons generated successfully:');
  console.log(' - PWA 512x512 PNG');
  console.log(' - PWA 192x192 PNG');
  console.log(' - PWA Maskable 512x512 PNG');
  console.log(' - Apple Touch Icon 180x180 PNG');
  console.log(' - Google Play Store 512x512 PNG');
  console.log(' - Android Mipmap sizes: 48, 72, 96, 144, 192 px');
  console.log(' - Vector SVGs: icon.svg, icon-maskable.svg, icon-monochrome.svg');
}

main().catch((err) => {
  console.error('Icon generation failed:', err);
  process.exit(1);
});
