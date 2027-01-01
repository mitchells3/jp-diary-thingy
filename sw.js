// sw.js — versioned cache-first app shell. Gemini requests are never cached.
const VERSION = 'v45';
const CACHE = `hanashi-nikki-${VERSION}`;
const SHELL = [
  './js/content/ja-vocab-n1.js',
  './js/content/ja-grammar-n1.js',
  './css/exam.css',
  './css/retell.css',
  './js/retell.js',
  './js/views/retell.js',
  './js/views/exam.js',
  './js/exam.js',
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './js/app.js',
  './js/targets.js',
  './js/db.js',
  './js/util.js',
  './js/a11y.js',
  './js/srs.js',
  './js/prompts.js',
  './js/reminders.js',
  './js/charts.js',
  './js/recorder.js',
  './js/wav.js',
  './js/audio-analysis.js',
  './js/ai.js',
  './js/practice-ai.js',
  './js/tts.js',
  './js/story-player.js',
  './js/speak-answer.js',
  './js/speak-ai.js',
  './js/gemini-tts.js',
  './js/views/icons.js',
  './js/views/common.js',
  './js/views/today.js',
  './js/views/practice.js',
  './js/views/session.js',
  './js/views/entry.js',
  './js/views/calendar.js',
  './js/views/review.js',
  './js/views/trends.js',
  './js/views/settings.js',
  './js/lang.js',
  './js/repeat.js',
  './js/backup.js',
  './js/anki.js',
  './js/views/targets.js',
  './js/views/mistakes.js',
  './js/views/lessons.js',
  './js/views/setup.js',
  './css/repeat.css',
  './css/tools.css',
  './css/lessons.css',
  './css/daily.css',
  './css/feedback.css',
  './css/pedagogy.css',
  './js/progress.js',
  './js/views/benchmark.js',
  './js/views/feedback-prefs.js',
  './css/media.css',
  './css/read.css',
  './css/report.css',
  './css/sounds.css',
  './css/guide.css',
  './css/dailyfix.css',
  './js/views/offline.js',
  './js/guide.js',
  './js/views/guide.js',
  './js/content/ja-pairs.js',
  './js/content/ja-pictures.js',
  './js/daily.js',
  './js/decor.js',
  './js/feedback.js',
  './js/mixed.js',
  './js/picture-ai.js',
  './js/pictures-commons.js',
  './js/pron.js',
  './js/reading-ai.js',
  './js/retention.js',
  './js/songs.js',
  './js/tutor-ai.js',
  './js/views/mixed.js',
  './js/views/pictures.js',
  './js/views/read.js',
  './js/views/report.js',
  './js/views/songs.js',
  './js/views/sounds.js',
  './js/views/tutor.js',
  './js/sfx.js',
  './js/yt.js',
  './js/listening-ai.js',
  './js/views/listen.js',
  './js/views/listen-player.js',
  './js/views/listen-watch.js',
  './js/views/fluency.js',
  './js/fluency.js',
  './js/views/listen-core.js',
  './js/content/ja-listening.js',
  './js/content/ko-listening.js',
  './js/content/ko-pictures.js',
  './js/ko-ui.js',
  './css/listen.css',
  './css/fluency.css',
  './js/lessons-engine.js',
  './js/lesson-ai.js',
  './js/level.js',
  './js/views/lesson-player.js',
  './js/views/lesson-settings.js',
  './js/views/lesson-known.js',
  './js/views/card-natural.js',
  './js/handsfree.js',
  './js/sync.js',
  './js/offline-pack.js',
  './css/everyday2.css',
  './js/content/ja-grammar-2.js',
  './js/content/ja-grammar-3.js',
  './js/content/ja-vocab-2.js',
  './js/content/ja-vocab-3.js',
  './js/content/index.js',
  './js/content/ja-grammar.js',
  './js/content/ja-vocab.js',
  './js/content/ja-n5.js',
  './js/content/ja-business.js',
  './js/share.js',
  './js/views/share.js',
  './js/views/howsay.js',
  './css/tracks.css',
  // v8 Korean track
  './js/hangul.js',
  './js/ko-adapt.js',
  './js/views/hangul.js',
  './js/content/ko-grammar.js',
  './js/content/ko-vocab.js',
  './js/content/ko-prompts.js',
  './css/korean.css',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Add individually so one missing file doesn't abort the whole install.
    await Promise.all(SHELL.map((url) =>
      cache.add(new Request(url, { cache: 'reload' })).catch((e) => console.warn('[sw] cache miss', url, e))));
    // First install: activate immediately. Updates wait for the page to send SKIP_WAITING.
    if (!self.registration.active) await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('hanashi-nikki-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('googleapis.com') || url.hostname.endsWith('google.com')) return; // network-only
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = (await cache.match('./index.html')) || (await cache.match('./'));
      if (hit) return hit;
      try { return await fetch(req); } catch { return new Response('Offline', { status: 503 }); }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    } catch (e) {
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || './#/today', self.registration.scope).href;
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (c.url.startsWith(self.registration.scope)) {
        await c.focus();
        try { await c.navigate(target); } catch { /* cross-state */ }
        return;
      }
    }
    await self.clients.openWindow(target);
  })());
});
