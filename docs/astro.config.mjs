import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightThemeObsidian from 'starlight-theme-obsidian';

const adLanguageGrammar = {
  name: 'ad',
  scopeName: 'source.ad',
  patterns: [
    {
      name: 'comment.line.number-sign.ad',
      match: '(?:^|\\s)#.*$',
    },
    {
      name: 'comment.line.double-slash.ad',
      match: '(?:^|\\s)//.*$',
    },
    {
      name: 'string.quoted.double.ad',
      begin: '"',
      end: '"',
      patterns: [
        { name: 'constant.character.escape.ad', match: '\\\\.' },
        { name: 'markup.italic.math.ad', match: '\\$[^$]+\\$' },
      ],
    },
    {
      name: 'string.quoted.single.ad',
      begin: "'",
      end: "'",
      patterns: [{ name: 'constant.character.escape.ad', match: '\\\\.' }],
    },
    {
      name: 'keyword.control.directive.ad',
      match: '\\b(?:domain|size|canvas|viewBox|theme|padding|title|direction|group|end)\\b',
    },
    {
      name: 'support.function.primitive.ad',
      match:
        '\\b(?:rect|circle|ellipse|line|arrow|path|polygon|text|math|wall|spring|mass|box|pulley|incline|vector|resistor|capacitor|lens|axes|plot|area|tangent|triangle|angleArc|molecule|reactionArrow|electronArrow|bilayer|dna|pathwayNode|pathwayEdge|node|edge|series|barChart|lineChart|stackedArea|histogram|heatmap|flowSteps|compareCards|perspective|textureSphere|slice|pieChart|donutChart|bubble|bubblePlot|scatterPlot|layer|strata|fault|earthLayers|geoBlock|contourMap)\\b',
    },
    {
      name: 'variable.parameter.ad',
      match: '\\b[a-zA-Z_][\\w-]*(?=\\s*=)',
    },
    {
      name: 'constant.language.boolean.ad',
      match:
        '\\b(?:true|false|null|physics|math|chem|bio|arch|data|geo|core|blueprint|paper|dark|light|default|RIGHT|DOWN|LEFT|UP|normal|reverse|strike-slip|diverging|sequential|convex|concave|activate|inhibit|service|db|queue|client|cache|enzyme|receptor|metabolite|sandstone|limestone|shale|conglomerate|granite|basalt|coal|alluvium)\\b',
    },
    {
      name: 'constant.numeric.ad',
      match: '[+-]?(?:\\d+\\.\\d+|\\d+|\\.\\d+)(?:[eE][+-]?\\d+)?',
    },
  ],
};

// Crisp file-extension SVG icons for Expressive Code title tabs (.ts, .tsx, .md, .html, .mjs, .ad)
const FILE_ICON_DEFS = {
  ts: {
    color: '#3178c6',
    path: 'M1.5 1.5h21v21h-21z',
    inner: 'M10.7 13.4v7.6h1.9v-7.6h2.7v-1.6H8v1.6zm5.6 5.9c.7.4 1.6.7 2.6.7 1.8 0 3.1-.9 3.1-2.5 0-1.3-.8-2-2.4-2.6-1.1-.4-1.5-.7-1.5-1.2 0-.5.4-.8 1.2-.8.7 0 1.3.2 1.8.5l.6-1.5c-.6-.3-1.4-.5-2.3-.5-1.8 0-3 .9-3 2.4 0 1.3.9 2 2.4 2.5 1.1.4 1.5.7 1.5 1.2 0 .5-.5.9-1.3.9-.8 0-1.6-.3-2.2-.7z',
  },
  tsx: {
    color: '#38bdf8',
    path: 'M12 10.1a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8zm0-4.1c-5.5 0-10 2.7-10 6s4.5 6 10 6 10-2.7 10-6-4.5-6-10-6z',
  },
  md: {
    color: '#a855f7',
    path: 'M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm2 11V8l3.5 4.2L12 8v8h2V10.5l2.5 3.1L19 10.5V16h2V8h-2l-2.5 3.2L14 8h-2l-3.5 4.2L5 8v8z',
  },
  html: {
    color: '#e34f26',
    path: 'M4 3h16l-1.5 16.2L12 21l-6.5-1.8L4 3zm4.5 5l.2 2.2h6.8l-.2 2.4-3.3.9-3.3-.9-.2-2H6.5l.4 4.1L12 16.2l5.1-1.5.7-7.7H8.5z',
  },
  mjs: {
    color: '#eab308',
    path: 'M3 3h18v18H3V3zm10.2 13.4c.5.9 1.3 1.4 2.5 1.4 1.3 0 2.2-.7 2.2-1.9 0-1.1-.7-1.6-2-2.1l-.7-.3c-.6-.2-.9-.4-.9-.8 0-.4.3-.6.8-.6.5 0 .8.2 1.1.6l1.3-.8c-.5-.8-1.3-1.2-2.4-1.2-1.4 0-2.3.8-2.3 2 0 1.1.7 1.7 1.9 2.2l.7.3c.7.3 1 .5 1 1 0 .4-.4.7-1 .7-.7 0-1.2-.3-1.5-.9l-1.3.4zm-5.4.1c.4.8 1.1 1.3 2.1 1.3 1.2 0 2-.7 2-2V10h-1.8v5.7c0 .6-.2.8-.6.8-.4 0-.6-.2-.8-.6l-1.4.6z',
  },
  ad: {
    color: '#c084fc',
    path: 'M12 2L3 19h4.5l4.5-8.5L16.5 19H21L12 2zm0 9.2L9.4 16h5.2L12 11.2z',
  },
};

