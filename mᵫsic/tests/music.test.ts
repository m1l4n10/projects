import test from "node:test";
import assert from "node:assert/strict";
import { availableTracks, formatTime, matches, recommend, sameArtist, smartShuffle } from "../src/lib/music";
import type { Track } from "../src/lib/types";

function track(id: string, artists: string[], extra: Partial<Track> = {}): Track {
  return { id, filename: id, title: id, artists, genres: [], duration: 120, src: "/" + id, added: 0, ...extra };
}
const collisions = (ts: Track[]) => ts.slice(1).filter((t, i) => sameArtist(ts[i], t)).length;
function minimum(ts: Track[], first?: string): number {
  if (!ts.length) return 0;
  return Math.min(...ts.filter(t => !first || t.id === first).map(t => {
    const rest = ts.filter(x => x !== t);
    if (!rest.length) return 0;
    return Math.min(...rest.map(next => Number(sameArtist(t, next)) + minimum([next, ...rest.filter(x => x !== next)], next.id)));
  }));
}
test("search uses normalized metadata, multiple artists and year", () => {
  const t = track("1", ["Björk", "Guest"], { title: "Jóga", year: 1997, genres: ["Electronic"], album: "Homogenic" });
  assert.ok(matches(t, "bjork guest 1997 joga"));
  assert.ok(matches(t, "homogenic electronic"));
  assert.ok(!matches(t, "1998"));
  assert.equal(formatTime(125.8), "2:05");
  assert.equal(formatTime(Infinity), "0:00");
});
test("shuffle keeps every track, honors the starting track and minimizes overlaps", () => {
  const cases = [
    [track("1", ["A"]), track("2", ["A"]), track("3", ["A"]), track("4", ["B"])],
    [track("1", ["A", "B"]), track("2", ["B", "C"]), track("3", ["A", "C"]), track("4", ["D"])],
    [track("1", ["A"]), track("2", ["B"]), track("3", ["A"]), track("4", ["C"]), track("5", ["B"])],
  ];
  for (const ts of cases) for (const first of [undefined, ts[0].id, ts.at(-1)!.id]) {
    const expected = minimum(ts, first);
    const original = ts.map(t => t.id);
    for (let i = 0; i < 10; i++) {
      const shuffled = smartShuffle(ts, first);
      assert.deepEqual([...shuffled.map(t => t.id)].sort(), [...original].sort());
      assert.equal(collisions(shuffled), expected);
      if (first) assert.equal(shuffled[0].id, first);
    }
    assert.deepEqual(ts.map(t => t.id), original);
  }
});
test("recommendations rank matching metadata and exclude playlist tracks", () => {
  const a = track("a", ["A"], { genres: ["Jazz"], album: "Album" });
  const b = track("b", ["A"], { genres: ["Jazz"] });
  const c = track("c", ["C"], { genres: ["Rock"] });
  assert.deepEqual(recommend([a, c, b], [a]).map(t => t.id), ["b", "c"]);
});

test("playlist search and recommendations reflect additions and removals by ID", () => {
  const a = track("a", ["A"], { title: "Same" });
  const b = track("b", ["B"], { title: "Same" });
  const all = [a, b];
  assert.deepEqual(availableTracks(all, ["a"]).filter(t => matches(t, "Same")).map(t => t.id), ["b"]);
  assert.deepEqual(availableTracks(all, ["a", "b"]), []);
  assert.deepEqual(availableTracks(all, ["a"]).map(t => t.id), ["b"]);
  assert.deepEqual(recommend(all, [a, b]), []);
  assert.deepEqual(recommend(all, [a]).map(t => t.id), ["b"]);
});
