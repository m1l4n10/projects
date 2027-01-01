import type { Playlist, Track } from "./types";

export function rememberId(ids: string[] | undefined, id: string, limit = 30): string[] {
  return [id, ...(ids ?? []).filter(existing => existing !== id)].slice(0, limit);
}

export function recentTracks(ids: string[] | undefined, tracks: Map<string, Track>): Track[] {
  return (ids ?? []).flatMap(id => tracks.has(id) ? [tracks.get(id)!] : []);
}

export function recentPlaylists(ids: string[] | undefined, playlists: Playlist[]): Playlist[] {
  const rank = new Map((ids ?? []).map((id, index) => [id, index]));
  return [...playlists].sort((a, b) =>
    (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity) || b.created - a.created);
}
