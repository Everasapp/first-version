#!/usr/bin/env node
/**
 * EverasFit image optimizer (Sharp)
 *
 * Converts JPG/PNG under public/placeholders/{exercises,anatomy}, public/brand,
 * and public/images/evera into WebP. Skips PWA icons and existing WebP unless --force.
 *
 * Usage:
 *   node scripts/optimize-everasfit-images.mjs
 *   node scripts/optimize-everasfit-images.mjs --force
 *   node scripts/optimize-everasfit-images.mjs --delete-originals
 *   node scripts/optimize-everasfit-images.mjs path/to/image.jpg
 *
 * Flags:
 *   --force             Overwrite existing .webp (never recommended for curated Evera assets)
 *   --delete-originals  Remove source JPG/PNG after a successful smaller-or-equal WebP write
 *   --dry-run           Report only
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PUBLIC = path.join(ROOT, "public");

const EXERCISE_MAX_W = 1280;
const EXERCISE_MAX_H = 720;
const QUALITY_START = 80;
const QUALITY_MIN = 55;
const TARGET_MAX_BYTES = 200 * 1024;
const IDEAL_MAX_BYTES = 150 * 1024;

const CONVERT_DIRS = [
  path.join(PUBLIC, "placeholders", "exercises"),
  path.join(PUBLIC, "placeholders", "anatomy"),
  path.join(PUBLIC, "brand"),
  path.join(PUBLIC, "images", "evera"),
];

const SKIP_DIR_NAMES = new Set(["icons"]);
const RASTER_EXT = new Set([".jpg", ".jpeg", ".png"]);

const args = process.argv.slice(2);
const FORCE = args.includes("--force");
const DELETE_ORIGINALS = args.includes("--delete-originals");
const DRY_RUN = args.includes("--dry-run");
const explicitInputs = args.filter((a) => !a.startsWith("--"));

function isExercisePath(filePath) {
  return filePath.split(path.sep).includes("exercises");
}

async function collectSources() {
  if (explicitInputs.length) {
    return explicitInputs.map((p) => path.resolve(process.cwd(), p));
  }
  const out = [];
  for (const dir of CONVERT_DIRS) {
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const ent of entries) {
      if (!ent.isFile()) continue;
      const ext = path.extname(ent.name).toLowerCase();
      if (!RASTER_EXT.has(ext)) continue;
      out.push(path.join(dir, ent.name));
    }
  }
  return out;
}

/**
 * Prefer PNG over JPG when both share the same basename (brand logo).
 * Skip sources whose .webp already exists unless --force.
 */
function preferUniqueBasenames(sources) {
  const byKey = new Map();
  for (const src of sources) {
    const dir = path.dirname(src);
    const base = path.basename(src, path.extname(src));
    const key = `${dir}::${base}`;
    const prev = byKey.get(key);
    if (!prev) {
      byKey.set(key, src);
      continue;
    }
    const prevExt = path.extname(prev).toLowerCase();
    const nextExt = path.extname(src).toLowerCase();
    // Prefer PNG as encode source when both exist.
    if (prevExt !== ".png" && nextExt === ".png") {
      byKey.set(key, src);
    }
  }
  return [...byKey.values()];
}

async function encodeWebp(pipeline, quality) {
  return pipeline
    .clone()
    .webp({
      quality,
      effort: 6,
      smartSubsample: true,
    })
    .toBuffer({ resolveWithObject: true });
}

