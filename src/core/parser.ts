import type { AdDocumentItem, AdProseBlock, DiagramAlignment, DiagramDomain, DslCommand, DslValue, ParsedAdScript } from '../types.js';

const DOMAIN_HINTS: Record<string, DiagramDomain> = {
  wall: 'physics',
  spring: 'physics',
  mass: 'physics',
  box: 'physics',
  pulley: 'physics',
  incline: 'physics',
  vector: 'physics',
  resistor: 'physics',
  capacitor: 'physics',
  lens: 'physics',
  battery: 'physics',
  inductor: 'physics',
  diode: 'physics',
  transistor: 'physics',
  logicgate: 'physics',
  pendulum: 'physics',
  feynman: 'physics',
  quantumwell: 'physics',
  banddiagram: 'physics',
  spacetime: 'physics',
  freebody: 'physics',
  rayoptics: 'physics',
  voltagesource: 'physics',
  currentsource: 'physics',
  ground: 'physics',
  waveform: 'physics',
  fieldlines: 'physics',
  pnjunction: 'physics',
  bjt: 'physics',
  mosfet: 'physics',
  cmosinverter: 'physics',
  logiccircuit: 'physics',

  axes: 'math',
  axes3d: 'math',
  plot: 'math',
  area: 'math',
  riemannsum: 'math',
  tangent: 'math',
  unitcircle: 'math',
  triangle: 'math',
  circlegeometry: 'math',
  anglearc: 'math',
  venn: 'math',
  numberline: 'math',
  conic: 'math',
  vectorfield: 'math',
  surface3d: 'math',
  complexplane: 'math',
  distribution: 'math',
  commdiagram: 'math',

  molecule: 'chem',
  reactionarrow: 'chem',
  electronarrow: 'chem',
  bohr: 'chem',
  orbital: 'chem',
  hybridization: 'chem',
  energydiagram: 'chem',
  titrationcurve: 'chem',
  galvaniccell: 'chem',
  glassware: 'chem',
  modiagram: 'chem',
  jablonski: 'chem',
  phasediagram: 'chem',
  crystallattice: 'chem',

  bilayer: 'bio',
  dna: 'bio',
  pathwaynode: 'bio',
  pathwayedge: 'bio',
  anatomy: 'bio',
  anatomogram: 'bio',
  heart: 'bio',
  respiratory: 'bio',
  digestive: 'bio',
  brain: 'bio',
  reproductive: 'bio',
  skeletal: 'bio',
  muscular: 'bio',
  lymphatic: 'bio',
  plant: 'bio',
  neuron: 'bio',
  sarcomere: 'bio',
  actionpotential: 'bio',
  nephron: 'bio',
  urinary: 'bio',
  endocrine: 'bio',
  integumentary: 'bio',
  sensory: 'bio',

  node: 'arch',
  edge: 'arch',
  sequencediagram: 'arch',
  seqmsg: 'arch',
  automaton: 'arch',
  fsm: 'arch',
  fsmstate: 'arch',
  fsmedge: 'arch',
  neuralnet: 'arch',

  barchart: 'data',
  linechart: 'data',
  stackedarea: 'data',
  histogram: 'data',
  heatmap: 'data',
  flowsteps: 'data',
  comparecards: 'data',
  perspective: 'data',
  texturesphere: 'data',
  piechart: 'data',
  donutchart: 'data',
  bubbleplot: 'data',
  scatterplot: 'data',
  slice: 'data',
  bubble: 'data',
  series: 'data',
  violinplot: 'data',
  boxplot: 'data',
  roccurve: 'data',
  rocseries: 'data',
  forestplot: 'data',
  study: 'data',
  ridgeplot: 'data',
  radarchart: 'data',
  stemplot: 'data',
  stairsplot: 'data',
  fillbetween: 'data',
  pointplot: 'data',
  errorbar: 'data',
  ecdfplot: 'data',
  ecdf: 'data',
  eventplot: 'data',
  hexbinplot: 'data',
  hexbin: 'data',
  hist2d: 'data',
  hist2dplot: 'data',
  jointplot: 'data',
  contourplot: 'data',
  contourf: 'data',
  pcolormesh: 'data',
  gridfield: 'data',
  quiverplot: 'data',
  streamplot: 'data',
  barbsplot: 'data',
  triplot: 'data',
  tripcolor: 'data',
  tricontour: 'data',
  tricontourf: 'data',
  plot3d: 'data',
  bar3d: 'data',
  voxels: 'data',
  clustermap: 'data',
  pairplot: 'data',

  strata: 'geo',
  fault: 'geo',
  earthlayers: 'geo',
  geoblock: 'geo',
  contourmap: 'geo',
  layer: 'geo',
};

