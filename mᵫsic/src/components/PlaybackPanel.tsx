"use client";
import { memo, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Disc3, GripVertical, Trash2, ChevronUp, ChevronDown, ChevronLeft, ListVideo } from "lucide-react";
import type { PlaybackQueue, QueueEntry } from "@/lib/playback-queue";
import type { Playlist, Track } from "@/lib/types";
import { coverColor } from "@/lib/cover-colors";
import { formatTime } from "@/lib/music";
import type { PanelView } from "@/lib/panel-state";
import { TrackCover } from "./Cover";

export const PlaybackPanel = memo(function PlaybackPanel({ view, onIconClick, current, queue, tracks, playlists, playing, onPlay, onRemove, onMove }: {
  view: Exclude<PanelView, "closed">; onIconClick: () => void; current?: Track;
  queue: PlaybackQueue; tracks: Map<string, Track>; playlists: Playlist[]; playing: boolean;
  onPlay: (key: string) => void; onRemove: (key: string) => void; onMove: (from: string, to: string) => void;
}) {
  const [color, setColor] = useState("101, 75, 142");
  const [dragged, setDragged] = useState<string>();
  const [over, setOver] = useState<string>();
  const scroll = useRef<HTMLDivElement>(null);
  const returnedToSong = useRef(false);
  const entry = queue.entries[queue.index];
  const source = entry?.source;
  const playlist = playlists.find(p => p.id === source?.playlistId);
  const playlistName = playlist?.name ?? (source?.playlistId ? source.label : "Keine Playlist");
  useEffect(() => {
    let active = true;
    void coverColor(current?.cover).then(c => { if (active) setColor(`${c.r}, ${c.g}, ${c.b}`); });
    return () => { active = false; };
  }, [current?.cover]);
  useEffect(() => { if (scroll.current) scroll.current.scrollTop = 0; }, [view]);
  function queueRow(e: QueueEntry, index: number, upcoming: boolean) {
    const t = tracks.get(e.trackId);
    return <div key={e.key} className={`queue-row ${over === e.key ? "drag-over" : ""}`}
      draggable={upcoming} onDragStart={ev => { setDragged(e.key); ev.dataTransfer.effectAllowed = "move"; ev.dataTransfer.setData("text/plain", e.key); }}
      onDragOver={ev => { if (upcoming && dragged) { ev.preventDefault(); setOver(e.key); } }}
      onDrop={ev => { ev.preventDefault(); if (dragged && upcoming) onMove(dragged, e.key); setDragged(undefined); setOver(undefined); }}
      onDragEnd={() => { setDragged(undefined); setOver(undefined); }}>
      {upcoming && <span className="drag-handle" title="Ziehen zum Sortieren"><GripVertical size={16}/></span>}
      <button className="queue-track" onClick={() => onPlay(e.key)} aria-label={`Jetzt abspielen: ${t?.title ?? "Fehlender Titel"}`} disabled={!t}>
        <TrackCover track={t}/><span className="row-label"><strong>{t?.title ?? "Datei fehlt"}</strong><small>{t?.artists.join(", ") ?? "Nicht verfügbar"}</small></span>
      </button>
      {upcoming && <div className="queue-actions">
        <button className="queue-step" disabled={index <= queue.index + 1} onClick={() => onMove(e.key, queue.entries[index - 1].key)} aria-label="Nach oben"><ChevronUp size={14}/></button>
        <button className="queue-step" disabled={index >= queue.entries.length - 1} onClick={() => onMove(e.key, queue.entries[index + 1].key)} aria-label="Nach unten"><ChevronDown size={14}/></button>
        <button className="queue-step" onClick={() => onRemove(e.key)} aria-label="Aus Warteschlange entfernen"><Trash2 size={14}/></button>
      </div>}
    </div>;
  }
  return <aside className="playback-panel" aria-label="Wiedergabeseitenmenü" style={{ "--cover-rgb": color } as React.CSSProperties}>
    <div className="panel-header">
      <div className="panel-heading-control"
        onPointerLeave={e => { if (e.pointerType !== "touch") returnedToSong.current = false; }}
        onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) returnedToSong.current = false; }}>
        <button className="icon-btn panel-view-button" onClick={() => {
          if (view === "song" && returnedToSong.current) return;
          if (view === "queue") returnedToSong.current = true;
          onIconClick();
        }}
          aria-label={view === "queue" ? "Zur Songansicht" : "Seitenmenü schließen"}
          title={view === "queue" ? "Zur Songansicht" : "Seitenmenü schließen"}>
          {view === "queue" ? <ChevronLeft size={18}/> : <ListVideo size={17}/>}
        </button>
        {playlist ? <Link className="panel-playlist-link" href={`/playlists/${playlist.id}`} title={playlist.name}>
          <strong>{playlist.name}</strong>
        </Link> : <strong className="panel-source-name" title={playlistName}>{playlistName}</strong>}
      </div>
    </div>
    <div className="panel-scroll" ref={scroll}>
      {view === "song" ? current ? <div className="song-info">
        <TrackCover track={current} className="panel-cover"/>
        <span className="eyebrow">{playing ? "JETZT LÄUFT" : "PAUSIERT"}</span>
        <h2>{current.title}</h2><p className="info-artists">{current.artists.join(", ")}</p>
        <dl className="song-metadata">
          {(current.releaseDate || current.year) && <><dt>Erscheinungsdatum</dt><dd>{current.releaseDate
            ? new Intl.DateTimeFormat("de-DE", { timeZone: "UTC" }).format(new Date(current.releaseDate + "T00:00:00Z"))
            : current.year}</dd></>}
          {current.album && <><dt>Album</dt><dd>{current.album}</dd></>}
          {!!current.genres.length && <><dt>Genre</dt><dd>{current.genres.join(", ")}</dd></>}
          <dt>Dauer</dt><dd>{formatTime(current.duration)}</dd>
        </dl>
      </div> : <div className="panel-empty"><Disc3 size={28}/><p>Spiele einen Titel ab, um seine Informationen zu sehen.</p></div>
      : <div className="queue-content">
        <h3>Aktueller Titel</h3>
        {entry ? queueRow(entry, queue.index, false) : <p className="muted">Kein Titel ausgewählt.</p>}
        <h3>Als Nächstes <span>{Math.max(0, queue.entries.length - queue.index - 1)}</span></h3>
        {queue.entries.slice(queue.index + 1).map((e, i) => queueRow(e, i + queue.index + 1, true))}
        {queue.entries.length <= queue.index + 1 && <p className="muted">Keine weiteren Titel in der Warteschlange.</p>}
      </div>}
    </div>
  </aside>;
});
