import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function inlineStyleClasses(svg) {
  const styleMatches = [...svg.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)];
  if (styleMatches.length === 0) return svg;

  const classRules = new Map();
  for (const m of styleMatches) {
    const css = m[1];
    const ruleRe = /\.([a-zA-Z0-9_-]+)\s*\{([^}]+)\}/g;
    let rm;
    while ((rm = ruleRe.exec(css)) !== null) {
      const cls = rm[1];
      const decls = rm[2].trim().replace(/\s*;\s*$/, '');
      if (decls) classRules.set(cls, decls);
    }
  }

  let out = svg.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
  if (classRules.size === 0) return out;

  out = out.replace(/\bclass="([^"]+)"/g, (full, clsStr) => {
    const classes = clsStr.trim().split(/\s+/);
    const inlined = [];
    const remaining = [];
    for (const c of classes) {
      if (classRules.has(c)) {
        inlined.push(classRules.get(c));
      } else {
        remaining.push(c);
      }
    }
    if (inlined.length === 0) return full;
    const styleAttr = `style="${inlined.join(';')}"`;
    return remaining.length > 0 ? `class="${remaining.join(' ')}" ${styleAttr}` : styleAttr;
  });
  return out;
}

function parseViewBox(svg) {
  const vbMatch = svg.match(/\bviewBox\s*=\s*["']([^"']+)["']/i);
  if (vbMatch) {
    const nums = vbMatch[1].trim().split(/[\s,]+/).map(Number);
    if (nums.length === 4 && nums.every(Number.isFinite)) {
      return nums;
    }
  }
  const wMatch = svg.match(/\bwidth\s*=\s*["']([\d.]+)/i);
  const hMatch = svg.match(/\bheight\s*=\s*["']([\d.]+)/i);
  const w = wMatch ? Number(wMatch[1]) : 400;
  const h = hMatch ? Number(hMatch[1]) : 400;
  return [0, 0, Number.isFinite(w) && w > 0 ? w : 400, Number.isFinite(h) && h > 0 ? h : 400];
}

/**
 * Estimates a tight bounding box from path/shape geometry when elements have no complex transforms,
 * falling back cleanly to viewBox when transforms or clipping complicate bounds.
 */
function estimateContentBox(markup, viewBox) {
  // If global group transforms are heavily nested, viewBox is safer unless we verify bounds
  const hasMatrix = /transform="matrix\(/i.test(markup);
  if (hasMatrix) return viewBox;

  // Strip <defs>...</defs> before measuring visible geometry
  const visible = markup.replace(/<defs\b[\s\S]*?<\/defs>/gi, '');

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let count = 0;

  const pushPt = (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < viewBox[0] - viewBox[2] * 0.1 || x > viewBox[0] + viewBox[2] * 1.1) return;
    if (y < viewBox[1] - viewBox[3] * 0.1 || y > viewBox[1] + viewBox[3] * 1.1) return;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    count++;
  };

  // Parse absolute/relative path commands roughly for bounding box
  const pathRe = /\bd="([^"]+)"/g;
  let pm;
  while ((pm = pathRe.exec(visible)) !== null) {
    const dStr = pm[1];
    const cmdRe = /([a-zA-Z])([^a-zA-Z]*)/g;
    let cx = 0;
    let cy = 0;
    let sx = 0;
    let sy = 0;
    let cm;
    while ((cm = cmdRe.exec(dStr)) !== null) {
      const cmd = cm[1];
      const args = (cm[2].match(/[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi) || []).map(Number);
      const isRel = cmd === cmd.toLowerCase();
      const upper = cmd.toUpperCase();
      if (upper === 'Z') {
        cx = sx;
        cy = sy;
        continue;
      }
      if (upper === 'H') {
        for (const v of args) {
          cx = isRel ? cx + v : v;
          pushPt(cx, cy);
        }
        continue;
      }
      if (upper === 'V') {
        for (const v of args) {
          cy = isRel ? cy + v : v;
          pushPt(cx, cy);
        }
        continue;
      }
      if (upper === 'A') {
        for (let i = 0; i + 6 < args.length; i += 7) {
          cx = isRel ? cx + args[i + 5] : args[i + 5];
          cy = isRel ? cy + args[i + 6] : args[i + 6];
          pushPt(cx, cy);
        }
        continue;
      }
      const step = upper === 'C' ? 6 : upper === 'S' || upper === 'Q' ? 4 : 2;
      for (let i = 0; i + step - 1 < args.length; i += step) {
        for (let j = 0; j < step; j += 2) {
          const px = isRel ? cx + args[i + j] : args[i + j];
          const py = isRel ? cy + args[i + j + 1] : args[i + j + 1];
          pushPt(px, py);
          if (j === step - 2) {
            cx = px;
            cy = py;
            if (upper === 'M' && i === 0) {
              sx = cx;
              sy = cy;
            }
          }
        }
      }
    }
  }

  // Also check circle/ellipse/rect
  const circRe = /<(?:circle|ellipse)\b[^>]*\bcx="([^"]+)"[^>]*\bcy="([^"]+)"/g;
  let cm2;
  while ((cm2 = circRe.exec(visible)) !== null) {
    pushPt(Number(cm2[1]), Number(cm2[2]));
  }

  if (count < 4 || !Number.isFinite(minX)) return viewBox;

  const w = maxX - minX;
  const h = maxY - minY;
  if (w < viewBox[2] * 0.15 || h < viewBox[3] * 0.15) return viewBox;

  // Add 2% padding around content and clamp to viewBox
  const padX = w * 0.02;
  const padY = h * 0.02;
  const bx = Math.max(viewBox[0], minX - padX);
  const by = Math.max(viewBox[1], minY - padY);
  const bw = Math.min(viewBox[0] + viewBox[2], maxX + padX) - bx;
  const bh = Math.min(viewBox[1] + viewBox[3], maxY + padY) - by;
  return [
    Number(bx.toFixed(1)),
    Number(by.toFixed(1)),
    Number(bw.toFixed(1)),
    Number(bh.toFixed(1)),
  ];
}

function cleanSvg(raw, options = {}) {
  const { stripText = false, decimals = 1 } = options;
  let s = raw
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?\]>/gi, '')
    .replace(/<!DOCTYPE[^>]*>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<metadata[\s\S]*?<\/metadata>/gi, '')
    .replace(/<sodipodi:namedview[\s\S]*?<\/sodipodi:namedview>/gi, '')
    .replace(/<sodipodi:namedview[^>]*\/>/gi, '')
    .replace(/<[a-z0-9_-]*:?foreignObject[\s\S]*?<\/[a-z0-9_-]*:?foreignObject>/gi, '')
    .replace(/<i:aipgf[\s\S]*?<\/i:aipgf>/gi, '')
    .replace(/<i:pgf[\s\S]*?<\/i:pgf>/gi, '')
    .replace(/<i:pgfRef[^>]*\/>/gi, '')
    .replace(/<title[\s\S]*?<\/title>/gi, '')
    .replace(/<desc[\s\S]*?<\/desc>/gi, '')
    .replace(/<\/?switch[^>]*>/gi, '')
    .replace(/<a\b[^>]*>([\s\S]*?)<\/a>/gi, '$1')
    .replace(
      /\s+(?:xmlns:(?:dc|cc|rdf|svg|sodipodi|inkscape|ns\d*|i|x|graph|xlink)|(?:inkscape|sodipodi|i):[a-zA-Z0-9_-]+|xml:space|enable-background|data-name)="[^"]*"/g,
      ''
    );

  if (stripText) {
    s = s
      .replace(/<text\b[\s\S]*?<\/text>/gi, '')
      .replace(/<text\b[^>]*\/>/gi, '');
  }

  s = inlineStyleClasses(s);

  const viewBox = parseViewBox(s);
  const precision = Math.max(viewBox[2], viewBox[3]) < 150 ? 2 : decimals;
  s = s.replace(new RegExp(`(\\d+\\.\\d{${precision}})\\d+`, 'g'), (_, a) => {
    const n = Number(a);
    return precision === 0 ? String(Math.round(n)) : n.toFixed(precision).replace(/\.0+$/, '');
  });

  const innerMatch = s.match(/<svg\b[^>]*>([\s\S]*)<\/svg>/i);
  const inner = (innerMatch ? innerMatch[1] : s)
    .replace(/\s+/g, ' ')
    .replace(/>\s+</g, '><')
    .trim();

  const contentBox = estimateContentBox(inner, viewBox);
  return { viewBox, contentBox, markup: inner };
}

