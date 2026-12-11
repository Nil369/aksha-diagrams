export interface ThemePalette {
  fg: string;
  bg: string;
  muted: string;
  surface: string;
  border: string;
  grid: string;
  accent: string;
}

export const THEME_PALETTES: Record<string, ThemePalette> = {
  dark: {
    fg: '#f1f5f9',
    bg: '#0f172a',
    muted: '#94a3b8',
    surface: '#1e293b',
    border: '#334155',
    grid: 'rgba(148, 163, 184, 0.18)',
    accent: '#60a5fa',
  },
  light: {
    fg: '#0f172a',
    bg: '#ffffff',
    muted: '#475569',
    surface: '#f8fafc',
    border: '#cbd5e1',
    grid: 'rgba(148, 163, 184, 0.25)',
    accent: '#2563eb',
  },
  blueprint: {
    fg: '#e2e8f0',
    bg: '#0c2d57',
    muted: '#93c5fd',
    surface: '#133b6e',
    border: '#3b82f6',
    grid: 'rgba(147, 197, 253, 0.2)',
    accent: '#38bdf8',
  },
  paper: {
    fg: '#1c1917',
    bg: '#fdfcf7',
    muted: '#57534e',
    surface: '#f5f2e9',
    border: '#d6d3c9',
    grid: 'rgba(120, 113, 108, 0.2)',
    accent: '#b45309',
  },
};

export function resolveEffectiveTheme(svgEl: SVGSVGElement, selectedTheme: string): string {
  if (selectedTheme && selectedTheme !== 'default') return selectedTheme;
  const svgThemeClass = Array.from(svgEl.classList).find(
    (c) => c.startsWith('ad-theme-') && c !== 'ad-theme-default'
  );
  return svgThemeClass ? svgThemeClass.replace('ad-theme-', '') : 'default';
}

export async function exportSvgAsPng(
  svgEl: SVGSVGElement,
  stageEl: HTMLElement,
  selectedTheme: string,
  filename = 'aksha-diagram.png'
): Promise<{ width: number; height: number }> {
  const vb = svgEl.viewBox?.baseVal;
  const rect = svgEl.getBoundingClientRect();
  const width = Math.max(
    1,
    Math.round(
      (vb && vb.width > 0 ? vb.width : Number(svgEl.getAttribute('width'))) || rect.width || 640
    )
  );
  const height = Math.max(
    1,
    Math.round(
      (vb && vb.height > 0 ? vb.height : Number(svgEl.getAttribute('height'))) || rect.height || 360
    )
  );

  const effectiveTheme = resolveEffectiveTheme(svgEl, selectedTheme);
  const pageIsDark = document.documentElement.dataset.theme === 'dark';
  const stageStyles = getComputedStyle(stageEl);
  const rootStyles = getComputedStyle(document.documentElement);

  const activePalette =
    THEME_PALETTES[effectiveTheme] ?? (pageIsDark ? THEME_PALETTES.dark : THEME_PALETTES.light);

  const resolveVar = (name: string, fallback: string, ignoreTransparent = false) => {
    const val =
      stageStyles.getPropertyValue(name).trim() || rootStyles.getPropertyValue(name).trim();
    if (!val || (ignoreTransparent && val === 'transparent')) return fallback;
    return val;
  };

  const useThemePalette = effectiveTheme !== 'default' && Boolean(THEME_PALETTES[effectiveTheme]);
  const fg = useThemePalette ? activePalette.fg : resolveVar('--ad-fg', activePalette.fg);
  const bg = useThemePalette ? activePalette.bg : resolveVar('--ad-bg', activePalette.bg, true);
  const muted = useThemePalette ? activePalette.muted : resolveVar('--ad-muted', activePalette.muted);
  const surface = useThemePalette
    ? activePalette.surface
    : resolveVar('--ad-surface', activePalette.surface);
  const border = useThemePalette
    ? activePalette.border
    : resolveVar('--ad-border', activePalette.border);
  const grid = useThemePalette ? activePalette.grid : resolveVar('--ad-grid', activePalette.grid);
  const accent = resolveVar('--ad-accent', activePalette.accent);
  const accent2 = resolveVar('--ad-accent-2', effectiveTheme === 'dark' ? '#a78bfa' : '#7c3aed');
  const fontFamily =
    stageStyles.fontFamily || 'Inter, system-ui, -apple-system, Segoe UI, sans-serif';

  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  if (!clone.getAttribute('viewBox')) {
    clone.setAttribute('viewBox', `0 0 ${width} ${height}`);
  }

  const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  styleEl.textContent = `
    :root, svg {
      --ad-fg: ${fg};
      --ad-bg: ${bg};
      --ad-muted: ${muted};
      --ad-surface: ${surface};
      --ad-border: ${border};
      --ad-grid: ${grid};
      --ad-accent: ${accent};
      --ad-accent-2: ${accent2};
      font-family: ${fontFamily};
    }
    text {
      font-family: ${fontFamily};
    }
  `;
  clone.insertBefore(styleEl, clone.firstChild);

  const svgString = new XMLSerializer().serializeToString(clone);
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  const scale = 2;
  await new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(svgUrl);
        reject(new Error('Canvas 2D context unavailable'));
        return;
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(svgUrl);

      canvas.toBlob((pngBlob) => {
        if (!pngBlob) {
          reject(new Error('PNG encoding failed'));
          return;
        }
        const pngUrl = URL.createObjectURL(pngBlob);
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(pngUrl);
        resolve();
      }, 'image/png');
    };
    img.onerror = () => {
      URL.revokeObjectURL(svgUrl);
      reject(new Error('SVG rasterization failed'));
    };
    img.src = svgUrl;
  });

  return { width: width * scale, height: height * scale };
}

