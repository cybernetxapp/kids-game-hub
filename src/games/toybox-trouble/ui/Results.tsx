import { useEffect, useMemo, useState } from 'react';
import { ToyCharacter, type Anim, type Expression } from '../art/Characters';
import { AwardIcon, StarIcon, starPath } from '../art/Icons';
import type { Sound } from '../audio/Sound';
import { ACHIEVEMENT_BY_ID } from '../data/achievements';
import { CHARACTER_BY_ID } from '../data/characters';
import { COSMETIC_BY_ID } from '../data/shop';
import { TOY_BY_ID } from '../data/toys';
import { standings, type MatchState } from '../engine/match';
import type { AwardResult, MatchReward, Motion } from '../progress/save';
import { Btn } from './kit';

/**
 * The end of a match: the winner celebrates with the chosen victory effect, everyone else
 * reacts, stars count up and any new awards pop in. It stays until a button is pressed.
 */

interface Props {
  match: MatchState;
  reward: MatchReward | null;
  effect: string;
  hat: string | null;
  motion: Motion;
  sound: Sound;
  onPlayAgain: () => void;
  onMenu: () => void;
  onCollection: () => void;
}

/** Celebration particles. Positions are fixed per index, so it renders the same every time. */
export function VictoryEffect({ effect, motion }: { effect: string; motion: Motion }) {
  const colors = COSMETIC_BY_ID.get(effect)?.colors ?? ['#FFD447'];
  const count = motion === 'lively' ? 36 : motion === 'calm' ? 14 : 0;
  const kind = effect.replace('fx-', '');
  const bits = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const r = (n: number) => ((Math.sin(i * 127.1 + n * 311.7) * 43758.5453) % 1 + 1) % 1;
        return { left: r(1) * 100, delay: r(2) * 2.4, dur: 2.6 + r(3) * 2.2, size: 0.7 + r(4) * 0.8, color: colors[i % colors.length], spin: r(5) * 360 };
      }),
    [count, colors],
  );
  if (!count) return null;
  return (
    <div className={`tt-fx tt-fx--${kind}`} aria-hidden>
      {bits.map((b, i) => (
        <span
          key={i}
          className="tt-fx__bit"
          style={{ left: `${b.left}%`, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s`, ['--c' as string]: b.color, ['--s' as string]: b.size, ['--spin' as string]: `${b.spin}deg` }}
        >
          {kind === 'stars' && (
            <svg viewBox="-12 -12 24 24" width="100%" height="100%">
              <path d={starPath(11)} fill={b.color} />
            </svg>
          )}
        </span>
      ))}
    </div>
  );
}

/** Awards just earned, with what they unlocked. */
export function NewAwards({ awards }: { awards: readonly AwardResult[] }) {
  return (
    <ul className="tt-new-awards" aria-label="New awards">
      {awards.map((a) => {
        const def = ACHIEVEMENT_BY_ID.get(a.id)!;
        return (
          <li key={a.id} className="tt-new-award">
            <AwardIcon icon={def.icon} color={def.color} size={48} />
            <div>
              <b>New award: {def.name}!</b>
              <span>
                {def.description} +{a.stars} stars
              </span>
              {a.unlocks.length > 0 && <small>Unlocked: {a.unlocks.map((u) => CHARACTER_BY_ID.get(u)?.name ?? COSMETIC_BY_ID.get(u)?.name ?? u).join(', ')}</small>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function Results({ match, reward, effect, hat, motion, sound, onPlayAgain, onMenu, onCollection }: Props) {
  const winner = match.winner ?? 0;
  const order = standings(match);
  const home = match.players.find((p) => p.home);
  const homeWon = !!home && match.players[winner] === home;
  const [counted, setCounted] = useState(motion === 'off' ? (reward?.total ?? 0) : 0);
  const [cheer, setCheer] = useState(false);

  useEffect(() => {
    if (!reward || motion === 'off') return;
    const total = reward.total;
    let n = 0;
    const step = Math.max(1, Math.ceil(total / 24));
    const h = setInterval(() => {
      n = Math.min(total, n + step);
      setCounted(n);
      sound.play('star', { pitch: 1 + (n / Math.max(1, total)) * 0.5 });
      if (n >= total) clearInterval(h);
    }, 70);
    return () => clearInterval(h);
  }, [reward, motion, sound]);

  useEffect(() => {
    if (reward?.awards.length) {
      const h = setTimeout(() => sound.play('award'), 900);
      return () => clearTimeout(h);
    }
  }, [reward, sound]);

  // Other toys look surprised, then cheer for the winner.
  useEffect(() => {
    const h = setTimeout(() => setCheer(true), 1600);
    return () => clearTimeout(h);
  }, []);

  const winP = match.players[winner];
  const anim = (a: Anim): Anim => (motion === 'off' ? 'none' : a);

  return (
    <section className={`tt-results tt-motion-${motion}`} aria-label="Match results">
      <VictoryEffect effect={effect} motion={motion} />
      <div className="tt-results__hero">
        <h2 className="tt-results__title">{homeWon ? 'You win!' : `${winP.name} wins!`}</h2>
        <p className="tt-results__sub">{homeWon ? 'You are the Toybox Champion!' : 'What a race! Great playing, everyone.'}</p>
        <div className="tt-results__stage">
          {order.map((p, rank) => {
            const pl = match.players[p];
            const isWin = p === winner;
            const expr: Expression = isWin ? 'victory' : cheer ? 'happy' : rank === order.length - 1 ? 'sad' : 'surprised';
            return (
              <div key={p} className={`tt-podium tt-podium--${rank + 1}`}>
                {isWin && <div className="tt-podium__crown" aria-hidden>★</div>}
                <ToyCharacter id={pl.character} hat={pl.home ? hat : null} expression={expr} anim={anim(isWin ? 'victory' : cheer ? 'happy' : rank === order.length - 1 ? 'sad' : 'surprised')} size={isWin ? 150 : 84} title={`${pl.name}: ${CHARACTER_BY_ID.get(pl.character)?.name}`} />
                <div className="tt-podium__step">
                  <b>{rank + 1}</b>
                  <span>{pl.name}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="tt-results__panel">
        {reward ? (
          <div className="tt-reward" aria-label={`You earned ${reward.total} stars`}>
            <div className="tt-reward__total">
              <StarIcon size={48} />
              <b>+{counted}</b>
            </div>
            <ul className="tt-reward__rows">
              <li>
                Played a match <b>+{reward.play}</b>
              </li>
              {reward.win > 0 && (
                <li>
                  Won the match <b>+{reward.win}</b>
                </li>
              )}
              {reward.bonus > 0 && (
                <li>
                  Bonus stars found <b>+{reward.bonus}</b>
                </li>
              )}
              {reward.awards.map((a) => (
                <li key={a.id}>
                  Award: {ACHIEVEMENT_BY_ID.get(a.id)?.name} <b>+{a.stars}</b>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="tt-note">Stars for this match have already been collected.</p>
        )}

        {reward && reward.awards.length > 0 && <NewAwards awards={reward.awards} />}

        {home && home.toys.length > 0 && <p className="tt-note">Toys found: {home.toys.map((t) => TOY_BY_ID.get(t)?.name).join(', ')}</p>}

        <table className="tt-stats-table">
          <caption>Match stats ({match.turnCount + 1} turns)</caption>
          <thead>
            <tr>
              <th scope="col">Player</th>
              <th scope="col">Rolls</th>
              <th scope="col">Ramps</th>
              <th scope="col">Slides</th>
              <th scope="col">Surprises</th>
            </tr>
          </thead>
          <tbody>
            {order.map((p) => {
              const pl = match.players[p];
              return (
                <tr key={p}>
                  <th scope="row">{pl.name}</th>
                  <td>{pl.stats.rolls}</td>
                  <td>{pl.stats.ramps}</td>
                  <td>{pl.stats.slides}</td>
                  <td>{pl.stats.events}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="tt-results__buttons">
          <Btn kind="go" big icon="restart" onClick={onPlayAgain}>
            Play again
          </Btn>
          <Btn kind="blue" icon="book" onClick={onCollection}>
            View collection
          </Btn>
          <Btn kind="soft" icon="home" onClick={onMenu}>
            Toybox Trouble menu
          </Btn>
        </div>
      </div>
    </section>
  );
}
