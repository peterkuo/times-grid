// Generate tactile 3x3 dot-matrix icons for times-grid (180, 192, 512 px).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function blend(bg, fg, alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  return [
    Math.round(bg[0] * (1 - a) + fg[0] * a),
    Math.round(bg[1] * (1 - a) + fg[1] * a),
    Math.round(bg[2] * (1 - a) + fg[2] * a)
  ];
}

const BG = [0x2f, 0x5d, 0x4b];       // deep cedar green
const BORDER = [0x3c, 0x6f, 0x5b];   // subtle tray rim
const DOT_ON = [0xfc, 0xfb, 0xf7];   // warm paper dot
const DOT_ALT = [0xd6, 0x84, 0x5f];  // kiln terracotta accent dot
const DOT_OFF = [0x4c, 0x7b, 0x68];  // recessed empty dot

function sdfRoundedRect(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - (hw - r);
  const dy = Math.abs(py - cy) - (hh - r);
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const cx = n / 2;
  const cy = n / 2;
  const spacing = n * 0.215;
  const dotR = n * 0.072;
  const frameHalf = n * 0.36;
  const frameR = n * 0.08;
  const stroke = Math.max(1.5, n * 0.012);

  for (let y = 0; y < n; y++) {
    const rowStart = y * (n * 3 + 1);
    data[rowStart] = 0; // filter None
    for (let x = 0; x < n; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      let col = BG;

      // Subtle inner rounded tray outline
      const fd = Math.abs(sdfRoundedRect(px, py, cx, cy, frameHalf, frameHalf, frameR)) - stroke / 2;
      if (fd < 1) {
        col = blend(col, BORDER, 0.5 - fd);
      }

      // 3x3 dot matrix showing 2 rows x 3 cols lit (or 2x2 warm + 2 terracotta)
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const dx = px - (cx + (c - 1) * spacing);
          const dy = py - (cy + (r - 1) * spacing);
          const dist = Math.hypot(dx, dy) - dotR;
          if (dist < 1) {
            let dotColor = DOT_OFF;
            if (r < 2 && c < 3) {
              dotColor = r === 1 ? DOT_ALT : DOT_ON;
            }
            col = blend(col, dotColor, 0.5 - dist);
          }
        }
      }

      const off = rowStart + 1 + x * 3;
      data[off] = col[0];
      data[off + 1] = col[1];
      data[off + 2] = col[2];
    }
  }

  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Generated icons/app-180.png, app-192.png, app-512.png');
