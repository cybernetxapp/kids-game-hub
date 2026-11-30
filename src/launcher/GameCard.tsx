import { useState, type CSSProperties } from 'react';
import type { GameDefinition } from '../game-system/types';
import { CATEGORIES, formatAgeRange } from '../game-system/registry';
import { Icon } from '../components/Icon';
import { uiSounds } from './uiSounds';

interface GameCardProps {
  game: GameDefinition;
  onPlay: (game: GameDefinition) => void;
  /** Position in the grid, used to stagger the entrance animation. */
  index?: number;
}

export function GameCard({ game, onPlay, index = 0 }: GameCardProps) {
  const [wiggle, setWiggle] = useState(false);
  const comingSoon = game.status === 'coming-soon';
  const age = formatAgeRange(game.ageRange);
  const category = CATEGORIES[game.category];
  const style = {
    '--card-bg': game.theme?.background ?? '#8C6CFF',
    '--card-accent': game.theme?.accent ?? '#FFC83D',
    '--i': index,
  } as CSSProperties;

  const handleClick = () => {
    if (comingSoon) {
      uiSounds.nope();
      setWiggle(true);
      return;
    }
    onPlay(game);
  };

  return (
    <li className="game-card-wrap" style={style}>
      <button
        type="button"
        className={`game-card${comingSoon ? ' game-card--soon' : ''}${wiggle ? ' is-wiggling' : ''}`}
        onClick={handleClick}
        onAnimationEnd={(e) => e.animationName === 'wiggle' && setWiggle(false)}
        aria-disabled={comingSoon || undefined}
        aria-label={comingSoon ? `${game.title}, coming soon` : `Play ${game.title}`}
      >
        <span className="game-card__art">
          <img src={game.thumbnail} alt="" draggable={false} loading="lazy" />
          {comingSoon && <span className="game-card__ribbon">Coming soon</span>}
          {import.meta.env.DEV && game.id === 'game-template' && <span className="game-card__dev">DEV</span>}
        </span>
        <span className="game-card__body">
          <span className="game-card__title">{game.title}</span>
          <span className="game-card__desc">{game.description}</span>
          <span className="game-card__meta">
            <span className="chip">
              <span aria-hidden="true">{category.emoji}</span> {category.label}
            </span>
            {age && <span className="chip chip--age">{age}</span>}
          </span>
          {!comingSoon && (
            <span className="game-card__play" aria-hidden="true">
              <Icon name="play" size={30} />
            </span>
          )}
        </span>
      </button>
    </li>
  );
}