function getFileIconSpec(title) {
  if (!title) return null;
  const lower = title.trim().toLowerCase();
  if (lower.endsWith('.tsx') || lower.endsWith('.jsx')) return FILE_ICON_DEFS.tsx;
  if (lower.endsWith('.ts') || lower.endsWith('.mts') || lower.endsWith('.cts')) return FILE_ICON_DEFS.ts;
  if (lower.endsWith('.md') || lower.endsWith('.mdx')) return FILE_ICON_DEFS.md;
  if (lower.endsWith('.html')) return FILE_ICON_DEFS.html;
  if (lower.endsWith('.mjs') || lower.endsWith('.js')) return FILE_ICON_DEFS.mjs;
  if (lower.endsWith('.ad')) return FILE_ICON_DEFS.ad;
  return null;
}

function findTitleNode(node) {
  if (!node || typeof node !== 'object') return null;
  if (
    node.type === 'element' &&
    node.tagName === 'span' &&
    Array.isArray(node.properties?.className) &&
    node.properties.className.includes('title')
  ) {
    return node;
  }
  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      const found = findTitleNode(child);
      if (found) return found;
    }
  }
  return null;
}

const fileIconsPlugin = {
  name: 'aksha-file-icons',
  hooks: {
    postprocessRenderedBlock({ codeBlock, renderData }) {
      const spec = getFileIconSpec(codeBlock.props?.title);
      if (!spec) return;
      const titleNode = findTitleNode(renderData.blockAst);
      if (!titleNode) return;
      const iconChildren = [
        {
          type: 'element',
          tagName: 'path',
          properties: { d: spec.path, fill: spec.inner ? spec.color : 'currentColor' },
          children: [],
        },
      ];
      if (spec.inner) {
        iconChildren.push({
          type: 'element',
          tagName: 'path',
          properties: { d: spec.inner, fill: '#ffffff' },
          children: [],
        });
      }
      const svgNode = {
        type: 'element',
        tagName: 'svg',
        properties: {
          className: ['ec-file-icon'],
          viewBox: '0 0 24 24',
          width: '15',
          height: '15',
          'aria-hidden': 'true',
          style: `color: ${spec.color}; flex-shrink: 0;`,
        },
        children: iconChildren,
      };
      titleNode.children = [svgNode, ...(titleNode.children ?? [])];
    },
  },
};

const cnameCandidates = [
  path.resolve(process.cwd(), 'public/CNAME'),
  path.resolve(process.cwd(), 'docs/public/CNAME'),
];
const cnameFile = cnameCandidates.find((p) => fs.existsSync(p));
const customDomain = cnameFile ? fs.readFileSync(cnameFile, 'utf8').trim() : '';
const siteUrl = customDomain
  ? `https://${customDomain}`
  : process.env.SITE_URL || 'https://aksha-diagrams.akashhalder.in';
const basePath = customDomain ? '/' : process.env.BASE_PATH || '/';

const structuredData = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'aksha-diagrams',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'Cross-platform (Browser, Node.js)',
  programmingLanguage: 'TypeScript',
  license: 'https://opensource.org/licenses/MIT',
  url: 'https://github.com/Nil369/aksha-diagram',
  codeRepository: 'https://github.com/Nil369/aksha-diagram',
  description:
    'Zero-config TypeScript library generating publication-quality vector SVG diagrams across Physics, Chemistry, Mathematics, Biology, Data Visualization, Geology, and Software Architecture from Markdown ad fences.',
  keywords:
    'aksha-diagrams, SVG diagrams, Markdown diagrams, scientific diagrams, physics diagrams, chemistry SMILES SVG, math plotting, biology diagrams, geology cross sections, architecture diagrams, remark plugin, markdown-it plugin',
});

