import { BATTLE_BY_ID, type BattleDef } from '../data/campaign';
import { opponentById } from '../data/opponents';
import { Battle, type BattleSetup, type FighterSetup } from './battle';
import type { TreeChoices } from './rules';

/**
 * Headless battles for tests and balancing: the player's insect is driven by the same AI the
 * opponents use, at a chosen skill. A whole battle runs in a few milliseconds.
 */

export function wavesFor(def: BattleDef): FighterSetup[][] {
  return def.waves.map((w) => w.map((foe) => ({ species: opponentById(foe.opp).species, level: foe.level, opponent: foe.opp })));
}

export function setupFor(battleId: string, species: string, level: number, o: { easy?: boolean; seed?: number; skill?: number; tree?: TreeChoices } = {}): BattleSetup {
  const def = BATTLE_BY_ID.get(battleId);
  if (!def) throw new Error(`Unknown battle ${battleId}`);
  return {
    arena: def.arena,
    player: { species, level, tree: o.tree },
    waves: wavesFor(def),
    easy: !!o.easy,
    seed: o.seed ?? 1,
    autoplay: true,
    autoSkill: o.skill ?? 0.7,
  };
}

export interface SimResult {
  win: boolean;
  time: number;
  hpLeft: number;
  finished: boolean;
}

export function simulate(setup: BattleSetup, maxSeconds = 360): SimResult {
  const b = new Battle(setup);
  const steps = Math.round(maxSeconds * 60);
  for (let i = 0; i < steps && b.phase !== 'end'; i++) {
    b.step();
    b.events.length = 0;
  }
  return { win: !!b.result?.win, time: b.stats.time, hpLeft: b.result?.hpLeft ?? b.player.hp / b.player.maxHp, finished: b.phase === 'end' };
}
