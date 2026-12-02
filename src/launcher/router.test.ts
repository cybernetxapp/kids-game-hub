import { parseRoute, routeToHash } from './router';

describe('router', () => {
  it.each([
    ['', { name: 'home' }],
    ['#/', { name: 'home' }],
    ['#/unknown', { name: 'home' }],
    ['#/play/shape-sorter', { name: 'play', gameId: 'shape-sorter' }],
    ['#/play/', { name: 'home' }],
    ['#/grown-ups', { name: 'parent' }],
    ['#/fun', { name: 'library', section: 'fun' }],
    ['#/learning/', { name: 'library', section: 'learning' }],
  ])('parses %s', (hash, route) => {
    expect(parseRoute(hash)).toEqual(route);
  });

  it('round-trips routes', () => {
    for (const r of [
      { name: 'home' },
      { name: 'parent' },
      { name: 'play', gameId: 'a-b' },
      { name: 'library', section: 'learning' },
    ] as const) {
      expect(parseRoute(routeToHash(r))).toEqual(r);
    }
  });
});
