import { BUILDINGS, HABITAT_COSTS } from './buildings';
import { DECORATIONS } from './decorations';
import { RARITIES, SPECIES } from './dragons';
import { ELEMENTS, HABITATS } from './elements';
import { ISLANDS, WORLD_H } from './islands';
import { TERRAIN_BELOW } from '../render/terrain';
import { QUESTS } from './quests';
import { FOODS, RESOURCE_IDS } from './resources';
import { STORIES } from './stories';

describe('Lost Dragon Island data', () => {
  it('has at least 20 distinct dragon species across every element and rarity', () => {
    expect(SPECIES.length).toBeGreaterThanOrEqual(20);
    expect(new Set(SPECIES.map((s) => s.id)).size).toBe(SPECIES.length);
    expect(new Set(SPECIES.map((s) => s.name)).size).toBe(SPECIES.length);
    for (const e of ELEMENTS) expect(SPECIES.some((s) => s.element === e.id)).toBe(true);
    for (const r of RARITIES) expect(SPECIES.some((s) => s.rarity === r.id)).toBe(true);
  });

  it('gives every species a genuinely different look (no two share the same body plan and colours)', () => {
    const looks = SPECIES.map((s) => JSON.stringify([s.art.body, s.art.head, s.art.horns, s.art.wings, s.art.tail, s.art.back, s.art.colors.body]));
    expect(new Set(looks).size).toBe(SPECIES.length);
    for (const s of SPECIES) expect(s.names.length).toBeGreaterThanOrEqual(3);
  });

  it('makes every cave and monument species reachable from a cave or monument', () => {
    for (const s of SPECIES.filter((x) => x.source === 'cave' || x.source === 'monument')) {
      const found = ISLANDS.some((i) => i.sites.some((site) => (site.kind === 'cave' || site.kind === 'building') && site.reward?.eggs?.some((e) => e.species === s.id)));
      expect(found, `${s.id} has no cave/monument`).toBe(true);
    }
  });

  it('has a habitat for every element and costs for every habitat level', () => {
    for (const e of ELEMENTS) expect(HABITATS.some((h) => h.elements.includes(e.id))).toBe(true);
    for (const h of HABITATS) expect(HABITAT_COSTS[h.type]).toHaveLength(3);
  });

  it('asks for exactly every species in the last collecting quest', () => {
    expect(QUESTS.find((q) => q.id === 'speciesAll')!.goal).toEqual({ type: 'species', count: SPECIES.length });
  });

  it('keeps every plot, building and cave on its own land, and rainbows between islands', () => {
    for (const island of ISLANDS) {
      for (const s of island.sites) {
        const onLand = island.regions[s.region].circles.some(([x, y, r]) => Math.hypot(s.x - x, (s.y - y) / 0.92) <= r + (island.theme.floating ? 0 : 22));
        if (s.kind === 'obstacle') {
          if (s.style === 'rainbow') expect(s.span, s.id).toBeDefined();
        } else if (s.kind !== 'building' || s.building !== 'harbour') expect(onLand, `${island.id}/${s.id}`).toBe(true);
      }
    }
  });

  it('leaves room below every island for its cliffs or floating rock', () => {
    for (const island of ISLANDS) {
      for (const r of island.regions) {
        const size = Math.max(...r.circles.map((c) => c[2]));
        for (const [, y, rad] of r.circles) {
          const under = island.theme.floating ? 8 + (46 + size * 0.62) * (rad / size) : 34 + 18;
          expect(y + rad * 0.92 + under, `${island.id}/${r.name}`).toBeLessThan(WORLD_H + TERRAIN_BELOW);
        }
      }
    }
  });

  it('defines the islands with unique sites, valid regions and paths', () => {
    expect(ISLANDS.length).toBeGreaterThanOrEqual(3);
    for (const island of ISLANDS) {
      const ids = island.sites.map((s) => s.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const s of island.sites) {
        expect(s.region).toBeLessThan(island.regions.length);
        if (s.kind === 'obstacle') expect(s.unlocks).toBeLessThan(island.regions.length);
        if (s.kind === 'building') expect(BUILDINGS[s.building]).toBeDefined();
      }
      for (const [a, b] of island.paths) {
        expect(ids).toContain(a);
        expect(ids).toContain(b);
      }
      // every region beyond the first is opened by an obstacle
      for (let r = 1; r < island.regions.length; r++) expect(island.sites.some((s) => s.kind === 'obstacle' && s.unlocks === r)).toBe(true);
      // each island has a monument with a legendary
      expect(island.sites.some((s) => s.kind === 'building' && s.building === 'monument')).toBe(true);
    }
    expect(new Set(ISLANDS.map((i) => i.resource).filter(Boolean)).size).toBe(3);
  });

  it('keeps quests pointing at real places', () => {
    expect(new Set(QUESTS.map((q) => q.id)).size).toBe(QUESTS.length);
    for (const q of QUESTS) {
      const g = q.goal;
      if (g.type === 'restore' || g.type === 'clear') {
        const island = ISLANDS.find((i) => i.id === (g.island ?? 'lost'))!;
        expect(island.sites.some((s) => s.id === g.site), `${q.id} -> ${g.site}`).toBe(true);
      }
      if (q.focus) expect(ISLANDS.find((i) => i.id === (q.island ?? 'lost'))!.sites.some((s) => s.id === q.focus)).toBe(true);
    }
  });

  it('only uses known resources, foods and decorations', () => {
    const all = [
      ...Object.values(BUILDINGS).flatMap((b) => b.levels.map((l) => l.cost)),
      ...Object.values(HABITAT_COSTS).flat(),
      ...DECORATIONS.map((d) => d.cost),
      ...QUESTS.map((q) => q.reward.bag ?? {}),
    ];
    for (const bag of all) for (const k of Object.keys(bag)) expect(RESOURCE_IDS).toContain(k);
    for (const f of FOODS) expect(f.growSeconds).toBeLessThanOrEqual(60);
    for (const q of QUESTS) for (const d of q.reward.decor ?? []) expect(DECORATIONS.some((x) => x.id === d)).toBe(true);
  });

  it('has a story for every legendary and island arrival', () => {
    for (const s of SPECIES.filter((x) => x.rarity === 'legendary')) expect(STORIES[`legend-${s.id}`]).toBeDefined();
    for (const i of ISLANDS.filter((x) => x.id !== 'lost')) expect(STORIES[`arrive-${i.id}`]).toBeDefined();
  });
});
