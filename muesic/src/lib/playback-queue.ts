import { smartShuffle } from "./music";
import type { RepeatMode, Track } from "./types";

export type QueueSource = { label: string; playlistId?: string };
export type QueueEntry = { key: string; trackId: string; source: QueueSource };
export type PlaybackQueue = {
  entries: QueueEntry[];
  baseOrder: string[];
  index: number;
  played: string[];
};
export const emptyQueue: PlaybackQueue = { entries: [], baseOrder: [], index: -1, played: [] };
type Lookup = (id: string) => Track | undefined;

function shuffled(entries: QueueEntry[], lookup: Lookup, first?: QueueEntry) {
  const all = first ? [first, ...entries.filter(e => e.key !== first.key)] : entries;
  // Entry keys let the same song appear more than once in the queue.
  const tracks = all.flatMap(e => {
    const t = lookup(e.trackId);
    return t ? [{ ...t, id: e.key }] : [];
  });
  const byKey = new Map(all.map(e => [e.key, e]));
  const ordered = smartShuffle(tracks, first?.key).map(t => byKey.get(t.id)!);
  const found = new Set(ordered.map(e => e.key));
  return [...ordered, ...all.filter(e => !found.has(e.key))];
}
export function createQueue(tracks: Track[], shuffle: boolean, source: QueueSource, key: () => string, lookup: Lookup, firstId?: string): PlaybackQueue {
  const entries = tracks.map(t => ({ key: key(), trackId: t.id, source }));
  const first = firstId ? entries.find(e => e.trackId === firstId) : undefined;
  const ordered = shuffle ? shuffled(entries, lookup, first) : entries;
  const index = first ? ordered.findIndex(e => e.key === first.key) : 0;
  return { entries: ordered, baseOrder: entries.map(e => e.key), index: entries.length ? index : -1,
    played: entries.length ? [ordered[index].key] : [] };
}
export function setQueueShuffle(q: PlaybackQueue, enabled: boolean, lookup: Lookup): PlaybackQueue {
  const current = q.entries[q.index];
  if (!current) return q;
  const byKey = new Map(q.entries.map(e => [e.key, e]));
  const history = q.played.filter(k => k !== current.key).flatMap(k => byKey.get(k) ? [byKey.get(k)!] : []);
  const used = new Set([...q.played, current.key]);
  const pending = q.baseOrder.filter(k => !used.has(k)).flatMap(k => byKey.get(k) ? [byKey.get(k)!] : []);
  const tail = enabled ? shuffled(pending, lookup, current).slice(1) : pending;
  return { ...q, entries: [...history, current, ...tail], index: history.length };
}
export function enqueue(q: PlaybackQueue, entry: QueueEntry): PlaybackQueue {
  return { ...q, entries: [...q.entries, entry], baseOrder: [...q.baseOrder, entry.key] };
}
export function removeQueued(q: PlaybackQueue, key: string): PlaybackQueue {
  const i = q.entries.findIndex(e => e.key === key);
  if (i <= q.index || i < 0) return q;
  return { ...q, entries: q.entries.filter(e => e.key !== key), baseOrder: q.baseOrder.filter(k => k !== key) };
}
function moveKey(keys: string[], from: string, to: string) {
  const a = keys.indexOf(from), b = keys.indexOf(to);
  if (a < 0 || b < 0 || a === b) return keys;
  const next = [...keys];
  next.splice(a, 1); next.splice(b, 0, from);
  return next;
}
export function moveQueued(q: PlaybackQueue, from: string, to: string): PlaybackQueue {
  const a = q.entries.findIndex(e => e.key === from), b = q.entries.findIndex(e => e.key === to);
  if (a <= q.index || b <= q.index || a < 0 || b < 0 || a === b) return q;
  const byKey = new Map(q.entries.map(e => [e.key, e]));
  const order = moveKey(q.entries.map(e => e.key), from, to);
  // Preserve the user's explicit order when shuffle is switched off.
  const base = q.baseOrder.filter(k => k !== from);
  const target = base.indexOf(to);
  base.splice(target + Number(a < b), 0, from);
  return { ...q, entries: order.map(k => byKey.get(k)!), baseOrder: base };
}
export function playQueued(q: PlaybackQueue, key: string): PlaybackQueue {
  const i = q.entries.findIndex(e => e.key === key);
  if (i < 0) return q;
  if (i <= q.index) return { ...q, index: i, played: [...new Set([...q.played, key])] };
  const entries = [...q.entries];
  const [entry] = entries.splice(i, 1);
  entries.splice(q.index + 1, 0, entry);
  return { ...q, entries, index: q.index + 1, played: [...new Set([...q.played, key])] };
}
export function advanceQueue(q: PlaybackQueue, delta: number, repeat: RepeatMode, ended: boolean): { queue: PlaybackQueue; action: "stop" | "restart" | "move" } {
  if (!q.entries.length) return { queue: q, action: "stop" };
  if (ended && repeat === "one" && q.index >= 0) return { queue: q, action: "restart" };
  let index = q.index + delta;
  let wrap = false;
  if (index >= q.entries.length) {
    if (repeat !== "all") return { queue: q, action: "stop" };
    index = 0; wrap = true;
  }
  if (index < 0) index = repeat === "all" && q.index >= 0 ? q.entries.length - 1 : 0;
  if (index === q.index) return { queue: q, action: "restart" };
  return { queue: { ...q, index, played: wrap ? [q.entries[index].key] : [...new Set([...q.played, q.entries[index].key])] }, action: "move" };
}
