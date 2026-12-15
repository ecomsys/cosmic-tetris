/**
 * Single source of truth for the music playlist.
 *
 * The track list itself lives in the shared cosmic-game-assets library and
 * is imported here from its jsDelivr export (same mechanism as Cosmic
 * Galaxy) — do not duplicate the URLs in the game.
 *
 * Version note: keep this import in sync with the `test.alias` entry in
 * vite.config.js. Node cannot load https: modules, so Vitest must alias
 * this exact URL to tests/fixtures/cdn-tracks.js or the sfx suite fails
 * to load (this broke CI: the alias pointed at @v2.0.0 while this file
 * imports @v1.0.0). The AudioManager already skips broken CDN tracks,
 * so playback degrades gracefully if a track URL ever 404s.
 */
export { CDN_TRACKS } from 'https://cdn.jsdelivr.net/gh/ecomsys/cosmic-game-assets@v1.0.0/exports/cdn-tracks.js';

import { CDN_TRACKS } from 'https://cdn.jsdelivr.net/gh/ecomsys/cosmic-game-assets@v1.0.0/exports/cdn-tracks.js';

/** Playlist used by the AudioManager; frozen so it cannot be mutated. */
export const MUSIC_TRACKS = Object.freeze(
  Array.isArray(CDN_TRACKS) ? [...CDN_TRACKS] : [],
);
