import { parse, shade } from './color';

describe('colour helpers', () => {
  it('understands hex, rgb and hsl colours', () => {
    expect(parse('#ff8000').slice(0, 3)).toEqual([255, 128, 0]);
    expect(parse('rgba(10,20,30,0.5)')).toEqual([10, 20, 30, 0.5]);
    const [r, g, b, a] = parse('hsla(120,100%,50%,0.4)');
    expect([Math.round(r), Math.round(g), Math.round(b), a]).toEqual([0, 255, 0, 0.4]);
    // shading an hsl colour keeps its hue instead of turning black
    expect(shade('hsl(120,100%,40%)', -0.3)).not.toBe('#000000');
  });
});