export default defineConfig({
  site: siteUrl,
  base: basePath,
  vite: {
    optimizeDeps: {
      exclude: ['svgdom'],
    },
  },
  integrations: [
    starlight({
      title: 'aksha-diagrams',
      description:
        'Zero-config TypeScript library generating publication-quality vector SVG diagrams across Physics, Chemistry, Mathematics, Biology, Data Visualization, Geology, and Software Engineering.',
      favicon: '/favicon.svg',
      components: {
        SocialIcons: './src/components/SocialIcons.astro',
      },
      logo: {
        src: './src/assets/logo.svg',
        alt: 'aksha-diagrams logo',
      },
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/Nil369/aksha-diagram',
          target: '_blank',
        },
        {
          icon: 'x.com',
          label: 'X (Twitter)',
          href: 'https://x.com/HalderXi/',
          target: '_blank',
        },
        {
          icon: 'linkedin',
          label: 'LinkedIn',
          href: 'https://www.linkedin.com/in/akash-halder-nil/',
          target: '_blank',
        },
        {
          icon: 'youtube',
          label: 'YouTube',
          href: 'https://www.youtube.com/@AkashCodingHub',
          target: '_blank',
        },
        {
          icon: 'external',
          label: 'Business Website',
          href: 'https://akashhalder.in/',
          target: '_blank',
        },

      ],
      head: [
        {
          tag: 'meta',
          attrs: {
            name: 'keywords',
            content:
              'aksha-diagrams, vector SVG diagrams, Markdown diagrams, scientific diagrams, physics diagrams, chemistry SMILES SVG, math plotting, biology pathways, geology strata fault diagrams, data visualization heatmap, remark plugin, markdown-it plugin, HTML to PDF diagrams, TypeScript',
          },
        },
        {
          tag: 'meta',
          attrs: {
            name: 'robots',
            content: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
          },
        },
        {
          tag: 'meta',
          attrs: {
            name: 'author',
            content: 'Akash Halder',
          },
        },
        {
          tag: 'meta',
          attrs: {
            name: 'theme-color',
            content: '#7c3aed',
          },
        },
        {
          tag: 'script',
          attrs: {
            type: 'application/ld+json',
          },
          content: structuredData,
        },
      ],
      plugins: [
        starlightThemeObsidian({
          graph: false,
          backlinks: false,
        }),
      ],
      expressiveCode: {
        themes: ['github-dark-default', 'github-light'],
        plugins: [fileIconsPlugin],
        shiki: {
          langs: [adLanguageGrammar],
        },
      },
      customCss: ['aksha-diagrams/styles.css', './src/styles/custom.css'],
      tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 3 },
      sidebar: [
        {
          label: 'Getting Started',
          items: [
            { label: 'Introduction & Quick Start', slug: 'guides/getting-started' },
            { label: 'Package Entry Points', slug: 'guides/entry-points' },
            { label: 'Markdown Fences & Text Wrapping', slug: 'guides/markdown-layout' },
            { label: 'Themes & Print / PDF Export', slug: 'guides/themes-and-pdf' },
          ],
        },
        {
          label: 'DSL & Core API',
          collapsed: true,
          items: [
            { label: 'DSL Syntax & Parser', slug: 'api/dsl-syntax' },
            { label: 'Core Primitives', slug: 'api/core-primitives' },
            { label: 'Programmatic TypeScript API', slug: 'api/programmatic-api' },
          ],
        },
        {
          label: 'Charts & Data Plots',
          collapsed: true,
          badge: { text: 'New', variant: 'note' },
          items: [
            { label: 'Bar & Grouped Charts', slug: 'charts/bar-charts' },
            { label: 'Line & Area Charts', slug: 'charts/line-and-area' },
            { label: 'Bubble Plots', slug: 'charts/bubble-plots' },
            { label: 'Pie & Donut Charts', slug: 'charts/pie-charts' },
          ],
        },
        {
          label: 'Domain Modules (PCMB + Data + Geo + Arch)',
          collapsed: true,
          items: [
            { label: 'Physics (Mechanics, Circuits, Optics)', slug: 'domains/physics' },
            { label: 'Mathematics (Plots, Calculus, Geometry)', slug: 'domains/math' },
            { label: 'Chemistry (SMILES & Mechanisms)', slug: 'domains/chemistry' },
            { label: 'Biology (Membranes, DNA, Pathways)', slug: 'domains/biology' },
            { label: 'Data Visualization & Charts', slug: 'domains/data-viz' },
            { label: 'Geology & Earth Sciences', slug: 'domains/geology' },
            { label: 'Software Architecture (ELK Layout)', slug: 'domains/architecture' },
          ],
        },
        {
          label: 'Examples',
          badge: { text: 'New', variant: 'tip' },
          items: [
            {
              label: 'Interactive Mini Playground & PDF',
              slug: 'examples/playground',
              badge: { text: 'New', variant: 'success' },
            },
            { label: 'All Diagrams Gallery', slug: 'examples/all-diagrams' },
            { label: 'Science & Engineering Showcase', slug: 'examples/science-and-engineering' },
            { label: 'Charts, Architecture & Visuals', slug: 'examples/charts-and-visuals' },
          ],
        },
        {
          label: 'Integrations & Tooling',
          collapsed: true,
          items: [
            { label: 'Unified / Remark Plugin', slug: 'integrations/remark' },
            { label: 'Markdown-it Plugin', slug: 'integrations/markdown-it' },
            { label: 'Browser CDN Auto-Renderer', slug: 'integrations/browser-auto' },
          ],
        },
      ],
    }),
  ],
});
