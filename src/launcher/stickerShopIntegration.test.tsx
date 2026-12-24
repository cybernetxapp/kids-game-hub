import { act, fireEvent, render, screen } from '@testing-library/react';
import { App } from './App';
import { registry } from '../game-system/gameRegistry';
import { profileService } from '../profiles/profileStore';

/** Sticker Shop Studio wired into the real hub: registry and launcher. */
describe('Sticker Shop Studio in the hub', () => {
  beforeEach(() => {
    profileService.store.set({ profiles: [], activeId: null });
    window.history.replaceState(null, '', '#/');
  });

  it('is discovered by the real registry, in Fun & Games only', () => {
    expect(registry.errors).toEqual([]);
    expect(registry.get('sticker-shop-studio')?.status).toBe('available');
    expect(registry.inSection('fun').map((g) => g.id)).toContain('sticker-shop-studio');
    expect(registry.inSection('learning').map((g) => g.id)).not.toContain('sticker-shop-studio');
  });

  it('launches for the active player and returns to the hub', async () => {
    act(() => {
      profileService.create({ nickname: 'Robin', avatarId: 'fox' });
    });
    window.history.replaceState(null, '', '#/fun');
    render(<App registry={registry} />);
    fireEvent.click(screen.getByRole('button', { name: 'Play Sticker Shop Studio' }));
    expect(await screen.findByText(/Hi Robin! Which shop/, {}, { timeout: 5000 })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^pause/i }));
    fireEvent.click(await screen.findByRole('button', { name: /back to games/i }));
    expect(await screen.findByRole('heading', { name: /hi robin/i })).toBeInTheDocument();
  });
});
