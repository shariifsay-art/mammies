const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

async function recolorToRoyalBlue() {
  const inputPath = 'src/assets/images/mammies_icon_mark.jpg';
  const img = sharp(inputPath);
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  const width = info.width;
  const height = info.height;

  // We want to transform the rose/pink background to an exquisite Royal Deep Blue gradient
  // Top-left: #0B192C (deep midnight blue), center: #1E3E62 / #1D4ED8 (royal sapphire), bottom-right: #000000 or deep navy
  // While preserving the white/ivory line art of mother and child!
  const outputRaw = Buffer.alloc(width * height * 4); // RGBA

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 3;
      const outIdx = (y * width + x) * 4;

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      // Calculate whiteness (how close to the line art: white/ivory)
      // The line art is near white (r,g,b > 210 and low saturation)
      const brightness = (r + g + b) / 3;
      const redDominance = r - Math.max(g, b);

      // Line art detection: high brightness and low red dominance
      let lineFactor = 0;
      if (brightness > 175) {
        lineFactor = Math.min(1, Math.max(0, (brightness - 175) / 55));
      }

      // Smooth interpolation for anti-aliasing edges
      if (brightness > 130 && redDominance < 60) {
        lineFactor = Math.max(lineFactor, (brightness - 130) / 90);
      }

      // Gradient background calculation (Royal Blue / Sapphire)
      // Top left: #0F172A (slate 900) / #1E3A8A (navy blue)
      // Center: #1D4ED8 (royal blue)
      // Radial glow effect from center
      const dx = (x - width / 2) / (width / 2);
      const dy = (y - height / 2) / (height / 2);
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Base royal blue gradient
      // Center is vibrant sapphire (#1D4ED8 -> 29, 78, 216), outer is deep luxury navy (#0B132B -> 11, 19, 43)
      const t = Math.min(1, Math.max(0, dist * 0.9));
      const bgR = Math.round((1 - t) * 28 + t * 10);
      const bgG = Math.round((1 - t) * 78 + t * 25);
      const bgB = Math.round((1 - t) * 190 + t * 68);

      // Line color: pure crisp white with slight warm sheen (#FFFFFF)
      const lineR = 255;
      const lineG = 255;
      const lineB = 255;

      // Blend based on lineFactor
      const finalR = Math.round((1 - lineFactor) * bgR + lineFactor * lineR);
      const finalG = Math.round((1 - lineFactor) * bgG + lineFactor * lineG);
      const finalB = Math.round((1 - lineFactor) * bgB + lineFactor * lineB);

      outputRaw[outIdx] = finalR;
      outputRaw[outIdx + 1] = finalG;
      outputRaw[outIdx + 2] = finalB;
      outputRaw[outIdx + 3] = 255;
    }
  }

  // 1. Save updated mammies_icon_mark.jpg
  await sharp(outputRaw, { raw: { width, height, channels: 4 } })
    .jpeg({ quality: 95 })
    .toFile('src/assets/images/mammies_icon_mark.jpg');

  console.log('Updated src/assets/images/mammies_icon_mark.jpg to Royal Blue!');

  // 2. Generate high-res 512x512 Google Play Icon (32-bit PNG, squircle or full-bleed)
  await sharp(outputRaw, { raw: { width, height, channels: 4 } })
    .resize(512, 512, { kernel: 'lanczos3' })
    .png({ quality: 100 })
    .toFile('public/google-play-icon-512.png');

  // 3. Generate pwa-512x512.png
  await sharp(outputRaw, { raw: { width, height, channels: 4 } })
    .resize(512, 512, { kernel: 'lanczos3' })
    .png({ quality: 100 })
    .toFile('public/pwa-512x512.png');

  // 4. Generate pwa-192x192.png
  await sharp(outputRaw, { raw: { width, height, channels: 4 } })
    .resize(192, 192, { kernel: 'lanczos3' })
    .png({ quality: 100 })
    .toFile('public/pwa-192x192.png');

  // 5. Generate pwa-maskable-512x512.png (padded with 10% safe zone)
  const paddedSize = Math.round(512 * 0.82);
  const innerResized = await sharp(outputRaw, { raw: { width, height, channels: 4 } })
    .resize(paddedSize, paddedSize, { kernel: 'lanczos3' })
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: 512,
      height: 512,
      channels: 4,
      background: { r: 12, g: 25, b: 65, alpha: 1 }
    }
  })
    .composite([{ input: innerResized, gravity: 'center' }])
    .png()
    .toFile('public/pwa-maskable-512x512.png');

  // 6. Generate apple-touch-icon.png (180x180)
  await sharp(outputRaw, { raw: { width, height, channels: 4 } })
    .resize(180, 180, { kernel: 'lanczos3' })
    .png()
    .toFile('public/apple-touch-icon.png');

  // 7. Generate favicon-32x32.png
  await sharp(outputRaw, { raw: { width, height, channels: 4 } })
    .resize(32, 32, { kernel: 'lanczos3' })
    .png()
    .toFile('public/favicon-32x32.png');

  console.log('All icons generated in Royal Blue successfully!');
}

recolorToRoyalBlue().catch(console.error);
