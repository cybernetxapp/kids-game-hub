import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '@game-sdk';
import { Sound, type Sfx } from './audio/Sound';
import type { BattleDef } from './data/campaign';
import type { CosmeticSlot } from './data/cosmetics';
import { opponentById } from './data/opponents';
import { SPECIES_BY_ID } from './data/species';
import type { BattleResultSummary, BattleSetup } from './engine/battle';
import type { DerbyResult, DerbySetup } from './engine/derby';
import { buddySetup, climbSetup, derbySetup, noBattle, versusSetup } from './engine/modes';
import { applyBattle, buy, chooseSkill, equip, loadSave, markSeen, resetSkills, select, writeSave, type BattleInput, type BugSave, type Reward } from './progress/save';
import { AwardsScreen, HowToPlay, SettingsScreen } from './ui/Settings';
import { BattleScreen } from './ui/BattleScreen';
import { BookScreen } from './ui/Book';
import { BugDetail, BugsScreen } from './ui/Bugs';
import { DerbyScreen } from './ui/DerbyScreen';
import { MainMenu } from './ui/Menu';
import { ModesScreen, type ModeId, type ModePick } from './ui/Modes';
import { MapScreen } from './ui/Map';
import { ResultsScreen, type Outcome } from './ui/Results';
import { TrainingScreen, type TrainingPick } from './ui/Training';
import { WardrobeScreen } from './ui/Wardrobe';

/**
 * Bug Brawl: Backyard Champions.
 *
 * The React shell: menus, the championship map, the insect collection, wardrobe and shop, the
 * Bug Book, and the battle screen (a canvas driven by render/BattleRunner.ts). All progress is
 * saved per child through the hub after every reward, purchase or change.
 */

type ScreenId = 'menu' | 'modes' | 'derby' | 'map' | 'bugs' | 'bug' | 'wardrobe' | 'book' | 'training' | 'battle' | 'results' | 'settings' | 'awards';

interface PendingBattle {
  setup: BattleSetup;
  meta: Omit<BattleInput, 'summary' | 'id'>;
  def: BattleDef | null;
  training: TrainingPick | null;
  /** One of the other ways to play. */
  pick?: ModePick;
  names?: { buddy?: string; rival?: string };
}