async function fetchTextWithRetry(url, retries = 4) {
  for (let i = 0; i < retries; i++) {
    const r = await fetch(url, {
      headers: { 'User-Agent': 'AkshaDiagramsAssetImporter/1.0 (MIT; https://github.com/Nil369/aksha-diagram)' },
    });
    if (r.ok) return await r.text();
    if (r.status === 429 || r.status >= 500) {
      await sleep(1200 * (i + 1));
      continue;
    }
    throw new Error(`HTTP ${r.status} for ${url}`);
  }
  throw new Error(`Failed after ${retries} retries: ${url}`);
}

async function fetchCommonsSvgUrl(fileTitle) {
  await sleep(650);
  const api = `https://commons.wikimedia.org/w/api.php?action=query&titles=File:${encodeURIComponent(fileTitle)}&prop=imageinfo&iiprop=url|extmetadata&format=json`;
  const txt = await fetchTextWithRetry(api);
  const data = JSON.parse(txt);
  const page = Object.values(data.query?.pages || {})[0];
  const ii = page?.imageinfo?.[0];
  if (!ii?.url) throw new Error(`No Wikimedia URL for ${fileTitle}`);
  await sleep(650);
  return await fetchTextWithRetry(ii.url);
}

const BIOICONS_BASE = 'https://raw.githubusercontent.com/duerrsimon/bioicons/main/static/icons/';