const VALID_DOMAINS = new Set<DiagramDomain>(['core', 'physics', 'math', 'chem', 'bio', 'arch', 'data', 'geo']);

/**
 * Splits a raw argument string at top-level separators (spaces or commas),
 * respecting quotes (`"..."`, `'...'`) and bracket pairs (`[...]`, `(...)`).
 */
function splitTopLevelTokens(input: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  let bracketDepth = 0;
  let parenDepth = 0;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const prev = i > 0 ? input[i - 1] : '';

    if (quote) {
      current += ch;
      if (ch === quote && prev !== '\\') {
        quote = null;
      }
      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }

    if (ch === '[') bracketDepth++;
    else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);
    else if (ch === '(') parenDepth++;
    else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);

    if (bracketDepth === 0 && parenDepth === 0 && (ch === ',' || /\s/.test(ch))) {
      // Keep `key = value` together if spaces surround `=`
      if (ch !== ',') {
        const trimmedCur = current.trim();
        const rest = input.slice(i).trimStart();
        if (trimmedCur.endsWith('=') || rest.startsWith('=')) {
          current += ch;
          continue;
        }
      }
      if (current.trim().length > 0) {
        tokens.push(current.trim());
      }
      current = '';
      continue;
    }

    current += ch;
  }

  if (current.trim().length > 0) {
    tokens.push(current.trim());
  }

  return tokens;
}

function parseDslValue(raw: string): DslValue {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // Quoted string
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2)
  ) {
    const inner = trimmed.slice(1, -1);
    const unescaped = inner.replace(/\\(["'\\])/g, '$1');
    // Convert `\n` line breaks only outside `$...$` math spans so LaTeX commands
    // like `\neq`, `\nu`, `\nabla`, or `\notin` are preserved intact.
    if (!unescaped.includes('$')) {
      return unescaped.replace(/\\n/g, '\n');
    }
    return unescaped
      .split(/(\$\$[\s\S]+?\$\$|\$(?:\\.|[^$\\])+\$)/g)
      .map((seg, idx) => (idx % 2 === 1 ? seg : seg.replace(/\\n/g, '\n')))
      .join('');
  }

  // Booleans / null
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed === 'null') return null;

  // Array / point `[a, b]` or `(a, b)`
  if (
    (trimmed.startsWith('[') && trimmed.endsWith(']')) ||
    (trimmed.startsWith('(') && trimmed.endsWith(')'))
  ) {
    const inner = trimmed.slice(1, -1).trim();
    if (!inner) return [];
    const items = splitTopLevelTokens(inner);
    return items.map(parseDslValue);
  }

  // Numeric literal
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(trimmed)) {
    const n = Number(trimmed);
    if (!Number.isNaN(n)) return n;
  }

  // Shorthand point `x,y` without brackets (e.g. `40,120`)
  if (/^[+-]?\d+(?:\.\d+)?,[+-]?\d+(?:\.\d+)?$/.test(trimmed)) {
    return trimmed.split(',').map(Number);
  }

  return trimmed;
}

/**
 * Finds the index of the `=` separator in a `key=value` token outside quotes/brackets.
 */
function findKeyEqualsIndex(token: string): number {
  let quote: '"' | "'" | null = null;
  let depth = 0;
  for (let i = 0; i < token.length; i++) {
    const ch = token[i];
    if (quote) {
      if (ch === quote && token[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '[' || ch === '(') depth++;
    else if (ch === ']' || ch === ')') depth = Math.max(0, depth - 1);
    else if (ch === '=' && depth === 0) {
      return i;
    }
  }
  return -1;
}

function stripInlineComment(line: string): string {
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === quote && line[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i);
    }
    if (ch === '/' && line[i + 1] === '/' && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i);
    }
  }
  return line;
}

