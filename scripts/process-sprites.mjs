import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const RAW_DIR = path.resolve('raw-sprites');
const OUT_SPRITES_DIR = path.resolve('public/assets/sprites');
const OUT_MANIFEST = path.resolve('src/game/data/spriteManifest.ts');

// Hər sprite sheet üçün qaydalar
const SHEETS = [
  {
    id: 'kebabRun',
    file: 'kebab-run.png',
    outName: 'kebab-run.webp',
    expectedFrames: 8,
    targetHeight: 220,
    pivot: 'bottom',
    clips: {
      run: { start: 0, end: 7, fps: 14, loop: true },
    },
  },
  {
    id: 'kebabJump',
    file: 'kebab-jump.png',
    outName: 'kebab-jump.webp',
    expectedFrames: 5,
    targetHeight: 220,
    pivot: 'center',
    clips: {
      jump: { start: 0, end: 4, fps: 12, loop: false },
    },
  },
  {
    id: 'kebabFall',
    file: 'kebab-fall.png',
    outName: 'kebab-fall.webp',
    expectedFrames: 5,
    targetHeight: 220,
    pivot: 'bottom',
    clips: {
      fall: { start: 0, end: 2, fps: 10, loop: true },
      land: { start: 3, end: 4, fps: 14, loop: false },
    },
  },
  {
    id: 'kebabSlide',
    file: 'kebab-slide.png',
    outName: 'kebab-slide.webp',
    expectedFrames: 6,
    targetHeight: 220,
    pivot: 'bottom',
    clips: {
      slideEnter: { start: 0, end: 2, fps: 16, loop: false },
      slideLoop: { start: 3, end: 5, fps: 12, loop: true },
    },
  },
  {
    id: 'kebabHit',
    file: 'kebab-hit.png',
    outName: 'kebab-hit.webp',
    expectedFrames: 4,
    targetHeight: 220,
    pivot: 'bottom',
    clips: {
      hit: { start: 0, end: 3, fps: 12, loop: false },
    },
  },
  {
    id: 'kebabDefeat',
    file: 'kebab-defeat.png',
    outName: 'kebab-defeat.webp',
    expectedFrames: 7,
    skipFrames: [0], // 1-ci qaçış kadrını çıxarır, 2-7 qalır
    targetHeight: 220,
    pivot: 'bottom',
    clips: {
      defeat: { start: 0, end: 5, fps: 10, loop: false },
    },
  },
  {
    id: 'chefRun',
    file: 'chef-run.png',
    outName: 'chef-run.webp',
    expectedFrames: 10,
    targetHeight: 280,
    pivot: 'bottom',
    clips: {
      run: { start: 0, end: 9, fps: 15, loop: true },
    },
  },
  {
    id: 'chefAttack',
    file: 'chef-attack.png',
    outName: 'chef-attack.webp',
    expectedFrames: 6,
    targetHeight: 280,
    pivot: 'bottom',
    clips: {
      attack: { start: 0, end: 5, fps: 14, loop: false },
    },
  },
  {
    id: 'chefCatch',
    file: 'chef-catch.png',
    outName: 'chef-catch.webp',
    expectedFrames: 8,
    targetHeight: 280,
    pivot: 'bottom',
    clips: {
      catch: { start: 0, end: 7, fps: 10, loop: false },
    },
  },
];

const WHITE_THRESHOLD = 238;
const PADDING = 8;

/**
 * Yalnız şəklin kənarlarından daxil olan ağ/şəffaf fonu silir (BFS Flood-Fill).
 * Qara kontur içindəki ağ papaq, pencək, əlcək və gözlər 100% toxunulmaz qalır.
 */
function removeOuterWhiteBg(data, width, height) {
  const total = width * height;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isBgPixel = (idx) => {
    const o = idx * 4;
    const a = data[o + 3];
    if (a < 15) return true;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const maxDiff = Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs(r - b));
    return r >= WHITE_THRESHOLD && g >= WHITE_THRESHOLD && b >= WHITE_THRESHOLD && maxDiff < 18;
  };

  const enqueue = (x, y) => {
    const idx = y * width + x;
    if (visited[idx]) return;
    if (!isBgPixel(idx)) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < width; x++) {
    enqueue(x, 0);
    enqueue(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    enqueue(0, y);
    enqueue(width - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0;
    const x = idx % width;
    const y = (idx - x) / width;

    if (x > 0) enqueue(x - 1, y);
    if (x < width - 1) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y < height - 1) enqueue(x, y + 1);
  }

  // Kənarlardakı 1px ağ halqanı (anti-alias fringe) yumşalt
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      if (visited[idx]) continue;
      const o = idx * 4;
      if (data[o + 3] === 0) continue;

      const touchesBg =
        visited[idx - 1] ||
        visited[idx + 1] ||
        visited[idx - width] ||
        visited[idx + width];

      if (touchesBg) {
        const lum = (data[o] + data[o + 1] + data[o + 2]) / 3;
        if (lum > 205) {
          data[o + 3] = Math.round(data[o + 3] * 0.25);
        }
      }
    }
  }
}

/**
 * X-oxu üzrə proyeksiyadan istifadə edərək kadrların sərhədlərini avtomatik tapır.
 */