export function BugBrawl({ sdk }: GameProps) {
  const [save, setSave] = useState<BugSave>(() => loadSave(sdk));
  const saveRef = useRef(save);
  const [screen, setScreen] = useState<ScreenId>('menu');
  const [bugId, setBugId] = useState<string | null>(null);
  const [wardrobeTab, setWardrobeTab] = useState<'wardrobe' | 'shop'>('wardrobe');
  const [bookFocus, setBookFocus] = useState<string | null>(null);
  const [battle, setBattle] = useState<PendingBattle | null>(null);
  const [race, setRace] = useState<{ setup: DerbySetup; pick: ModePick } | null>(null);
  const [modeOpen, setModeOpen] = useState<ModeId | null>(null);
  const [result, setResult] = useState<{ reward: Reward; battle: PendingBattle; outcome?: Outcome } | null>(null);
  const [howTo, setHowTo] = useState(false);
  const [hub, setHub] = useState(sdk.settings.get);
  const [paused, setPaused] = useState(sdk.lifecycle.isPaused());
  const soundRef = useRef<Sound | null>(null);
  if (!soundRef.current) soundRef.current = new Sound();
  const sound = soundRef.current;
  const battleSeq = useRef(0);

  useEffect(() => sdk.settings.subscribe(setHub), [sdk]);
  useEffect(() => {
    const a = sdk.lifecycle.onPause(() => {
      setPaused(true);
      sound.setPaused(true);
    });
    const b = sdk.lifecycle.onResume(() => {
      setPaused(false);
      sound.setPaused(false);
    });
    if (sdk.lifecycle.isPaused()) sound.setPaused(true);
    return () => {
      a();
      b();
    };
  }, [sdk, sound]);
  useEffect(() => () => sound.dispose(), [sound]);
  useEffect(() => {
    sound.setEnabled(hub.soundEnabled && save.soundOn, hub.musicEnabled && save.musicOn);
  }, [sound, hub.soundEnabled, hub.musicEnabled, save.soundOn, save.musicOn]);

  const commit = useCallback(
    (next: BugSave) => {
      if (next === saveRef.current) return;
      saveRef.current = next;
      setSave(next);
      writeSave(sdk, next);
    },
    [sdk],
  );

  const sfx = useCallback((s: Sfx) => sound.play(s), [sound]);
  const tap = useCallback(() => sound.play('tap'), [sound]);
  const go = useCallback(
    (s: ScreenId) => {
      tap();
      setScreen(s);
    },
    [tap],
  );

  /** Where My Bugs goes back to: the menu, or the screen that asked to change bug. */
  const [bugsFrom, setBugsFrom] = useState<ScreenId>('menu');
  const openBugs = (from: ScreenId) => {
    setBugsFrom(from);
    go('bugs');
  };

  // ---- Battles --------------------------------------------------------------------------------

  const startBattle = useCallback(
    (def: BattleDef | null, training: TrainingPick | null, easier = false) => {
      const s = saveRef.current;
      const ins = s.insects[s.selected];
      if (!ins) return;
      let waves: BattleSetup['waves'];
      let arena: string;
      let foes: { opp: string; level: number }[];
      if (def) {
        const drop = easier ? 3 : 0;
        waves = def.waves.map((w) => w.map((f) => ({ species: opponentById(f.opp).species, level: Math.max(1, f.level - drop), opponent: f.opp })));
        arena = def.arena;
        foes = def.waves.flat().map((f) => ({ opp: f.opp, level: Math.max(1, f.level - drop) }));
      } else if (training) {
        waves = [[{ species: opponentById(training.opp).species, level: training.level, opponent: training.opp }]];
        arena = training.arena;
        foes = [{ opp: training.opp, level: training.level }];
      } else return;
      const setup: BattleSetup = {
        arena,
        player: { species: s.selected, level: ins.level, tree: ins.tree, look: ins.look },
        waves,
        easy: s.easy,
        seed: (Math.random() * 1e9) >>> 0,
      };
      battleSeq.current++;
      setBattle({ setup, meta: { insect: s.selected, battle: def?.id ?? null, foes, waves: waves.length, easier }, def, training });
      setResult(null);
      sound.unlock();
      tap();
      setScreen('battle');
      if (!s.tutorialDone) setHowTo(true);
    },
    [sound, tap],
  );

  const startMode = useCallback(
    (pick: ModePick) => {
      const s = saveRef.current;
      const seed = (Math.random() * 1e9) >>> 0;
      battleSeq.current++;
      setResult(null);
      sound.unlock();
      tap();
      if (pick.mode === 'derby') {
        setRace({ setup: derbySetup(s, pick.track, seed), pick });
        setScreen('derby');
        return;
      }
      let setup: BattleSetup;
      let names: PendingBattle['names'];
      let insect = s.selected;
      if (pick.mode === 'buddies') {
        if (!s.insects[pick.buddy] || pick.buddy === s.selected) return;
        commit({ ...s, buddy: pick.buddy });
        setup = buddySetup(s, pick.buddy, seed);
        names = { buddy: shortName(pick.buddy) };
      } else if (pick.mode === 'versus') {
        setup = versusSetup(s, pick.one, pick.two, pick.arena, seed);
        names = { rival: shortName(pick.two) };
        if (s.insects[pick.one]) insect = pick.one;
      } else setup = climbSetup(s, seed);
      const foes = setup.waves.flat().map((f) => ({ opp: f.opponent!, level: f.level }));
      const meta: PendingBattle['meta'] = { insect, battle: null, foes, waves: Math.max(1, setup.waves.length) };
      if (pick.mode === 'buddies') meta.mode = { kind: 'buddies', buddy: pick.buddy };
      setBattle({ setup, meta, def: null, training: null, pick, names });
      setScreen('battle');
      if (!s.tutorialDone) setHowTo(true);
    },
    [commit, sound, tap],
  );

  const newId = () => `${Date.now().toString(36)}-${battleSeq.current}`;

  const onRaceEnd = useCallback(
    (rows: DerbyResult[]) => {
      if (!race) return;
      const s = saveRef.current;
      const place = rows.findIndex((r) => r.racer.isPlayer) + 1;
      const meta: PendingBattle['meta'] = { insect: s.selected, battle: null, foes: [], waves: 1, mode: { kind: 'derby', track: race.setup.track, place, score: rows[place - 1].score } };
      const applied = applyBattle(s, { ...meta, id: newId(), summary: noBattle(place === 1) });
      if (!applied) return;
      commit(applied.save);
      const outcome: Outcome = {
        title: ['You win the derby!', 'Second place!', 'Third place!', 'Great rolling!'][place - 1],
        line: '',
        again: 'Race again',
        table: rows.map((r) => ({ name: r.racer.isPlayer ? 'You' : r.racer.name, you: r.racer.isPlayer, size: r.size, bonus: r.bonus, score: r.score })),
      };
      setResult({ reward: applied.reward, battle: { setup: { arena: race.setup.track, player: { species: s.selected, level: 1 }, waves: [], easy: false, seed: 0 }, meta, def: null, training: null, pick: race.pick }, outcome });
      setScreen('results');
    },
    [race, commit],
  );

  const onBattleEnd = useCallback(
    (summary: BattleResultSummary) => {
      const b = battle;
      if (!b) return;
      const meta = { ...b.meta };
      if (b.pick?.mode === 'versus') meta.mode = { kind: 'versus', rival: b.pick.two };
      if (b.pick?.mode === 'climb') meta.mode = { kind: 'climb', leaf: summary.waves };
      const applied = applyBattle(saveRef.current, { ...meta, id: newId(), summary: b.pick?.mode === 'versus' ? noBattle(true) : summary });
      if (!applied) return;
      commit(applied.save);
      setResult({ reward: applied.reward, battle: { ...b, meta }, outcome: b.pick && outcomeOf(b.pick, summary) });
      setScreen('results');
    },
    [battle, commit],
  );

  const leaveBattle = useCallback(() => {
    tap();
    setBattle(null);
    setScreen(battle?.pick ? 'modes' : battle?.def ? 'map' : 'training');
  }, [battle, tap]);

  // ---- Collection, wardrobe, shop ---------------------------------------------------------------

  const openBug = (id: string) => {
    tap();
    setBugId(id);
    setScreen('bug');
    commit(markSeen(saveRef.current, id));
  };
  const chooseBug = (id: string) => {
    sfx('buzz');
    commit(select(saveRef.current, id));
  };
  const onBuy = (id: string): boolean => {
    const r = buy(saveRef.current, id);
    if (!r.ok) {
      sfx('nope');
      return false;
    }
    commit(r.save);
    sfx('buy');
    return true;
  };
  const onEquip = (insect: string, slot: CosmeticSlot, id: string | null) => {
    const next = equip(saveRef.current, insect, slot, id);
    if (next !== saveRef.current) {
      commit(next);
      tap();
    }
  };

  // Dev helpers for testing in the browser console.
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    (window as unknown as Record<string, unknown>).__bugBrawl = {
      save: () => saveRef.current,
      give: (tokens: number) => commit({ ...saveRef.current, tokens: saveRef.current.tokens + tokens, lifetimeTokens: saveRef.current.lifetimeTokens + tokens }),
      set: (patch: Partial<BugSave>) => commit({ ...saveRef.current, ...patch }),
    };
  }, [commit]);

  const calm = hub.reducedMotion;
  const s = save;

  return (
    <div className="bug-brawl" data-screen={screen} data-calm={calm ? 'true' : undefined} onPointerDownCapture={() => sound.unlock()} onContextMenu={(e) => e.preventDefault()}>
      {screen !== 'battle' && screen !== 'derby' && <MenuBackdrop calm={calm} />}
      {screen === 'menu' && (
        <MainMenu
          save={s}
          nickname={sdk.player.nickname}
          calm={calm}
          onPlay={() => go('map')}
          onModes={() => {
            setModeOpen(null);
            go('modes');
          }}
          onBugs={() => openBugs('menu')}
          onTraining={() => go('training')}
          onWardrobe={() => {
            setWardrobeTab('wardrobe');
            go('wardrobe');
          }}
          onShop={() => {
            setWardrobeTab('shop');
            go('wardrobe');
          }}
          onBook={() => {
            setBookFocus(null);
            go('book');
          }}
          onSettings={() => go('settings')}
          onAwards={() => go('awards')}
        />
      )}
      {screen === 'modes' && (
        <ModesScreen
          save={s}
          open={modeOpen}
          onOpen={(m) => {
            tap();
            setModeOpen(m);
          }}
          onBack={() => go('menu')}
          onStart={startMode}
          onChangeBug={() => openBugs('modes')}
        />
      )}
      {screen === 'derby' && race && (
        <DerbyScreen
          key={battleSeq.current}
          setup={race.setup}
          look={s.insects[race.setup.player]?.look}
          sound={sound}
          paused={paused}
          calm={calm}
          onEnd={onRaceEnd}
          onLeave={() => go('modes')}
          onError={(e) => sdk.reportError(e)}
        />
      )}
      {screen === 'map' && <MapScreen save={s} onBack={() => go('menu')} onFight={(b) => startBattle(b, null)} onChangeBug={() => openBugs('map')} />}
      {screen === 'bugs' && (
        <BugsScreen
          save={s}
          onBack={() => go(bugsFrom)}
          onOpen={openBug}
          onChoose={(id) => {
            chooseBug(id);
            if (bugsFrom !== 'menu') setScreen(bugsFrom); // straight back to the fight they were setting up
          }}
        />
      )}
      {screen === 'bug' && bugId && (
        <BugDetail
          save={s}
          id={bugId}
          calm={calm}
          onBack={() => go('bugs')}
          onChoose={() => chooseBug(bugId)}
          onSkill={(row, opt) => {
            commit(chooseSkill(saveRef.current, bugId, row, opt));
            sfx('shield');
          }}
          onResetSkills={() => {
            commit(resetSkills(saveRef.current, bugId));
            tap();
          }}
          onDressUp={() => {
            commit(select(saveRef.current, bugId));
            setWardrobeTab('wardrobe');
            go('wardrobe');
          }}
          onBook={() => {
            setBookFocus(bugId);
            go('book');
          }}
        />
      )}
      {screen === 'wardrobe' && <WardrobeScreen save={s} tab={wardrobeTab} onTab={(t) => { tap(); setWardrobeTab(t); }} calm={calm} onBack={() => go('menu')} onBuy={onBuy} onEquip={onEquip} onSelect={(id) => commit(select(saveRef.current, id))} />}
      {screen === 'book' && <BookScreen save={s} focus={bookFocus} onBack={() => go('menu')} calm={calm} />}
      {screen === 'training' && <TrainingScreen save={s} onBack={() => go('menu')} onStart={(pick) => startBattle(null, pick)} onChangeBug={() => openBugs('training')} />}
      {screen === 'settings' && (
        <SettingsScreen
          save={s}
          hubMusic={hub.musicEnabled}
          hubSound={hub.soundEnabled}
          onBack={() => go('menu')}
          onEasy={(v) => commit({ ...saveRef.current, easy: v })}
          onMusic={(v) => commit({ ...saveRef.current, musicOn: v })}
          onSound={(v) => commit({ ...saveRef.current, soundOn: v })}
          onHowTo={() => {
            tap();
            setHowTo(true);
          }}
        />
      )}
      {screen === 'awards' && <AwardsScreen save={s} onBack={() => go('menu')} />}
      {screen === 'battle' && battle && (
        <BattleScreen
          key={battleSeq.current}
          setup={battle.setup}
          sound={sound}
          paused={paused || howTo}
          calm={calm}
          names={battle.names}
          playerName={sdk.player.nickname && battle.pick?.mode !== 'versus' ? `${sdk.player.nickname}'s ${shortName(battle.setup.player.species)}` : shortName(battle.setup.player.species)}
          hint={battle.pick ? HINTS[battle.pick.mode] : battle.def?.hint}
          title={battle.pick ? TITLES[battle.pick.mode] : battle.def?.name ?? 'Training'}
          onEnd={onBattleEnd}
          onLeave={leaveBattle}
          onError={(e) => sdk.reportError(e)}
        />
      )}
      {screen === 'results' && result && (
        <ResultsScreen
          reward={result.reward}
          save={s}
          insect={result.battle.meta.insect}
          def={result.battle.def}
          foes={result.battle.meta.foes}
          outcome={result.outcome}
          calm={calm}
          sfx={sfx}
          onNext={(b) => startBattle(b, null)}
          onRetry={() => result.battle.pick ? startMode(result.battle.pick) : startBattle(result.battle.def, result.battle.training, result.battle.meta.easier)}
          onEasier={() => startBattle(result.battle.def, result.battle.training, true)}
          onMap={() => go(result.battle.pick ? 'modes' : result.battle.def ? 'map' : 'training')}
          onTryBug={(id) => {
            commit(markSeen(select(saveRef.current, id), id));
            setBugId(id);
            go('bug');
          }}
          onBook={(id) => {
            setBookFocus(id);
            go('book');
          }}
        />
      )}
      {howTo && (
        <HowToPlay
          onClose={() => {
            tap();
            setHowTo(false);
            if (!saveRef.current.tutorialDone) commit({ ...saveRef.current, tutorialDone: true });
          }}
        />
      )}
    </div>
  );
}

