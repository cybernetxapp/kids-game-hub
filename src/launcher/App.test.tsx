import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { App } from './App';
import { buildRegistry } from '../game-system/registry';
import { profileService } from '../profiles/profileStore';
import { makeGame } from '../test/fixtures';

const emptyRegistry = buildRegistry([]);
const registry = buildRegistry([
  { source: '../games/test-game/game.config.ts', definition: makeGame() },
  {
    source: '../games/later-game/game.config.ts',
    definition: makeGame({ id: 'later-game', title: 'Later Game', status: 'coming-soon' }),
  },
]);

function addPlayer(nickname = 'Robin') {
  act(() => {
    profileService.create({ nickname, avatarId: 'fox' });
  });
}

describe('App navigation', () => {
  beforeEach(() => {
    profileService.store.set({ profiles: [], activeId: null });
    window.history.replaceState(null, '', '#/');
  });

  it('asks a grown-up to create the first player, then shows the empty library', () => {
    render(<App registry={emptyRegistry} />);
    expect(screen.getByRole('heading', { name: /welcome to kids game hub/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Nickname'), { target: { value: 'Robin' } });
    fireEvent.click(screen.getByRole('radio', { name: 'Panda' }));
    fireEvent.click(screen.getByRole('button', { name: /let's play/i }));

    expect(screen.getByRole('heading', { name: /hi robin/i })).toBeInTheDocument();
    expect(screen.getByText('What shall we do?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /fun & games/i }));
    expect(screen.getByText(/games are on their way/i)).toBeInTheDocument();
  });

  it('shows a validation message for an empty nickname', () => {
    render(<App registry={emptyRegistry} />);
    fireEvent.click(screen.getByRole('button', { name: /let's play/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/type a nickname/i);
  });

  it('launches a game from its card and returns to the library', async () => {
    addPlayer();
    window.history.replaceState(null, '', '#/fun');
    render(<App registry={registry} />);

    const cards = screen.getAllByRole('listitem');
    expect(within(cards[0]).getByText('Test Game')).toBeInTheDocument();
    expect(within(cards[0]).getByText('Ages 4–7')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Play Test Game' }));
    expect(window.location.hash).toBe('#/play/test-game');
    expect(await screen.findByText('Test module for Robin', {}, { timeout: 2000 })).toBeInTheDocument();

    fireEvent.click(screen.getByText('Exit test module'));
    expect(await screen.findByRole('heading', { name: /hi robin/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /fun & games/i })).toHaveAttribute('aria-selected', 'true');
  });

  it('does not launch coming-soon games', () => {
    addPlayer();
    window.history.replaceState(null, '', '#/fun');
    render(<App registry={registry} />);
    fireEvent.click(screen.getByRole('button', { name: 'Later Game, coming soon' }));
    expect(window.location.hash).toBe('#/fun');
    expect(screen.getByText('Coming soon')).toBeInTheDocument();
  });

  it('shows a friendly screen for an unknown game link', () => {
    addPlayer();
    window.history.replaceState(null, '', '#/play/nope');
    render(<App registry={registry} />);
    expect(screen.getByText(/couldn't find that game/i)).toBeInTheDocument();
  });

  it('does not list hidden games but opens them by direct link', async () => {
    addPlayer();
    const withHidden = buildRegistry([
      { source: '../games/wip-game/game.config.ts', definition: makeGame({ id: 'wip-game', status: 'hidden' }) },
    ]);
    window.history.replaceState(null, '', '#/fun');
    render(<App registry={withHidden} />);
    expect(screen.getByText(/games are on their way/i)).toBeInTheDocument();

    act(() => {
      window.location.hash = '#/play/wip-game';
    });
    expect(await screen.findByText('Test module for Robin', {}, { timeout: 2000 })).toBeInTheDocument();
  });

  it('opens on a Fun or Learning choice and sorts games into tabs', () => {
    addPlayer();
    const mixed = buildRegistry([
      { source: '../games/test-game/game.config.ts', definition: makeGame() },
      {
        source: '../games/abc-game/game.config.ts',
        definition: makeGame({ id: 'abc-game', title: 'ABC Game', section: 'learning' }),
      },
    ]);
    render(<App registry={mixed} />);
    const fun = screen.getByRole('button', { name: /fun & games/i });
    expect(fun).toHaveTextContent('1 game');

    fireEvent.click(screen.getByRole('button', { name: /learning/i }));
    expect(window.location.hash).toBe('#/learning');
    expect(screen.getByRole('tab', { name: /learning/i })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('ABC Game')).toBeInTheDocument();
    expect(screen.queryByText('Test Game')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /fun & games/i }));
    expect(window.location.hash).toBe('#/fun');
    expect(screen.getByText('Test Game')).toBeInTheDocument();
    expect(screen.queryByText('ABC Game')).not.toBeInTheDocument();
  });

  it('shows a friendly empty Learning tab', () => {
    addPlayer();
    window.history.replaceState(null, '', '#/learning');
    render(<App registry={registry} />);
    expect(screen.getByText(/learning games are on their way/i)).toBeInTheDocument();
  });

  it('switches between players', () => {
    addPlayer('Robin');
    addPlayer('Mia');
    render(<App registry={emptyRegistry} />);
    fireEvent.click(screen.getByRole('button', { name: /playing as robin/i }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /mia/i }));
    expect(screen.getByRole('heading', { name: /hi mia/i })).toBeInTheDocument();
  });

  it('protects the grown-ups area with the parental gate', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0); // "six times six"
    addPlayer();
    render(<App registry={registry} />);

    fireEvent.click(screen.getByRole('button', { name: /grown-ups area/i }));
    expect(screen.getByText('What is six times six?')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '9' }));
    fireEvent.click(screen.getByRole('button', { name: /enter/i }));
    expect(screen.getByText(/not quite/i)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Grown-ups' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '3' }));
    fireEvent.click(screen.getByRole('button', { name: '6' }));
    fireEvent.click(screen.getByRole('button', { name: /enter/i }));
    expect(screen.getByRole('heading', { name: 'Grown-ups' })).toBeInTheDocument();
    expect(screen.getByText('Installed games (2)')).toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it('lets a grown-up delete a player after confirming', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    addPlayer('Robin');
    addPlayer('Mia');
    render(<App registry={registry} />);
    fireEvent.click(screen.getByRole('button', { name: /grown-ups area/i }));
    fireEvent.click(screen.getByRole('button', { name: '3' }));
    fireEvent.click(screen.getByRole('button', { name: '6' }));
    fireEvent.click(screen.getByRole('button', { name: /enter/i }));

    fireEvent.click(screen.getByRole('button', { name: 'Delete Mia' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete player' }));
    expect(profileService.store.get().profiles.map((p) => p.nickname)).toEqual(['Robin']);
    vi.restoreAllMocks();
  });
});
