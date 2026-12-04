import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function createCrcTable() {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      if (c & 1) {
        c = 0xedb88320 ^ (c >>> 1);
      } else {
        c = c >>> 1;
      }
    }
    table[n] = c >>> 0;
  }
  return table;
}

const crcTable = createCrcTable();

function crc32(buf: Buffer) {
  let crc = -1;
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ crcTable[(crc ^ buf[i]) & 0xff];
  }
  return (crc ^ -1) >>> 0;
}

function makePng(width: number, height: number, drawFn: (x: number, y: number) => [number, number, number, number]) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData.writeUInt8(8, 8); // bit depth 8
  ihdrData.writeUInt8(6, 9); // color type RGBA (6)
  ihdrData.writeUInt8(0, 10); // compression
  ihdrData.writeUInt8(0, 11); // filter
  ihdrData.writeUInt8(0, 12); // interlace

  const ihdrLen = Buffer.alloc(4);
  ihdrLen.writeUInt32BE(13, 0);
  const ihdrType = Buffer.from('IHDR');
  const ihdrCrc = Buffer.alloc(4);
  ihdrCrc.writeUInt32BE(crc32(Buffer.concat([ihdrType, ihdrData])), 0);
  const ihdrChunk = Buffer.concat([ihdrLen, ihdrType, ihdrData, ihdrCrc]);

  // IDAT - Scanlines
  const rowLen = 1 + width * 4;
  const rawData = Buffer.alloc(rowLen * height);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowLen;
    rawData[rowOffset] = 0; // Filter type 0 (None)
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = drawFn(x, y);
      const pxOffset = rowOffset + 1 + x * 4;
      rawData[pxOffset] = r;
      rawData[pxOffset + 1] = g;
      rawData[pxOffset + 2] = b;
      rawData[pxOffset + 3] = a;
    }
  }

  const compressedData = zlib.deflateSync(rawData, { level: 9 });
  const idatLen = Buffer.alloc(4);
  idatLen.writeUInt32BE(compressedData.length, 0);
  const idatType = Buffer.from('IDAT');
  const idatCrc = Buffer.alloc(4);
  idatCrc.writeUInt32BE(crc32(Buffer.concat([idatType, compressedData])), 0);
  const idatChunk = Buffer.concat([idatLen, idatType, compressedData, idatCrc]);

  // IEND
  const iendLen = Buffer.alloc(4);
  iendLen.writeUInt32BE(0, 0);
  const iendType = Buffer.from('IEND');
  const iendCrc = Buffer.alloc(4);
  iendCrc.writeUInt32BE(crc32(iendType), 0);
  const iendChunk = Buffer.concat([iendLen, iendType, iendCrc]);

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function drawAppIcon(x: number, y: number, w: number, h: number, isMaskable = false) {
  const cx = w / 2;
  const cy = h / 2;
  const dx = x - cx;
  const dy = y - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);

  // Background gradient: Rose Pink #ec4899 to Deep Berry #be185d
  const t = (x + y) / (w + h);
  let r = Math.round(236 * (1 - t) + 190 * t);
  let g = Math.round(72 * (1 - t) + 24 * t);
  let b = Math.round(153 * (1 - t) + 93 * t);
  let a = 255;

  // Outer circular glow ring
  const ringRadius = w * 0.42;
  if (dist > ringRadius - (w * 0.015) && dist < ringRadius + (w * 0.015)) {
    r = 255; g = 255; b = 255;
    a = 220;
  }

  // White circular emblem in center
  const badgeRadius = w * 0.36;
  if (dist <= badgeRadius) {
    // Pure clean white badge
    r = 255; g = 255; b = 255; a = 255;

    // Stylized heart & baby icon inside badge
    // Heart math: (x^2 + y^2 - 1)^3 - x^2 * y^3 <= 0
    const scale = badgeRadius * 0.72;
    const hx = (x - cx) / scale;
    const hy = -(y - (cy - scale * 0.15)) / scale; // Inverted Y for heart orientation

    const heartEq = (hx * hx + hy * hy - 0.7) ** 3 - (hx * hx) * (hy * hy * hy);
    if (heartEq <= 0.05) {
      // Warm rose pink for heart
      r = 236; g = 72; b = 153;

      // Inner baby circle highlight
      const babyDx = x - (cx - scale * 0.15);
      const babyDy = y - (cy - scale * 0.2);
      const babyDist = Math.sqrt(babyDx * babyDx + babyDy * babyDy);
      if (babyDist <= scale * 0.2) {
        r = 255; g = 255; b = 255; // White baby face
      }
    }
  }

  // Corner rounding for non-maskable (standard Android / iOS squircle)
  if (!isMaskable) {
    const cornerR = w * 0.22;
    const inCornerX = x < cornerR || x > w - cornerR;
    const inCornerY = y < cornerR || y > h - cornerR;
    if (inCornerX && inCornerY) {
      const cornerCenterX = x < cornerR ? cornerR : w - cornerR;
      const cornerCenterY = y < cornerR ? cornerR : h - cornerR;
      const cornerDist = Math.sqrt((x - cornerCenterX) ** 2 + (y - cornerCenterY) ** 2);
      if (cornerDist > cornerR) {
        a = 0;
      }
    }
  }

  return [r, g, b, a] as [number, number, number, number];
}

const publicDir = path.resolve('public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

// Generate 192x192
const p192 = makePng(192, 192, (x, y) => drawAppIcon(x, y, 192, 192, false));
fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), p192);

// Generate 512x512
const p512 = makePng(512, 512, (x, y) => drawAppIcon(x, y, 512, 512, false));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), p512);

// Generate 512x512 Maskable (full bleed, safe padding)
const pMaskable = makePng(512, 512, (x, y) => drawAppIcon(x, y, 512, 512, true));
fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), pMaskable);

// Generate 180x180 apple-touch-icon
const pApple = makePng(180, 180, (x, y) => drawAppIcon(x, y, 180, 180, false));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), pApple);

// Generate favicon (32x32 png saved as favicon.ico for browser compatibility)
const pFavicon = makePng(32, 32, (x, y) => drawAppIcon(x, y, 32, 32, false));
fs.writeFileSync(path.join(publicDir, 'favicon.ico'), pFavicon);

console.log('Successfully generated all PWA icons into public/ directory!');
