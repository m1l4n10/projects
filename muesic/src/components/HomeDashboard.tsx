"use client";

import Link from "next/link";
import { ArrowRight, ListMusic, Play, Plus, Shuffle } from "lucide-react";
import type { Playlist, Track } from "@/lib/types";
import { recentPlaylists, recentTracks } from "@/lib/dashboard";
import { recommend } from "@/lib/music";
import { PlaylistCover, TrackCover } from "./Cover";

export function HomeDashboard({ tracks, byId, playlists, recentTrackIds, recentPlaylistIds, loading, onStart, onShuffle, onCreate, onRefresh }: {
  tracks: Track[];
  byId: Map<string, Track>;
  playlists: Playlist[];
  recentTrackIds?: string[];
  recentPlaylistIds?: string[];
  loading: boolean;
  onStart: (list: Track[], id: string) => void;
  onShuffle: () => void;
  onCreate: () => void;
  onRefresh: () => void;
}) {
  const recent = recentTracks(recentTrackIds, byId);
  const lists = recentPlaylists(recentPlaylistIds, playlists).slice(0, 4);
  const suggested = recent.length ? recommend(tracks, recent.slice(0, 10), 4) : [];
  const added = [...tracks].sort((a, b) => b.added - a.added).slice(0, 5);

  function songList(list: Track[]) {
    return <div className="dashboard-songs">{list.map(track => <button className="dashboard-song" key={track.id} onClick={() => onStart(list, track.id)} aria-label={`${track.title} abspielen`}>
      <TrackCover track={track}/><span className="row-label"><strong>{track.title}</strong><small>{track.artists.join(", ")}</small></span><Play className="dashboard-play" size={17}/>
    </button>)}</div>;
  }

  return <div className="dashboard">
    <div className="dashboard-heading">
      <div><h1>Startseite</h1><p>{loading ? "Bibliothek wird geladen …" : `${tracks.length} Titel · ${playlists.length} Playlists`}</p></div>
      <div className="dashboard-actions">
        <button className="secondary-btn" disabled={!tracks.length} onClick={onShuffle}><Shuffle size={17}/> Zufällig abspielen</button>
        <Link className="text-button" href="/library">Bibliothek <ArrowRight size={16}/></Link>
      </div>
    </div>
    {!tracks.length && !loading && <div className="empty-panel"><div><strong>Noch keine Musik in der Bibliothek</strong><p>Lege MP3-Dateien in <code>public/music/</code> ab. Sie erscheinen hier automatisch.</p></div><button className="text-button" onClick={onRefresh}>Aktualisieren</button></div>}
    <div className="dashboard-grid">
      <section className="dashboard-section">
        <div className="section-heading"><h2>Zuletzt abgespielt</h2></div>
        {recent.length ? songList(recent.slice(0, 5)) : <p className="dashboard-empty">Deine zuletzt abgespielten Titel erscheinen hier.</p>}
      </section>
      <section className="dashboard-section">
        <div className="section-heading"><h2>Deine Playlists</h2><Link className="text-button" href="/playlists">Alle <ArrowRight size={15}/></Link></div>
        {lists.length ? <div className="dashboard-songs">{lists.map(p => <Link className="dashboard-song" key={p.id} href={`/playlists/${p.id}`}>
          <PlaylistCover playlist={p} tracks={byId}/><span className="row-label"><strong>{p.name}</strong><small>{p.trackIds.length} Titel</small></span><ArrowRight className="dashboard-play" size={17}/>
        </Link>)}</div> : <div className="dashboard-empty"><p>Du hast noch keine Playlists.</p><button className="text-button" onClick={onCreate}><Plus size={16}/> Playlist erstellen</button></div>}
      </section>
      {added.length > 0 && <section className="dashboard-section">
        <div className="section-heading"><h2>Zuletzt hinzugefügt</h2><Link className="text-button" href="/library">Alle <ArrowRight size={15}/></Link></div>
        {songList(added)}
      </section>}
      {suggested.length > 0 && <section className="dashboard-section">
        <div className="section-heading"><h2>Weiterhören</h2></div>
        {songList(suggested)}
      </section>}
    </div>
  </div>;
}
