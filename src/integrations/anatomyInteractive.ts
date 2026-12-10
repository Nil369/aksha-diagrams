/**
 * Browser runtime controller for interactive human anatomy SVGs rendered by Aksha Diagrams.
 * Operates purely from host DOM event listeners on `data-structure-id`, `data-label`,
 * `data-scientific`, `data-layer`, and `data-description` attributes emitted in `<svg>`.
 * Raw SVGs also remain 100% functional and legible with JavaScript disabled.
 */
export interface AnatomyInspectorOptions {
  /** Attach built-in control bar (Toggle Labels / Layer Pills / Info HUD) beneath each figure. */
  showControls?: boolean;
}

export function attachAnatomyInteractivity(
  root: ParentNode = document,
  options: AnatomyInspectorOptions = {}
): void {
  if (typeof document === 'undefined') return;
  const showControls = options.showControls !== false;

  const svgs = new Set<SVGSVGElement>();
  root.querySelectorAll('.ad-anatomy-root').forEach((g) => {
    const svg = g.closest('svg');
    if (svg instanceof SVGSVGElement) svgs.add(svg);
  });

  svgs.forEach((svg) => {
    if (svg.dataset.anatomyInteractive === 'true') return;
    svg.dataset.anatomyInteractive = 'true';

    const rootGroup = svg.querySelector('.ad-anatomy-root');
    if (!rootGroup) return;

    const figure = svg.closest('.ad-figure') ?? svg.parentElement;
    let pinnedId: string | null = null;
    let labelsVisible = true;

    const layers = new Set<string>();
    svg.querySelectorAll('[data-structure-id][data-layer]').forEach((el) => {
      const layer = el.getAttribute('data-layer');
      if (layer) layers.add(layer);
    });

    let bar: HTMLElement | null = null;
    let infoEl: HTMLElement | null = null;

    if (showControls && figure && !figure.querySelector('.ad-anatomy-inspector')) {
      bar = document.createElement('div');
      bar.className = 'ad-anatomy-inspector';

      infoEl = document.createElement('div');
      infoEl.className = 'ad-anatomy-hud';
      infoEl.textContent = 'Hover or click any anatomical structure to inspect terminology';
      bar.appendChild(infoEl);

      const controls = document.createElement('div');
      controls.className = 'ad-anatomy-controls';

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'ad-anatomy-pill is-active';
      toggleBtn.textContent = 'Labels: On';
      toggleBtn.addEventListener('click', () => {
        labelsVisible = !labelsVisible;
        toggleBtn.textContent = labelsVisible ? 'Labels: On' : 'Labels: Off';
        toggleBtn.classList.toggle('is-active', labelsVisible);
        svg
          .querySelectorAll('.ad-anatomy-callouts, .ad-anatomy-legend, .ad-bio-callout')
          .forEach((el) => {
            (el as SVGElement).style.display = labelsVisible ? '' : 'none';
          });
      });
      controls.appendChild(toggleBtn);

      if (layers.size > 1) {
        let activeLayer = 'all';
        const layerBtn = document.createElement('button');
        layerBtn.type = 'button';
        layerBtn.className = 'ad-anatomy-pill';
        const layerList = ['all', ...Array.from(layers)];
        layerBtn.textContent = 'Layer: All';
        layerBtn.addEventListener('click', () => {
          const nextIdx = (layerList.indexOf(activeLayer) + 1) % layerList.length;
          activeLayer = layerList[nextIdx];
          layerBtn.textContent = activeLayer === 'all' ? 'Layer: All' : `Layer: ${activeLayer}`;
          layerBtn.classList.toggle('is-active', activeLayer !== 'all');
          svg.querySelectorAll('[data-structure-id]').forEach((el) => {
            const elLayer = el.getAttribute('data-layer');
            const match = activeLayer === 'all' || !elLayer || elLayer === activeLayer;
            (el as SVGElement).style.opacity = match ? '' : '0.18';
          });
        });
        controls.appendChild(layerBtn);
      }

      bar.appendChild(controls);
      const caption = figure.querySelector('.ad-caption');
      if (caption) {
        figure.insertBefore(bar, caption);
      } else {
        figure.appendChild(bar);
      }
    }

    const highlightStructure = (id: string | null) => {
      svg.querySelectorAll('[data-structure-id]').forEach((el) => {
        const sid = el.getAttribute('data-structure-id');
        const active = Boolean(id && sid === id);
        el.classList.toggle('is-active-hover', active);
        if (id) {
          (el as SVGElement).style.opacity = active ? '1' : '0.42';
        } else {
          (el as SVGElement).style.opacity = '';
        }
      });

      if (!infoEl) return;
      if (!id) {
        infoEl.textContent = 'Hover or click any anatomical structure to inspect terminology';
        return;
      }
      const match = svg.querySelector(`[data-structure-id="${CSS.escape(id)}"]`);
      const label = match?.getAttribute('data-label') ?? id;
      const scientific = match?.getAttribute('data-scientific');
      const desc = match?.getAttribute('data-description');
      const layer = match?.getAttribute('data-layer');
      infoEl.innerHTML = '';

      const titleStrong = document.createElement('strong');
      titleStrong.textContent = label;
      infoEl.appendChild(titleStrong);

      if (scientific && scientific !== label) {
        const sciSpan = document.createElement('span');
        sciSpan.className = 'ad-anatomy-scientific';
        sciSpan.textContent = ` (${scientific})`;
        infoEl.appendChild(sciSpan);
      }
      if (layer) {
        const layerTag = document.createElement('span');
        layerTag.className = 'ad-anatomy-layer-tag';
        layerTag.textContent = layer;
        infoEl.appendChild(layerTag);
      }
      if (desc) {
        const descSpan = document.createElement('span');
        descSpan.className = 'ad-anatomy-desc';
        descSpan.textContent = ` — ${desc}`;
        infoEl.appendChild(descSpan);
      }
    };

    svg.addEventListener('mouseover', (e) => {
      if (pinnedId) return;
      const target = (e.target as Element | null)?.closest('[data-structure-id]');
      if (target) {
        highlightStructure(target.getAttribute('data-structure-id'));
      }
    });

    svg.addEventListener('mouseleave', () => {
      if (!pinnedId) highlightStructure(null);
    });

    svg.addEventListener('click', (e) => {
      const target = (e.target as Element | null)?.closest('[data-structure-id]');
      if (!target) {
        pinnedId = null;
        highlightStructure(null);
        return;
      }
      const id = target.getAttribute('data-structure-id');
      pinnedId = pinnedId === id ? null : id;
      highlightStructure(pinnedId);
    });
  });
}