export interface PdfExportOptions {
  figureHtml: string;
  theme: string;
  documentTitle?: string;
  domain?: string;
  code?: string;
  meta?: string;
  articleTitle?: string;
  articleText?: string;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export interface TopicArticleData {
  categoryLabel: string;
  heading: string;
  lead: string;
  analysis: string;
  bullets: string[];
  isWide: boolean;
}

export function buildTopicArticleData(
  title: string,
  domain: string,
  code: string,
  customLead?: string
): TopicArticleData {
  const lower = code.toLowerCase();
  const isWide =
    lower.includes('heatmap') ||
    lower.includes('flowsteps') ||
    lower.includes('comparecards') ||
    lower.includes('texturesphere') ||
    lower.includes('direction right') ||
    lower.includes('barchart') ||
    lower.includes('linechart') ||
    lower.includes('stackedarea');

  const wrap = (categoryLabel: string, lead: string, analysis: string, bullets: string[]): TopicArticleData => ({
    categoryLabel,
    heading: title,
    lead: customLead?.trim() || lead,
    analysis,
    bullets,
    isWide,
  });

  if (lower.includes('texturesphere')) {
    return wrap(
      'Computer Graphics & 3D Mapping',
      `${title} demonstrates how a flat 2-D UV texture grid wraps cleanly onto a three-dimensional sphere mesh using parametric latitude and longitude projection lines.`,
      'Each checkerboard texel from the 2-D source plane maps smoothly along spherical meridians and parallels. Encoding both the planar source texture and the curved 3-D wireframe in vector SVG preserves crisp line intersections at any print resolution without raster aliasing.',
      [
        '2-D UV source checkerboard juxtaposed beside the 3-D spherical mesh',
        'Parametric latitude ellipses and longitude arcs rendered as vector strokes',
        'Scales infinitely for textbook chapters, lecture slides, and A4 PDFs',
      ]
    );
  }

  if (lower.includes('perspective')) {
    return wrap(
      'Projective Geometry & Rendering',
      `${title} illustrates single-point linear perspective, where parallel edges extending away from the viewer converge onto a shared vanishing point along the horizon line.`,
      'As depth increases toward the horizon, object height and horizontal offset contract proportionally along dashed projection rays. Visualizing foreshortening geometrically helps students and graphics engineers verify camera frustums and horizon placement.',
      [
        'Explicit horizon line and annotated vanishing-point convergence node',
        'Dashed perspective projection rays guiding uniform foreshortening',
        'Configurable recursion count, horizon elevation, and accent ink',
      ]
    );
  }

  if (lower.includes('piechart') || lower.includes('donutchart')) {
    return wrap(
      'Data Visualization · Proportions',
      `${title} visualizes part-to-whole composition by mapping each quantitative category directly to proportional angular wedges and a color-keyed legend.`,
      'Percentages normalize dynamically across all non-zero slices so totals always reconcile cleanly to 100%. Switching between solid pie and center-cutout donut geometry emphasizes comparative share distribution without visual clutter.',
      [
        'Automatic angular layout, percentage labels, and aligned legend items',
        'Supports both pieChart and donutChart DSL directives from shared slice() rows',
        'Accessible categorical palette tuned for light, dark, and print backgrounds',
      ]
    );
  }

  if (lower.includes('bubbleplot') || lower.includes('scatterplot')) {
    return wrap(
      'Data Visualization · Multivariate',
      `${title} encodes three quantitative variables simultaneously—horizontal position (X), vertical outcome (Y), and proportional bubble radius—on a calibrated coordinate grid.`,
      'By mapping circle area smoothly between minimum and maximum radius bounds, multi-dimensional trade-offs such as effort versus impact and adoption stand out immediately during exploratory analysis and executive reviews.',
      [
        'Three-dimensional encoding (x, y, size) with automatic axis padding and ticks',
        'Semi-transparent bubble fills keep overlapping clusters readable',
        'Clean SVG circles & typography export crisply to both PNG and PDF',
      ]
    );
  }

  if (
    lower.includes('barchart') ||
    lower.includes('linechart') ||
    lower.includes('stackedarea') ||
    lower.includes('histogram') ||
    lower.includes('heatmap')
  ) {
    return wrap(
      'Data Visualization & Quantitative Analysis',
      `${title} turns structured numeric series into a clean, publication-ready statistical graphic complete with gridlines, calibrated ticks, and series legends.`,
      'Declarative DSL directives separate data values from layout geometry: scales, tick spacing, color palettes, and legend alignment adapt automatically to the canvas dimensions and active theme without manual SVG positioning.',
      [
        'Zero-DOM deterministic chart scales powered by compact numeric series',
        'Uniform styling across bar, line, stacked area, histogram, and heatmap views',
        'Print-safe vector strokes prevent blurry fonts in browser PDF exports',
      ]
    );
  }

  if (
    domain === 'physics' ||
    lower.includes('spring') ||
    lower.includes('incline') ||
    lower.includes('pulley') ||
    lower.includes('resistor') ||
    lower.includes('lens')
  ) {
    return wrap(
      'Physics & Engineering Mechanics',
      `${title} captures the physical geometry, constraints, and vector quantities governing the system in a crisp schematic suitable for problem sets and lab reports.`,
      'Physical components such as springs, masses, pulleys, lenses, resistors, capacitors, and force vectors compose declaratively alongside inline LaTeX equations. MathJax expressions compile straight to SVG paths so subscripts and Greek symbols remain crisp in PDF printouts.',
      [
        'Combines mechanical/optical/circuit primitives with LaTeX vector labels',
        'Arrow markers and hatch fills carry explicit print-safe presentation attributes',
        'Ideal for homework handouts, technical papers, and interactive Markdown notes',
      ]
    );
  }

  if (domain === 'math' || lower.includes('plot(') || lower.includes('triangle(')) {
    return wrap(
      'Mathematics & Calculus',
      `${title} plots analytical expressions, shaded definite integrals, tangent approximations, or geometric constructions directly inside a mathematical coordinate frame.`,
      'Functions are sampled cleanly over the active axis bounds so curvature, slope tangents, and shaded areas under curves align accurately with grid ticks. Embedding mathematical figures via Markdown fences keeps formulas and graphs version-controlled together.',
      [
        'Automatic Cartesian axes, grid intervals, and curve sampling',
        'Supports definite-integral shaded areas, tangents, and angle markers',
        'Inline $...$ math renders as pure SVG paths with zero external fonts',
      ]
    );
  }

  if (domain === 'chem' || lower.includes('molecule')) {
    return wrap(
      'Chemistry & Molecular Structures',
      `${title} compiles standard SMILES chemical notation directly into accurate 2-D skeletal structures, reaction schemes, and curved electron-pushing arrows.`,
      'Powered synchronously by OpenChemLib, molecular bond angles, ring aromaticity, and heteroatom labels generate deterministically inside Node.js or the browser without requiring image screenshots or ChemDraw exports.',
      [
        'Direct SMILES-to-SVG rendering with automatic ring and bond geometry',
        'Reversible and single reaction arrows with reagent and condition labels',
        'Curved electron-flow arrows support organic mechanism walkthroughs',
      ]
    );
  }

  if (
    domain === 'bio' ||
    lower.includes('bilayer') ||
    lower.includes('dna') ||
    lower.includes('pathwaynode')
  ) {
    return wrap(
      'Biology & Molecular Pathways',
      `${title} illustrates biological structures and regulatory networks—combining phospholipid membranes, double-stranded DNA helices, and signaling cascades.`,
      'Semantic pathway nodes distinguish receptors, enzymes, and metabolites visually while directed activation and inhibition edges clarify upstream-to-downstream feedback loops in cellular biology documentation.',
      [
        'Dedicated primitives for lipid bilayers, DNA helices, and pathway graphs',
        'Distinct node shapes and blunt/pointed edges for activation vs. inhibition',
        'Pairs naturally with Markdown narrative for study guides and lab notes',
      ]
    );
  }

  if (
    domain === 'geo' ||
    lower.includes('strata') ||
    lower.includes('fault') ||
    lower.includes('earthlayers') ||
    lower.includes('geoblock') ||
    lower.includes('contourmap')
  ) {
    return wrap(
      'Geology & Earth Sciences',
      `${title} renders stratigraphic cross-sections, structural faults, topographic elevation contours, or 3-D block models with standardized lithology patterns.`,
      'Sedimentary units such as sandstone, limestone, shale, alluvium, and granite automatically receive distinct vector hatch textures and legend entries, preserving crisp geological patterns across screen and print media.',
      [
        'Built-in vector lithology patterns for major sedimentary and igneous rocks',
        'Supports folded strata, normal/reverse/strike-slip faults, and 3-D blocks',
        'Self-contained <defs> pattern IDs prevent collisions across multi-figure PDFs',
      ]
    );
  }

  if (domain === 'arch' || lower.includes('node(')) {
    return wrap(
      'Software Architecture & Systems',
      `${title} models system topology declaratively—letting the Eclipse Layout Kernel (ELK) compute clean orthogonal node placement and edge routing automatically.`,
      'By declaring services, databases, queues, clients, and caches semantically rather than hardcoding X/Y coordinates, system diagrams adapt effortlessly as services evolve in design docs, RFCs, and README files.',
      [
        'Automatic layered ELK routing in horizontal (RIGHT) or vertical (DOWN) flow',
        'Typed nodes (client, service, cache, queue, db) and weighted/dashed edges',
        'Zero manual coordinate maintenance as architecture evolves',
      ]
    );
  }

  return wrap(
    'Technical Diagram Brief',
    `${title} is authored with aksha-diagrams' declarative DSL (Domain-Specific Language), compiling concise plain-text instructions into crisp vector graphics.`,
    'Every geometric primitive, label, arrow marker, and color token embeds inline presentation attributes so the resulting SVG remains self-contained across web browsers, HTML-to-PDF engines, and printed handouts.',
    [
      'Readable, diff-friendly Markdown ```ad source inside version control',
      'Theme-aware color variables adapt cleanly between screen and A4 PDF',
      'Pure vector SVG paths ensure lossless magnification in print and digital export',
    ]
  );
}

function pickVariedAlignment(seedText: string, isWide: boolean): 'left' | 'right' | 'center' {
  // Simple deterministic FNV-1a hash so every diagram gets a varied yet stable placement
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const slot = Math.abs(hash) % (isWide ? 4 : 5);
  if (isWide) {
    if (slot === 0) return 'left';
    if (slot === 1) return 'right';
    return 'center';
  }
  if (slot === 0 || slot === 1) return 'right';
  if (slot === 2 || slot === 3) return 'left';
  return 'center';
}

/**
 * Generates a realistic NCERT / textbook-grade Markdown + ```ad article document
 * with varied diagram alignments (`left`, `right`, `center`) just like `/playground`.
 */
export function buildDefaultMarkdownDoc(opts: {
  title: string;
  domain: string;
  code: string;
  meta: string;
  articleTitle?: string;
  articleText?: string;
  preferredAlign?: 'left' | 'right' | 'center';
}): string {
  const heading = opts.articleTitle?.trim() || opts.title || 'aksha-diagrams Brief';
  const topic = buildTopicArticleData(
    heading,
    opts.domain || 'data',
    opts.code || '',
    opts.articleText
  );

  // Pick randomized/varied alignment unless explicit non-default alignment is supplied
  let docMeta = (opts.meta || '').trim();
  const chosenAlign =
    opts.preferredAlign ?? pickVariedAlignment(`${heading}\n${opts.code}`, topic.isWide);
  const targetWidth = chosenAlign === 'center' ? '88%' : '48%';
  const stripped = docMeta
    .replace(/\b(?:left|right|center)\b/gi, '')
    .replace(/\bwidth\s*=\s*(?:"[^"]*"|'[^']*'|\S+)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  docMeta = `${chosenAlign} width="${targetWidth}" ${stripped}`.trim();

  if (chosenAlign === 'center') {
    return [
      `## ${topic.heading}`,
      '',
      topic.lead,
      '',
      `\`\`\`ad ${docMeta}`,
      opts.code.trim(),
      '```',
      '',
      topic.analysis,
      '',
      ...topic.bullets.map((b) => `- ${b}`),
    ].join('\n');
  }

  return [
    `## ${topic.heading}`,
    '',
    `\`\`\`ad ${docMeta}`,
    opts.code.trim(),
    '```',
    '',
    topic.lead,
    '',
    topic.analysis,
    '',
    ...topic.bullets.map((b) => `- ${b}`),
  ].join('\n');
}

/**
 * Generates compact, Markdown-wrapped HTML markup for fallback SSR / static brief rendering.
 */
export function buildArticleInnerHtml(options: PdfExportOptions): string {
  const heading = options.articleTitle?.trim() || options.documentTitle || 'aksha-diagrams Brief';
  const topic = buildTopicArticleData(
    heading,
    options.domain ?? 'data',
    options.code ?? '',
    options.articleText
  );
  const metaLower = (options.meta ?? '').toLowerCase();
  const slotClass = metaLower.includes('left') ? 'is-left' : 'is-right';

  return `
    <h1>${escapeHtml(topic.heading)}</h1>
    <p>${escapeHtml(topic.lead)}</p>
    <div class="ad-art-figure-slot ${slotClass}">${options.figureHtml}</div>
    <p>${escapeHtml(topic.analysis)}</p>
    <ul>
      ${topic.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}
    </ul>
    <div class="ad-art-clear"></div>
  `;
}

export interface MarkdownPdfExportOptions {
  renderedHtml: string;
  theme: string;
  documentTitle?: string;
}

/**
 * Prints any rendered Markdown + aksha-diagrams article cleanly onto compact A4 PDF.
 */
export function exportMarkdownHtmlAsPdf(options: MarkdownPdfExportOptions): void {
  document.getElementById('aksha-print-root')?.remove();
  document.getElementById('aksha-print-styles')?.remove();

  const palette = THEME_PALETTES[options.theme] ?? THEME_PALETTES.light;
  const accent2 =
    options.theme === 'dark' || options.theme === 'blueprint' ? '#a78bfa' : '#7c3aed';

  const figureMatches = options.renderedHtml.match(/class="ad-figure/g);
  const isMultiDiagram = (figureMatches?.length ?? 0) >= 2;

  const printRoot = document.createElement('div');
  printRoot.id = 'aksha-print-root';
  printRoot.innerHTML = `<article class="ad-md-article ad-print-sheet ${isMultiDiagram ? 'is-multi-diagram' : ''}">${options.renderedHtml}<div class="ad-art-clear"></div></article>`;

  const styleEl = document.createElement('style');
  styleEl.id = 'aksha-print-styles';
  styleEl.textContent = `
    @media screen {
      #aksha-print-root {
        display: none !important;
      }
    }
    @media print {
      @page {
        size: A4;
        margin: ${isMultiDiagram ? '10mm 12mm' : '12mm 14mm'};
      }
      html, body {
        margin: 0 !important;
        padding: 0 !important;
        height: auto !important;
        background: ${palette.bg} !important;
        color: ${palette.fg} !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      html body > *:not(#aksha-print-root) {
        display: none !important;
      }
      html body > #aksha-print-root {
        display: block !important;
        width: 100% !important;
        --ad-fg: ${palette.fg};
        --ad-bg: ${palette.bg};
        --ad-muted: ${palette.muted};
        --ad-surface: ${palette.surface};
        --ad-border: ${palette.border};
        --ad-grid: ${palette.grid};
        --ad-accent: ${palette.accent};
        --ad-accent-2: ${accent2};
      }
      .ad-print-sheet {
        max-width: 186mm;
        margin: 0 auto;
        padding: 0;
        font-family: Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
        color: ${palette.fg};
        background: ${palette.bg};
        font-size: ${isMultiDiagram ? '9pt' : '9.8pt'};
        line-height: ${isMultiDiagram ? '1.42' : '1.52'};
      }
      .ad-print-sheet h1,
      .ad-print-sheet .ad-doc-h1 {
        clear: both;
        font-size: ${isMultiDiagram ? '14pt' : '15.5pt'};
        font-weight: 800;
        line-height: 1.2;
        margin: 0 0 ${isMultiDiagram ? '5px' : '8px'};
        padding-bottom: ${isMultiDiagram ? '4px' : '6px'};
        border-bottom: 1.5px solid ${palette.border};
        break-after: avoid;
      }
      .ad-print-sheet h2,
      .ad-print-sheet .ad-doc-h2 {
        clear: both;
        font-size: ${isMultiDiagram ? '10.8pt' : '12pt'};
        font-weight: 750;
        margin: ${isMultiDiagram ? '7px 0 3px' : '10px 0 5px'};
        padding-bottom: 2px;
        border-bottom: 1px solid ${palette.border};
        break-after: avoid;
      }
      .ad-print-sheet h3,
      .ad-print-sheet .ad-doc-h3 {
        clear: both;
        font-size: ${isMultiDiagram ? '9.8pt' : '10.8pt'};
        font-weight: 700;
        margin: ${isMultiDiagram ? '6px 0 3px' : '8px 0 4px'};
        break-after: avoid;
      }
      .ad-print-sheet h4,
      .ad-print-sheet .ad-doc-h4 {
        clear: both;
        font-size: ${isMultiDiagram ? '9.1pt' : '9.8pt'};
        font-weight: 650;
        color: ${palette.muted};
        margin: 5px 0 2px;
        break-after: avoid;
      }
      .ad-print-sheet hr,
      .ad-print-sheet .ad-doc-divider {
        clear: both;
        border: 0;
        border-top: 1px solid ${palette.border};
        margin: ${isMultiDiagram ? '6px 0' : '10px 0'};
      }
      .ad-print-sheet p,
      .ad-print-sheet .ad-doc-p {
        margin: 0 0 ${isMultiDiagram ? '5px' : '8px'};
        text-align: left;
      }
      .ad-print-sheet .ad-doc-note {
        clear: both;
        margin: ${isMultiDiagram ? '5px 0 6px' : '8px 0'};
        padding: 5px 9px;
        border-left: 3px solid ${accent2};
        background: ${palette.surface};
        border-radius: 0 4px 4px 0;
        break-inside: avoid;
      }
      .ad-print-sheet ul {
        margin: 2px 0 ${isMultiDiagram ? '5px' : '8px'};
        padding-left: 16px;
      }
      .ad-print-sheet li {
        margin-bottom: 2px;
      }
      .ad-print-sheet code,
      .ad-print-sheet .ad-inline-code {
        background: ${palette.surface};
        padding: 1px 4px;
        border-radius: 3px;
        font-size: 0.88em;
      }
      .ad-print-sheet .ad-figure {
        display: block;
        max-width: 100%;
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .ad-print-sheet .ad-align-left {
        float: left;
        margin: 2px 12px 6px 0;
      }
      .ad-print-sheet .ad-align-right {
        float: right;
        margin: 2px 0 6px 12px;
      }
      .ad-print-sheet .ad-align-center {
        float: none;
        clear: both;
        margin: ${isMultiDiagram ? '4px auto' : '7px auto'};
        text-align: center;
      }
      .ad-print-sheet svg:not(.ad-inline-math) {
        display: block;
        width: 100%;
        height: auto;
      }
      .ad-print-sheet.is-multi-diagram .ad-figure svg:not(.ad-inline-math) {
        max-height: 48mm;
        width: auto;
        max-width: 100%;
        margin: 0 auto;
      }
      .ad-print-sheet svg.ad-inline-math {
        display: inline-block !important;
        max-width: none !important;
        max-height: none !important;
        overflow: visible !important;
        margin: 0 !important;
      }
      .ad-print-sheet .ad-display-math {
        display: block;
        margin: 4px auto;
        text-align: center;
      }
      .ad-print-sheet .ad-caption {
        margin-top: 3px;
        font-size: 7.8pt;
        color: ${palette.muted};
        text-align: center;
        font-style: italic;
      }
      .ad-print-sheet .ad-art-clear {
        clear: both;
      }
    }
  `;

  document.head.appendChild(styleEl);
  document.body.prepend(printRoot);

  const cleanup = () => {
    printRoot.remove();
    styleEl.remove();
  };

  window.addEventListener('afterprint', cleanup, { once: true });
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      window.print();
      window.setTimeout(cleanup, 60000);
    });
  });
}

