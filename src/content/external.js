/* ============================================================
   EXTERNAL CONTENT — an optional content bundle beside the build.

   The app normally runs on the content compiled into it. If a `content/`
   folder is served next to index.html, the data in it is used instead, so the
   same build can run somebody else's room without being rebuilt.

   OPT-IN BY PRESENCE. Nothing changes unless content/room.json is there:
   the published site has no such folder, so it behaves exactly as before.
   A bundle that is missing or malformed is ignored, and the app falls back to
   what it was built with rather than failing to start.

   The bundle is produced by the authoring tool, and its shape is normalised
   for editing — the feed is one list with a text per language, the engine
   wants one list per language. Adapting between the two is this module's job,
   so the rest of the app keeps indexing by language exactly as it does now.
   ============================================================ */

const BASE = import.meta.env?.BASE_URL || '/';
const url = (rel) => `${BASE}content/${rel}`;

/** null until init runs; false when there is no bundle. */
let bundle = null;

const getJSON = async (rel) => {
  try {
    const res = await fetch(url(rel), { cache: 'no-cache' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
};

/** A localised value: {en: "…", es: "…"} or a plain string. */
const pick = (value, lang, fallbackLang) => {
  if (value == null || typeof value === 'string') return value ?? '';
  return value[lang] ?? value[fallbackLang] ?? Object.values(value)[0] ?? '';
};

/**
 * Look for a bundle and adapt it. Returns true when one was loaded.
 * Call once, before the server is created and before React renders.
 */
export async function initExternalContent() {
  const room = await getJSON('room.json');
  if (!room || !Array.isArray(room.languages) || !room.languages.length) {
    bundle = false;
    return false;
  }

  const langs = room.languages;
  const base = room.defaultLanguage ?? langs[0];
  const perLang = async (dir) => Object.fromEntries(
    await Promise.all(langs.map(async (l) => [l, await getJSON(`${dir}/${l}.json`)]))
  );

  const [locales, accounts, posts, challenge2, challenge3, feed, hints, final, postsEcho] =
    await Promise.all([
      perLang('locales'), perLang('accounts'), perLang('posts'),
      perLang('challenge2'), perLang('challenge3'),
      getJSON('feed.json'), getJSON('hints.json'), getJSON('final.json'),
      getJSON('posts-echo.json'),
    ]);

  // One shared list with a value per language becomes one list per language.
  const spread = (rows, localisedKeys) => rows == null ? null : Object.fromEntries(
    langs.map((l) => [l, rows.map((row) => {
      const out = { ...row };
      for (const k of localisedKeys) out[k] = pick(row[k], l, base);
      return out;
    })])
  );

  bundle = {
    room,
    langs,
    base,
    locales,
    accounts,
    posts,
    challenge2,
    challenge3,
    feed: spread(feed, ['text']),
    final: spread(final, ['text']),
    postsEcho,
    // hints.json is grouped by challenge, with each field localised.
    hints: hints == null ? null : Object.fromEntries(langs.map((l) => [l,
      Object.fromEntries(Object.entries(hints).map(([group, list]) => [group,
        (list ?? []).map((h) => ({ context: pick(h.context, l, base), clue: pick(h.clue, l, base) })),
      ])),
    ])),
  };

  console.info(`[content] external bundle loaded: ${room.id ?? 'room'} (${langs.join(', ')})`);
  return true;
}

export const hasExternalContent = () => !!bundle;

/**
 * A setting from the bundle's room.json, or the value the app was built with.
 *
 * Everything the app used to hardcode — the countdown, the moderator login,
 * how many accounts the first challenge samples, where the videos live — reads
 * through here, so a bundle can change it and an app without one behaves
 * exactly as it always did.
 */
export function roomSetting(path, fallback) {
  if (!bundle) return fallback;
  const v = path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), bundle.room);
  return v === undefined || v === null || v === '' ? fallback : v;
}

/**
 * The values a room's own text may refer to, so that changing a setting does
 * not leave the text contradicting it.
 *
 * A hint that spells out the password goes stale the moment the password
 * changes. Written as {{credentials.password}} it follows along. Text that
 * names nothing is untouched, so everything already written keeps working.
 */
export const roomVariables = () => ({
  credentials: {
    username: roomSetting('credentials.username', 'echo'),
    password: roomSetting('credentials.password', 'MintAI_mod'),
  },
  appName: roomAppName(bundle?.base, 'ECHO'),
});

/** Resolve those placeholders in a piece of text. */
export function withRoomVariables(text) {
  if (typeof text !== 'string' || !text.includes('{{')) return text;
  const vars = roomVariables();
  return text.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (whole, path) => {
    const v = path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), vars);
    return v == null ? whole : String(v);
  });
}