async function optimizeOne(srcPath) {
  const ext = path.extname(srcPath).toLowerCase();
  if (!RASTER_EXT.has(ext)) {
    return { status: "skip", reason: "not-raster", srcPath };
  }
  if (srcPath.split(path.sep).some((p) => SKIP_DIR_NAMES.has(p))) {
    return { status: "skip", reason: "icons", srcPath };
  }

  const outPath = srcPath.replace(/\.(jpe?g|png)$/i, ".webp");
  const srcStat = await fs.stat(srcPath);
  const originalBytes = srcStat.size;

  let outExists = false;
  try {
    await fs.access(outPath);
    outExists = true;
  } catch {
    /* missing */
  }

  if (outExists && !FORCE) {
    return {
      status: "skip",
      reason: "webp-exists",
      srcPath,
      outPath,
      originalBytes,
    };
  }

  if (DRY_RUN) {
    return {
      status: "dry-run",
      srcPath,
      outPath,
      originalBytes,
    };
  }

  const image = sharp(srcPath, { failOn: "none" });
  const meta = await image.metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;

  let pipeline = image.rotate();
  if (isExercisePath(srcPath) && (width > EXERCISE_MAX_W || height > EXERCISE_MAX_H)) {
    pipeline = pipeline.resize({
      width: EXERCISE_MAX_W,
      height: EXERCISE_MAX_H,
      fit: "inside",
      withoutEnlargement: true,
    });
  }

  let quality = QUALITY_START;
  let best = null;

  while (quality >= QUALITY_MIN) {
    const { data, info } = await encodeWebp(pipeline, quality);
    const candidate = { data, bytes: info.size, quality, width: info.width, height: info.height };
    if (!best || candidate.bytes < best.bytes) best = candidate;

    const withinOriginal = candidate.bytes <= originalBytes;
    const withinCap = candidate.bytes <= TARGET_MAX_BYTES;
    const ideal = candidate.bytes <= IDEAL_MAX_BYTES;

    if (withinOriginal && (ideal || (withinCap && quality <= 70))) {
      best = candidate;
      break;
    }
    if (withinOriginal && withinCap && quality === QUALITY_START) {
      // Accept q80 if already under cap and not larger than source.
      best = candidate;
      break;
    }
    quality -= 5;
  }

  // Never ship a heavier WebP than the source.
  if (!best || best.bytes > originalBytes) {
    // Last resort: try lower qualities down to QUALITY_MIN already done;
    // if still heavier, skip write to avoid regressions.
    if (!best || best.bytes > originalBytes) {
      return {
        status: "skip",
        reason: "webp-heavier",
        srcPath,
        outPath,
        originalBytes,
        webpBytes: best?.bytes ?? null,
      };
    }
  }

  await fs.writeFile(outPath, best.data);

  if (DELETE_ORIGINALS) {
    await fs.unlink(srcPath);
    // Also remove sibling JPG if we encoded from PNG with same basename.
    const siblingJpg = path.join(
      path.dirname(srcPath),
      `${path.basename(srcPath, path.extname(srcPath))}.jpg`,
    );
    const siblingJpeg = siblingJpg.replace(/\.jpg$/, ".jpeg");
    for (const sibling of [siblingJpg, siblingJpeg]) {
      if (sibling === srcPath) continue;
      try {
        await fs.unlink(sibling);
      } catch {
        /* none */
      }
    }
  }

  return {
    status: "ok",
    srcPath,
    outPath,
    originalBytes,
    webpBytes: best.bytes,
    quality: best.quality,
    width: best.width,
    height: best.height,
    deletedOriginal: DELETE_ORIGINALS,
  };
}

function fmtKb(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

async function main() {
  const raw = await collectSources();
  const sources = preferUniqueBasenames(raw);

  console.log(`EverasFit image optimizer — ${sources.length} source(s)`);
  if (FORCE) console.log("  --force: overwriting existing WebP");
  if (DELETE_ORIGINALS) console.log("  --delete-originals: removing sources after success");
  if (DRY_RUN) console.log("  --dry-run");

  const results = [];
  for (const src of sources) {
    try {
      results.push(await optimizeOne(src));
    } catch (err) {
      results.push({ status: "error", srcPath: src, error: String(err) });
    }
  }

  let saved = 0;
  let converted = 0;
  for (const r of results) {
    if (r.status === "ok") {
      converted += 1;
      saved += r.originalBytes - r.webpBytes;
      console.log(
        `✓ ${path.relative(ROOT, r.srcPath)} → ${path.basename(r.outPath)}  ${fmtKb(r.originalBytes)} → ${fmtKb(r.webpBytes)}  q${r.quality}  ${r.width}×${r.height}`,
      );
    } else if (r.status === "skip") {
      console.log(`· skip ${path.relative(ROOT, r.srcPath)} (${r.reason})`);
    } else if (r.status === "dry-run") {
      console.log(`· dry-run ${path.relative(ROOT, r.srcPath)} → ${path.basename(r.outPath)}`);
    } else {
      console.error(`✗ ${path.relative(ROOT, r.srcPath)}: ${r.error}`);
    }
  }

  console.log(
    `\nDone: ${converted} converted, saved ${fmtKb(Math.max(0, saved))} vs sources.`,
  );
  const errors = results.filter((r) => r.status === "error");
  if (errors.length) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
