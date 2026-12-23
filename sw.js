// Ronie's old voice was a 325 MB model that this worker kept in the browser's database. His voice is now 8.5 MB (voice/),
// which the browser's own cache holds, so all that's left to do is give returning visitors their disk space back and go.
// (Browsers that registered the old worker fetch this file by themselves; nothing on the site registers it any more.)
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  await self.registration.unregister();
  await new Promise((done) => {
    const q = indexedDB.deleteDatabase('ronie-voice');
    q.onsuccess = q.onerror = done;
  });
})()));
