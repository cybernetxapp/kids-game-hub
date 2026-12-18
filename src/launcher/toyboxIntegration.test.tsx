import { act, fireEvent, render, screen } from '@testing-library/react';
import { App } from './App';
import { registry } from '../game-system/gameRegistry';
import { createGameSession } from '../game-system/createGameSession';
import { createMemoryStore } from '../storage/keyValueStore';
import { profileService } from '../profiles/profileStore';
import type { GameSettings } from '../game-system/types';

/** Toybox Trouble wired into the real hub: registry, launcher, profiles and saves. */
describe('Toybox Trouble in the hub', () => {
  beforeEach(() => {
    profileService.store.set({ profiles: [], activeId: null });
    window.history.replaceState(null, '', '#/');
  });

  it('is discovered by the real registry, in Fun & Games, with no registry errors', () => {
    expect(registry.errors).toEqual([]);
    const game = registry.get('toybox-trouble');
    expect(game).toBeDefined();
    expect(game!.status).toBe('available');
    expect(registry.inSection('fun').map((g) => g.id)).toContain('toybox-trouble');
    expect(registry.inSection('learning').map((g) => g.id)).not.toContain('toybox-trouble');
  });

  it('launches from the Fun & Games tab for the active player and returns to the hub', async () => {
    act(() => {
      profileService.create({ nickname: 'Robin', avatarId: 'fox' });
    });
    window.history.replaceState(null, '', '#/fun');
    render(<App registry={registry} />);

    fireEvent.click(screen.getByRole('button', { name: 'Play Toybox Trouble' }));
    expect(window.location.hash).toBe('#/play/toybox-trouble');
    expect(await screen.findByText(/Hi Robin!/, {}, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Play!/ })).toBeInTheDocument();

    // The hub's own pause sheet still works on top of the game.
    fireEvent.click(screen.getByRole('button', { name: /pause/i }));
    fireEvent.click(await screen.findByRole('button', { name: /back to games/i }));
    expect(await screen.findByRole('heading', { name: /hi robin/i })).toBeInTheDocument();
  });

  it('keeps each child profile’s save separate', async () => {
    const game = registry.get('toybox-trouble')!;
    const kv = createMemoryStore();
    const settings: GameSettings = { soundEnabled: false, musicEnabled: false, reducedMotion: true };
    const session = (id: string) =>
      createGameSession({
        game,
        player: { id, nickname: id, avatar: { id: 'fox', emoji: '🦊', color: '#f90', label: 'Fox' } },
        kv,
        getSettings: () => settings,
        subscribeSettings: () => () => {},
        onExit: () => {},
        onError: (e) => {
          throw e;
        },
      });
    const a = session('p1');
    const b = session('p2');
    a.sdk.progress.save({ version: 1, stars: 40 });
    expect(b.sdk.progress.load()).toBeNull();
    b.sdk.progress.save({ version: 1, stars: 5 });
    expect(a.sdk.progress.load()).toEqual({ version: 1, stars: 40 });
    expect(b.sdk.progress.load()).toEqual({ version: 1, stars: 5 });
    a.dispose();
    b.dispose();
  });
});
