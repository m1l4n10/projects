import type { Track } from "./types";

const normalize = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
export function matches(track: Track, query: string) {
  const text = normalize([track.title, ...track.artists, track.year ?? "", track.album ?? "", ...track.genres].join(" "));
  const words = normalize(query).trim().split(/\s+/);
  const tokens = text.split(/[^\p{L}\p{N}]+/u);
  return words.every(word => words.length > 1 && word.length === 1 ? tokens.includes(word) : text.includes(word));
}
export function formatTime(seconds: number) {
  const n = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
}
const artistSet = (t: Track) => new Set(t.artists.map(normalize));
export function sameArtist(a: Track, b: Track) {
  const artists = artistSet(a);
  return b.artists.some(x => artists.has(normalize(x)));
}
function randomize<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Group equivalent artist sets so repeated tracks do not multiply search states.
// Search for the minimum number of adjacent artist collisions, preserving input.
export function smartShuffle(tracks: Track[], firstId?: string): Track[] {
  if (tracks.length < 2) return [...tracks];
  const shuffled = randomize(tracks);
  const first = shuffled.find(t => t.id === firstId);
  if (first) { shuffled.splice(shuffled.indexOf(first), 1); shuffled.unshift(first); }
  const costOf = (items: Track[]) => items.slice(1).reduce((n, t, i) => n + Number(sameArtist(items[i], t)), 0);
  const frequencies = new Map<string, number>();
  for (const t of shuffled) for (const artist of artistSet(t)) frequencies.set(artist, (frequencies.get(artist) ?? 0) + 1);
  let lowerBound = 0;
  const firstArtists = first ? artistSet(first) : undefined;
  for (const [artist, count] of frequencies) {
    lowerBound = Math.max(lowerBound, 2 * count - tracks.length - 1 + Number(!!firstArtists && !firstArtists.has(artist)));
  }
  if (costOf(shuffled) === lowerBound) return shuffled;
  // Try inexpensive randomized orders before searching grouped states.
  let candidate = shuffled;
  let candidateCost = costOf(candidate);
  for (let attempt = 0; attempt < 12; attempt++) {
    const trial = randomize(shuffled.filter(t => t !== first));
    if (first) trial.unshift(first);
    const cost = costOf(trial);
    if (cost < candidateCost) { candidate = trial; candidateCost = cost; }
    if (candidateCost === lowerBound) return candidate;
  }
  const groups = new Map<string, Track[]>();
  for (const t of shuffled) {
    const key = JSON.stringify([...artistSet(t)].sort());
    const group = groups.get(key) ?? [];
    group.push(t);
    groups.set(key, group);
  }
  const lists = [...groups.values()];
  const counts = lists.map(a => a.length);
  const groupArtists = lists.map(g => artistSet(g[0]));
  const conflicts = (a: number, b: number) => {
    if (a < 0) return false;
    for (const artist of groupArtists[a]) if (groupArtists[b].has(artist)) return true;
    return false;
  };
  const firstGroup = first ? lists.findIndex(g => g.includes(first)) : -1;
  const materialize = (order: number[]) => {
    const offsets = lists.map(() => 0);
    return order.map(i => lists[i][offsets[i]++]);
  };
  // The largest available group is a useful first choice for common libraries.
  const remaining = [...counts];
  const greedy: number[] = [];
  let greedyCost = 0, prev = -1;
  while (greedy.length < tracks.length) {
    let choice = -1, fallback = -1;
    for (let i = 0; i < remaining.length; i++) {
      if (!remaining[i]) continue;
      if (fallback < 0 || remaining[i] > remaining[fallback]) fallback = i;
      if (!conflicts(prev, i) && (choice < 0 || remaining[i] > remaining[choice])) choice = i;
    }
    if (!greedy.length && firstGroup >= 0) choice = firstGroup;
    if (choice < 0) choice = fallback;
    greedyCost += Number(conflicts(prev, choice));
    greedy.push(choice); remaining[choice]--; prev = choice;
  }
  if (greedyCost < candidateCost) {
    candidate = materialize(greedy);
    candidateCost = greedyCost;
  }
  if (candidateCost === lowerBound) return candidate;
  let best: number[] = [];
  let bestCost = candidateCost;
  const path: number[] = [];
  const memo = new Map<string, number>();
  const search = (prev: number, cost: number) => {
    if (cost >= bestCost) return;
    if (path.length === tracks.length) { best = [...path]; bestCost = cost; return; }
    const key = prev + ":" + counts.join(",");
    if ((memo.get(key) ?? Infinity) <= cost) return;
    memo.set(key, cost);
    const choices = counts.map((n, i) => ({ n, i }))
      .filter(x => x.n && (path.length || firstGroup < 0 || x.i === firstGroup))
      .sort((a, b) => Number(conflicts(prev, a.i)) - Number(conflicts(prev, b.i)) || b.n - a.n);
    for (const { i } of choices) {
      counts[i]--; path.push(i);
      search(i, cost + Number(conflicts(prev, i)));
      path.pop(); counts[i]++;
      if (bestCost === lowerBound) return;
    }
  };
  search(-1, 0);
  if (!best.length) return candidate;
  if (first && firstGroup >= 0) {
    const g = lists[firstGroup];
    g.splice(g.indexOf(first), 1);
    g.unshift(first);
  }
  return materialize(best);
}

export function availableTracks(all: Track[], selectedIds: Iterable<string>): Track[] {
  const ids = new Set(selectedIds);
  return all.filter(t => !ids.has(t.id));
}

export function recommend(all: Track[], selected: Track[], limit = 6): Track[] {
  const ids = new Set(selected.map(t => t.id));
  const artists = new Set(selected.flatMap(t => t.artists.map(normalize)));
  const genres = new Set(selected.flatMap(t => t.genres.map(normalize)));
  const albums = new Set(selected.flatMap(t => t.album ? [normalize(t.album)] : []));
  const years = new Set(selected.map(t => t.year).filter(Boolean));
  return availableTracks(all, ids).map(t => ({
    t, score: t.artists.filter(a => artists.has(normalize(a))).length * 5
      + t.genres.filter(g => genres.has(normalize(g))).length * 3
      + Number(!!t.album && albums.has(normalize(t.album))) * 3
      + Number(!!t.year && years.has(t.year)) 
  })).sort((a, b) => b.score - a.score || a.t.title.localeCompare(b.t.title, "de"))
    .slice(0, limit).map(x => x.t);
}
