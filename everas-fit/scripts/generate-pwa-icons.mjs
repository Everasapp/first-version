/**
 * Build PWA / favicon assets from the official EverasFit logo mark only
 * (symbol cropped from public/brand/everasfit-logo.webp — no wordmark).
 * Run: node scripts/generate-pwa-icons.mjs
 */
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const BG = { r: 0x0b, g: 0x10, b: 0x26, alpha: 1 };
const LOGO = "public/brand/everasfit-logo.webp";
const MARK_BOX = { left: 78, top: 40, width: 247, height: 252 };

async function extractMark() {
  const { data, info } = await sharp(LOGO)
    .extract(MARK_BOX)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    if (a < 20 || (r < 22 && g < 22 && b < 22)) data[i + 3] = 0;
  }

  return sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .trim({ threshold: 8 })
    .png()
    .toBuffer();
}

async function makeIcon(markBuf, size, padRatio) {
  const inner = Math.round(size * (1 - 2 * padRatio));
  const resized = await sharp(markBuf)
    .resize(inner, inner, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();

  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: BG,
    },
  })
    .composite([{ input: resized, gravity: "centre" }])
    .png()
    .toBuffer();
}

const mark = await extractMark();
await mkdir("public/icons", { recursive: true });
await sharp(mark).png().toFile("public/brand/everasfit-mark.png");

const files = [
  ["public/icons/icon-512.png", await makeIcon(mark, 512, 0.12)],
  ["public/icons/icon-192.png", await makeIcon(mark, 192, 0.12)],
  ["public/icons/apple-touch-icon.png", await makeIcon(mark, 180, 0.12)],
  ["public/icons/maskable-512.png", await makeIcon(mark, 512, 0.2)],
  ["public/icons/favicon-32.png", await makeIcon(mark, 32, 0.1)],
  ["public/icons/favicon-48.png", await makeIcon(mark, 48, 0.1)],
];

for (const [path, buf] of files) {
  await sharp(buf).toFile(path);
  console.log("wrote", path);
}
