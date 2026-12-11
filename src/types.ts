export type DiagramDomain = 'core' | 'physics' | 'math' | 'chem' | 'bio' | 'arch' | 'data' | 'geo';

export type DiagramAlignment = 'left' | 'right' | 'center';

export type ThemeName = 'default' | 'light' | 'dark' | 'blueprint' | 'paper';

export interface Point2D {
  x: number;
  y: number;
}

export type PointInput = [number, number] | Point2D;

export interface FenceMeta {
  align: DiagramAlignment;
  width?: string;
  caption?: string;
  theme?: ThemeName | string;
  domain?: DiagramDomain;
  className?: string;
  title?: string;
  raw: string;
}

export interface ThemeTokens {
  name: string;
  fg: string;
  bg: string;
  accent: string;
  accentSecondary: string;
  muted: string;
  surface: string;
  border: string;
  grid: string;
  danger: string;
  success: string;
  warning: string;
  fontFamily: string;
  monoFamily: string;
}

export interface RenderOptions {
  width?: number;
  height?: number;
  padding?: number;
  theme?: ThemeName | string;
  domain?: DiagramDomain;
  title?: string;
  idSeed?: string;
  meta?: Partial<FenceMeta>;
}

export interface RenderResult {
  svg: string;
  html: string;
  width: number;
  height: number;
  domain: DiagramDomain;
  theme: string;
  idPrefix: string;
  meta: FenceMeta;
}

export type DslValue =
  | string
  | number
  | boolean
  | null
  | DslValue[];

export interface DslCommand {
  name: string;
  line: number;
  args: DslValue[];
  kwargs: Record<string, DslValue>;
  children?: DslCommand[];
}

export interface AdProseBlock {
  kind: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'divider' | 'heading' | 'section' | 'note' | 'prose';
  text: string;
  line: number;
}

export interface ParsedAdScript {
  domain?: DiagramDomain;
  theme?: string;
  width?: number;
  height?: number;
  padding?: number;
  title?: string;
  caption?: string;
  align?: DiagramAlignment;
  figWidth?: string;
  direction?: 'RIGHT' | 'DOWN' | 'LEFT' | 'UP';
  commands: DslCommand[];
  startLine?: number;
  endLine?: number;
}

export type AdDocumentItem =
  | {
      kind: 'prose';
      prose: AdProseBlock;
    }
  | {
      kind: 'diagram';
      index: number;
      parsed: ParsedAdScript;
      rawSource: string;
      startLine: number;
      endLine: number;
    };

export interface RenderDocumentItem {
  kind: 'prose' | 'diagram';
  index?: number;
  prose?: AdProseBlock;
  result?: RenderResult;
  title?: string;
  caption?: string;
  startLine?: number;
  endLine?: number;
}
