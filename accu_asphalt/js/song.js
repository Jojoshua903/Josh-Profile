// The intro song: always Intro.mp3 next to index.html. There is no picker any more; a song that
// was picked in an older version (kept in IndexedDB) is thrown away so it can't take over.
export const DEFAULT_SONG = { url: 'Intro.mp3', name: 'Flower in a Hurricane (Intro.mp3)', builtin: true };

try { indexedDB.deleteDatabase('accu-asphalt'); } catch (_) {}

export async function loadSong() { return DEFAULT_SONG; }
