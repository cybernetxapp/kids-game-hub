import { ABILITIES, ABILITY_BY_ID } from './abilities';
import { ACHIEVEMENTS } from './achievements';
import { ARENAS, ARENA_BY_ID } from './arenas';
import { BATTLES, TIERS, battlesInTier } from './campaign';
import { CLASSES, CLASS_IDS } from './classes';
import { COSMETICS, SLOTS } from './cosmetics';
import { OPPONENTS, OPPONENT_BY_ID } from './opponents';
import { PLAYABLE, SPECIES, SPECIES_BY_ID } from './species';

const INSECT_ORDERS = ['Coleoptera', 'Mantodea', 'Odonata', 'Hymenoptera', 'Orthoptera', 'Hemiptera', 'Lepidoptera', 'Phasmatodea', 'Neuroptera'];

describe('Bug Brawl content', () => {
  it('has at least six combat classes that play differently', () => {
    expect(CLASS_IDS.length).toBeGreaterThanOrEqual(6);
    const sig = (c: (typeof CLASSES)[keyof typeof CLASSES]) => `${c.basic.anim}|${c.basic.kind}|${c.heavy.kind}|${c.dodge.kind}|${c.movement.flying}`;
    // every class has a different combination of attack style, heavy attack, dodge and movement
    expect(new Set(CLASS_IDS.map((id) => sig(CLASSES[id]))).size).toBe(CLASS_IDS.length);
    // the tank is the toughest and slowest, the scout the fastest, the attacker hits most often
    const by = (k: 'hp' | 'speed' | 'atkSpeed' | 'def') => [...CLASS_IDS].sort((a, b) => CLASSES[b].base[k] - CLASSES[a].base[k]);
    expect(by('hp')[0]).toBe('tank');
    expect(by('def')[0]).toBe('tank');
    expect(by('speed')[0]).toBe('scout');
    expect(by('atkSpeed')[0]).toBe('attacker');
    expect(CLASSES.tank.dodge.kind).toBe('guard');
    expect(CLASSES.ranged.basic.kind).toBe('projectile');
    for (const id of CLASS_IDS) expect(CLASSES[id].tree.length).toBe(3);
  });

  it('has at least 12 playable insects, two or more per class, all real insects', () => {
    expect(PLAYABLE.length).toBeGreaterThanOrEqual(12);
    for (const c of CLASS_IDS) expect(PLAYABLE.filter((p) => p.cls === c).length).toBeGreaterThanOrEqual(2);
    for (const s of SPECIES) {
      expect(INSECT_ORDERS.some((o) => s.order.includes(o))).toBe(true);
      expect(s.name.toLowerCase()).not.toMatch(/\b(spider|scorpion|tick|mite)s?\b/);
    }
    expect(PLAYABLE.filter((p) => p.playable!.unlock.type === 'start')).toHaveLength(1);
  });

  it('gives every playable insect its own abilities and an unlock rule that can be met', () => {
    const pairs = new Set<string>();
    for (const sp of PLAYABLE) {
      const p = sp.playable!;
      for (const slot of ['special1', 'defense', 'special2'] as const) expect(ABILITY_BY_ID.has(p[slot])).toBe(true);
      expect(p.special1).not.toBe(p.special2);
      pairs.add(`${p.special1}+${p.special2}`);
      const u = p.unlock;
      if (u.type === 'boss') expect(OPPONENT_BY_ID.get(u.boss)?.phases).toBeTruthy();
      if (u.type === 'tier') expect(u.tier).toBeLessThanOrEqual(TIERS.length);
    }
    expect(pairs.size).toBe(PLAYABLE.length);
  });

  it('has artwork from six different body plans and real facts for every species', () => {
    expect(new Set(SPECIES.map((s) => s.art.plan)).size).toBe(6);
    for (const s of SPECIES) {
      expect(s.facts.length).toBeGreaterThanOrEqual(3);
      expect(s.description.length).toBeGreaterThan(20);
      expect(s.sci.length).toBeGreaterThan(3);
    }
    const looks = new Set(PLAYABLE.map((s) => JSON.stringify(s.art)));
    expect(looks.size).toBe(PLAYABLE.length);
  });

  it('has at least 18 opponents and 5 champions with phases', () => {
    const real = OPPONENTS.filter((o) => o.personality !== 'dummy');
    expect(real.length).toBeGreaterThanOrEqual(18 + 5);
    const bosses = real.filter((o) => o.phases);
    expect(bosses.length).toBeGreaterThanOrEqual(5);
    for (const b of bosses) {
      expect(b.phases!.length).toBeGreaterThanOrEqual(2);
      expect(SPECIES_BY_ID.get(b.species)!.size).toBeGreaterThan(1.5);
      for (const ph of b.phases!) for (const a of ph.abilities) expect(ABILITY_BY_ID.has(a)).toBe(true);
    }
    for (const o of real) {
      expect(SPECIES_BY_ID.has(o.species)).toBe(true);
      for (const a of o.abilities) expect(ABILITY_BY_ID.has(a)).toBe(true);
    }
    // every AI personality is used
    expect(new Set(real.map((o) => o.personality))).toEqual(new Set(['aggressive', 'defensive', 'evasive', 'heavy', 'ranged', 'support']));
  });

  it('has eight arenas and a nine-tier campaign where opponents grow bigger and stronger', () => {
    expect(ARENAS).toHaveLength(8);
    expect(TIERS).toHaveLength(9);
    for (const b of BATTLES) {
      expect(ARENA_BY_ID.has(b.arena)).toBe(true);
      for (const f of b.waves.flat()) expect(OPPONENT_BY_ID.has(f.opp)).toBe(true);
    }
    for (const t of TIERS) expect(battlesInTier(t.tier).length).toBeGreaterThanOrEqual(5);
    // every tier from 2 ends with its champion
    for (let t = 2; t <= 9; t++) expect(battlesInTier(t).slice(-1)[0].boss).toBe(true);
    // levels never go down along the campaign (per tier's strongest opponent)
    const maxLevel = (t: number) => Math.max(...battlesInTier(t).flatMap((b) => b.waves.flat().map((f) => f.level)));
    for (let t = 2; t <= 9; t++) expect(maxLevel(t)).toBeGreaterThan(maxLevel(t - 1));
    // the opponents met in the first tier are small, the last champion enormous
    const sizes = battlesInTier(1).flatMap((b) => b.waves.flat().map((f) => SPECIES_BY_ID.get(OPPONENT_BY_ID.get(f.opp)!.species)!.size));
    expect(Math.max(...sizes)).toBeLessThan(1);
    expect(SPECIES_BY_ID.get('ancient-rhino')!.size).toBeGreaterThan(2);
  });

  it('has valid, unique ids everywhere', () => {
    const unique = (xs: string[]) => expect(new Set(xs).size).toBe(xs.length);
    unique(SPECIES.map((s) => s.id));
    unique(ABILITIES.map((a) => a.id));
    unique(OPPONENTS.map((o) => o.id));
    unique(BATTLES.map((b) => b.id));
    unique(COSMETICS.map((c) => c.id));
    unique(ACHIEVEMENTS.map((a) => a.id));
  });

  it('has cosmetics in every slot, with no real-money prices and anatomy-aware fits', () => {
    for (const s of SLOTS) expect(COSMETICS.filter((c) => c.slot === s.id).length).toBeGreaterThanOrEqual(3);
    for (const c of COSMETICS) {
      if (c.unlock.type === 'shop') expect(c.unlock.price).toBeGreaterThan(0);
      if (c.unlock.type === 'boss') expect(OPPONENT_BY_ID.get(c.unlock.boss)?.phases).toBeTruthy();
      if (c.unlock.type === 'achievement') expect(ACHIEVEMENTS.some((a) => a.id === (c.unlock as { id: string }).id)).toBe(true);
    }
    // wing colours only for winged insects; shell stickers only for shelled ones
    expect(COSMETICS.filter((c) => c.slot === 'wings').every((c) => c.plans && !c.plans.includes('beetle') && !c.plans.includes('ant'))).toBe(true);
    expect(COSMETICS.find((c) => c.id === 'back-stickers')!.plans).toEqual(['beetle', 'ant']);
  });
});
