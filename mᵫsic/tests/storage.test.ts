import "fake-indexeddb/auto";
import test from "node:test";
import assert from "node:assert/strict";
import { deleteCover, loadCover, loadState, saveCover, saveState } from "../src/lib/storage";
import type { LocalState } from "../src/lib/types";

test("playlists, settings and cover blobs persist in separate stores", async () => {
  assert.equal(await loadState(), undefined);
  const state: LocalState = {
    playlists: [{ id: "p1", name: "Mix", trackIds: ["b", "a"], coverId: "c1", created: 1 }],
    settings: { volume: .4, shuffle: true, repeat: "one" },
  };
  await saveCover("c1", new Blob(["image data"], { type: "image/webp" }));
  await saveState(state);
  assert.deepEqual(await loadState(), state);
  const cover = await loadCover("c1");
  assert.equal(cover?.type, "image/webp");
  assert.equal(await cover?.text(), "image data");
  await deleteCover("c1");
  assert.equal(await loadCover("c1"), undefined);
});
