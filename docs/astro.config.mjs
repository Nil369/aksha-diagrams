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
        '\\b(?:rect|circle|ellipse|line|arrow|path|polygon|text|math|wall|spring|mass|box|pulley|incline|vector|resistor|capacitor|lens|axes|plot|area|tangent|triangle|angleArc|molecule|reactionArrow|electronArrow|bilayer|dna|pathwayNode|pathwayEdge|node|edge|series|barChart|lineChart|stackedArea|histogram|heatmap|flowSteps|compareCards|perspective|textureSphere|layer|strata|fault|earthLayers|geoBlock|contourMap)\\b',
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

const siteUrl = process.env.SITE_URL || undefined;
const basePath = process.env.BASE_PATH || '/';

export default defineConfig({
  ...(siteUrl ? { site: siteUrl } : {}),
  base: basePath,
  integrations: [
    starlight({
      title: 'aksha-diagrams',
      description:
        'Zero-config TypeScript library generating publication-quality vector SVG diagrams across Physics, Chemistry, Mathematics, Biology, Data Visualization, Geology, and Software Engineering.',
      favicon: '/favicon.svg',
      logo: {
        src: './src/assets/logo.svg',
        alt: 'aksha-diagrams logo',
      },
      plugins: [
        starlightThemeObsidian({
          graphConfig: {
            visibilityRules: ['**/*'],
          },
        }),
      ],
      expressiveCode: {
        themes: ['github-dark-default', 'github-light'],
        shiki: {
          langs: [adLanguageGrammar],
        },
      },
      customCss: ['./src/styles/custom.css'],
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
          items: [
            { label: 'DSL Syntax & Parser', slug: 'api/dsl-syntax' },
            { label: 'Core Primitives', slug: 'api/core-primitives' },
            { label: 'Programmatic TypeScript API', slug: 'api/programmatic-api' },
          ],
        },
        {
          label: 'Domain Modules (PCMB + Data + Geo + Arch)',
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
          label: 'Integrations & Tooling',
          items: [
            { label: 'Unified / Remark Plugin', slug: 'integrations/remark' },
            { label: 'Markdown-it Plugin', slug: 'integrations/markdown-it' },
            { label: 'Browser CDN Auto-Renderer', slug: 'integrations/browser-auto' },
            { label: 'Playground & Testing', slug: 'integrations/playground-and-testing' },
          ],
        },
      ],
    }),
  ],
});