const TITLES = { buddies: 'Bug Buddies', versus: 'Two Players', climb: 'Beanstalk Climb', derby: 'Dung Ball Derby' };
const HINTS: Record<ModePick['mode'], string | undefined> = {
  buddies: 'Tap Swap any time to change bugs!',
  versus: undefined,
  climb: 'One quick fight on each leaf, then up you go. How high can you get?',
  derby: undefined,
};

/** How a match, climb or buddy battle went, in friendly words. */
function outcomeOf(pick: ModePick, sum: BattleResultSummary): Outcome {
  if (pick.mode === 'versus') return { title: `Player ${sum.win ? 1 : 2} wins!`, kind: 'Great match, both of you!', line: `${shortName(pick.one)} and ${shortName(pick.two)} had a brilliant match.`, species: sum.win ? pick.one : pick.two, again: 'Play again' };
  if (pick.mode === 'climb') return { title: `Leaf ${sum.waves}!`, kind: sum.waves > 1 ? `You climbed past ${sum.waves - 1} ${sum.waves === 2 ? 'leaf' : 'leaves'}.` : 'Every climb starts with the first leaf.', line: 'Your bug slid all the way down for a rest. Wheee!', again: 'Climb again' };
  return { title: sum.win ? 'Great teamwork!' : 'Nice try, buddies!', kind: sum.win ? undefined : 'Both bugs are having a rest. You still earned XP!', line: pick.mode === 'buddies' ? `Your ${shortName(pick.buddy)} earned XP too.` : '', again: sum.win ? 'Play again' : 'Try again' };
}

function shortName(species: string) {
  return SPECIES_BY_ID.get(species)?.name ?? species;
}

/** Soft animated garden behind the menus (pure CSS, calm when Calm Motion is on). */
function MenuBackdrop({ calm }: { calm: boolean }) {
  return (
    <div className={`bb-backdrop${calm ? ' is-calm' : ''}`} aria-hidden="true">
      <div className="bb-backdrop__sun" />
      <div className="bb-backdrop__hill bb-backdrop__hill--1" />
      <div className="bb-backdrop__hill bb-backdrop__hill--2" />
      <div className="bb-backdrop__grass" />
    </div>
  );
}
