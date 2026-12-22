import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Difficulty, LevelDef } from '../engine/types';
import type { Hat, Skin } from '../render/character';
import {
  isCharacterUnlocked,
  isEndlessUnlocked,
  isHatUnlocked,
  isPerfect,
  isUnlocked,
  nextLevelIndex,
  record,
  starCount,
  totalStars,
  type HopDashSave,
} from '../progress/progress';
import { BackIcon, CheckIcon, GearIcon, GridIcon, LockIcon, NextIcon, PlayIcon, RetryIcon, StarIcon } from './icons';
import { Logo, Stars } from './Stars';

export const DIFFICULTY: Record<Difficulty, { label: string; color: string }> = {
  1: { label: 'Very easy', color: '#2BD67B' },
  2: { label: 'Easy', color: '#7BD13D' },
  3: { label: 'Medium', color: '#FFB020' },
  4: { label: 'Tricky', color: '#FF7A3D' },
  5: { label: 'Super', color: '#FF4F7E' },
};

function Picture({ src }: { src: string | null }) {
  return src ? <img src={src} alt="" draggable={false} /> : null;
}

/**
 * Children often tap fast right up to the finish line. This ignores those leftover taps, so the
 * result isn't skipped before it can be seen.
 */
function useSettledTap(ms = 600) {
  const shownAt = useRef(performance.now());
  return (action: () => void) => () => {
    if (performance.now() - shownAt.current > ms) action();
  };
}

