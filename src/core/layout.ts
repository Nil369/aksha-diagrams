import type { DiagramAlignment, DiagramDomain, FenceMeta } from '../types.js';
import { renderInlineRichTextHtml } from './mathjax.js';

const VALID_DOMAINS = new Set<DiagramDomain>([
  'core',
  'physics',
  'math',
  'chem',
  'bio',
  'arch',
  'data',
  'geo',
]);

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Parses fence metadata from opening ```ad headers.
 * Examples:
 * - `right width="45%" caption="Fig 1: Harmonic Oscillator"`
 * - `left width="280px"`
 * - `center theme="blueprint"`
 */
export function parseFenceMeta(metaString = ''): FenceMeta {
  const trimmed = metaString.trim();
  const meta: FenceMeta = {
    align: 'center',
    raw: trimmed,
  };

  if (!trimmed) return meta;

  // Match key="value", key='value', key=value, or standalone tokens
  const tokenRe = /([a-zA-Z_][\w-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s]+))|([^\s]+)/g;
  let match: RegExpExecArray | null;

  while ((match = tokenRe.exec(trimmed)) !== null) {
    if (match[1]) {
      const key = match[1].toLowerCase();
      const val = match[2] ?? match[3] ?? match[4] ?? '';

      if (key === 'align' && (val === 'left' || val === 'right' || val === 'center')) {
        meta.align = val;
      } else if (key === 'width') {
        meta.width = val;
      } else if (key === 'caption') {
        meta.caption = val;
      } else if (key === 'theme') {
        meta.theme = val;
      } else if (key === 'domain' && VALID_DOMAINS.has(val as DiagramDomain)) {
        meta.domain = val as DiagramDomain;
      } else if (key === 'class' || key === 'classname') {
        meta.className = val;
      } else if (key === 'title') {
        meta.title = val;
      }
    } else if (match[5]) {
      const flag = match[5].toLowerCase();
      if (flag === 'left' || flag === 'right' || flag === 'center') {
        meta.align = flag as DiagramAlignment;
      } else if (VALID_DOMAINS.has(flag as DiagramDomain)) {
        meta.domain = flag as DiagramDomain;
      }
    }
  }

  return meta;
}

/**
 * Wraps generated `<svg>` markup in a semantic, print-safe `<figure>` with
 * alignment classes, optional inline width, theme data attribute, and `<figcaption>`.
 */
export function wrapFigure(svg: string, meta: FenceMeta): string {
  const classes = ['ad-figure', `ad-align-${meta.align}`];
  if (meta.theme && meta.theme !== 'default') {
    classes.push(`ad-theme-${meta.theme.replace(/[^a-zA-Z0-9_-]/g, '')}`);
  }
  if (meta.className) {
    classes.push(meta.className);
  }

  const styleParts: string[] = [];
  if (meta.width) {
    const safeWidth = meta.width.replace(/[^a-zA-Z0-9.%()+\-\s]/g, '');
    if (safeWidth) {
      styleParts.push(`width: ${safeWidth}`);
    }
  }

  const attrs = [
    `class="${escapeHtml(classes.join(' '))}"`,
    meta.theme ? `data-ad-theme="${escapeHtml(meta.theme)}"` : '',
    styleParts.length > 0 ? `style="${escapeHtml(styleParts.join('; '))}"` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const captionHtml = meta.caption
    ? `\n  <figcaption class="ad-caption">${renderInlineRichTextHtml(meta.caption)}</figcaption>`
    : '';

  return `<figure ${attrs}>\n  ${svg}${captionHtml}\n</figure>`;
}
