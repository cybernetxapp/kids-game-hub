/** Pure helpers for scripts/update-videos.mjs (kept separate so they can be tested without a network). */

/** YouTube's public feed holds only the newest 15 uploads (videos and Shorts together). */
export const FEED_LIMIT = 15;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = (s) =>
  s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(amp|lt|gt|quot|apos));/gi, (_, hex, dec, name) =>
    name ? ENTITIES[name.toLowerCase()] : String.fromCodePoint(hex ? parseInt(hex, 16) : Number(dec)),
  );

const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  return m ? decode(m[1]).trim() : '';
};

/** Parse the channel feed. Every upload is returned; Shorts are flagged. */
export function parseFeed(xml) {
  const [head, ...rest] = xml.split('<entry>');
  return {
    title: tag(head, 'title'),
    uploads: rest
      .map((entry) => ({
        id: tag(entry, 'yt:videoId'),
        title: tag(entry, 'title'),
        published: tag(entry, 'published'),
        short: /<link[^>]+href="[^"]*\/shorts\//.test(entry),
      }))
      .filter((v) => /^[\w-]{11}$/.test(v.id) && v.title),
  };
}

/**
 * Combine the feed with the videos already known, so full videos stay listed after they drop off the
 * end of the 15-item feed. `stillPublic(id)` is asked only about videos too old for the feed to cover.
 */
export async function mergeVideos(uploads, known, stillPublic) {
  const videos = uploads.filter((v) => !v.short).map(({ short: _short, ...v }) => v);
  const inFeed = new Set(uploads.map((v) => v.id));
  const oldest = uploads.reduce((min, v) => Math.min(min, Date.parse(v.published)), Infinity);
  for (const v of known) {
    if (inFeed.has(v.id)) continue;
    // Recent enough that the feed would show it, so it was deleted or made private.
    if (uploads.length < FEED_LIMIT || Date.parse(v.published) >= oldest) continue;
    if (await stillPublic(v.id)) videos.push({ id: v.id, title: v.title, published: v.published, thumbnail: v.thumbnail });
  }
  return videos.sort((a, b) => Date.parse(b.published) - Date.parse(a.published));
}
