import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { GameProps } from '@game-sdk';
import { SafariAudio } from './audio/voice';
import { ENV_BY_ID, envOfLetter } from './data/environments';
import { letter as getLetter, LETTER_BY_ID } from './data/letters';
import type { ActivityStep } from './data/missions';
import { PHONICS_STAGES } from './data/sequence';
import { recordConfusion, recordSkill } from './engine/mastery';
import { buildMissionSteps, buildPracticeSteps, buildTrailSteps, canPractise } from './engine/planner';
import { completeMission, completePractice, completeTrailStage, defaultSave, nextTreasure, type RunOutcome } from './engine/progress';
import { seededRng, skillsFor, type Question } from './engine/questions';
import { repairSave } from './engine/save';
import type { ActiveRun, SafariSave } from './engine/types';
import { Camp } from './ui/Camp';
import { Discovery, Results } from './ui/Discovery';
import { Progress } from './ui/Progress';
import { Run } from './ui/Run';
import { AnimalBook, Environment, ExplorerMaker, LetterBoard, LetterDetail, Title, TrailMap, WorldMap } from './ui/Screens';

/**
 * Letter Safari: the game shell.
 *
 * Holds the child's save (loaded from and written to the hub's per-child storage after every
 * answer), the audio, and which screen is showing. All rules live in engine/, all content in
 * data/, all drawing in art/ and ui/.
 */

type Screen =
  | { name: 'title' }
  | { name: 'explorer'; then: Screen }
  /** `welcome`: the child has just come from the title screen, so say hello first. */
  | { name: 'map'; welcome?: boolean }
  | { name: 'env'; env: string }
  | { name: 'run'; run: RunState }
  | { name: 'discovery'; animal: string; next: Screen }
  | { name: 'results'; kind: ActiveRun['kind']; outcome: RunOutcome; next: Screen }
  | { name: 'letters' }
  /** `praise`: the child has just finished one of this letter's activities. */
  | { name: 'letter'; id: string; praise?: boolean }
  | { name: 'book'; back: Screen }
  | { name: 'camp'; back: Screen }
  | { name: 'progress' }
  | { name: 'trail' };

interface RunState {
  kind: ActiveRun['kind'] | 'explore';
  id: string;
  title: string;
  steps: ActivityStep[];
  step: number;
  results: number[];
  seed: number;
  theme: string;
  back: Screen;
}

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

function runTitle(kind: RunState['kind'], id: string): string {
  if (kind === 'mission') return `Letter ${getLetter(id).upper}${getLetter(id).lower}`;
  if (kind === 'trail') return `Sound Trail: ${PHONICS_STAGES.find((s) => s.id === id)?.title ?? ''}`;
  if (kind === 'practice') return 'Ranger Patrol';
  return LETTER_BY_ID[id] ? `${getLetter(id).upper}${getLetter(id).lower}` : 'Practice';
}

function themeOf(kind: RunState['kind'], id: string): string {
  if (kind === 'mission' || (kind === 'explore' && LETTER_BY_ID[id])) return envOfLetter(id).id;
  return 'savannah';
}