function DifficultyPips({ level }: { level: Difficulty }) {
  const d = DIFFICULTY[level];
  return (
    <span className="hd-diff" style={{ '--diff': d.color } as CSSProperties}>
      <span className="hd-diff__pips" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((i) => (
          <i key={i} className={i <= level ? 'on' : ''} />
        ))}
      </span>
      {d.label}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Main menu
// ---------------------------------------------------------------------------

export function MainMenu(props: {
  save: HopDashSave;
  levels: readonly LevelDef[];
  nickname: string;
  emoji: string;
  character: Skin;
  characterPortrait: string | null;
  onPlay(): void;
  onLevels(): void;
  onFriends(): void;
  onSettings(): void;
}) {
  const { save, levels } = props;
  const next = levels[nextLevelIndex(save, levels)];
  const stars = totalStars(save, levels);
  const anyPlayed = Object.keys(save.levels).length > 0;
  return (
    <div className="hd-screen hd-menu">
      <div className="hd-menu__hero" aria-hidden="true" />
      <div className="hd-menu__panel">
        <Logo />
        <p className="hd-menu__player">
          <span aria-hidden="true">{props.emoji}</span> Hi {props.nickname}!
          <span className="hd-chip">
            <StarIcon size={18} /> {stars} / {levels.length * 3}
          </span>
        </p>
        <button type="button" className="hd-btn hd-btn--play" onClick={props.onPlay}>
          <PlayIcon size={34} />
          <span>
            {anyPlayed ? 'Play' : 'Start'}
            <small>{isPerfect(save, levels) ? 'Endless Hop' : next.name}</small>
          </span>
        </button>
        <div className="hd-menu__row">
          <button type="button" className="hd-btn hd-btn--light" onClick={props.onLevels}>
            <GridIcon size={24} /> Levels
          </button>
          <button
            type="button"
            className="hd-btn hd-btn--light hd-btn--friends"
            onClick={props.onFriends}
            aria-label={`Friends. Playing as ${props.character.name}`}
          >
            {props.characterPortrait ? <img src={props.characterPortrait} alt="" draggable={false} /> : null} Friends
          </button>
          <button type="button" className="hd-btn hd-btn--light hd-btn--icon" onClick={props.onSettings} aria-label="Settings">
            <GearIcon size={26} />
          </button>
        </div>
        {save.easyMode && <p className="hd-menu__easy">🐢 Easy Mode is on</p>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Level select
// ---------------------------------------------------------------------------

export function LevelSelect(props: {
  save: HopDashSave;
  levels: readonly LevelDef[];
  thumbnails: Array<string | null>;
  onPick(index: number): void;
  onBack(): void;
  onFocusLevel(index: number): void;
  onEndless(): void;
}) {
  const endlessOpen = isEndlessUnlocked(props.save);
  const { save, levels } = props;
  const next = nextLevelIndex(save, levels);
  const listRef = useRef<HTMLDivElement>(null);
  const [nudge, setNudge] = useState<number | null>(null);

  useEffect(() => {
    const card = listRef.current?.querySelector<HTMLElement>(`[data-index="${next}"]`);
    card?.scrollIntoView?.({ inline: 'center', block: 'nearest' });
    props.onFocusLevel(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="hd-screen hd-levels">
      <header className="hd-levels__head">
        <button type="button" className="hd-btn hd-btn--light hd-btn--small" onClick={props.onBack}>
          <BackIcon size={22} /> Back
        </button>
        <h2>Pick a level</h2>
        <button
          type="button"
          className="hd-btn hd-btn--small hd-btn--endless"
          disabled={!endlessOpen}
          aria-label={endlessOpen ? `Endless Hop. Best ${save.endlessBest} metres` : `Endless Hop, locked. Finish ${levels[0].name} to open it.`}
          onClick={props.onEndless}
        >
          {endlessOpen ? <PlayIcon size={20} /> : <LockIcon size={20} />}
          <span>
            Endless Hop
            <small>{!endlessOpen ? `Finish ${levels[0].name}` : save.endlessBest > 0 ? `Best ${save.endlessBest} m` : 'How far can you go?'}</small>
          </span>
        </button>
        <span className="hd-chip hd-chip--big">
          <StarIcon size={20} /> {totalStars(save, levels)} / {levels.length * 3}
        </span>
      </header>
      <div className="hd-levels__list" ref={listRef} role="list">
        {levels.map((level, i) => {
          const unlocked = isUnlocked(save, levels, i);
          const rec = record(save, level.id);
          const isNext = unlocked && i === next && !rec.completed;
          return (
            <div role="listitem" key={level.id} className="hd-levels__item" data-index={i}>
              <button
                type="button"
                className={`hd-card${unlocked ? '' : ' is-locked'}${isNext ? ' is-next' : ''}${nudge === i ? ' is-nudge' : ''}`}
                aria-label={
                  unlocked
                    ? `Level ${i + 1}, ${level.name}, ${DIFFICULTY[level.difficulty].label}, ${starCount(rec.stars)} of 3 stars${rec.completed ? ', completed' : ''}`
                    : `Level ${i + 1}, ${level.name}, locked. Finish ${levels[i - 1]?.name} to open it.`
                }
                onPointerEnter={() => unlocked && props.onFocusLevel(i)}
                onFocus={() => unlocked && props.onFocusLevel(i)}
                onClick={() => {
                  if (unlocked) props.onPick(i);
                  else {
                    setNudge(i);
                    setTimeout(() => setNudge(null), 500);
                  }
                }}
              >
                <span className="hd-card__art">
                  {props.thumbnails[i] ? <img src={props.thumbnails[i]!} alt="" draggable={false} /> : null}
                  <span className="hd-card__num">{i + 1}</span>
                  {!unlocked && (
                    <span className="hd-card__lock">
                      <LockIcon size={34} />
                    </span>
                  )}
                  {rec.completed && (
                    <span className="hd-card__done" aria-hidden="true">
                      <CheckIcon size={18} />
                    </span>
                  )}
                  {isNext && <span className="hd-card__ribbon">PLAY!</span>}
                </span>
                <span className="hd-card__body">
                  <span className="hd-card__name">{level.name}</span>
                  <DifficultyPips level={level.difficulty} />
                  {unlocked ? <Stars mask={rec.stars} size={22} /> : <span className="hd-card__hint">Finish {levels[i - 1]?.name} first</span>}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Friends (character select)
// ---------------------------------------------------------------------------

export function FriendsScreen(props: {
  save: HopDashSave;
  characters: readonly Skin[];
  levels: readonly LevelDef[];
  /** A picture of a friend, optionally in a hat. */
  portraitOf(skin: Skin, hatId?: string): string | null;
  activeId: string;
  hats: readonly Hat[];
  hatId: string;
  onPick(id: string): void;
  onPickHat(id: string): void;
  onBack(): void;
}) {
  const [tab, setTab] = useState<'friends' | 'hats'>('friends');
  const stars = totalStars(props.save, props.levels);
  const hatCount = props.hats.filter((h) => isHatUnlocked(stars, h)).length;
  const { save, characters, levels, portraitOf } = props;
  const wearer = characters.find((c) => c.id === props.activeId) ?? characters[0];
  const [nudge, setNudge] = useState<string | null>(null);
  const unlockedCount = characters.filter((c) => isCharacterUnlocked(save, c)).length;
  const shake = (id: string) => {
    setNudge(id);
    setTimeout(() => setNudge(null), 500);
  };
  const levelName = (id?: string) => levels.find((l) => l.id === id)?.name ?? '';

  return (
    <div className="hd-screen hd-friends">
      <header className="hd-levels__head">
        <button type="button" className="hd-btn hd-btn--light hd-btn--small" onClick={props.onBack}>
          <BackIcon size={22} /> Back
        </button>
        <h2 className="hd-visually-hidden">Friends and hats</h2>
        <div className="hd-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'friends'} onClick={() => setTab('friends')}>
            Friends{' '}
            <small>
              {unlockedCount} / {characters.length}
            </small>
          </button>
          <button type="button" role="tab" aria-selected={tab === 'hats'} onClick={() => setTab('hats')}>
            Hats{' '}
            <small>
              {hatCount} / {props.hats.length}
            </small>
          </button>
        </div>
        <span className="hd-chip hd-chip--big" aria-label={`${stars} stars`}>
          <StarIcon size={20} /> {stars}
        </span>
      </header>
      <div className="hd-friends__body">
        {tab === 'hats' && (
          <div className="hd-friends__grid hd-friends__grid--hats" role="list">
            {[null, ...props.hats].map((h) => {
              const id = h?.id ?? '';
              const unlocked = !h || isHatUnlocked(stars, h);
              const active = id === props.hatId;
              return (
                <div role="listitem" key={id || 'none'}>
                  <button
                    type="button"
                    className={`hd-friend${active ? ' is-active' : ''}${unlocked ? '' : ' is-locked'}${nudge === id ? ' is-nudge' : ''}`}
                    aria-pressed={unlocked ? active : undefined}
                    aria-label={
                      !h
                        ? `No hat${active ? ', chosen' : ''}`
                        : unlocked
                          ? `${h.name}${active ? ', wearing' : ''}`
                          : `${h.name}, locked. Collect ${h.stars} stars to wear it.`
                    }
                    onClick={() => (unlocked ? props.onPickHat(id) : shake(id))}
                  >
                    <span className="hd-friend__art">
                      <Picture src={portraitOf(wearer, id)} />
                      {!unlocked && (
                        <span className="hd-friend__lock">
                          <LockIcon size={26} />
                        </span>
                      )}
                      {active && (
                        <span className="hd-friend__check" aria-hidden="true">
                          <CheckIcon size={16} />
                        </span>
                      )}
                    </span>
                    <span className="hd-friend__name">{h?.name ?? 'No hat'}</span>
                    <span className="hd-friend__hint">{unlocked ? (active ? 'Wearing' : 'Tap to wear') : `${h!.stars} stars`}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
        {tab === 'friends' && (
          <div className="hd-friends__grid" role="list">
            {characters.map((c) => {
              const unlocked = isCharacterUnlocked(save, c);
              const active = c.id === props.activeId;
              return (
                <div role="listitem" key={c.id}>
                  <button
                    type="button"
                    className={`hd-friend${active ? ' is-active' : ''}${unlocked ? '' : ' is-locked'}${nudge === c.id ? ' is-nudge' : ''}`}
                    style={{ '--friend': c.base, '--friend-dark': c.dark } as CSSProperties}
                    aria-pressed={unlocked ? active : undefined}
                    aria-label={
                      unlocked
                        ? `${c.name} ${c.species}${active ? ', playing' : ''}`
                        : `${c.name}, locked. Finish ${levelName(c.unlockLevel)} to meet them.`
                    }
                    onClick={() => {
                      if (unlocked) props.onPick(c.id);
                      else shake(c.id);
                    }}
                  >
                    <span className="hd-friend__art">
                      <Picture src={portraitOf(c)} />
                      {!unlocked && (
                        <span className="hd-friend__lock">
                          <LockIcon size={26} />
                        </span>
                      )}
                      {active && (
                        <span className="hd-friend__check" aria-hidden="true">
                          <CheckIcon size={16} />
                        </span>
                      )}
                    </span>
                    <span className="hd-friend__name">{unlocked ? c.name : '???'}</span>
                    <span className="hd-friend__hint">{unlocked ? c.species : `Finish ${levelName(c.unlockLevel)}`}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Oops! (failure)
// ---------------------------------------------------------------------------

const OOPS = ['Oops!', 'Whoops!', 'Bonk!', 'Uh-oh!', 'Oopsie!'];
const CHEER_LOW = ['Try again!', 'You can do it!', 'Have another go!'];
const CHEER_HIGH = ['So close!', 'Almost there!', 'Nearly made it!'];

export function FailOverlay(props: {
  percent: number;
  best: number;
  canCheckpoint: boolean;
  onRetry(fromCheckpoint: boolean): void;
  /** Offered after a few crashes in a row: turn on Easy Mode and start again. */
  onEasier: (() => void) | null;
  onLevels(): void;
}) {
  const [title, cheer] = useMemo(() => {
    const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];
    return [pick(OOPS), pick(props.percent >= 70 ? CHEER_HIGH : CHEER_LOW)];
  }, [props.percent]);
  const shownAt = useRef(performance.now());
  const newBest = props.percent > props.best && props.best > 0;

  return (
    <div
      className="hd-overlay hd-overlay--fail"
      onPointerDown={(e) => {
        // Tapping the background is a quick retry, once the message has had a moment.
        if (e.target === e.currentTarget && performance.now() - shownAt.current > 450) props.onRetry(props.canCheckpoint);
      }}
    >
      <div className="hd-panel hd-panel--pop" role="dialog" aria-modal="true" aria-labelledby="hd-fail-title">
        <p className="hd-panel__emoji" aria-hidden="true">
          💫
        </p>
        <h2 id="hd-fail-title" className="hd-panel__title">
          {title} <span>{cheer}</span>
        </h2>
        <div className="hd-progress" role="img" aria-label={`You got ${props.percent}% of the way`}>
          <div className="hd-progress__fill" style={{ width: `${Math.max(4, props.percent)}%` }} />
          {props.best > 0 && <div className="hd-progress__best" style={{ left: `${Math.max(props.best, props.percent)}%` }} />}
          <span className="hd-progress__label">{props.percent}%</span>
        </div>
        {newBest && <p className="hd-badge">New best!</p>}
        <div className="hd-panel__actions">
          {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
          <button type="button" className="hd-btn hd-btn--go hd-btn--big" autoFocus onClick={() => props.onRetry(props.canCheckpoint)}>
            <RetryIcon size={30} /> {props.canCheckpoint ? 'Try again from the flag' : 'Try again'}
          </button>
          {props.onEasier && (
            <button type="button" className="hd-btn hd-btn--easier" onClick={props.onEasier}>
              🐢 Make it easier
            </button>
          )}
          {props.canCheckpoint && (
            <button type="button" className="hd-btn hd-btn--light" onClick={() => props.onRetry(false)}>
              Start over
            </button>
          )}
          <button type="button" className="hd-btn hd-btn--light hd-btn--small" onClick={props.onLevels}>
            <GridIcon size={20} /> Levels
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Level complete
// ---------------------------------------------------------------------------

export interface Reward {
  id: string;
  kind: 'friend' | 'hat';
  name: string;
  portrait: string | null;
  active: boolean;
  onUse(): void;
}

export function CompleteOverlay(props: {
  level: LevelDef;
  nickname: string;
  runStars: number;
  previousBest: number;
  newBest: boolean;
  unlockedNext: LevelDef | null;
  /** Friends and hats this clear just unlocked. Tapping one uses it straight away. */
  rewards: Reward[];
  hasNext: boolean;
  allDone: boolean;
  reducedMotion: boolean;
  onStarShown(i: number): void;
  onReplay(): void;
  onNext(): void;
  onLevels(): void;
  onExit(): void;
}) {
  const settled = useSettledTap();
  const earned = [0, 1, 2].filter((i) => props.runStars & (1 << i));
  const [shown, setShown] = useState(props.reducedMotion ? 3 : 0);
  const onStarShown = useRef(props.onStarShown);
  onStarShown.current = props.onStarShown;

  useEffect(() => {
    if (props.reducedMotion) return;
    const timers = [0, 1, 2].map((i) =>
      setTimeout(
        () => {
          setShown(i + 1);
          if (props.runStars & (1 << i)) onStarShown.current(i);
        },
        450 + i * 380,
      ),
    );
    return () => timers.forEach(clearTimeout);
  }, [props.reducedMotion, props.runStars]);

  const message =
    earned.length === 3 ? 'Perfect! All the stars!' : earned.length === 2 ? 'Super hopping!' : earned.length === 1 ? 'Great job!' : 'You made it!';

  return (
    <div className="hd-overlay hd-overlay--win">
      <div className="hd-panel hd-panel--win hd-panel--pop" role="dialog" aria-modal="true" aria-labelledby="hd-win-title">
        <p className="hd-panel__kicker">{props.allDone ? 'You beat Hop Dash!' : 'Level complete!'}</p>
        <h2 id="hd-win-title" className="hd-panel__title">
          {message}
          <span>Well done, {props.nickname}!</span>
        </h2>
        <div className="hd-bigstars" role="img" aria-label={`${earned.length} of 3 stars`}>
          {[0, 1, 2].map((i) => {
            const got = (props.runStars & (1 << i)) !== 0;
            return (
              <span key={i} className={`hd-bigstar${i < shown ? ' is-shown' : ''}${got ? ' is-got' : ''}`}>
                <StarIcon size={i === 1 ? 74 : 60} filled={got && i < shown} />
              </span>
            );
          })}
        </div>
        <p className="hd-panel__meta">
          {props.newBest ? <span className="hd-badge">New best!</span> : null}
          {props.previousBest > 0 && (
            <span className="hd-best">
              Best before: <Stars mask={(1 << props.previousBest) - 1} size={16} label={`${props.previousBest} stars before`} />
            </span>
          )}
        </p>
        {props.rewards.length > 0 && (
          <div className="hd-rewards">
            {props.rewards.map((r) => (
              <button key={r.id} type="button" className={`hd-reward${r.active ? ' is-active' : ''}`} aria-pressed={r.active} onClick={settled(r.onUse)}>
                {r.portrait ? <img src={r.portrait} alt="" draggable={false} /> : null}
                <span>
                  <strong>{r.kind === 'friend' ? 'New friend!' : 'New hat!'}</strong>
                  {r.name}
                  <small>{r.active ? (r.kind === 'friend' ? 'Playing!' : 'Wearing it!') : r.kind === 'friend' ? 'Tap to play' : 'Tap to wear'}</small>
                </span>
              </button>
            ))}
          </div>
        )}
        {props.unlockedNext && <p className="hd-unlock">🔓 {props.unlockedNext.name} is now open!</p>}
        <div className="hd-panel__actions">
          {props.hasNext ? (
            // eslint-disable-next-line jsx-a11y/no-autofocus
            <button type="button" className="hd-btn hd-btn--go hd-btn--big" autoFocus onClick={settled(props.onNext)}>
              Next level <NextIcon size={28} />
            </button>
          ) : (
            // eslint-disable-next-line jsx-a11y/no-autofocus
            <button type="button" className="hd-btn hd-btn--go hd-btn--big" autoFocus onClick={settled(props.onLevels)}>
              <GridIcon size={26} /> All levels
            </button>
          )}
          <button type="button" className="hd-btn hd-btn--light" onClick={settled(props.onReplay)}>
            <RetryIcon size={24} /> Play again
          </button>
          {props.hasNext ? (
            <button type="button" className="hd-btn hd-btn--light hd-btn--small" onClick={settled(props.onLevels)}>
              <GridIcon size={20} /> Levels
            </button>
          ) : (
            <button type="button" className="hd-btn hd-btn--light hd-btn--small" onClick={settled(props.onExit)}>
              Back to games
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Endless Hop result
// ---------------------------------------------------------------------------

export function EndlessOverlay(props: { distance: number; best: number; nickname: string; onRetry(): void; onLevels(): void }) {
  const shownAt = useRef(performance.now());
  const newBest = props.distance > props.best;
  return (
    <div
      className="hd-overlay hd-overlay--fail"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget && performance.now() - shownAt.current > 450) props.onRetry();
      }}
    >
      <div className="hd-panel hd-panel--pop" role="dialog" aria-modal="true" aria-labelledby="hd-endless-title">
        <p className="hd-panel__kicker">Endless Hop</p>
        <h2 id="hd-endless-title" className="hd-panel__title hd-distance">
          {props.distance} m<span>{newBest ? `Your best ever, ${props.nickname}!` : `Your best is ${props.best} m`}</span>
        </h2>
        {newBest && <p className="hd-badge">New best!</p>}
        <div className="hd-panel__actions">
          {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
          <button type="button" className="hd-btn hd-btn--go hd-btn--big" autoFocus onClick={props.onRetry}>
            <RetryIcon size={30} /> Hop again
          </button>
          <button type="button" className="hd-btn hd-btn--light hd-btn--small" onClick={props.onLevels}>
            <GridIcon size={20} /> Levels
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

function Switch(props: { label: string; hint: string; checked: boolean; disabled?: boolean; onChange(v: boolean): void }) {
  return (
    <label className={`hd-switch${props.disabled ? ' is-disabled' : ''}`}>
      <span className="hd-switch__text">
        <strong>{props.label}</strong>
        <small>{props.hint}</small>
      </span>
      <input type="checkbox" role="switch" checked={props.checked} disabled={props.disabled} onChange={(e) => props.onChange(e.target.checked)} />
      <span className="hd-switch__track" aria-hidden="true" />
    </label>
  );
}

export function SettingsSheet(props: {
  easyMode: boolean;
  musicOn: boolean;
  soundOn: boolean;
  hubMusic: boolean;
  hubSound: boolean;
  onEasy(v: boolean): void;
  onMusic(v: boolean): void;
  onSound(v: boolean): void;
  onClose(): void;
}) {
  return (
    // Closes on click, not pointerdown: on phones the click arrives after the finger lifts, and
    // would press whatever button is behind the sheet.
    <div
      className="hd-overlay"
      onClick={(e) => e.target === e.currentTarget && props.onClose()}
      onKeyDown={(e) => e.key === 'Escape' && props.onClose()}
    >
      <div className="hd-panel hd-panel--pop hd-settings" role="dialog" aria-modal="true" aria-labelledby="hd-settings-title">
        <h2 id="hd-settings-title" className="hd-panel__title">
          Settings
        </h2>
        <Switch label="🐢 Easy Mode" hint="Slower, kinder jumps and checkpoint flags" checked={props.easyMode} onChange={props.onEasy} />
        <Switch
          label="🎵 Music"
          hint={props.hubMusic ? 'Background songs' : 'Turned off by a grown-up'}
          checked={props.hubMusic && props.musicOn}
          disabled={!props.hubMusic}
          onChange={props.onMusic}
        />
        <Switch
          label="🔊 Sounds"
          hint={props.hubSound ? 'Jumps, stars and more' : 'Turned off by a grown-up'}
          checked={props.hubSound && props.soundOn}
          disabled={!props.hubSound}
          onChange={props.onSound}
        />
        {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
        <button type="button" className="hd-btn hd-btn--go" autoFocus onClick={props.onClose}>
          <CheckIcon size={24} /> Done
        </button>
      </div>
    </div>
  );
}
