import { useEffect, useMemo } from 'react';
import type { GameRegistry } from '../game-system/registry';
import { GameHost } from '../game-system/GameHost';
import type { PlayerInfo } from '../game-system/types';
import type { Profile } from '../profiles/profileStore';
import { getAvatar } from '../profiles/avatars';
import { Button } from '../components/Button';

interface PlayScreenProps {
  registry: GameRegistry;
  gameId: string;
  player: Profile;
  onExit: () => void;
}

export function toPlayerInfo(profile: Profile): PlayerInfo {
  const avatar = getAvatar(profile.avatarId);
  return { id: profile.id, nickname: profile.nickname, avatar: { ...avatar } };
}

export function PlayScreen({ registry, gameId, player, onExit }: PlayScreenProps) {
  const game = registry.get(gameId);
  const playerInfo = useMemo(() => toPlayerInfo(player), [player]);

  // Leave full screen when the game closes.
  useEffect(
    () => () => {
      if (document.fullscreenElement) void document.exitFullscreen?.().catch(() => {});
    },
    [],
  );

  // Hidden games are not listed but can be opened by direct link (#/play/<id>) while in development.
  if (!game || game.status === 'coming-soon') {
    return (
      <div className="not-found" role="alert">
        <div className="not-found__emoji" aria-hidden="true">
          🔍
        </div>
        <h1>We couldn't find that game.</h1>
        <p>It might not be ready yet.</p>
        <Button variant="primary" size="lg" icon="home" onClick={onExit}>
          Back to games
        </Button>
      </div>
    );
  }

  // Keyed by game + player so switching either starts a fresh session.
  return <GameHost key={`${game.id}:${player.id}`} game={game} player={playerInfo} onExit={onExit} />;
}
