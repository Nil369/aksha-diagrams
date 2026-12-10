import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  parseDiagram,
  renderDiagram,
  renderDiagramSync,
  validateDiagram,
} from '../src/index.js';
import {
  getCodeActions,
  getCompletions,
  getHoverInfo,
  getSignatureHelp,
  LANGUAGE_SPEC,
  PRIMITIVE_BY_NAME,
} from '../src/language/index.js';

describe('Official .ad Language Specification Parity', () => {
  it('covers every DSL command implemented in src/core/renderer.ts', () => {
    const rendererSrc = readFileSync(resolve('src/core/renderer.ts'), 'utf8');
    const caseMatches = [...rendererSrc.matchAll(/^\s*case\s+'([a-z0-9]+)':/gm)].map((m) => m[1]);
    expect(caseMatches.length).toBeGreaterThan(100);

    const missing = caseMatches.filter((cmd) => !PRIMITIVE_BY_NAME.has(cmd.toLowerCase()));
    expect(missing).toEqual([]);
  });

  it('has valid TextMate grammar and snippet files in language/', () => {
    const tm = JSON.parse(readFileSync(resolve('language/grammar/aksha-diagrams.tmLanguage.json'), 'utf8'));
    expect(tm.scopeName).toBe('source.ad');
    expect(tm.fileTypes).toContain('ad');
    expect(tm.repository.primitives).toBeDefined();
    expect(tm.repository.directives).toBeDefined();
    expect(tm.repository.strings).toBeDefined();

    const snippets = JSON.parse(readFileSync(resolve('language/snippets/aksha-diagrams.json'), 'utf8'));
    expect(Object.keys(snippets).length).toBeGreaterThan(100);
    expect(snippets['Physics: Harmonic Oscillator Template']).toBeDefined();
    expect(snippets['Chemistry: Reaction Scheme Template']).toBeDefined();
    expect(snippets['Architecture: ELK System Diagram Template']).toBeDefined();
  });

  it('supports parseDiagram, renderDiagram, and renderDiagramSync across domains', async () => {
    const script = `
      # Comment line
      domain physics
      size 520 260
      theme blueprint
      wall(40, 50, 160, orientation="vertical")
      spring(from=[40, 130], to=[210, 130], coils=9, label="$k$")
      mass(210, 96, 86, 68, label="$m$")
      vector([296, 130], [420, 130], label="$F = -kx$", color="#ef4444")
    `;

    const parsed = parseDiagram(script);
    expect(parsed.domain).toBe('physics');
    expect(parsed.commands).toHaveLength(4);

    const diags = validateDiagram(script);
    expect(diags).toEqual([]);

    const resAsync = await renderDiagram(script);
    expect(resAsync.svg).toContain('<svg');
    expect(resAsync.domain).toBe('physics');

    const resSync = renderDiagramSync(script);
    expect(resSync.svg).toContain('<svg');
  });
});