/**
 * Reliable 1-page A4 PDF export wrapper for standalone figure or article calls.
 */
export function exportFigureAsPdf(options: PdfExportOptions): void {
  const html = buildArticleInnerHtml(options);
  exportMarkdownHtmlAsPdf({
    renderedHtml: html,
    theme: options.theme,
    documentTitle: options.articleTitle ?? options.documentTitle,
  });
}

/**
 * Exports a clean standalone `<svg>` document file (no JS needed).
 */
export function exportSvgFile(svgEl: SVGSVGElement, filename = 'aksha-diagram.svg'): void {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const content = '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(clone);
  const blob = new Blob([content], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * Attaches hover/click anatomy inspection HUD + label toggle inside Astro preview containers.
 */
export function bindInteractiveAnatomy(container: HTMLElement): void {
  const svgs = Array.from(container.querySelectorAll('svg')).filter(
    (s) => Boolean(s.querySelector('.ad-anatomy-root')) && s.dataset.anatomyInteractive !== 'true'
  );

  for (const svg of svgs) {
    svg.dataset.anatomyInteractive = 'true';
    const fig = svg.closest('.ad-figure') ?? svg.parentElement;
    if (!fig) continue;

    let hud = fig.querySelector('.ad-anatomy-inspector') as HTMLElement | null;
    if (!hud) {
      hud = document.createElement('div');
      hud.className = 'ad-anatomy-inspector';
      const readout = document.createElement('div');
      readout.className = 'ad-anatomy-hud';
      readout.textContent = 'Hover or click any anatomical structure to inspect scientific terminology';
      hud.appendChild(readout);

      const ctrl = document.createElement('div');
      ctrl.className = 'ad-anatomy-controls';

      let labelsOn = true;
      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'ad-anatomy-pill is-active';
      toggleBtn.textContent = 'Labels: On';
      toggleBtn.addEventListener('click', () => {
        labelsOn = !labelsOn;
        toggleBtn.textContent = labelsOn ? 'Labels: On' : 'Labels: Off';
        toggleBtn.classList.toggle('is-active', labelsOn);
        svg
          .querySelectorAll('.ad-anatomy-callouts, .ad-anatomy-legend, .ad-bio-callout')
          .forEach((node) => {
            (node as SVGElement).style.display = labelsOn ? '' : 'none';
          });
      });
      ctrl.appendChild(toggleBtn);
      hud.appendChild(ctrl);

      const caption = fig.querySelector('.ad-caption');
      if (caption) fig.insertBefore(hud, caption);
      else fig.appendChild(hud);
    }

    const readout = hud.querySelector('.ad-anatomy-hud') as HTMLElement | null;
    let pinnedId: string | null = null;

    const highlight = (id: string | null) => {
      svg.querySelectorAll('[data-structure-id]').forEach((el) => {
        const sid = el.getAttribute('data-structure-id');
        const active = Boolean(id && sid === id);
        el.classList.toggle('is-active-hover', active);
        (el as SVGElement).style.opacity = id ? (active ? '1' : '0.42') : '';
      });
      if (!readout) return;
      if (!id) {
        readout.textContent = 'Hover or click any anatomical structure to inspect scientific terminology';
        return;
      }
      const match = svg.querySelector(`[data-structure-id="${CSS.escape(id)}"]`);
      const label = match?.getAttribute('data-label') ?? id;
      const sci = match?.getAttribute('data-scientific');
      const layer = match?.getAttribute('data-layer');
      const desc = match?.getAttribute('data-description');
      readout.innerHTML = '';
      const strong = document.createElement('strong');
      strong.textContent = label;
      readout.appendChild(strong);
      if (sci && sci !== label) {
        const em = document.createElement('span');
        em.className = 'ad-anatomy-scientific';
        em.textContent = ` (${sci})`;
        readout.appendChild(em);
      }
      if (layer) {
        const tag = document.createElement('span');
        tag.className = 'ad-anatomy-layer-tag';
        tag.textContent = layer;
        readout.appendChild(tag);
      }
      if (desc) {
        const dspan = document.createElement('span');
        dspan.className = 'ad-anatomy-desc';
        dspan.textContent = ` — ${desc}`;
        readout.appendChild(dspan);
      }
    };

    svg.addEventListener('mouseover', (e) => {
      if (pinnedId) return;
      const hit = (e.target as Element | null)?.closest('[data-structure-id]');
      if (hit) highlight(hit.getAttribute('data-structure-id'));
    });
    svg.addEventListener('mouseleave', () => {
      if (!pinnedId) highlight(null);
    });
    svg.addEventListener('click', (e) => {
      const hit = (e.target as Element | null)?.closest('[data-structure-id]');
      if (!hit) {
        pinnedId = null;
        highlight(null);
        return;
      }
      const id = hit.getAttribute('data-structure-id');
      pinnedId = pinnedId === id ? null : id;
      highlight(pinnedId);
    });
  }
}
