/**
 * Refreshes public/videos.json, the list behind the Videos tab, from the channel's public YouTube feed.
 * No API key needed. Run by the deploy workflow, or by hand: `npm run videos`.
 *
 *   --check   change nothing; print "changed" or "same" compared with the live site
 *
 * YouTube's feed fails now and then. After a few tries the last known list is kept, so a bad
 * moment at YouTube never empties the tab or blocks a deploy.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { mergeVideos, parseFeed } from './youtube-feed.mjs';

const CHANNEL_ID = 'UCUUFRVK7JQutrPEbZBg6E1w'; // https://www.youtube.com/@BytesBIGAdventures
const LIVE_LIST = 'https://cybernetxapp.github.io/kids-game-hub/videos.json';
const FILE = new URL('../public/videos.json', import.meta.url);

const get = (url, options = {}) => fetch(url, { signal: AbortSignal.timeout(15_000), ...options });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function loadFeed() {
  for (let attempt = 1; attempt <= 6; attempt++) {
    try {
      const res = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const feed = parseFeed(await res.text());
      if (!feed.uploads.length) throw new Error('no videos in the feed');
      return feed;
    } catch (error) {
      console.error(`YouTube feed, try ${attempt}: ${error.message}`);
      await wait(attempt * 2000);
    }
  }
  return null;
}

async function loadLive() {
  try {
    const res = await get(`${LIVE_LIST}?t=${Date.now()}`);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

/** Only a clear "no" counts as gone; a YouTube hiccup keeps the video. */
async function stillPublic(id) {
  try {
    const res = await get(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`,
    );
    return ![400, 401, 403, 404].includes(res.status);
  } catch {
    return true;
  }
}

/** hq720 is the sharp 16:9 picture; a few uploads only have the small one. */
async function thumbnailFor(id) {
  const sharp = `https://i.ytimg.com/vi/${id}/hq720.jpg`;
  const res = await get(sharp, { method: 'HEAD' }).catch(() => null);
  return res && !res.ok ? `https://i.ytimg.com/vi/${id}/mqdefault.jpg` : sharp;
}

const saved = JSON.parse(await readFile(FILE, 'utf8'));
const live = await loadLive();
const known = live ?? saved;
const feed = await loadFeed();

let next = known;
if (feed) {
  const videos = await mergeVideos(feed.uploads, known.videos, stillPublic);
  next = {
    channel: feed.title || known.channel,
    videos: await Promise.all(videos.map(async (v) => ({ ...v, thumbnail: v.thumbnail ?? (await thumbnailFor(v.id)) }))),
  };
}

if (process.argv.includes('--check')) {
  console.log(feed && JSON.stringify(next) !== JSON.stringify(live) ? 'changed' : 'same');
} else {
  await writeFile(FILE, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`${next.videos.length} videos${feed ? '' : ' (YouTube unavailable: kept the last known list)'}`);
}
