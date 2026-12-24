import { useEffect, useMemo, useState } from 'react';
import { ToyCharacter } from '../art/Characters';
import { LockIcon } from '../art/Icons';
import { CHARACTERS, CHARACTER_BY_ID } from '../data/characters';
import { AI_STYLES } from '../engine/ai';
import type { Difficulty, MatchMode, MatchState, PlayerSetup } from '../engine/match';
import type { BoardChoice, LastSetup, ToySave } from '../progress/save';
import { Btn, Dialog, Screen } from './kit';

/**
 * Match setup: computer or pass-and-play, how many players, difficulty, and a character for
 * everyone. The child playing must pick one of their own unlocked characters; friends and
 * computer players can borrow any toy (characters are just for looks). No two players can be
 * the same character.
 */

export interface SetupChoice {
  mode: MatchMode;
  difficulty: Difficulty;
  board: BoardChoice;
  players: PlayerSetup[];
}

interface Props {
  save: ToySave;
  nickname: string;
  onStart: (choice: SetupChoice, remember: LastSetup) => void;
  onBack: () => void;
}

const BOARDS: [BoardChoice, string, string][] = [
  ['surprise', 'Surprise map', 'Ramps, slides and surprises move every game'],
  ['classic', 'Classic map', 'The same board every time'],
];

function fillCharacters(current: string[], count: number, first: string): string[] {
  const out = [first, ...current.slice(1)].slice(0, count);
  const used = new Set<string>();
  for (let i = 0; i < out.length; i++) {
    if (!out[i] || used.has(out[i]) || !CHARACTER_BY_ID.has(out[i])) out[i] = '';
    else used.add(out[i]);
  }
  for (let i = 0; i < count; i++) {
    if (out[i]) continue;
    const free = CHARACTERS.find((c) => !used.has(c.id));
    out[i] = free!.id;
    used.add(out[i]);
  }
  return out;
}

/**
 * Gives `slot` a character. Whoever had it swaps, except that the child (slot 0) never ends up
 * with a toy they haven't unlocked: they get one of their own instead.
 */
export function chooseCharacter(chars: readonly string[], slot: number, id: string, owned: readonly string[]): string[] {
  const next = [...chars];
  const other = next.indexOf(id);
  if (other >= 0 && other !== slot) next[other] = next[slot];
  next[slot] = id;
  if (!owned.includes(next[0])) {
    const mine = owned.find((c) => !next.includes(c)) ?? owned.find((c) => next.indexOf(c) !== slot);
    if (!mine) return [...chars];
    const held = next.indexOf(mine);
    if (held > 0) next[held] = next[0];
    next[0] = mine;
  }
  return next;
}

