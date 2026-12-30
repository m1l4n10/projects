"use client";
import { useEffect, useState } from "react";
import { Disc3, ListMusic } from "lucide-react";
import { loadCover } from "@/lib/storage";
import type { Playlist, Track } from "@/lib/types";

const urls = new Map<string, Promise<string | undefined>>();
function coverUrl(id: string) {
  if (!urls.has(id)) urls.set(id, loadCover(id).then(b => b ? URL.createObjectURL(b) : undefined).catch(() => undefined));
  return urls.get(id)!;
}
export function forgetCover(id: string) {
  const pending = urls.get(id);
  if (pending) void pending.then(url => { if (url) URL.revokeObjectURL(url); });
  urls.delete(id);
}
export function TrackCover({ track, className = "" }: { track?: Track; className?: string }) {
  return <span className={`cover track-cover ${className}`}>
    {track?.cover ? <img src={track.cover} alt="" /> : <Disc3 aria-hidden="true" />}
  </span>;
}
export function PlaylistCover({ playlist, tracks, className = "" }: { playlist: Playlist; tracks: Map<string, Track>; className?: string }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let active = true;
    setUrl(undefined);
    if (playlist.coverId) void coverUrl(playlist.coverId).then(u => { if (active) setUrl(u); });
    return () => { active = false; };
  }, [playlist.coverId]);
  const songs = playlist.trackIds.slice(0, 4).map(id => tracks.get(id)).filter((t): t is Track => !!t);
  return <span className={`cover playlist-cover ${className}`}>
    {url ? <img src={url} alt="" /> : songs.length ? <span className={`mosaic mosaic-${songs.length}`}>
      {songs.map(t => <TrackCover key={t.id} track={t} />)}
    </span> : <ListMusic aria-hidden="true" />}
  </span>;
}
