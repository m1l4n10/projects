"use client";
import { useEffect, useRef, useState } from "react";
import { Disc3, ListVideo, PanelRightOpen, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";
import type { RepeatMode, Track } from "@/lib/types";
import { formatTime } from "@/lib/music";
import { TrackCover } from "./Cover";
import { parseVolumePercent } from "@/lib/volume";

export function PlayerBar({ track, playing, time, duration, volume, shuffle, repeat, onPlay, onPrev, onNext, onSeek, onVolume, onShuffle, onRepeat, queueVisible, onQueue, panelClosed, onOpenSong }: {
  track?: Track; playing: boolean; time: number; duration: number; volume: number; shuffle: boolean; repeat: RepeatMode;
  onPlay: () => void; onPrev: () => void; onNext: () => void; onSeek: (n: number) => void; onVolume: (n: number) => void; onShuffle: () => void; onRepeat: () => void;
  queueVisible: boolean; onQueue: () => void;
  panelClosed: boolean; onOpenSong: () => void;
}) {
  return <footer className="player-bar">
    <div className="now-playing">
      {track ? <TrackCover track={track}/> : <span className="empty-disc"><Disc3 size={27}/></span>}
      <div className="row-label"><strong>{track?.title ?? "Kein Titel ausgewählt"}</strong><small>{track?.artists.join(", ") ?? "Bereit zur Wiedergabe"}</small></div>
      {panelClosed && <button className="icon-btn" onClick={onOpenSong} aria-label="Songansicht öffnen" title="Songansicht öffnen"><PanelRightOpen size={19}/></button>}
    </div>
    <div className="transport">
      <div className="transport-buttons">
        <button className={`icon-btn mode-btn shuffle-btn ${shuffle ? "active" : ""}`} onClick={onShuffle} aria-label="Shuffle" aria-pressed={shuffle} title="Intelligentes Shuffle"><Shuffle size={19}/>{shuffle && <span className="shuffle-dot" aria-hidden="true"/>}</button>
        <button className="icon-btn" disabled={!track} onClick={onPrev} aria-label="Vorheriger Titel"><SkipBack size={20} fill="currentColor"/></button>
        <button className="play-round" disabled={!track} onClick={onPlay} aria-label={playing ? "Pause" : "Wiedergabe"}>{playing ? <Pause size={20} fill="currentColor"/> : <Play size={20} fill="currentColor"/>}</button>
        <button className="icon-btn" disabled={!track} onClick={onNext} aria-label="Nächster Titel"><SkipForward size={20} fill="currentColor"/></button>
        <button className={`icon-btn mode-btn shuffle-btn ${repeat !== "off" ? "active" : ""}`} onClick={onRepeat} aria-label={`Wiederholung: ${repeat === "off" ? "Aus" : repeat === "all" ? "Playlist" : "Titel"}`} title={`Wiederholung: ${repeat === "off" ? "Aus" : repeat === "all" ? "Playlist" : "Titel"}`}>{repeat === "one" ? <Repeat1 size={19}/> : <Repeat size={19}/>} {repeat !== "off" && <span className="shuffle-dot" aria-hidden="true"/>}</button>
      </div>
      <div className="progress-line"><span>{formatTime(time)}</span><input aria-label="Wiedergabeposition" type="range" min="0" max={duration || 1} step=".1" value={Math.min(time, duration || 1)} disabled={!track} onChange={e => onSeek(Number(e.target.value))} style={{ "--fill": `${duration ? time / duration * 100 : 0}%` } as React.CSSProperties}/><span>{formatTime(duration)}</span></div>
    </div>
    <div className="volume-control">
      <button className={`icon-btn queue-control ${queueVisible ? "active" : ""}`} onClick={onQueue} aria-label="Warteschlange" aria-pressed={queueVisible} title="Warteschlange"><ListVideo size={20}/></button>
      <div className="volume-group">
      <button className="icon-btn" onClick={() => onVolume(volume ? 0 : .7)} aria-label={volume ? "Stummschalten" : "Ton einschalten"}>{volume ? <Volume2 size={20}/> : <VolumeX size={20}/>}</button>
      <input aria-label="Lautstärke" type="range" min="0" max="1" step=".01" value={volume} onChange={e => onVolume(Number(e.target.value))} style={{ "--fill": `${volume * 100}%` } as React.CSSProperties}/>
      <VolumePercent volume={volume} onVolume={onVolume}/>
      </div>
    </div>
  </footer>;
}

function VolumePercent({ volume, onVolume }: { volume: number; onVolume: (volume: number) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const button = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  useEffect(() => {
    if (!editing && restoreFocus.current) {
      button.current?.focus();
      restoreFocus.current = false;
    }
  }, [editing]);
  function commit() {
    const value = parseVolumePercent(draft);
    if (value !== undefined) onVolume(value);
    restoreFocus.current = true;
    setEditing(false);
  }
  return editing ? <input className="volume-percent-input" aria-label="Lautstärke in Prozent" type="text" inputMode="numeric"
    value={draft} autoFocus onFocus={e => e.currentTarget.select()} onBlur={() => setEditing(false)}
    onChange={e => { const value = e.target.value; if (value === "" || parseVolumePercent(value) !== undefined) setDraft(value); }}
    onKeyDown={e => {
      if (e.key === "Enter") { e.preventDefault(); commit(); }
      if (e.key === "Escape") { e.preventDefault(); restoreFocus.current = true; setEditing(false); }
    }}/> : <button ref={button} className="volume-percent" aria-label="Lautstärke in Prozent bearbeiten" title="Lautstärke bearbeiten"
      onClick={() => { setDraft(String(Math.round(volume * 100))); setEditing(true); }}>{Math.round(volume * 100)} %</button>;
}