export function Setup({ save, nickname, onStart, onBack }: Props) {
  const last = save.lastSetup;
  const [mode, setMode] = useState<MatchMode>(last?.mode ?? 'ai');
  const [count, setCount] = useState(Math.min(4, Math.max(2, last?.count ?? 2)));
  const [difficulty, setDifficulty] = useState<Difficulty>(last?.difficulty ?? 'normal');
  const [board, setBoard] = useState<BoardChoice>(last?.board ?? 'surprise');
  const homeChar = save.characters.includes(last?.characters[0] ?? '') ? last!.characters[0] : save.equipped.character;
  const [chars, setChars] = useState<string[]>(() => fillCharacters(last?.characters ?? [], 4, homeChar));
  const [picking, setPicking] = useState<number | null>(null);

  const names = useMemo(
    () => Array.from({ length: count }, (_, i) => (i === 0 ? nickname : mode === 'ai' ? (CHARACTER_BY_ID.get(chars[i])?.name ?? `Toy ${i + 1}`) : `Player ${i + 1}`)),
    [count, nickname, mode, chars],
  );

  const choose = (slot: number, id: string) => {
    setChars((c) => chooseCharacter(c, slot, id, save.characters));
    setPicking(null);
  };

  const start = () => {
    const used = chars.slice(0, count);
    const players: PlayerSetup[] = used.map((character, i) => ({
      name: names[i],
      character,
      kind: i === 0 || mode === 'local' ? 'human' : 'ai',
      home: i === 0,
    }));
    onStart({ mode, difficulty, board, players }, { mode, difficulty, board, count, characters: chars, names });
  };

  return (
    <Screen title="New match" onBack={onBack} className="tt-setup">
      <div className="tt-setup__grid">
        <section className="tt-card" aria-labelledby="tt-mode">
          <h3 id="tt-mode">Who are you playing with?</h3>
          <div className="tt-choices" role="radiogroup" aria-label="Game mode">
            <button type="button" role="radio" aria-checked={mode === 'ai'} className={`tt-choice${mode === 'ai' ? ' tt-choice--on' : ''}`} onClick={() => setMode('ai')}>
              <span className="tt-choice__pics" aria-hidden>
                <ToyCharacter id="bolt" size={44} />
              </span>
              <b>Computer toys</b>
              <small>Play against the computer</small>
            </button>
            <button type="button" role="radio" aria-checked={mode === 'local'} className={`tt-choice${mode === 'local' ? ' tt-choice--on' : ''}`} onClick={() => setMode('local')}>
              <span className="tt-choice__pics" aria-hidden>
                <ToyCharacter id="teddy" size={40} />
                <ToyCharacter id="dino" size={40} />
              </span>
              <b>Pass &amp; Play</b>
              <small>Friends and family take turns on this device</small>
            </button>
          </div>

          <h3>{mode === 'ai' ? 'How many computer toys?' : 'How many players?'}</h3>
          <div className="tt-pills" role="radiogroup" aria-label={mode === 'ai' ? 'Number of computer players' : 'Number of players'}>
            {[2, 3, 4].map((c) => (
              <button key={c} type="button" role="radio" aria-checked={count === c} className={`tt-pill${count === c ? ' tt-pill--on' : ''}`} onClick={() => setCount(c)}>
                {mode === 'ai' ? c - 1 : c}
              </button>
            ))}
          </div>

          {mode === 'ai' && (
            <>
              <h3>How tricky?</h3>
              <div className="tt-pills tt-pills--wide" role="radiogroup" aria-label="Difficulty">
                {(['easy', 'normal', 'hard'] as Difficulty[]).map((d) => (
                  <button key={d} type="button" role="radio" aria-checked={difficulty === d} className={`tt-pill tt-pill--${d}${difficulty === d ? ' tt-pill--on' : ''}`} onClick={() => setDifficulty(d)}>
                    <b>{AI_STYLES[d].label}</b>
                    <small>{AI_STYLES[d].blurb}</small>
                  </button>
                ))}
              </div>
              <p className="tt-note">Everyone rolls the same fair dice. Harder toys just use their bonuses more cleverly.</p>
            </>
          )}

          <h3>Which board?</h3>
          <div className="tt-pills tt-pills--wide" role="radiogroup" aria-label="Board">
            {BOARDS.map(([b, label, blurb]) => (
              <button key={b} type="button" role="radio" aria-checked={board === b} className={`tt-pill${board === b ? ' tt-pill--on' : ''}`} onClick={() => setBoard(b)}>
                <b>{label}</b>
                <small>{blurb}</small>
              </button>
            ))}
          </div>
        </section>

        <section className="tt-card" aria-labelledby="tt-players">
          <h3 id="tt-players">Pick your toys</h3>
          <ul className="tt-slots">
            {Array.from({ length: count }, (_, i) => {
              const c = CHARACTER_BY_ID.get(chars[i])!;
              return (
                <li key={i}>
                  <button type="button" className="tt-slot" onClick={() => setPicking(i)} aria-label={`Player ${i + 1}, ${names[i]}: ${c.name}. Change character`} style={{ ['--ring' as string]: c.color }}>
                    <span className="tt-badge">{i + 1}</span>
                    <ToyCharacter id={c.id} hat={i === 0 ? save.equipped.hat : null} size={58} anim="idle" />
                    <span className="tt-slot__text">
                      <b>{names[i]}</b>
                      <small>
                        {c.name}
                        {i > 0 && mode === 'ai' ? ' · Computer' : ''}
                      </small>
                    </span>
                    <span className="tt-slot__change">Change</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <Btn kind="go" big icon="play" onClick={start} className="tt-start-btn">
            Let&rsquo;s play!
          </Btn>
        </section>
      </div>

      {picking !== null && (
        <Dialog title={picking === 0 ? `Choose your toy, ${nickname}` : `Choose a toy for ${names[picking]}`} onClose={() => setPicking(null)} className="tt-dialog--wide" actions={<Btn kind="soft" onClick={() => setPicking(null)}>Close</Btn>}>
          <div className="tt-pick-grid">
            {CHARACTERS.map((c) => {
              const takenBy = chars.slice(0, count).findIndex((id, j) => id === c.id && j !== picking);
              const locked = picking === 0 && !save.characters.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`tt-pick${chars[picking] === c.id ? ' tt-pick--on' : ''}`}
                  disabled={locked}
                  onClick={() => choose(picking, c.id)}
                  aria-label={`${c.name}${locked ? ' (locked)' : takenBy >= 0 ? ` (swap with player ${takenBy + 1})` : ''}`}
                >
                  <ToyCharacter id={c.id} size={60} locked={locked} />
                  <b>{c.name}</b>
                  {locked && (
                    <span className="tt-pick__lock">
                      <LockIcon size={22} />
                    </span>
                  )}
                  {takenBy >= 0 && <span className="tt-pick__taken">P{takenBy + 1}</span>}
                </button>
              );
            })}
          </div>
          {picking === 0 && <p className="tt-note">Unlock more toys in the Toy Shop and by earning awards.</p>}
        </Dialog>
      )}
    </Screen>
  );
}

/** "Who goes first?": shows the random turn order before the match starts. */
export function OrderReveal({ match, onDone, quick }: { match: MatchState; onDone: () => void; quick: boolean }) {
  useEffect(() => {
    const h = setTimeout(onDone, quick ? 1200 : 2600);
    return () => clearTimeout(h);
  }, [onDone, quick]);
  return (
    <div className="tt-reveal" onClick={onDone} role="dialog" aria-label="Turn order">
      <h2>Who goes first?</h2>
      <ol className="tt-reveal__list">
        {match.order.map((p, i) => {
          const pl = match.players[p];
          return (
            <li key={p} style={{ animationDelay: `${quick ? 0 : i * 0.35}s` }}>
              <span className="tt-reveal__place">{['1st', '2nd', '3rd', '4th'][i]}</span>
              <ToyCharacter id={pl.character} size={64} anim={i === 0 ? 'happy' : 'idle'} expression={i === 0 ? 'happy' : 'idle'} />
              <b>{pl.name}</b>
            </li>
          );
        })}
      </ol>
      <p className="tt-reveal__tap">Tap to start</p>
    </div>
  );
}
