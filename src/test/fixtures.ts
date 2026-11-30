import type { GameDefinition, GameModule } from '../game-system/types';

/**
 * A minimal registered test module: proves the launcher can load, mount, talk to
 * and unmount a game without any real gameplay.
 */
export const testModule: GameModule = {
  mount(container, sdk) {
    const root = document.createElement('div');
    root.setAttribute('data-testid', 'test-game');
    const hello = document.createElement('p');
    hello.textContent = `Test module for ${sdk.player.nickname}`;
    const save = document.createElement('button');
    save.textContent = 'Save';
    save.onclick = () => {
      const prev = sdk.progress.load<{ count: number }>()?.count ?? 0;
      sdk.progress.save({ count: prev + 1 });
    };
    const exit = document.createElement('button');
    exit.textContent = 'Exit test module';
    exit.onclick = () => sdk.exitToLauncher();
    const crash = document.createElement('button');
    crash.textContent = 'Crash';
    crash.onclick = () => sdk.reportError(new Error('boom'));
    root.append(hello, save, exit, crash);
    container.append(root);
    return () => root.remove();
  },
};

export function makeGame(overrides: Partial<GameDefinition> = {}): GameDefinition {
  return {
    id: 'test-game',
    title: 'Test Game',
    description: 'A test module.',
    thumbnail: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>',
    category: 'puzzle',
    version: '1.2.3',
    status: 'available',
    ageRange: { min: 4, max: 7 },
    load: async () => ({ default: testModule }),
    ...overrides,
  };
}
