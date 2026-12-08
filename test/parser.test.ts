import { describe, expect, it } from 'vitest';
import { parseAdScript, parseFenceMeta, wrapFigure } from '../src/index.js';

describe('Fence Metadata Parser & Layout Wrapper', () => {
  it('parses right alignment, percentage width, and quoted caption', () => {
    const meta = parseFenceMeta('right width="45%" caption="Fig 1: Harmonic Oscillator"');
    expect(meta.align).toBe('right');
    expect(meta.width).toBe('45%');
    expect(meta.caption).toBe('Fig 1: Harmonic Oscillator');
  });

  it('parses left alignment and pixel width', () => {
    const meta = parseFenceMeta('left width="280px"');
    expect(meta.align).toBe('left');
    expect(meta.width).toBe('280px');
    expect(meta.caption).toBeUndefined();
  });

  it('parses center alignment and theme', () => {
    const meta = parseFenceMeta('center theme="blueprint"');
    expect(meta.align).toBe('center');
    expect(meta.theme).toBe('blueprint');
  });

  it('defaults to center alignment on empty metadata', () => {
    const meta = parseFenceMeta('');
    expect(meta.align).toBe('center');
  });

  it('wraps SVG inside figure with alignment class, width style, and escaped figcaption', () => {
    const meta = parseFenceMeta('right width="45%" caption="Fig 1: A & B <test>"');
    const html = wrapFigure('<svg viewBox="0 0 100 100"></svg>', meta);
    expect(html).toContain('<figure class="ad-figure ad-align-right" style="width: 45%">');
    expect(html).toContain('<figcaption class="ad-caption">Fig 1: A &amp; B &lt;test&gt;</figcaption>');
    expect(html).toContain('</figure>');
  });
});

describe('DSL Parser (parseAdScript)', () => {
  it('parses function-call and space-separated syntax with mixed args/kwargs', () => {
    const parsed = parseAdScript(`
      # Comment line
      domain physics
      size 520 300
      theme blueprint
      spring(from=[40, 120], to=[180, 120], coils=9)
      mass 200 95 70 50 label="$m$"
    `);

    expect(parsed.domain).toBe('physics');
    expect(parsed.width).toBe(520);
    expect(parsed.height).toBe(300);
    expect(parsed.theme).toBe('blueprint');
    expect(parsed.commands).toHaveLength(2);
    expect(parsed.commands[0].name).toBe('spring');
    expect(parsed.commands[0].kwargs.from).toEqual([40, 120]);
    expect(parsed.commands[0].kwargs.to).toEqual([180, 120]);
    expect(parsed.commands[0].kwargs.coils).toBe(9);
    expect(parsed.commands[1].name).toBe('mass');
    expect(parsed.commands[1].args).toEqual([200, 95, 70, 50]);
    expect(parsed.commands[1].kwargs.label).toBe('$m$');
  });

  it('supports nested group blocks with braces or end keyword', () => {
    const parsed = parseAdScript(`
      group(x=50, y=30) {
        rect(0, 0, 80, 40, label="Inner")
        circle(40, 20, 10)
      }
      line(0, 0, 100, 100)
    `);

    expect(parsed.commands).toHaveLength(2);
    expect(parsed.commands[0].name).toBe('group');
    expect(parsed.commands[0].children).toHaveLength(2);
    expect(parsed.commands[0].children?.[0].name).toBe('rect');
    expect(parsed.commands[0].children?.[1].name).toBe('circle');
    expect(parsed.commands[1].name).toBe('line');
  });

  it('auto-infers domain from commands when domain directive is omitted', () => {
    expect(parseAdScript('molecule("CCO", 100, 100)').domain).toBe('chem');
    expect(parseAdScript('axes(x=[-2,2], y=[-2,2])\nplot("x^2")').domain).toBe('math');
    expect(parseAdScript('bilayer([0,50], [200,50])').domain).toBe('bio');
    expect(parseAdScript('node("a", "API")\nedge("a", "b")').domain).toBe('arch');
    expect(parseAdScript('barChart(categories=["Q1","Q2"], series=[["A",10,20]])').domain).toBe('data');
    expect(parseAdScript('fault(type="normal")').domain).toBe('geo');
  });
});
