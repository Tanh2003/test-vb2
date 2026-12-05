// Xuất favicon / icon / logo / ảnh bìa vào thư mục web (public + app)
import path from 'node:path';
import { copyFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const brand = path.resolve('out/brand');
const pub = path.resolve('..', 'public');
const app = path.resolve('..', 'app');

const roundedMask = (size) =>
  Buffer.from(
    `<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${Math.round(size * 0.2237)}" ry="${Math.round(size * 0.2237)}" fill="#fff"/></svg>`
  );

/** Resize + bo góc (nền trong suốt ở 4 góc) */
async function rounded(src, size) {
  return sharp(src)
    .resize(size, size, { kernel: 'lanczos3' })
    .composite([{ input: roundedMask(size), blend: 'dest-in' }])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** Resize, nền đặc, không bo góc (dành cho apple-touch-icon) */
async function square(src, size) {
  return sharp(src)
    .resize(size, size, { kernel: 'lanczos3' })
    .flatten({ background: '#0f2d22' })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** Ghi file ICO chứa nhiều ảnh PNG */
function buildIco(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);
  const dir = Buffer.alloc(16 * entries.length);
  let offset = 6 + dir.length;
  entries.forEach((e, i) => {
    const o = i * 16;
    dir.writeUInt8(e.size >= 256 ? 0 : e.size, o);
    dir.writeUInt8(e.size >= 256 ? 0 : e.size, o + 1);
    dir.writeUInt8(0, o + 2);
    dir.writeUInt8(0, o + 3);
    dir.writeUInt16LE(1, o + 4);
    dir.writeUInt16LE(32, o + 6);
    dir.writeUInt32LE(e.buf.length, o + 8);
    dir.writeUInt32LE(offset, o + 12);
    offset += e.buf.length;
  });
  return Buffer.concat([header, dir, ...entries.map((e) => e.buf)]);
}

const logoFull = path.join(brand, 'logo-full.png');
const logoIcon = path.join(brand, 'logo-icon.png');

// 1. Logo đầy đủ (Header, đăng nhập, giới thiệu)
writeFileSync(path.join(pub, 'logo.png'), await rounded(logoFull, 512));

// 2. Icon rút gọn (tab trình duyệt, Google, màn hình chính)
const icon512 = await rounded(logoIcon, 512);
writeFileSync(path.join(pub, 'icon.png'), icon512);
writeFileSync(path.join(app, 'icon.png'), icon512);
writeFileSync(path.join(app, 'favicon.png'), await rounded(logoIcon, 192));
writeFileSync(path.join(pub, 'icon-192.png'), await rounded(logoIcon, 192));
writeFileSync(path.join(pub, 'icon-512.png'), icon512);
writeFileSync(path.join(pub, 'favicon-48x48.png'), await rounded(logoIcon, 48));
writeFileSync(path.join(pub, 'favicon-96x96.png'), await rounded(logoIcon, 96));
writeFileSync(path.join(pub, 'favicon-144x144.png'), await rounded(logoIcon, 144));

// 3. Apple touch icon (nền đặc, 180x180)
const apple = await square(logoIcon, 180);
writeFileSync(path.join(pub, 'apple-icon.png'), apple);
writeFileSync(path.join(app, 'apple-icon.png'), apple);

// 4. favicon.ico nhiều cỡ (16, 32, 48, 64)
const sizes = [16, 32, 48, 64];
const entries = [];
for (const size of sizes) entries.push({ size, buf: await rounded(logoIcon, size) });
const ico = buildIco(entries);
writeFileSync(path.join(pub, 'favicon.ico'), ico);
writeFileSync(path.join(app, 'favicon.ico'), ico);

// 5. Ảnh bìa
for (const f of [
  'og-image.png',
  'banner-about.png',
  'blog-default.png',
  'blog-tuyen-sinh.png',
  'blog-tu-luan.png',
  'blog-ca1.png',
  'blog-ca2.png',
  'blog-ca3.png',
  'blog-ca4.png',
]) {
  copyFileSync(path.join(brand, f), path.join(pub, f));
}

// 6. Logo cho clip quảng bá
writeFileSync(path.resolve('public', 'logo.png'), await rounded(logoFull, 512));

console.log('Đã xuất xong toàn bộ icon, logo và ảnh bìa.');
