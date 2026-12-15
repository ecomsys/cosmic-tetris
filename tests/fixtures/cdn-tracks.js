/**
 * Test-only stand-in for the jsDelivr CDN module.
 *
 * Node's ESM loader cannot import https: URLs, so Vitest aliases the CDN
 * export to this file (see the `test.alias` block in vite.config.js).
 * Production builds are unaffected: Vite keeps the https import external.
 * The URls below mirror the library's v1.0.0 export (the tag imported by
 * src/audio/musicTracks.js; the test alias must match that exact URL);
 * they are only strings here, never fetched by the SFX tests.
 */
export const CDN_TRACKS = [
  'https://cdn.jsdelivr.net/gh/ecomsys/cosmic-game-assets@v1.0.0/tracks/track-02.mp3',
  'https://cdn.jsdelivr.net/gh/ecomsys/cosmic-game-assets@v1.0.0/tracks/track-03.mp3',
  'https://cdn.jsdelivr.net/gh/ecomsys/cosmic-game-assets@v1.0.0/tracks/track-15.mp3',
];