export function LetterSafari({ sdk }: GameProps) {
  const [save, setSave] = useState<SafariSave>(() => {
    const s = repairSave(sdk.progress.load());
    s.sessions += 1;
    sdk.progress.save(s);
    return s;
  });
  const saveRef = useRef(save);
  saveRef.current = save;
  const persist = useCallback(
    (next: SafariSave) => {
      saveRef.current = next;
      setSave(next);
      sdk.progress.save(next);
    },
    [sdk],
  );

  const audio = useMemo(() => new SafariAudio(), []);
  const [settings, setSettings] = useState(() => sdk.settings.get());
  const [paused, setPaused] = useState(() => sdk.lifecycle.isPaused());
  const [screen, setScreen] = useState<Screen>(() => (save.explorer ? { name: 'title' } : { name: 'explorer', then: { name: 'title' } }));

  // ---- Hub integration: settings, pause, cleanup ------------------------------------------------
  // Open the audio before any screen's effects try to speak (layout effects run before all passive
  // effects), and close it on unmount. React may mount the game twice in development.
  useLayoutEffect(() => {
    audio.open();
    return () => audio.dispose();
  }, [audio]);

  useEffect(() => {
    const unsubs = [
      sdk.settings.subscribe(setSettings),
      sdk.lifecycle.onPause(() => {
        setPaused(true);
        audio.pause();
      }),
      sdk.lifecycle.onResume(() => {
        setPaused(false);
        audio.resume();
      }),
    ];
    return () => unsubs.forEach((u) => u());
  }, [sdk, audio]);

  useEffect(() => {
    audio.configure({ sound: settings.soundEnabled, music: settings.musicEnabled, slow: save.slow });
  }, [audio, settings, save.slow]);

  // ---- Runs ------------------------------------------------------------------------------------
  const startRun = useCallback(
    (kind: RunState['kind'], id: string, steps: ActivityStep[], back: Screen) => {
      if (!steps.length) return;
      const now = Date.now();
      if (kind !== 'explore') {
        const next = clone(saveRef.current);
        next.active = { kind, id, steps, step: 0, results: [], startedAt: now };
        persist(next);
      }
      audio.setMusic(false);
      setScreen({ name: 'run', run: { kind, id, title: runTitle(kind, id), steps, step: 0, results: [], seed: now % 1_000_000_007, theme: themeOf(kind, id), back } });
    },
    [persist, audio],
  );

  const resumeActive = useCallback(() => {
    const a = saveRef.current.active;
    if (!a) return false;
    const back: Screen = a.kind === 'mission' ? { name: 'env', env: envOfLetter(a.id).id } : a.kind === 'trail' ? { name: 'trail' } : { name: 'map' };
    audio.setMusic(false);
    setScreen({ name: 'run', run: { kind: a.kind, id: a.id, title: runTitle(a.kind, a.id), steps: a.steps, step: a.step, results: a.results, seed: a.startedAt % 1_000_000_007, theme: themeOf(a.kind, a.id), back } });
    return true;
  }, [audio]);

  /** Carries on with this run if it is the one left unfinished. */
  const resumeIfActive = (kind: ActiveRun['kind'], id: string) => {
    const a = saveRef.current.active;
    return a?.kind === kind && a.id === id && resumeActive();
  };

  const startMission = (letterId: string) => {
    if (resumeIfActive('mission', letterId)) return;
    const s = saveRef.current;
    const steps = buildMissionSteps(s, letterId, s.difficulty, Date.now(), seededRng(Date.now()));
    startRun('mission', letterId, steps, { name: 'env', env: envOfLetter(letterId).id });
  };

  function onStep(run: RunState, index: number, q: Question, firstTry: boolean, wrongPicks: string[]) {
    const next = clone(saveRef.current);
    const now = Date.now();
    for (const { letter, skill } of skillsFor(q)) recordSkill(next, letter, skill, firstTry, now);
    if (q.type === 'blend' || q.type === 'build-word') {
      const rec = next.words[q.word] ?? { blended: 0, built: 0, attempts: 0 };
      rec.attempts += 1;
      if (q.type === 'blend') rec.blended += 1;
      else rec.built += 1;
      next.words[q.word] = rec;
    }
    // Remember muddles between letters, so look-alikes get gentle extra practice later.
    if (q.type === 'find-letter' || q.type === 'match-case' || q.type === 'first-sound' || (q.type === 'sound-match' && q.letter)) {
      const target = q.type === 'sound-match' ? q.grapheme : q.letter;
      for (const w of wrongPicks) if (LETTER_BY_ID[w]) recordConfusion(next, target, w);
    }
    if (q.type !== 'meet') {
      next.totalAnswers += 1;
      if (firstTry) next.firstTryAnswers += 1;
    }
    const results = q.type === 'meet' ? run.results : [...run.results, firstTry ? 1 : 0];
    run.results = results;
    run.step = index + 1;
    if (run.kind !== 'explore' && next.active) {
      next.active = { ...next.active, step: index + 1, results };
    }
    persist(next);
  }

  function onComplete(run: RunState) {
    // A single activity from the Letters board: no stars, and an unfinished mission stays unfinished.
    if (run.kind === 'explore') {
      audio.setMusic(true);
      setScreen(run.back.name === 'letter' ? { ...run.back, praise: true } : run.back);
      return;
    }
    const next = clone(saveRef.current);
    next.active = null;
    let outcome: RunOutcome;
    if (run.kind === 'mission') outcome = completeMission(next, run.id, run.results);
    else if (run.kind === 'trail') outcome = completeTrailStage(next, run.id, run.results);
    else outcome = completePractice(next, run.results);
    persist(next);
    const results: Screen = { name: 'results', kind: run.kind, outcome, next: outcome.envUnlocked || outcome.trailOpened ? { name: 'map' } : run.back };
    setScreen(outcome.newAnimal ? { name: 'discovery', animal: outcome.newAnimal, next: results } : results);
  }

  // ---- Dev helpers -------------------------------------------------------------------------------
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const w = window as unknown as Record<string, unknown>;
    w.__letterSafari = {
      save: () => saveRef.current,
      set: (fn: (s: SafariSave) => void) => {
        const n = clone(saveRef.current);
        fn(n);
        persist(n);
      },
      reset: () => persist(defaultSave()),
      go: (s: Screen) => setScreen(s),
    };
    return () => {
      delete w.__letterSafari;
    };
  }, [persist]);

  // ---- Screens -----------------------------------------------------------------------------------
  const home = () => {
    audio.stopVoice();
    setScreen({ name: 'title' });
  };
  const toMap = (welcome = false) => {
    audio.stopVoice();
    audio.setMusic(true);
    setScreen({ name: 'map', welcome });
  };
  const backTo = (to: Screen) => (to.name === 'map' ? toMap() : home());

  let body: React.ReactNode = null;
  switch (screen.name) {
    case 'title':
      body = (
        <Title
          save={save}
          audio={audio}
          onPlay={() => {
            if (!resumeActive()) toMap(true);
          }}
          onLetters={() => setScreen({ name: 'letters' })}
          onBook={() => setScreen({ name: 'book', back: screen })}
          onCamp={() => setScreen({ name: 'camp', back: screen })}
          onProgress={() => setScreen({ name: 'progress' })}
          onExplorer={() => setScreen({ name: 'explorer', then: { name: 'title' } })}
        />
      );
      break;
    case 'explorer':
      body = (
        <ExplorerMaker
          initial={save.explorer}
          audio={audio}
          onDone={(look) => {
            const next = clone(saveRef.current);
            next.explorer = look;
            persist(next);
            audio.sfx('sparkle');
            setScreen(screen.then);
          }}
        />
      );
      break;
    case 'map':
      body = (
        <WorldMap
          save={save}
          audio={audio}
          welcome={screen.welcome}
          onHome={home}
          onEnv={(env) => setScreen({ name: 'env', env })}
          onCamp={() => setScreen({ name: 'camp', back: { name: 'map' } })}
          onTrail={() => setScreen({ name: 'trail' })}
          onBook={() => setScreen({ name: 'book', back: { name: 'map' } })}
          canPractise={canPractise(save)}
          onPractice={() => startRun('practice', 'practice', buildPracticeSteps(saveRef.current, Date.now(), seededRng(Date.now())), { name: 'map' })}
        />
      );
      break;
    case 'env':
      body = <Environment env={ENV_BY_ID[screen.env]} save={save} audio={audio} onBack={() => toMap()} onMission={startMission} />;
      break;
    case 'run': {
      const run = screen.run;
      body = (
        <Run
          key={`${run.kind}-${run.id}-${run.seed}`}
          kind={run.kind}
          title={run.title}
          steps={run.steps}
          startStep={run.step}
          seed={run.seed}
          save={save}
          difficulty={save.difficulty}
          audio={audio}
          theme={run.theme}
          onStep={(i, q, ft, wp) => onStep(run, i, q, ft, wp)}
          onComplete={() => onComplete(run)}
          onExit={() => {
            audio.stopVoice();
            audio.setMusic(true);
            setScreen(run.back);
          }}
        />
      );
      break;
    }
    case 'discovery':
      body = <Discovery animalId={screen.animal} audio={audio} onDone={() => setScreen(screen.next)} />;
      break;
    case 'results':
      body = (
        <Results
          kind={screen.kind}
          outcome={screen.outcome}
          treasure={nextTreasure(save)}
          audio={audio}
          onDone={() => {
            audio.setMusic(true);
            setScreen(screen.next);
          }}
        />
      );
      break;
    case 'letters':
      body = <LetterBoard save={save} audio={audio} onHome={home} onLetter={(id) => setScreen({ name: 'letter', id })} />;
      break;
    case 'letter': {
      const id = screen.id;
      const steps: Record<string, ActivityStep> = {
        meet: { type: 'meet', target: id },
        'trace-upper': { type: 'trace', target: id, variant: 'upper' },
        'trace-lower': { type: 'trace', target: id, variant: 'lower' },
        find: { type: 'find-letter', target: id, variant: Math.random() < 0.5 ? 'upper' : 'lower' },
        sound: { type: 'sound-match', target: id },
        object: { type: 'find-object', target: id },
      };
      body = <LetterDetail letterId={id} praise={screen.praise} save={save} audio={audio} onBack={() => setScreen({ name: 'letters' })} onActivity={(t) => startRun('explore', id, [steps[t]], { name: 'letter', id })} />;
      break;
    }
    case 'book':
      body = (
        <AnimalBook
          save={save}
          audio={audio}
          onHome={() => backTo(screen.back)}
          onSeen={(animal) => {
            if (!saveRef.current.unseenAnimals.includes(animal)) return;
            const next = clone(saveRef.current);
            next.unseenAnimals = next.unseenAnimals.filter((a) => a !== animal);
            persist(next);
          }}
        />
      );
      break;
    case 'camp':
      body = (
        <Camp
          save={save}
          audio={audio}
          onHome={() => backTo(screen.back)}
          onChange={(placed, seen) => {
            const next = clone(saveRef.current);
            next.camp = { placed, seen };
            persist(next);
          }}
        />
      );
      break;
    case 'progress':
      body = (
        <Progress
          save={save}
          audio={audio}
          nickname={sdk.player.nickname}
          onHome={home}
          onSettings={(patch) => persist({ ...clone(saveRef.current), ...patch })}
          onReset={() => {
            // Clears what the child has done, not what a grown-up has set up.
            const { explorer, difficulty, slow, openAll } = saveRef.current;
            persist({ ...defaultSave(), explorer, difficulty, slow, openAll });
            setScreen({ name: 'title' });
          }}
        />
      );
      break;
    case 'trail':
      body = (
        <TrailMap
          save={save}
          audio={audio}
          onBack={() => toMap()}
          onStage={(i) => {
            const id = PHONICS_STAGES[i].id;
            if (!resumeIfActive('trail', id)) startRun('trail', id, buildTrailSteps(i, saveRef.current.difficulty, seededRng(Date.now())), { name: 'trail' });
          }}
        />
      );
      break;
  }

  return (
    <div
      className={`letter-safari${settings.reducedMotion ? ' ls--calm' : ''}${save.slow ? ' ls--slow' : ''}${paused ? ' ls--paused' : ''}`}
      onPointerDown={() => audio.unlock()}
    >
      {body}
    </div>
  );
}
