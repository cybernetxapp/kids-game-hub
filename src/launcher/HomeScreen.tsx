import { useState } from 'react';
import type { GameDefinition } from '../game-system/types';
import type { GameRegistry } from '../game-system/registry';
import type { Profile } from '../profiles/profileStore';
import { Avatar } from '../components/Avatar';
import { Icon } from '../components/Icon';
import { ProfileSwitcher } from '../profiles/ProfileSwitcher';
import { GameCard } from './GameCard';
import { EmptyLibrary } from './EmptyLibrary';
import { Logo } from './Logo';
import { uiSounds } from './uiSounds';

interface HomeScreenProps {
  registry: GameRegistry;
  player: Profile;
  playerCount: number;
  onPlay: (game: GameDefinition) => void;
  onOpenParent: () => void;
}

export function HomeScreen({ registry, player, playerCount, onPlay, onOpenParent }: HomeScreenProps) {
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const games = registry.visible;

  return (
    <div className="home">
      <div className="home__bg" aria-hidden="true">
        <span className="blob blob--1" />
        <span className="blob blob--2" />
        <span className="blob blob--3" />
      </div>

      <header className="topbar">
        <div className="brand">
          <Logo />
          <span className="brand__name">
            Kids <b>Game Hub</b>
          </span>
        </div>
        <div className="topbar__actions">
          <button
            type="button"
            className="player-chip"
            onClick={() => {
              uiSounds.tap();
              setSwitcherOpen(true);
            }}
            aria-label={`Playing as ${player.nickname}. Change player`}
          >
            <Avatar avatarId={player.avatarId} size={40} label="" />
            <span className="player-chip__name">{player.nickname}</span>
            {playerCount > 1 && <Icon name="swap" size={18} className="player-chip__swap" />}
          </button>
          <button
            type="button"
            className="grownups-btn"
            onClick={() => {
              uiSounds.tap();
              onOpenParent();
            }}
            aria-label="Grown-ups area"
          >
            <Icon name="lock" size={22} />
            <span className="grownups-btn__label">Grown-ups</span>
          </button>
        </div>
      </header>

      <main className="library" aria-labelledby="library-title">
        <h1 id="library-title" className="library__greeting">
          Hi {player.nickname}! <span aria-hidden="true">👋</span>
          <small>{games.length ? 'What shall we play?' : "Let's get ready to play!"}</small>
        </h1>
        {games.length === 0 ? (
          <EmptyLibrary />
        ) : (
          <ul className="game-grid">
            {games.map((game, i) => (
              <GameCard key={game.id} game={game} index={i} onPlay={onPlay} />
            ))}
          </ul>
        )}
      </main>

      <ProfileSwitcher open={switcherOpen} onClose={() => setSwitcherOpen(false)} />
    </div>
  );
}
