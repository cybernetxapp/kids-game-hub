import type { CSSProperties } from 'react';
import { Icon } from '../components/Icon';
import { EmptyLibrary } from '../launcher/EmptyLibrary';
import { shortTitle, useOnline, type Video, type VideoList } from './videoStore';

/** The Videos tab: one card per video on the channel. */
export function VideoLibrary({ list, onWatch }: { list: VideoList; onWatch: (video: Video) => void }) {
  const online = useOnline();

  if (!list.videos.length) {
    return online ? (
      <EmptyLibrary title="Videos are on their way!" text="New videos will pop up right here, ready to watch." />
    ) : (
      <EmptyLibrary title="Videos need the internet" text="Ask a grown-up to connect, or go and play a game!" />
    );
  }

  return (
    <>
      {!online && (
        <p className="video-offline" role="status">
          <span aria-hidden="true">📡</span> Videos need the internet. Games still work!
        </p>
      )}
      <ul className={`video-grid${online ? '' : ' is-offline'}`}>
        {list.videos.map((video, i) => (
          <li key={video.id} className="game-card-wrap" style={{ '--i': i } as CSSProperties}>
            <button
              type="button"
              className="game-card video-card"
              aria-label={`Watch ${shortTitle(video.title)}`}
              aria-disabled={!online || undefined}
              onClick={() => online && onWatch(video)}
            >
              <span className="game-card__art video-card__art">
                <img src={video.thumbnail} alt="" draggable={false} loading="lazy" />
              </span>
              <span className="game-card__body">
                <span className="game-card__title video-card__title">{shortTitle(video.title)}</span>
                <span className="game-card__play" aria-hidden="true">
                  <Icon name="play" size={30} />
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
