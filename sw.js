self.shell = {"revision":"8465b5ab4c4085eb","scripts":{"assets/index-D0SnyE3X.js":"sha256-GG8xH5lyJV6lPOOyr5AoyVMAx08GNY3a1XKP8OOOgwU="}};
// Only store the public app shell and artwork; never intercept API calls,
// local projects, exports or other applications on the same Pages origin.
const base = self.registration.scope;
const prefix = `songforge:${base}:`;
const current = prefix + self.shell.revision;
const scripts = new Map(
  Object.entries(self.shell.scripts).map(([file, integrity]) => [
    new URL(file, base).href,
    integrity,
  ]),
);
const art =
  /^(?:brand\.png|(?:welcome|portrait|banner[0-2]|cover[0-2])\.webp)$/;
const isArt = (url) => url.startsWith(base) && art.test(url.slice(base.length));

async function install() {
  const cache = await caches.open(current);
  const page = await fetch(base, { cache: "no-cache" });
  if (!page.ok || page.redirected) throw Error("Cannot cache studio page");
  const html = await page.clone().text();
  if (
    !html.includes(
      `<meta name="songforge-build" content="${self.shell.revision}">`,
    )
  )
    throw Error("Page and script versions do not match");
  await cache.addAll(
    [...scripts].map(([url, integrity]) => new Request(url, { integrity })),
  );
  await cache.put(base, page);
  // Never replace a working offline version with a partial installation.
  await self.skipWaiting();
}
self.addEventListener("install", (event) => event.waitUntil(install()));
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== current) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

async function serve(request, key) {
  const cache = await caches.open(current);
  const cached = await cache.match(key);
  if (cached) return cached;
  if (!isArt(key)) return fetch(request);
  try {
    const response = await fetch(request);
    if (
      response.ok &&
      !response.redirected &&
      response.headers.get("Content-Type")?.startsWith("image/")
    )
      await cache.put(key, response.clone()).catch(() => {});
    return response;
  } catch {
    // An unseen cover should never block editing or show a broken-image icon.
    const icon = /\/(cover\d|brand)\./.test(key)
      ? '<text x="22" y="42" font-size="30" fill="#ffcb93">♪</text>'
      : "";
    return new Response(
      `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#344047"/>${icon}</svg>`,
      { headers: { "Content-Type": "image/svg+xml" } },
    );
  }
}
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(base)) return;
  const path = request.url.slice(base.length).split("?")[0];
  if (request.mode === "navigate" && (path === "" || path === "index.html"))
    event.respondWith(serve(request, base));
  else if (scripts.has(request.url) || isArt(request.url))
    event.respondWith(serve(request, request.url));
});

// The first visit started before this worker existed. Reuse just the images
// already in the HTTP cache, without downloading the other artwork.
self.addEventListener("message", (event) => {
  if (event.data?.type !== "seen" || !Array.isArray(event.data.urls)) return;
  const urls = event.data.urls.filter(
    (url) => typeof url === "string" && isArt(url),
  );
  event.waitUntil(
    Promise.all(
      urls.map((url) =>
        serve(
          new Request(url, { cache: "only-if-cached", mode: "same-origin" }),
          url,
        ),
      ),
    ),
  );
});