describe('DSL Diagnostics & Validation (validateDiagram)', () => {
  it('accepts valid multiline calls, multiline arrays, groups, math expressions, booleans, null, and comments', () => {
    const valid = `
      domain math
      size 600 360
      padding 24
      axes(x=[-4, 4], y=[-2, 2], grid=true)
      plot("exp(-0.2*x) * sin(2*x)", color="#2563eb") // inline comment
      group(x=10, y=10, rotate=5) {
        rect(0, 0, 80, 40, rx=6, label="Box")
        circle(40, 20, 10)
      }
    `;
    expect(validateDiagram(valid)).toEqual([]);

    const multilineOscillator = `domain physics
size 500 260

wall(40, 50, 160, orientation="vertical")

spring(
  from=[40, 130],
  to=[210, 130],
  coils=9,
  label="$k$"
)

mass(
  210, 96, 86, 68,
  label="$m$"
)

vector(
  [296, 130],
  [420, 130],
  label="$F = -kx$",
  color="#44b9ef"
)`;
    expect(validateDiagram(multilineOscillator)).toEqual([]);
    const parsedMulti = parseDiagram(multilineOscillator);
    expect(parsedMulti.commands).toHaveLength(4);
    expect(parsedMulti.commands[1].name).toBe('spring');
    expect(parsedMulti.commands[1].kwargs.coils).toBe(9);
    expect(parsedMulti.commands[3].kwargs.color).toBe('#44b9ef');

    // Multiline completion, hover, and signature help inside spring( ... )
    const multiCompletions = getCompletions(multilineOscillator, 7, 2).map((c) => c.label);
    expect(multiCompletions).toContain('amplitude');
    const multiHover = getHoverInfo(multilineOscillator, 6, 3);
    expect(multiHover?.contents).toContain('spring.from');
    const multiSig = getSignatureHelp(multilineOscillator, 13, 12);
    expect(multiSig?.label).toContain('mass(');
    expect(multiSig?.activeParameter).toBe(2);
  });

  it('detects invalid directives, unknown commands, invalid parameters, type mismatches, and unclosed blocks', () => {
    const broken = [
      'domain physic',
      'theme neon',
      'direction DIAGONAL',
      'size -10 200',
      'padding -5',
      'sprng(from=[40, 120], to=[180, 120])',
      'spring(from=123, coills=8)',
      'diode([0, 0], [100, 0], type="schottky")',
      'group(x=10) {',
      '  rect(0, 0, 50, 50',
      '  text(10, 10, "unclosed)',
    ].join('\n');

    const diags = validateDiagram(broken);
    const codes = new Set(diags.map((d) => d.code));

    expect(codes.has('INVALID_DOMAIN')).toBe(true);
    expect(codes.has('UNKNOWN_THEME')).toBe(true);
    expect(codes.has('INVALID_DIRECTION')).toBe(true);
    expect(codes.has('INVALID_SIZE')).toBe(true);
    expect(codes.has('INVALID_PADDING')).toBe(true);
    expect(codes.has('UNKNOWN_COMMAND')).toBe(true);
    expect(codes.has('UNKNOWN_PARAMETER')).toBe(true);
    expect(codes.has('INVALID_VALUE_TYPE')).toBe(true);
    expect(codes.has('INVALID_ENUM_VALUE')).toBe(true);
    expect(codes.has('UNCLOSED_BLOCK')).toBe(true);
    expect(codes.has('UNCLOSED_CALL')).toBe(true);
    expect(codes.has('UNCLOSED_STRING')).toBe(true);

    const actions = getCodeActions(broken, diags);
    expect(actions.some((a) => a.replacement === 'physics')).toBe(true);
    expect(actions.some((a) => a.replacement === 'spring')).toBe(true);
    expect(actions.some((a) => a.replacement === 'coils')).toBe(true);
    expect(actions.some((a) => a.replacement === '\n}')).toBe(true);
  });

  it('detects malformed arrays and unmatched closing braces', () => {
    const diags = validateDiagram('barChart(categories=[1, , 2])\n}');
    const codes = new Set(diags.map((d) => d.code));
    expect(codes.has('MALFORMED_ARRAY')).toBe(true);
    expect(codes.has('UNEXPECTED_BLOCK_END')).toBe(true);
  });
});

describe('Context-Aware Completions, Hover & Signature Help', () => {
  it('completes domain names after `domain `', () => {
    const items = getCompletions('domain ', 0, 7);
    const labels = items.map((i) => i.label);
    expect(labels).toContain('physics');
    expect(labels).toContain('chem');
    expect(labels).toContain('arch');
  });

  it('completes parameters inside `spring(` and enum values after `diode(type=`', () => {
    const springParams = getCompletions('spring(', 0, 7).map((i) => i.label);
    expect(springParams).toEqual(expect.arrayContaining(['from', 'to', 'coils', 'amplitude', 'label']));

    const diodeTypes = getCompletions('diode([0,0], [100,0], type=', 0, 27).map((i) => i.label);
    expect(diodeTypes).toEqual(expect.arrayContaining(['"pn"', '"zener"', '"led"', '"photodiode"']));
  });

  it('prioritizes active domain primitives at statement level', () => {
    const items = getCompletions('domain chem\n', 1, 0);
    const mol = items.find((i) => i.label === 'molecule');
    const wall = items.find((i) => i.label === 'wall');
    expect(mol?.sortPriority?.startsWith('1_')).toBe(true);
    expect(wall?.sortPriority?.startsWith('2_')).toBe(true);
  });

  it('returns hover documentation and signature help', () => {
    const src = 'spring(from=[40, 120], to=[180, 120], coils=9)';
    const hoverPrim = getHoverInfo(src, 0, 2);
    expect(hoverPrim?.contents).toContain('spring(');
    expect(hoverPrim?.contents).toContain('physics');

    const hoverParam = getHoverInfo(src, 0, 8);
    expect(hoverParam?.contents).toContain('spring.from');

    const sig = getSignatureHelp('spring([40, 120], ', 0, 18);
    expect(sig?.label).toContain('spring(');
    expect(sig?.activeParameter).toBe(1);
    expect(LANGUAGE_SPEC.domains.length).toBe(8);
  });
});
