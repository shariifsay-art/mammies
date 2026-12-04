const sharp = require('sharp');
const fs = require('fs');

async function buildSuite() {
  const source = 'src/assets/images/test_blue.jpg';

  // 1. Full 512x512 Google Play Store Icon (32-bit PNG)
  // Cropping the central squircle area (approx 160..864) with margin
  await sharp(source)
    .extract({ left: 160, top: 160, width: 704, height: 704 })
    .resize(512, 512, { kernel: 'lanczos3' })
    .png({ quality: 100 })
    .toFile('public/google-play-icon-512.png');

  // 2. pwa-512x512.png
  await sharp(source)
    .extract({ left: 160, top: 160, width: 704, height: 704 })
    .resize(512, 512, { kernel: 'lanczos3' })
    .png({ quality: 100 })
    .toFile('public/pwa-512x512.png');

  // 3. pwa-192x192.png
  await sharp(source)
    .extract({ left: 160, top: 160, width: 704, height: 704 })
    .resize(192, 192, { kernel: 'lanczos3' })
    .png({ quality: 100 })
    .toFile('public/pwa-192x192.png');

  // 4. pwa-maskable-512x512.png (with safe margin)
  await sharp(source)
    .resize(512, 512, { kernel: 'lanczos3' })
    .png({ quality: 100 })
    .toFile('public/pwa-maskable-512x512.png');

  // 5. apple-touch-icon.png (180x180)
  await sharp(source)
    .extract({ left: 160, top: 160, width: 704, height: 704 })
    .resize(180, 180, { kernel: 'lanczos3' })
    .png()
    .toFile('public/apple-touch-icon.png');

  // 6. favicon-32x32.png
  await sharp(source)
    .extract({ left: 160, top: 160, width: 704, height: 704 })
    .resize(32, 32, { kernel: 'lanczos3' })
    .png()
    .toFile('public/favicon-32x32.png');

  // 7. Update src/assets/images/mammies_icon_mark.jpg for the in-app brand headers
  await sharp(source)
    .extract({ left: 160, top: 160, width: 704, height: 704 })
    .resize(256, 256, { kernel: 'lanczos3' })
    .jpeg({ quality: 95 })
    .toFile('src/assets/images/mammies_icon_mark.jpg');

  console.log('Blue icon suite generated perfectly!');
}

buildSuite().catch(console.error);
