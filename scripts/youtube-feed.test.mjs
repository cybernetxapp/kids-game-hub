import { FEED_LIMIT, mergeVideos, parseFeed } from './youtube-feed.mjs';

const id = (n) => `video${String(n).padStart(6, '0')}`;
const day = (n) => new Date(Date.UTC(2026, 0, n)).toISOString();
const entry = (n, title, path) =>
  `<entry><yt:videoId>${id(n)}</yt:videoId><title>${title}</title><link rel="alternate" href="https://www.youtube.com/${path}"/><published>${day(n)}</published></entry>`;
const upload = (n, short = false) => ({ id: id(n), title: `V${n}`, published: day(n), short });
const known = (n) => ({ id: id(n), title: `V${n}`, published: day(n), thumbnail: 't' });
const ids = (videos) => videos.map((v) => v.id);

describe('parseFeed', () => {
  it('reads uploads, decodes titles and flags Shorts', () => {
    const feed = parseFeed(
      `<feed><title>Byte&#39;s</title>${entry(2, 'Learn &amp; Explore', 'shorts/x')}${entry(1, 'Episode 1', 'watch?v=x')}</feed>`,
    );
    expect(feed.title).toBe("Byte's");
    expect(feed.uploads).toEqual([
      { id: id(2), title: 'Learn & Explore', published: day(2), short: true },
      { id: id(1), title: 'Episode 1', published: day(1), short: false },
    ]);
  });

  it('finds nothing in an error page', () => {
    expect(parseFeed('<html><title>Error 503</title></html>').uploads).toEqual([]);
  });
});

describe('mergeVideos', () => {
  const fullFeed = Array.from({ length: FEED_LIMIT }, (_, i) => upload(i + 10));

  it('lists full videos newest first, without Shorts', async () => {
    expect(ids(await mergeVideos([upload(1), upload(3, true), upload(2)], [], async () => true))).toEqual([id(2), id(1)]);
  });

  it('keeps older videos that have dropped off a full feed, unless they are gone', async () => {
    const merged = await mergeVideos(fullFeed, [known(2), known(1)], async (v) => v !== id(1));
    expect(merged).toHaveLength(FEED_LIMIT + 1);
    expect(merged.at(-1).id).toBe(id(2));
  });

  it('drops a deleted video the feed should still show', async () => {
    expect(ids(await mergeVideos([upload(2)], [known(1)], async () => true))).toEqual([id(2)]);
  });
});
