import { renderAd } from 'aksha-diagrams';
import type { RenderOptions, RenderResult } from 'aksha-diagrams';

/**
 * Renders any `ad` script via the live `aksha-diagrams` compiler cleanly in both SSR and browser.
 */
export async function renderPreview(
  script: string,
  options: RenderOptions = {},
  fenceMetaRaw?: string
): Promise<RenderResult> {
  const normalizedScript = script
    .replace(/^(\s*domain\s+)(?:semiconductors?|electronics)\b/gim, '$1physics')
    .replace(/^(\s*domain\s+)biology\b/gim, '$1bio')
    .replace(/^(\s*domain\s+)chemistry\b/gim, '$1chem')
    .replace(/^(\s*domain\s+)math(?:ematics|s)?\b/gim, '$1math');

  let cleanMeta = fenceMetaRaw ?? '';
  if (options.theme && cleanMeta) {
    cleanMeta = cleanMeta.replace(/\btheme\s*=\s*(?:"[^"]*"|'[^']*'|[^\s]+)/gi, '').trim();
  }

  return renderAd(normalizedScript, options, cleanMeta);
}
