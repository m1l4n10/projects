import test from "node:test";
import assert from "node:assert/strict";
import { rememberId, recentPlaylists, recentTracks } from "../src/lib/dashboard";
import type { Playlist, Track } from "../src/lib/types";

test("history moves repeated items to the front and stays bounded", () => {
  assert.deepEqual(rememberId(["a", "b", "c"], "b", 2), ["b", "a"]);
  assert.deepEqual(rememberId(undefined, "a"), ["a"]);
});

test("dashboard skips missing tracks and sorts playlists by use then creation", () => {
  const track: Track = { id: "a", filename: "a", title: "A", artists: [], genres: [], duration: 1, src: "", added: 1 };
  assert.deepEqual(recentTracks(["missing", "a"], new Map([["a", track]])), [track]);
  const playlists: Playlist[] = [
    { id: "a", name: "A", trackIds: [], created: 3 },
    { id: "b", name: "B", trackIds: [], created: 1 },
    { id: "c", name: "C", trackIds: [], created: 2 },
  ];
  assert.deepEqual(recentPlaylists(["b"], playlists).map(p => p.id), ["b", "a", "c"]);
  assert.deepEqual(playlists.map(p => p.id), ["a", "b", "c"]);
});
