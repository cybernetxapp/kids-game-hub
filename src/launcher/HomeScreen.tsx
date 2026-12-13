import { useState, type CSSProperties } from 'react';
import type { GameDefinition, GameSection } from '../game-system/types';
import { SECTIONS, type GameRegistry } from '../game-system/registry';
import type { Profile } from '../profiles/profileStore';
import { Avatar } from '../components/Avatar';
import { Icon } from '../components/Icon';
import { ProfileSwitcher } from '../profiles/ProfileSwitcher';
import { GameCard } from './GameCard';
import { EmptyLibrary } from './EmptyLibrary';
import { Logo } from './Logo';
import type { LibraryTab } from './router';
import { uiSounds } from './uiSounds';
import { VideoLibrary } from '../videos/VideoLibrary';
import { useVideos, type Video } from '../videos/videoStore';

interface HomeScreenProps {
  registry: GameRegistry;
  player: Profile;
  playerCount: number;
  onPlay: (game: GameDefinition) => void;
  onWatch: (video: Video) => void;
  onOpenParent: () => void;
  /** The open library tab, or undefined for the "What shall we do?" choice. */
  section?: LibraryTab;
  /** Pick a tab: `fromChoice` is true when picked on the choice screen (so Back returns to it). */
  onSection: (section: LibraryTab, fromChoice: boolean) => void;
}

const TABS: Record<LibraryTab, { label: string; emoji: string; question: string }> = {
  fun: { ...SECTIONS.fun, question: 'What shall we play?' },
  learning: { ...SECTIONS.learning, question: 'What shall we learn?' },
  videos: { label: 'Videos', emoji: '📺', question: 'What shall we watch?' },
};
const TAB_IDS = Object.keys(TABS) as LibraryTab[];

const EMPTY: Record<GameSection, { title: string; text: string }> = {
  fun: { title: 'Games are on their way!', text: 'New games will pop up right here, ready to play.' },
  learning: { title: 'Learning games are on their way!', text: 'New things to learn will pop up right here.' },
};

function countLabel(n: number, thing: string) {
  if (n === 0) return 'Coming soon!';
  return `${n} ${thing}${n === 1 ? '' : 's'}`;
}

export function HomeScreen({
  registry,
  player,
  playerCount,
  onPlay,
  onWatch,
  onOpenParent,
  section,
  onSection,
}: HomeScreenProps) {
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const videos = useVideos();
  const games = section && section !== 'videos' ? registry.inSection(section) : [];
  const countOf = (id: LibraryTab) => (id === 'videos' ? videos.videos.length : registry.inSection(id).length);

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

      {section === undefined ? (
        <main className="library" aria-labelledby="library-title">
          <h1 id="library-title" className="library__greeting">
            Hi {player.nickname}! <span aria-hidden="true">👋</span>
            <small>What shall we do?</small>
          </h1>
          <ul className="section-choice">
            {TAB_IDS.map((id, i) => (
              <li key={id} className="section-choice__wrap" style={{ '--i': i } as CSSProperties}>
                <button
                  type="button"
                  className={`section-choice__btn section-choice__btn--${id}`}
                  onClick={() => {
                    uiSounds.open();
                    onSection(id, true);
                  }}
                >
                  <span className="section-choice__emoji" aria-hidden="true">
                    {TABS[id].emoji}
                  </span>
                  <span className="section-choice__label">{TABS[id].label}</span>
                  <span className="section-choice__count">{countLabel(countOf(id), id === 'videos' ? 'video' : 'game')}</span>
                </button>
              </li>
            ))}
          </ul>
        </main>
      ) : (
        <main className="library" aria-labelledby="library-title">
          <h1 id="library-title" className="library__greeting">
            Hi {player.nickname}! <span aria-hidden="true">👋</span>
            <small>{countOf(section) ? TABS[section].question : "Let's get ready!"}</small>
          </h1>
          <div className="section-tabs" role="tablist" aria-label="Library">
            {TAB_IDS.map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`tab-${id}`}
                aria-selected={id === section}
                aria-controls="library-panel"
                className={`section-tabs__tab section-tabs__tab--${id}`}
                onClick={() => {
                  if (id === section) return;
                  uiSounds.tap();
                  onSection(id, false);
                }}
              >
                <span aria-hidden="true">{TABS[id].emoji}</span> {TABS[id].label}
              </button>
            ))}
          </div>
          <div id="library-panel" role="tabpanel" aria-labelledby={`tab-${section}`} key={section}>
            {section === 'videos' ? (
              <VideoLibrary list={videos} onWatch={onWatch} />
            ) : games.length === 0 ? (
              <EmptyLibrary {...EMPTY[section]} />
            ) : (
              <ul className="game-grid">
                {games.map((game, i) => (
                  <GameCard key={game.id} game={game} index={i} onPlay={onPlay} />
                ))}
              </ul>
            )}
          </div>
        </main>
      )}

      <ProfileSwitcher open={switcherOpen} onClose={() => setSwitcherOpen(false)} />
    </div>
  );
}