const ASSETS_TO_IMPORT = [
  // ---- CARDIOVASCULAR ----
  {
    key: 'heart-cross-section',
    pack: 'cardio',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/heart-cross-section-2.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'heart-front',
    pack: 'cardio',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/heart-front.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'heart-back',
    pack: 'cardio',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/heart-back.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'heart-valves',
    pack: 'cardio',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/heart-valves.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'heart-conduction',
    pack: 'cardio',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/heart-conduction-1.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'heart-vascularization',
    pack: 'cardio',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/heart-vascularization.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'pulmonary-circulation',
    pack: 'cardio',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/pulmonary-circulation.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'venous-system',
    pack: 'cardio',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/venous-system.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'capillaries',
    pack: 'cardio',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/capillaries.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'arteries-and-veins',
    pack: 'cardio',
    type: 'bioicons',
    path: 'cc-by-4.0/Human_physiology/DBCLS/Arteries_and_veins.svg',
    origin: 'DBCLS TogoTV',
    creator: 'DBCLS',
    url: 'https://togotv.dbcls.jp/en/pics.html',
    license: 'CC-BY-4.0',
    attribution: 'DBCLS TogoTV, CC BY 4.0',
  },

  // ---- SKELETAL ----
  {
    key: 'skeleton-anterior',
    pack: 'skeletal',
    type: 'commons',
    file: 'Human skeleton front - no labels.svg',
    stripText: true,
    decimals: 0,
    origin: 'Wikimedia Commons',
    creator: 'Mariana Ruiz Villarreal (LadyofHats) & Mikael Häggström',
    url: 'https://commons.wikimedia.org/wiki/File:Human_skeleton_front_-_no_labels.svg',
    license: 'Public Domain',
    attribution: 'Public Domain (Mariana Ruiz Villarreal / Mikael Häggström)',
  },
  {
    key: 'skeleton-posterior',
    pack: 'skeletal',
    type: 'commons',
    file: 'Human skeleton back en.svg',
    stripText: true,
    decimals: 0,
    origin: 'Wikimedia Commons',
    creator: 'Mariana Ruiz Villarreal (LadyofHats)',
    url: 'https://commons.wikimedia.org/wiki/File:Human_skeleton_back_en.svg',
    license: 'Public Domain',
    attribution: 'Public Domain (Mariana Ruiz Villarreal)',
  },
  {
    key: 'skull-anterior',
    pack: 'skeletal',
    type: 'commons',
    file: 'Human skull front simplified (bones).svg',
    stripText: true,
    origin: 'Wikimedia Commons',
    creator: 'Mariana Ruiz Villarreal (LadyofHats)',
    url: 'https://commons.wikimedia.org/wiki/File:Human_skull_front_simplified_(bones).svg',
    license: 'Public Domain',
    attribution: 'Public Domain (Mariana Ruiz Villarreal)',
  },
  {
    key: 'skull-lateral',
    pack: 'skeletal',
    type: 'commons',
    file: 'Human skull side bones.svg',
    stripText: true,
    origin: 'Wikimedia Commons',
    creator: 'Mariana Ruiz Villarreal (LadyofHats)',
    url: 'https://commons.wikimedia.org/wiki/File:Human_skull_side_bones.svg',
    license: 'Public Domain',
    attribution: 'Public Domain (Mariana Ruiz Villarreal)',
  },
  {
    key: 'vertebral-column',
    pack: 'skeletal',
    type: 'commons',
    file: 'Illu vertebral column.svg',
    stripText: true,
    origin: 'Wikimedia Commons (SEER)',
    creator: 'US-Gov / Arcadian / Pixelsquid',
    url: 'https://commons.wikimedia.org/wiki/File:Illu_vertebral_column.svg',
    license: 'Public Domain',
    attribution: 'Public Domain (NCI SEER)',
  },
  {
    key: 'thoracic-skeleton',
    pack: 'skeletal',
    type: 'bioicons',
    path: 'cc-by-4.0/Human_physiology/DBCLS/view_of_thoracic_skelton.svg',
    origin: 'DBCLS TogoTV',
    creator: 'DBCLS',
    url: 'https://togotv.dbcls.jp/en/pics.html',
    license: 'CC-BY-4.0',
    attribution: 'DBCLS TogoTV, CC BY 4.0',
  },
  {
    key: 'pelvic-girdle-female',
    pack: 'skeletal',
    type: 'bioicons',
    path: 'cc-by-4.0/Human_physiology/DBCLS/Anterior_view_of_female_pelvis.svg',
    origin: 'DBCLS TogoTV',
    creator: 'DBCLS',
    url: 'https://togotv.dbcls.jp/en/pics.html',
    license: 'CC-BY-4.0',
    attribution: 'DBCLS TogoTV, CC BY 4.0',
  },
  {
    key: 'hand-bones',
    pack: 'skeletal',
    type: 'bioicons',
    path: 'cc-by-4.0/Human_physiology/DBCLS/Anterior_view_of_bones_of_right_hand.svg',
    origin: 'DBCLS TogoTV',
    creator: 'DBCLS',
    url: 'https://togotv.dbcls.jp/en/pics.html',
    license: 'CC-BY-4.0',
    attribution: 'DBCLS TogoTV, CC BY 4.0',
  },
  {
    key: 'foot-bones',
    pack: 'skeletal',
    type: 'bioicons',
    path: 'cc-by-4.0/Human_physiology/DBCLS/Dorsal_view_of_bones_of_right_foot.svg',
    origin: 'DBCLS TogoTV',
    creator: 'DBCLS',
    url: 'https://togotv.dbcls.jp/en/pics.html',
    license: 'CC-BY-4.0',
    attribution: 'DBCLS TogoTV, CC BY 4.0',
  },
  {
    key: 'knee-joint',
    pack: 'skeletal',
    type: 'bioicons',
    path: 'cc-by-4.0/Human_physiology/DBCLS/Anterior_view_of_knee_joint.svg',
    origin: 'DBCLS TogoTV',
    creator: 'DBCLS',
    url: 'https://togotv.dbcls.jp/en/pics.html',
    license: 'CC-BY-4.0',
    attribution: 'DBCLS TogoTV, CC BY 4.0',
  },
  {
    key: 'shoulder-joint',
    pack: 'skeletal',
    type: 'bioicons',
    path: 'cc-by-4.0/Human_physiology/DBCLS/Anterior_view_of_the_shoulder_joint.svg',
    origin: 'DBCLS TogoTV',
    creator: 'DBCLS',
    url: 'https://togotv.dbcls.jp/en/pics.html',
    license: 'CC-BY-4.0',
    attribution: 'DBCLS TogoTV, CC BY 4.0',
  },
  {
    key: 'hip-joint',
    pack: 'skeletal',
    type: 'bioicons',
    path: 'cc-by-4.0/Human_physiology/DBCLS/anterior_view_of_hip_joint.svg',
    origin: 'DBCLS TogoTV',
    creator: 'DBCLS',
    url: 'https://togotv.dbcls.jp/en/pics.html',
    license: 'CC-BY-4.0',
    attribution: 'DBCLS TogoTV, CC BY 4.0',
  },

  // ---- MUSCULAR ----
  {
    key: 'musculature-anterior',
    pack: 'muscular',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/musculature-front.svg',
    decimals: 0,
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'musculature-posterior',
    pack: 'muscular',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/musculature-back.svg',
    decimals: 0,
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'muscle-fascicle',
    pack: 'muscular',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/fascile.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'muscle-fiber',
    pack: 'muscular',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/muscle-fiber.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'muscle-myofibril',
    pack: 'muscular',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/muscle-myofibril.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },

  // ---- DIGESTIVE ----
  {
    key: 'digestive-system',
    pack: 'digestive',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/digestive-system.svg',
    decimals: 0,
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'oral-cavity',
    pack: 'digestive',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/oral-cavity.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'stomach',
    pack: 'digestive',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/stomach.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'stomach-wall',
    pack: 'digestive',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/stomach-wall.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'liver',
    pack: 'digestive',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/liver.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'liver-lobule',
    pack: 'digestive',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/liver-lobule.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'pancreas',
    pack: 'digestive',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/pancreas.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'small-intestine',
    pack: 'digestive',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/small-intestine.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'colon',
    pack: 'digestive',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/colon.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'rectum',
    pack: 'digestive',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/rectum.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'intestinal-villi',
    pack: 'digestive',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/intestinal-villi.svg',
    stripText: true,
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },

  // ---- URINARY ----
  {
    key: 'urinary-system',
    pack: 'urinary',
    type: 'commons',
    file: 'Illu urinary system.svg',
    stripText: true,
    origin: 'Wikimedia Commons (SEER)',
    creator: 'US-Gov / Arcadian / Thstehle',
    url: 'https://commons.wikimedia.org/wiki/File:Illu_urinary_system.svg',
    license: 'Public Domain',
    attribution: 'Public Domain (NCI SEER)',
  },
  {
    key: 'kidney-external',
    pack: 'urinary',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/kidney-1.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'kidney-section',
    pack: 'urinary',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/kidney-2.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'nephron-2d',
    pack: 'urinary',
    type: 'bioicons',
    path: 'cc-0/Tissues/EmilyADaniel/nephron_2d.svg',
    origin: 'Bioicons',
    creator: 'Emily A. Daniel',
    url: 'https://bioicons.com/',
    license: 'CC0-1.0',
    attribution: 'Emily A. Daniel (CC0 1.0)',
  },
  {
    key: 'bladder',
    pack: 'urinary',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/bladder.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },

  // ---- REPRODUCTIVE ----
  {
    key: 'female-reproductive',
    pack: 'reproductive',
    type: 'commons',
    file: 'Scheme female reproductive system-en.svg',
    stripText: true,
    decimals: 0,
    origin: 'Wikimedia Commons (CDC)',
    creator: 'CDC / Mysid',
    url: 'https://commons.wikimedia.org/wiki/File:Scheme_female_reproductive_system-en.svg',
    license: 'Public Domain',
    attribution: 'Public Domain (CDC / Mysid)',
  },

  // ---- NERVOUS ----
  {
    key: 'brain-lateral',
    pack: 'nervous',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/brain-1.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'brain-superior',
    pack: 'nervous',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/brain-2.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'pyramidal-neuron',
    pack: 'nervous',
    type: 'bioicons',
    path: 'cc-0/Human_physiology/Fabian-Mikulasch/Pyramidal_Neuron.svg',
    origin: 'Bioicons',
    creator: 'Fabian Mikulasch',
    url: 'https://bioicons.com/',
    license: 'CC0-1.0',
    attribution: 'Fabian Mikulasch (CC0 1.0)',
  },
  {
    key: 'motor-neuron',
    pack: 'nervous',
    type: 'bioicons',
    path: 'cc-by-4.0/Human_physiology/DBCLS/Motor_neuron.svg',
    decimals: 0,
    origin: 'DBCLS TogoTV',
    creator: 'DBCLS',
    url: 'https://togotv.dbcls.jp/en/pics.html',
    license: 'CC-BY-4.0',
    attribution: 'DBCLS TogoTV, CC BY 4.0',
  },
  {
    key: 'sensory-neuron',
    pack: 'nervous',
    type: 'bioicons',
    path: 'cc-by-4.0/Human_physiology/DBCLS/Sensory_neuron.svg',
    decimals: 0,
    origin: 'DBCLS TogoTV',
    creator: 'DBCLS',
    url: 'https://togotv.dbcls.jp/en/pics.html',
    license: 'CC-BY-4.0',
    attribution: 'DBCLS TogoTV, CC BY 4.0',
  },
  {
    key: 'spinal-cord-motor',
    pack: 'nervous',
    type: 'bioicons',
    path: 'cc-by-4.0/Human_physiology/DBCLS/spinal-cord_anterior-horn-cells_motor-nerves_muscles.svg',
    origin: 'DBCLS TogoTV',
    creator: 'DBCLS',
    url: 'https://togotv.dbcls.jp/en/pics.html',
    license: 'CC-BY-4.0',
    attribution: 'DBCLS TogoTV, CC BY 4.0',
  },

  // ---- RESPIRATORY ----
  {
    key: 'respiratory-tract',
    pack: 'respiratory',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/upper-respiartory-tract.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'trachea-bronchi',
    pack: 'respiratory',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/trachea-bronchi.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'healthy-lung',
    pack: 'respiratory',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/healthy-lung.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'lung-full',
    pack: 'respiratory',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/lung.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'larynx',
    pack: 'respiratory',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/larynx.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'nasal-cavity',
    pack: 'respiratory',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/nasal-cavity.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'gas-exchange-pulmonary',
    pack: 'respiratory',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/gas-exchange-pulmonary.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },

  // ---- ENDOCRINE ----
  {
    key: 'pancreatic-islets',
    pack: 'endocrine',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/langerhans-islet-pancreas.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'endocrine-cns',
    pack: 'endocrine',
    type: 'commons',
    file: 'Endocrine central nervous en.svg',
    stripText: true,
    origin: 'Wikimedia Commons',
    creator: 'Mariana Ruiz Villarreal (LadyofHats)',
    url: 'https://commons.wikimedia.org/wiki/File:Endocrine_central_nervous_en.svg',
    license: 'Public Domain',
    attribution: 'Public Domain (Mariana Ruiz Villarreal)',
  },

  // ---- LYMPHATIC ----
  {
    key: 'lymphatic-system',
    pack: 'lymphatic',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/lymphatic-system.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'spleen',
    pack: 'lymphatic',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/spleen-1.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'lymph-node',
    pack: 'lymphatic',
    type: 'bioicons',
    path: 'cc-by-4.0/Human_physiology/DBCLS/Structure_of_lymph_nodes.svg',
    origin: 'DBCLS TogoTV',
    creator: 'DBCLS',
    url: 'https://togotv.dbcls.jp/en/pics.html',
    license: 'CC-BY-4.0',
    attribution: 'DBCLS TogoTV, CC BY 4.0',
  },

  // ---- INTEGUMENTARY ----
  {
    key: 'skin-cross-section',
    pack: 'integumentary',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/skin-normal.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'epidermis',
    pack: 'integumentary',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/epidermis.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'hair-follicle',
    pack: 'integumentary',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/hair.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },

  // ---- SENSORY ----
  {
    key: 'eye-cross-section',
    pack: 'sensory',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/eye-crosssection.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'retina',
    pack: 'sensory',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/retina.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'ear-anatomy',
    pack: 'sensory',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/ear.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'corti-organ',
    pack: 'sensory',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/corti-organ.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'tongue-papillae',
    pack: 'sensory',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/taste-buds.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
  {
    key: 'olfactory-bulb',
    pack: 'sensory',
    type: 'bioicons',
    path: 'cc-by-3.0/Human_physiology/Servier/olfactory-bulb.svg',
    origin: 'Servier Medical Art',
    creator: 'Servier',
    url: 'https://smart.servier.com/',
    license: 'CC-BY-3.0',
    attribution: 'Servier Medical Art (smart.servier.com), CC BY 3.0',
  },
];

async function main() {
  const outDir = resolve(rootDir, 'src/domains/anatomy/packs');
  mkdirSync(outDir, { recursive: true });

  const packs = {};
  let totalBytes = 0;

  for (const item of ASSETS_TO_IMPORT) {
    let raw;
    if (item.type === 'bioicons') {
      raw = await fetchTextWithRetry(BIOICONS_BASE + item.path);
    } else if (item.type === 'commons') {
      raw = await fetchCommonsSvgUrl(item.file);
    }

    if (!raw || !raw.includes('<svg')) {
      throw new Error(`Invalid SVG for ${item.key}`);
    }
    if (raw.includes('<image')) {
      console.warn(`WARNING: ${item.key} contains <image> element`);
    }

    const cleaned = cleanSvg(raw, {
      stripText: Boolean(item.stripText),
      decimals: item.decimals ?? 1,
    });
    totalBytes += cleaned.markup.length;

    packs[item.pack] = packs[item.pack] || {};
    packs[item.pack][item.key] = {
      viewBox: cleaned.viewBox,
      contentBox: cleaned.contentBox,
      markup: cleaned.markup,
      source: {
        origin: item.origin,
        creator: item.creator,
        url: item.url,
        license: item.license,
        attribution: item.attribution,
        modificationStatus: item.stripText ? 'cleaned-text-removed-vector-paths' : 'cleaned-vector-paths',
      },
    };
    console.log(
      `Imported [${item.pack}] ${item.key}: ${(cleaned.markup.length / 1024).toFixed(1)}KB | vb=${cleaned.viewBox.join(' ')} | cb=${cleaned.contentBox.join(' ')}`
    );
  }

  for (const [packName, data] of Object.entries(packs)) {
    const fileContent = `// Auto-generated licensed anatomical SVG pack (${packName}).\n// Do not edit manually; regenerate via scripts/import-anatomy-assets.mjs\n\nimport type { RawAnatomySvgAsset } from '../types.js';\n\nexport const ANATOMY_PACK_${packName.toUpperCase()}: Record<string, RawAnatomySvgAsset> = ${JSON.stringify(data, null, 2)};\n`;
    writeFileSync(resolve(outDir, `${packName}.ts`), fileContent, 'utf8');
  }

  console.log(`\nDone! Total optimized SVG payload: ${(totalBytes / 1024).toFixed(1)}KB across ${ASSETS_TO_IMPORT.length} assets.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
