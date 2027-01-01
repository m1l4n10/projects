import test from "node:test";
import assert from "node:assert/strict";
import { advanceQueue, createQueue, emptyQueue, enqueue, moveQueued, playQueued, removeQueued, setQueueShuffle } from "../src/lib/playback-queue";
import type { Track } from "../src/lib/types";

const tracks: Track[] = ["a", "b", "c", "d"].map((id, i) => ({
  id, filename: id, title: id, artists: [i % 2 ? "B" : "A"], genres: [], duration: 30, src: id, added: 0,
}));
const lookup = (id: string) => tracks.find(t => t.id === id);
function make(shuffle = false, first?: string) {
  let n = 0;
  return createQueue(tracks, shuffle, { label: "Mix", playlistId: "p" }, () => String(++n), lookup, first);
}
test("queue keeps source and advances, stops, and repeats", () => {
  const q = make(false, "b");
  assert.equal(q.entries[q.index].trackId, "b");
  assert.equal(q.entries[q.index].source.playlistId, "p");
  assert.equal(advanceQueue(q, 1, "one", true).action, "restart");
  const last = playQueued(q, "4");
  assert.equal(advanceQueue(last, 1, "off", true).action, "move");
  const end = advanceQueue(last, 1, "off", true).queue;
  assert.equal(advanceQueue(end, 1, "off", true).action, "stop");
  const wrap = advanceQueue(end, 1, "all", true);
  assert.equal(wrap.queue.index, 0);
  assert.equal(wrap.queue.played.length, 1);
});
test("reorder, remove, enqueue duplicates and play without losing pending entries", () => {
  let q = make();
  q = moveQueued(q, "4", "2");
  assert.deepEqual(q.entries.map(e => e.key), ["1", "4", "2", "3"]);
  q = removeQueued(q, "2");
  q = enqueue(q, { key: "5", trackId: "a", source: { label: "Warteschlange" } });
  q = playQueued(q, "3");
  assert.equal(q.entries[q.index].key, "3");
  assert.deepEqual(q.entries.slice(q.index + 1).map(e => e.key), ["4", "5"]);
  assert.equal(removeQueued(q, "3"), q);
  assert.equal(q.entries.filter(e => e.trackId === "a").length, 2);
});
test("shuffle changes pending order without replaying visited entries", () => {
  const q = advanceQueue(make(), 1, "off", true).queue;
  const shuffled = setQueueShuffle(q, true, lookup);
  assert.equal(shuffled.entries[shuffled.index].trackId, "b");
  assert.deepEqual(new Set(shuffled.entries.map(e => e.key)), new Set(["1", "2", "3", "4"]));
  assert.ok(shuffled.entries.slice(shuffled.index + 1).every(e => !q.played.includes(e.key)));
  const off = setQueueShuffle(shuffled, false, lookup);
  assert.deepEqual(off.entries.slice(off.index + 1).map(e => e.key), ["3", "4"]);
  const single = createQueue([tracks[0]], false, { label: "Test" }, () => "x", lookup);
  assert.equal(advanceQueue(single, 1, "all", true).action, "restart");
  assert.equal(advanceQueue(emptyQueue, 1, "off", true).action, "stop");
});
