import "fake-indexeddb/auto";
import test from "node:test";
import assert from "node:assert/strict";
import { loadCover, loadState } from "../src/lib/storage";
import type { LocalState } from "../src/lib/types";

test("existing playlists and covers survive the database rename", async () => {
  const state: LocalState = {
    playlists: [{ id: "p", name: "Mix", trackIds: ["a"], coverId: "cover", created: 1 }],
    settings: { volume: .5, shuffle: true, repeat: "all" },
  };
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.open(["local", "music", "studio"].join("-"), 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("state");
      request.result.createObjectStore("covers");
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(["state", "covers"], "readwrite");
      tx.objectStore("state").put(state, "main");
      tx.objectStore("covers").put(new Blob(["cover"]), "cover");
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => reject(tx.error);
    };
  });
  assert.deepEqual(await loadState(), state);
  assert.equal(await (await loadCover("cover"))?.text(), "cover");
});