/**
 * A video for a slot ('intro1', 'intro2', 'explainer', 'outroSuccess',
 * 'outroFail') in a language. Bundles hold a URL per language; without one the
 * caller's own path is used.
 */
export function roomVideo(slot, lang, fallback) {
  const slots = roomSetting(`video.${slot}`, null);
  if (!slots) return fallback;
  return slots[lang] ?? slots[bundle?.base] ?? fallback;
}
/**
 * Where a file the bundle carries actually lives, or null when the path is not
 * one of the bundle's own.
 *
 * Images a teacher uploads are written into the bundle, at content/media/…,
 * and referenced from the content as "media/<name>.webp" — relative to the
 * bundle, not to the page. Resolved against the page they would miss the
 * content/ folder entirely and 404, which is how an uploaded avatar came out
 * blank while every text edit around it worked.
 */
export function bundlePath(relative) {
  if (!bundle || typeof relative !== 'string') return null;
  return relative.startsWith('media/') ? `${BASE}content/${relative}` : null;
}

export const externalRoom = () => (bundle ? bundle.room : null);

/** The room title from the bundle in the given language, or null without one. */
export function roomTitle(lang) {
  if (!bundle?.room?.title) return null;
  return pick(bundle.room.title, lang, bundle.base) || null;
}

/**
 * The social network's name in the given language, or the fallback without one.
 * The setting holds a name per language, so it cannot be shown as it is.
 */
export function roomAppName(lang, fallback) {
  return pick(roomSetting('branding.appName', null), lang, bundle?.base) || fallback;
}

/** Each getter returns the bundle's data, or null to keep the built-in one. */
export const externalLocales = () => bundle?.locales ?? null;
export const externalFeed = () => bundle?.feed ?? null;
export const externalHints = () => bundle?.hints ?? null;
export const externalChallenge2 = () => bundle?.challenge2 ?? null;
export const externalChallenge3 = () => bundle?.challenge3 ?? null;
export const externalFinal = () => bundle?.final ?? null;

/**
 * Accounts and posts are seeded into the simulated backend, which expects the
 * fields the .jsx databases carry — an id, Date objects, a comments array.
 */
export function externalSeeds(lang) {
  if (!bundle) return null;
  const accounts = bundle.accounts?.[lang];
  const posts = bundle.posts?.[lang];
  if (!accounts || !posts) return null;

  const when = (v) => (v ? new Date(v) : new Date());
  const users = accounts.map((a) => ({
    ...a,
    _id: a.id ?? a.username,
    createdAt: when(a.createdAt),
    updatedAt: when(a.updatedAt ?? a.createdAt),
  }));
  const feedPosts = posts.map((p) => ({
    ...p,
    _id: p.id,
    type: p.type ?? 'image',
    createdAt: when(p.createdAt),
    updatedAt: when(p.updatedAt ?? p.createdAt),
    likes: p.likes ?? { likeCount: 0 },
    comments: (p.comments ?? []).map((c) => ({
      ...c,
      _id: c.id ?? `${p.id}-c`,
      createdAt: when(c.createdAt),
      updatedAt: when(c.createdAt),
      votes: c.votes ?? { upvotedBy: [], downvotedBy: [] },
    })),
  }));
  const echo = (bundle.postsEcho ?? []).map((p, i) => ({
    ...p,
    _id: p.id ?? `echo-${i + 1}`,
    type: p.type ?? 'image',
    createdAt: when(p.createdAt),
    updatedAt: when(p.createdAt),
    likes: p.likes ?? { likeCount: 0 },
    comments: p.comments ?? [],
  }));
  return { users, posts: feedPosts, postsECHO: echo };
}
