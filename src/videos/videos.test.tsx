import { act, fireEvent, render, screen } from '@testing-library/react';
import { App } from '../launcher/App';
import { buildRegistry } from '../game-system/registry';
import { profileService } from '../profiles/profileStore';
import shipped from '../../public/videos.json?raw';
import { parseVideoList, refreshVideos, setVideoList, shortTitle } from './videoStore';

const PLAYER = 'https://www.youtube-nocookie.com';
const video = (id: string, title: string) => ({
  id,
  title,
  published: '2026-12-09T00:00:00+00:00',
  thumbnail: `https://i.ytimg.com/vi/${id}/hq720.jpg`,
});
const list = {
  channel: 'Byte',
  videos: [video('aaaaaaaaaaa', "Byte's Big Adventure | Episode 2: Zip"), video('bbbbbbbbbbb', 'Hello')],
};

const playerSays = (data: object, origin = PLAYER) => {
  const source = screen.getByTitle<HTMLIFrameElement>('Episode 2: Zip').contentWindow;
  act(() => {
    window.dispatchEvent(new MessageEvent('message', { origin, source, data: JSON.stringify(data) }));
  });
};

describe('video list', () => {
  it('ships a valid list', () => {
    const raw = JSON.parse(shipped) as { videos: unknown[] };
    expect(parseVideoList(raw)!.videos).toHaveLength(raw.videos.length);
  });

  it('drops entries that are not safe, complete videos', () => {
    const bad = [null, { id: 'x' }, { ...video('ccccccccccc', 'Elsewhere'), thumbnail: 'https://example.com/a.jpg' }];
    expect(parseVideoList({ videos: [...bad, list.videos[0]] })!.videos).toEqual([list.videos[0]]);
    expect(parseVideoList('nope')).toBeNull();
  });

  it('shortens the series name', () => {
    expect(shortTitle("Byte's Big Adventure | Episode 04: The Tiny Garden Giants")).toBe(
      'Episode 04: The Tiny Garden Giants',
    );
    expect(shortTitle('Something else')).toBe('Something else');
  });
});

describe('Videos tab', () => {
  beforeEach(() => {
    profileService.store.set({ profiles: [], activeId: null });
    profileService.create({ nickname: 'Robin', avatarId: 'fox' });
    setVideoList(list);
    window.history.replaceState(null, '', '#/');
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const openVideo = () => {
    render(<App registry={buildRegistry([])} />);
    fireEvent.click(screen.getByRole('button', { name: /videos.*2 videos/i }));
    expect(screen.getByRole('tab', { name: /videos/i })).toHaveAttribute('aria-selected', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Watch Episode 2: Zip' }));
  };

  it('plays a video in a player that cannot open other pages', () => {
    openVideo();
    const player = screen.getByTitle('Episode 2: Zip');
    expect(player.getAttribute('src')).toMatch(`${PLAYER}/embed/aaaaaaaaaaa?`);
    expect(player.getAttribute('sandbox')).not.toMatch(/popups|top-navigation/);
  });

  it('shows our own ending, then plays again or goes back', async () => {
    openVideo();
    playerSays({ event: 'infoDelivery', info: { playerState: 0 } }, 'https://example.com');
    expect(screen.queryByText('The end!')).not.toBeInTheDocument();
    playerSays({ event: 'infoDelivery', info: { playerState: 0 } });
    fireEvent.click(screen.getByRole('button', { name: 'Watch again' }));
    playerSays({ event: 'onStateChange', info: 0 });
    fireEvent.click(screen.getByRole('button', { name: 'More videos' }));
    expect(await screen.findByRole('tab', { name: /videos/i })).toHaveAttribute('aria-selected', 'true');
  });

  it('is friendly when a video cannot play', () => {
    openVideo();
    playerSays({ event: 'onError', info: 150 });
    expect(screen.getByText(/won't play right now/i)).toBeInTheDocument();
  });

  it('never plays a video that is not on the channel', () => {
    window.history.replaceState(null, '', '#/watch/zzzzzzzzzzz');
    const { container } = render(<App registry={buildRegistry([])} />);
    expect(screen.getByText(/couldn't find that video/i)).toBeInTheDocument();
    expect(container.querySelector('iframe')).toBeNull();
  });

  it('explains when there is no internet', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    window.history.replaceState(null, '', '#/videos');
    render(<App registry={buildRegistry([])} />);
    expect(screen.getByRole('status')).toHaveTextContent(/need the internet/i);
    fireEvent.click(screen.getByRole('button', { name: 'Watch Hello' }));
    expect(window.location.hash).toBe('#/videos');
  });

  it('picks up new videos and keeps the old list when the fetch fails', async () => {
    window.history.replaceState(null, '', '#/videos');
    render(<App registry={buildRegistry([])} />);
    const newer = { ...list, videos: [video('ddddddddddd', 'Brand new'), ...list.videos] };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(newer))));
    await act(refreshVideos);
    expect(screen.getByText('Brand new')).toBeInTheDocument();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    await act(refreshVideos);
    expect(screen.getByText('Brand new')).toBeInTheDocument();
  });
});