function detectFrameBoxes(data, width, height, expectedFrames) {
  const colHasInk = new Uint8Array(width);
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      if (data[(y * width + x) * 4 + 3] > 20) {
        colHasInk[x] = 1;
        break;
      }
    }
  }

  // Boşluqları (<= 4px) birləşdirərək seqmentləri çıxar
  const rawSegs = [];
  let inSeg = false;
  let startX = 0;
  let gap = 0;

  for (let x = 0; x < width; x++) {
    if (colHasInk[x]) {
      if (!inSeg) {
        inSeg = true;
        startX = x;
      }
      gap = 0;
    } else if (inSeg) {
      gap++;
      if (gap > 4) {
        rawSegs.push([startX, x - gap]);
        inSeg = false;
      }
    }
  }
  if (inSeg) rawSegs.push([startX, width - 1]);

  // Kiçik toz/xəta piksel qruplarını filtrələ
  let segs = rawSegs.filter(([a, b]) => b - a >= 18);

  if (segs.length !== expectedFrames) {
    console.warn(
      `⚠️  Gözlənilən ${expectedFrames} kadr yerinə ${segs.length} seqment tapıldı. Bərabər bölməyə keçilir.`
    );
    const step = width / expectedFrames;
    segs = Array.from({ length: expectedFrames }, (_, i) => [
      Math.floor(i * step),
      Math.floor((i + 1) * step) - 1,
    ]);
  }

  // Hər seqment üçün dəqiq top/bottom/left/right bounding box tap
  return segs.map(([sx, ex]) => {
    let minX = ex;
    let maxX = sx;
    let minY = height - 1;
    let maxY = 0;

    for (let y = 0; y < height; y++) {
      for (let x = sx; x <= ex; x++) {
        if (data[(y * width + x) * 4 + 3] > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    return {
      left: minX,
      top: minY,
      width: Math.max(1, maxX - minX + 1),
      height: Math.max(1, maxY - minY + 1),
    };
  });
}

async function processSheet(cfg) {
  const inputPath = path.join(RAW_DIR, cfg.file);
  const { data, info } = await sharp(inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  removeOuterWhiteBg(data, info.width, info.height);

  let boxes = detectFrameBoxes(data, info.width, info.height, cfg.expectedFrames);
  if (cfg.skipFrames?.length) {
    boxes = boxes.filter((_, i) => !cfg.skipFrames.includes(i));
  }

  // Ən hündür (dik duran) kadra görə miqyas hesabla ki, bütün vərəqlərdə xarakter eyni boyda qalsın
  const maxRawH = Math.max(...boxes.map((b) => b.height));
  const scale = cfg.targetHeight / maxRawH;

  const cleanedPng = await sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png()
    .toBuffer();

  const scaledFrames = [];
  for (const box of boxes) {
    const w = Math.max(1, Math.round(box.width * scale));
    const h = Math.max(1, Math.round(box.height * scale));
    const buf = await sharp(cleanedPng)
      .extract(box)
      .resize(w, h, { kernel: sharp.kernel.lanczos3 })
      .png()
      .toBuffer();
    scaledFrames.push({ buf, w, h });
  }

  // Bərabər xana ölçüsü (çift rəqəmə yuvarlaqlaşdırılmış)
  const cellW = Math.ceil((Math.max(...scaledFrames.map((f) => f.w)) + PADDING * 2) / 2) * 2;
  const cellH = Math.ceil((Math.max(...scaledFrames.map((f) => f.h)) + PADDING * 2) / 2) * 2;
  const sheetW = cellW * scaledFrames.length;

  const composites = scaledFrames.map((frame, i) => {
    const left = i * cellW + Math.round((cellW - frame.w) / 2);
    const top =
      cfg.pivot === 'center'
        ? Math.round((cellH - frame.h) / 2)
        : cellH - PADDING - frame.h; // bottom-center baseline
    return { input: frame.buf, left, top };
  });

  const outPath = path.join(OUT_SPRITES_DIR, cfg.outName);
  await sharp({
    create: {
      width: sheetW,
      height: cellH,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(composites)
    .webp({ quality: 90, alphaQuality: 100 })
    .toFile(outPath);

  console.log(
    `✅ ${cfg.outName} -> ${scaledFrames.length} kadr (${cellW}x${cellH} px xana)`
  );

  return {
    id: cfg.id,
    src: `./assets/sprites/${cfg.outName}`,
    frameCount: scaledFrames.length,
    frameWidth: cellW,
    frameHeight: cellH,
    pivot: cfg.pivot,
    clips: cfg.clips,
  };
}

async function main() {
  await fs.mkdir(OUT_SPRITES_DIR, { recursive: true });
  await fs.mkdir(path.dirname(OUT_MANIFEST), { recursive: true });

  const manifest = {};
  for (const cfg of SHEETS) {
    try {
      const entry = await processSheet(cfg);
      manifest[entry.id] = entry;
    } catch (err) {
      console.error(`❌ ${cfg.file} emal olunmadı:`, err.message);
    }
  }

  const tsContent = `// Bu fayl scripts/process-sprites.mjs tərəfindən avtomatik yaradılıb.
export interface ClipDef {
  start: number;
  end: number;
  fps: number;
  loop: boolean;
}

export interface SpriteSheetDef {
  id: string;
  src: string;
  frameCount: number;
  frameWidth: number;
  frameHeight: number;
  pivot: 'bottom' | 'center';
  clips: Record<string, ClipDef>;
}

export const SPRITE_MANIFEST: Record<string, SpriteSheetDef> = ${JSON.stringify(
    manifest,
    null,
    2
  )};
`;

  await fs.writeFile(OUT_MANIFEST, tsContent, 'utf8');
  console.log(`\n📦 Manifest hazırdır: ${OUT_MANIFEST}`);
}

main();