function parseCommandLine(
  rawLine: string,
  lineNumber: number
): { cmd: DslCommand; opensBlock: boolean } | null {
  let clean = stripInlineComment(rawLine).trim();
  if (!clean) return null;

  let opensBlock = false;
  if (clean.endsWith('{')) {
    opensBlock = true;
    clean = clean.slice(0, -1).trim();
  }

  // Handle `cmd(args...)` or `cmd args...` or `key=value` directives
  let name = '';
  let argSource = '';

  const callMatch = clean.match(/^([a-zA-Z_][\w-]*)\s*\(([\s\S]*)\)$/);
  if (callMatch) {
    name = callMatch[1];
    argSource = callMatch[2].trim();
  } else {
    const spaceMatch = clean.match(/^([a-zA-Z_][\w-]*)(?:\s+([\s\S]*))?$/);
    if (spaceMatch) {
      name = spaceMatch[1];
      argSource = (spaceMatch[2] ?? '').trim();
    } else {
      // Directive like `domain="physics"` without space
      const eqMatch = clean.match(/^([a-zA-Z_][\w-]*)\s*=\s*([\s\S]+)$/);
      if (!eqMatch) return null;
      name = eqMatch[1];
      argSource = eqMatch[2].trim();
    }
  }

  if (name.toLowerCase() === 'group') {
    opensBlock = true;
  }

  const args: DslValue[] = [];
  const kwargs: Record<string, DslValue> = {};

  if (argSource) {
    const tokens = splitTopLevelTokens(argSource);
    for (const tok of tokens) {
      const eqIdx = findKeyEqualsIndex(tok);
      if (eqIdx > 0) {
        const key = tok.slice(0, eqIdx).trim();
        const rawVal = tok.slice(eqIdx + 1).trim();
        if (/^[a-zA-Z_][\w-]*$/.test(key)) {
          kwargs[key] = parseDslValue(rawVal);
          continue;
        }
      }
      args.push(parseDslValue(tok));
    }
  }

  return {
    cmd: {
      name,
      line: lineNumber,
      args,
      kwargs,
      children: opensBlock ? [] : undefined,
    },
    opensBlock,
  };
}

function countDelimitersOutsideStrings(line: string): { parenDelta: number; bracketDelta: number } {
  let quote: '"' | "'" | null = null;
  let parenDelta = 0;
  let bracketDelta = 0;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === quote && line[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '(') parenDelta++;
    else if (ch === ')') parenDelta--;
    else if (ch === '[') bracketDelta++;
    else if (ch === ']') bracketDelta--;
  }

  return { parenDelta, bracketDelta };
}

interface LogicalStatement {
  line: number;
  text: string;
}

function collectLogicalStatements(script: string): LogicalStatement[] {
  const lines = script.replace(/\r\n?/g, '\n').split('\n');
  const statements: LogicalStatement[] = [];

  let parenDepth = 0;
  let bracketDepth = 0;
  let currentLine = 0;
  let currentText = '';

  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const stripped = stripInlineComment(lines[i]).trim();
    if (!stripped) continue;

    if (parenDepth === 0 && bracketDepth === 0) {
      if (stripped === '}' || stripped.toLowerCase() === 'end') {
        statements.push({ line: lineNo, text: stripped });
        continue;
      }
      currentLine = lineNo;
      currentText = stripped;
    } else {
      currentText = `${currentText} ${stripped}`;
    }

    const { parenDelta, bracketDelta } = countDelimitersOutsideStrings(stripped);
    parenDepth = Math.max(0, parenDepth + parenDelta);
    bracketDepth = Math.max(0, bracketDepth + bracketDelta);

    if (parenDepth === 0 && bracketDepth === 0 && currentText) {
      statements.push({ line: currentLine, text: currentText });
      currentText = '';
      currentLine = 0;
    }
  }

  if (currentText) {
    statements.push({ line: currentLine, text: currentText });
  }

  return statements;
}

const DOMAIN_ALIASES: Record<string, DiagramDomain> = {
  semiconductors: 'physics',
  semiconductor: 'physics',
  electronics: 'physics',
  biology: 'bio',
  chemistry: 'chem',
  mathematics: 'math',
  maths: 'math',
  architecture: 'arch',
  geology: 'geo',
  dataviz: 'data',
};

const SEPARATOR_RE = /^(-{3,}|={3,})$/;

/**
 * Parses a multi-diagram `.ad` document ("Markdown on steroids") into ordered
 * diagram blocks and optional document prose blocks (`section`, `heading`, `note`, `prose`).
 *
 * New diagram blocks start automatically when encountering `---` / `===` separators OR
 * a new top-level `domain` directive after drawing commands already exist in the current block.
 */
