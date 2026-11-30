import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMockSdk, validateGameDefinition } from '@game-sdk';
import { Game } from './Game';
import config from './game.config';

// This test file's folder name, which the game's id must match.
const folderName = import.meta.url.split('?')[0].split('/').slice(-2, -1)[0];

/**
 * Tests a game on its own, without the launcher, using the mock SDK.
 * Copy this file with the template and adapt it for your game.
 */
describe('game template', () => {
  afterEach(cleanup);

  it('has a valid definition', () => {
    expect(validateGameDefinition(config, folderName)).toEqual([]);
  });

  it('greets the player and saves progress through the SDK', () => {
    const mock = createMockSdk({ player: { nickname: 'Robin' } });
    render(<Game sdk={mock.sdk} />);

    expect(screen.getByText(/Hi Robin!/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /add a star/i }));
    fireEvent.click(screen.getByRole('button', { name: /add a star/i }));

    expect(mock.sdk.progress.load()).toEqual({ stars: 2 });
    expect(screen.getByText(/2 saved stars/)).toBeInTheDocument();
  });

  it('reacts to pause and exits through the SDK', () => {
    const mock = createMockSdk();
    render(<Game sdk={mock.sdk} />);

    act(() => mock.pause());
    expect(screen.getByText('Paused')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /back to games/i }));
    expect(mock.exitCalls).toBe(1);
  });
});
