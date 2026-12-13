import { useEffect, useRef, useState } from 'react';
import { Button, IconButton } from '../components/Button';
import { shortTitle, useOnline, useVideos } from './videoStore';

const PLAYER_ORIGIN = 'https://www.youtube-nocookie.com';

function playerUrl(id: string): string {
  const params = new URLSearchParams({
    autoplay: '1',
    playsinline: '1',
    rel: '0', // only suggest videos from the same channel
    iv_load_policy: '3',
    enablejsapi: '1', // lets us hear when the video ends
    origin: window.location.origin,
  });
  return `${PLAYER_ORIGIN}/embed/${id}?${params}`;
}

type LockableOrientation = ScreenOrientation & { lock?: (o: string) => Promise<void>; unlock?: () => void };

/**
 * Plays one video from the channel. Only videos in our own list can open here, and the player is
 * sandboxed so nothing in it can open YouTube or any other page.
 */
export function WatchScreen({ videoId, onExit }: { videoId: string; onExit: () => void }) {
  const { videos } = useVideos();
  const online = useOnline();
  const frame = useRef<HTMLIFrameElement>(null);
  const [state, setState] = useState<'playing' | 'ended' | 'failed'>('playing');
  const video = videos.find((v) => v.id === videoId);

  // Hear from the player when the video finishes or can't play.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== PLAYER_ORIGIN || e.source !== frame.current?.contentWindow || typeof e.data !== 'string') return;
      try {
        const data = JSON.parse(e.data) as { event?: string; info?: unknown };
        if (data.event === 'onError') setState('failed');
        const playerState =
          data.event === 'onStateChange' ? data.info : (data.info as { playerState?: unknown } | null)?.playerState;
        if (playerState === 0) setState('ended');
      } catch {
        /* not a player message */
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  // Sideways fills the screen. Needs full screen, so it quietly does nothing where unsupported (iPhone).
  useEffect(() => {
    const so = window.screen?.orientation as LockableOrientation | undefined;
    const lock = () => void so?.lock?.('landscape').catch(() => {});
    if (document.fullscreenElement) lock();
    else document.addEventListener('fullscreenchange', lock, { once: true });
    return () => {
      document.removeEventListener('fullscreenchange', lock);
      try {
        so?.unlock?.();
      } catch {
        /* ignore */
      }
      if (document.fullscreenElement) void document.exitFullscreen?.().catch(() => {});
    };
  }, []);

  const startListening = () => {
    const send = (message: object) => frame.current?.contentWindow?.postMessage(JSON.stringify(message), PLAYER_ORIGIN);
    send({ event: 'listening', id: 1, channel: 'widget' });
    for (const name of ['onStateChange', 'onError'])
      send({ event: 'command', func: 'addEventListener', args: [name], id: 1, channel: 'widget' });
  };

  let content;
  if (!video) {
    content = <Notice emoji="🔍" title="We couldn't find that video." onExit={onExit} />;
  } else if (state === 'failed' || (!online && state !== 'playing')) {
    content = (
      <Notice
        emoji="📡"
        title={online ? "This video won't play right now." : 'Videos need the internet.'}
        onExit={onExit}
        onAgain={() => setState('playing')}
        againLabel="Try again"
      />
    );
  } else if (state === 'ended') {
    content = (
      <Notice emoji="🎉" title="The end!" onExit={onExit} onAgain={() => setState('playing')} againLabel="Watch again" />
    );
  } else {
    content = (
      <iframe
        ref={frame}
        className="watch__player"
        title={shortTitle(video.title)}
        src={playerUrl(video.id)}
        onLoad={startListening}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        sandbox="allow-scripts allow-same-origin allow-presentation"
      />
    );
  }

  return (
    <main className="watch">
      <div className="watch__bar">
        <IconButton icon="back" label="Back to videos" className="watch__back" onClick={onExit} />
        {video && <h1 className="watch__title">{shortTitle(video.title)}</h1>}
      </div>
      <div className="watch__stage">{content}</div>
    </main>
  );
}

function Notice({
  emoji,
  title,
  onExit,
  onAgain,
  againLabel,
}: {
  emoji: string;
  title: string;
  onExit: () => void;
  onAgain?: () => void;
  againLabel?: string;
}) {
  return (
    <div className="watch__notice" role="alert">
      <div className="watch__emoji" aria-hidden="true">
        {emoji}
      </div>
      <h2>{title}</h2>
      <div className="watch__actions">
        {onAgain && (
          <Button variant="secondary" size="lg" icon="refresh" onClick={onAgain}>
            {againLabel}
          </Button>
        )}
        <Button size="lg" onClick={onExit}>
          More videos
        </Button>
      </div>
    </div>
  );
}