export function parseAdDocument(script: string): AdDocumentItem[] {
  const sourceLines = script.replace(/\r\n?/g, '\n').split('\n');
  const statements = collectLogicalStatements(script);
  const items: AdDocumentItem[] = [];

  interface ActiveBlock {
    parsed: ParsedAdScript;
    stack: DslCommand[][];
    inferredDomain?: DiagramDomain;
    hasContent: boolean;
    hasDrawCommands: boolean;
    startLine: number;
    endLine: number;
  }

  const createBlock = (startLine: number): ActiveBlock => {
    const parsed: ParsedAdScript = { commands: [], startLine, endLine: startLine };
    return {
      parsed,
      stack: [parsed.commands],
      hasContent: false,
      hasDrawCommands: false,
      startLine,
      endLine: startLine,
    };
  };

  let diagramIndex = 0;
  let active = createBlock(1);

  const flushActive = (endLineHint?: number) => {
    if (!active.hasContent && active.parsed.commands.length === 0) return;
    if (!active.parsed.domain && active.inferredDomain) {
      active.parsed.domain = active.inferredDomain;
    }
    const endLine = Math.max(active.startLine, endLineHint ?? active.endLine);
    active.parsed.startLine = active.startLine;
    active.parsed.endLine = endLine;
    diagramIndex++;
    items.push({
      kind: 'diagram',
      index: diagramIndex,
      parsed: active.parsed,
      rawSource: sourceLines.slice(active.startLine - 1, endLine).join('\n'),
      startLine: active.startLine,
      endLine,
    });
  };

  for (const stmt of statements) {
    const lineNo = stmt.line;
    const trimmed = stmt.text;
    if (!trimmed) continue;

    if (active.stack.length === 1 && SEPARATOR_RE.test(trimmed)) {
      flushActive(Math.max(active.startLine, lineNo - 1));
      items.push({
        kind: 'prose',
        prose: {
          kind: 'divider',
          text: '',
          line: lineNo,
        },
      });
      active = createBlock(Math.min(sourceLines.length, lineNo + 1));
      continue;
    }

    if (trimmed === '}' || trimmed.toLowerCase() === 'end') {
      if (active.stack.length > 1) {
        active.stack.pop();
      }
      active.endLine = Math.max(active.endLine, lineNo);
      continue;
    }

    const parsed = parseCommandLine(trimmed, lineNo);
    if (!parsed) continue;

    const { cmd, opensBlock } = parsed;
    const lower = cmd.name.toLowerCase();

const PROSE_DIRECTIVES = new Set<AdProseBlock['kind']>([
  'h1',
  'h2',
  'h3',
  'h4',
  'p',
  'divider',
  'section',
  'heading',
  'note',
  'prose',
]);

    if (active.stack.length === 1) {
      if (lower === 'divider' || lower === 'hr' || PROSE_DIRECTIVES.has(lower as AdProseBlock['kind'])) {
        if (active.hasDrawCommands || active.hasContent) {
          flushActive(Math.max(active.startLine, lineNo - 1));
          active = createBlock(Math.min(sourceLines.length, lineNo + 1));
        }
        if (lower === 'divider' || lower === 'hr') {
          items.push({
            kind: 'prose',
            prose: {
              kind: 'divider',
              text: '',
              line: lineNo,
            },
          });
        } else {
          const text = String(cmd.kwargs.text ?? cmd.kwargs[lower] ?? cmd.args[0] ?? '').trim();
          if (text) {
            items.push({
              kind: 'prose',
              prose: {
                kind: lower as AdProseBlock['kind'],
                text,
                line: lineNo,
              },
            });
          }
        }
        active.startLine = Math.min(sourceLines.length, lineNo + 1);
        active.endLine = active.startLine;
        continue;
      }

      if (lower === 'domain' && active.hasDrawCommands) {
        flushActive(Math.max(active.startLine, lineNo - 1));
        active = createBlock(lineNo);
      }

      if (lower === 'domain') {
        if (!active.hasContent && active.parsed.commands.length === 0) {
          active.startLine = lineNo;
        }
        active.hasContent = true;
        active.endLine = Math.max(active.endLine, lineNo);
        const rawDomain = String(cmd.kwargs.domain ?? cmd.args[0] ?? '').toLowerCase();
        const d = DOMAIN_ALIASES[rawDomain] ?? (rawDomain as DiagramDomain);
        if (VALID_DOMAINS.has(d)) active.parsed.domain = d;
        continue;
      }
      if (lower === 'theme') {
        if (!active.hasContent && active.parsed.commands.length === 0) active.startLine = lineNo;
        active.hasContent = true;
        active.endLine = Math.max(active.endLine, lineNo);
        const t = String(cmd.kwargs.theme ?? cmd.args[0] ?? '').trim();
        if (t) active.parsed.theme = t;
        continue;
      }
      if (lower === 'size' || lower === 'canvas') {
        if (!active.hasContent && active.parsed.commands.length === 0) active.startLine = lineNo;
        active.hasContent = true;
        active.endLine = Math.max(active.endLine, lineNo);
        const w = Number(cmd.kwargs.width ?? cmd.kwargs.w ?? cmd.args[0]);
        const h = Number(cmd.kwargs.height ?? cmd.kwargs.h ?? cmd.args[1]);
        if (Number.isFinite(w) && w > 0) active.parsed.width = w;
        if (Number.isFinite(h) && h > 0) active.parsed.height = h;
        continue;
      }
      if (lower === 'viewbox') {
        if (!active.hasContent && active.parsed.commands.length === 0) active.startLine = lineNo;
        active.hasContent = true;
        active.endLine = Math.max(active.endLine, lineNo);
        const w = Number(cmd.args[2] ?? cmd.args[0]);
        const h = Number(cmd.args[3] ?? cmd.args[1]);
        if (Number.isFinite(w) && w > 0) active.parsed.width = w;
        if (Number.isFinite(h) && h > 0) active.parsed.height = h;
        continue;
      }
      if (lower === 'padding') {
        if (!active.hasContent && active.parsed.commands.length === 0) active.startLine = lineNo;
        active.hasContent = true;
        active.endLine = Math.max(active.endLine, lineNo);
        const p = Number(cmd.args[0] ?? cmd.kwargs.padding);
        if (Number.isFinite(p) && p >= 0) active.parsed.padding = p;
        continue;
      }
      if (lower === 'title') {
        if (!active.hasContent && active.parsed.commands.length === 0) active.startLine = lineNo;
        active.hasContent = true;
        active.endLine = Math.max(active.endLine, lineNo);
        const title = String(cmd.kwargs.title ?? cmd.args[0] ?? '');
        if (title) active.parsed.title = title;
        continue;
      }
      if (lower === 'caption') {
        if (!active.hasContent && active.parsed.commands.length === 0) active.startLine = lineNo;
        active.hasContent = true;
        active.endLine = Math.max(active.endLine, lineNo);
        const caption = String(cmd.kwargs.caption ?? cmd.args[0] ?? '');
        if (caption) active.parsed.caption = caption;
        continue;
      }
      if (lower === 'align') {
        if (!active.hasContent && active.parsed.commands.length === 0) active.startLine = lineNo;
        active.hasContent = true;
        active.endLine = Math.max(active.endLine, lineNo);
        const a = String(cmd.kwargs.align ?? cmd.args[0] ?? '').toLowerCase();
        if (a === 'left' || a === 'right' || a === 'center') {
          active.parsed.align = a as DiagramAlignment;
        }
        continue;
      }
      if (lower === 'width') {
        if (!active.hasContent && active.parsed.commands.length === 0) active.startLine = lineNo;
        active.hasContent = true;
        active.endLine = Math.max(active.endLine, lineNo);
        const w = String(cmd.kwargs.width ?? cmd.args[0] ?? '').trim();
        if (w) active.parsed.figWidth = w;
        continue;
      }
      if (lower === 'direction') {
        if (!active.hasContent && active.parsed.commands.length === 0) active.startLine = lineNo;
        active.hasContent = true;
        active.endLine = Math.max(active.endLine, lineNo);
        const dir = String(cmd.args[0] ?? cmd.kwargs.direction ?? '').toUpperCase();
        if (dir === 'RIGHT' || dir === 'DOWN' || dir === 'LEFT' || dir === 'UP') {
          active.parsed.direction = dir;
        }
        continue;
      }
    }

    if (!active.hasContent && active.parsed.commands.length === 0) {
      active.startLine = lineNo;
    }
    active.hasContent = true;
    active.hasDrawCommands = true;
    active.endLine = Math.max(active.endLine, lineNo);

    if (!active.inferredDomain && DOMAIN_HINTS[lower]) {
      active.inferredDomain = DOMAIN_HINTS[lower];
    }

    active.stack[active.stack.length - 1].push(cmd);

    if (opensBlock && cmd.children) {
      active.stack.push(cmd.children);
    }
  }

  flushActive(sourceLines.length);
  return items;
}

/**
 * Parses a forgiving line-based `.ad` script (including multiline calls and arrays)
 * into structured commands and diagram metadata (returns the first diagram block
 * when the document contains multiple separated diagrams).
 */
export function parseAdScript(script: string): ParsedAdScript {
  const firstDiagram = parseAdDocument(script).find(
    (item): item is Extract<AdDocumentItem, { kind: 'diagram' }> => item.kind === 'diagram'
  );
  return firstDiagram ? firstDiagram.parsed : { commands: [] };
}
