import Prism from 'prismjs';
import 'prismjs/components/prism-markdown';
import { registerAkshaPrism } from '@aksha-diagrams/web-editor/prism';

let prismReady = false;

function ensurePrismRegistered(): void {
  if (prismReady) return;
  prismReady = true;
  registerAkshaPrism(Prism);
}

/**
 * Highlights pure `.ad` source OR Markdown containing ```ad fences via PrismJS
 * using the official `@aksha-diagrams/web-editor/prism` grammar.
 */
export function highlightAdOrMarkdownHtml(source: string, forceAd = false): string {
  ensurePrismRegistered();
  const hasFence = !forceAd && /```ad\b/i.test(source);

  if (hasFence) {
    // Highlight Markdown normally, then highlight ```ad ... ``` blocks with Prism's `ad` grammar
    const fenceRe = /(```ad[^\n]*\n)([\s\S]*?)(```)/gi;
    let out = '';
    let lastIdx = 0;
    let match: RegExpExecArray | null;
    while ((match = fenceRe.exec(source)) !== null) {
      if (match.index > lastIdx) {
        out += Prism.highlight(source.slice(lastIdx, match.index), Prism.languages.markdown, 'markdown');
      }
      const headerHtml = `<span class="token code-block">${Prism.util.encode(match[1]) as string}</span>`;
      const bodyHtml = Prism.highlight(match[2], Prism.languages.ad, 'ad');
      const footerHtml = `<span class="token code-block">${Prism.util.encode(match[3]) as string}</span>`;
      out += headerHtml + bodyHtml + footerHtml;
      lastIdx = match.index + match[0].length;
    }
    if (lastIdx < source.length) {
      out += Prism.highlight(source.slice(lastIdx), Prism.languages.markdown, 'markdown');
    }
    return source.endsWith('\n') ? out + '\n ' : out;
  }

  const looksLikeAd =
    forceAd ||
    /^\s*(?:h1|h2|h3|h4|p|note|section|heading|divider)\s*\(/m.test(source) ||
    /^\s*domain\s+\w+/m.test(source);
  const langKey = looksLikeAd ? 'ad' : 'markdown';
  const grammar = looksLikeAd ? Prism.languages.ad : Prism.languages.markdown;
  const html = Prism.highlight(source, grammar, langKey);
  return source.endsWith('\n') ? html + '\n ' : html;
}

/**
 * Wraps any `<textarea class="ad-code-textarea">` in a synchronized `.ad-code-stack`
 * with a live Prism-highlighted backdrop `<pre class="ad-code-highlight"><code>` behind it.
 */
export function attachAdSyntaxHighlighter(
  textarea: HTMLTextAreaElement,
  forceAd = false
): () => void {
  if (!textarea || textarea.dataset.syntaxBound === '1') {
    return () => {};
  }
  textarea.dataset.syntaxBound = '1';

  const parent = textarea.parentElement;
  if (!parent) return () => {};

  const stack = document.createElement('div');
  stack.className = 'ad-code-stack';
  if (textarea.classList.contains('ad-pg-textarea')) {
    stack.classList.add('is-pg');
  }

  const pre = document.createElement('pre');
  pre.className = 'ad-code-highlight';
  pre.setAttribute('aria-hidden', 'true');
  const code = document.createElement('code');
  code.className = 'language-ad';
  pre.appendChild(code);

  parent.insertBefore(stack, textarea);
  stack.appendChild(pre);
  stack.appendChild(textarea);

  const syncHighlight = () => {
    code.innerHTML = highlightAdOrMarkdownHtml(textarea.value, forceAd);
    pre.scrollTop = textarea.scrollTop;
    pre.scrollLeft = textarea.scrollLeft;
    stack.toggleAttribute('hidden', textarea.hidden);
  };

  const syncScroll = () => {
    pre.scrollTop = textarea.scrollTop;
    pre.scrollLeft = textarea.scrollLeft;
  };

  textarea.addEventListener('input', syncHighlight);
  textarea.addEventListener('scroll', syncScroll, { passive: true });
  syncHighlight();

  // Keep `hidden` synchronized when tab switches toggle `textarea.hidden`
  const mo = new MutationObserver(() => {
    stack.toggleAttribute('hidden', textarea.hidden);
    if (!textarea.hidden) {
      syncHighlight();
    }
  });
  mo.observe(textarea, { attributes: true, attributeFilter: ['hidden'] });

  return syncHighlight;
}
