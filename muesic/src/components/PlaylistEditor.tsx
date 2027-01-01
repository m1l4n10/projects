"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Plus, Search, Trash2, X } from "lucide-react";
import { availableTracks, matches, formatTime } from "@/lib/music";
import { optimizeCover, saveCover } from "@/lib/storage";
import type { Playlist, Track } from "@/lib/types";
import { forgetCover, PlaylistCover, TrackCover } from "./Cover";

export function PlaylistEditor({ playlist, initialTrack, tracks, onClose, onSave }: {
  playlist?: Playlist; initialTrack?: string; tracks: Track[]; onClose: () => void; onSave: (p: Playlist) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(playlist?.name ?? "");
  const [ids, setIds] = useState<string[]>(playlist?.trackIds ?? (initialTrack ? [initialTrack] : []));
  const [query, setQuery] = useState("");
  const [image, setImage] = useState<Blob>();
  const [preview, setPreview] = useState<string>();
  const [resetCover, setResetCover] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [limit, setLimit] = useState(30);
  const byId = useMemo(() => new Map(tracks.map(t => [t.id, t])), [tracks]);
  const results = useMemo(() => availableTracks(tracks, ids).filter(t => matches(t, query)), [tracks, query, ids]);
  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => {
    if (!image) { setPreview(undefined); return; }
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);
  function move(i: number, delta: number) {
    setIds(old => { const next = [...old]; [next[i], next[i + delta]] = [next[i + delta], next[i]]; return next; });
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { setError("Bitte einen Namen eingeben."); return; }
    setBusy(true);
    try {
      let coverId = resetCover ? undefined : playlist?.coverId;
      if (image) {
        coverId = crypto.randomUUID();
        await saveCover(coverId, image);
        forgetCover(coverId);
      }
      onSave({ id: playlist?.id ?? crypto.randomUUID(), name: name.trim(), trackIds: ids, coverId, created: playlist?.created ?? Date.now() });
    } catch { setError("Das Cover konnte nicht gespeichert werden."); }
    finally { setBusy(false); }
  }
  return <dialog ref={dialog} className="editor-dialog" onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <form onSubmit={submit} className="editor-form">
      <div className="dialog-heading"><div><span className="eyebrow">PLAYLIST</span><h2>{playlist ? "Playlist bearbeiten" : "Playlist erstellen"}</h2></div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Schließen"><X size={20}/></button></div>
      <div className="editor-identity">
        {preview ? <span className="cover editor-cover"><img src={preview} alt="Cover-Vorschau"/></span>
          : <PlaylistCover className="editor-cover" playlist={{ id: "", name, trackIds: ids, created: 0, coverId: resetCover ? undefined : playlist?.coverId }} tracks={byId}/>}
        <div className="editor-fields"><label className="field-label">Name<input value={name} onChange={e => setName(e.target.value)} maxLength={100} placeholder="Name der Playlist" autoFocus required/></label>
          <div className="cover-actions"><label className="text-button file-label"><ImagePlus size={16}/> Cover auswählen
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={async e => {
              const file = e.target.files?.[0]; if (!file) return;
              try { setImage(await optimizeCover(file)); setResetCover(false); setError(""); }
              catch (err) { setError(err instanceof Error ? err.message : "Bild konnte nicht geladen werden."); }
            }}/></label>
            {(image || playlist?.coverId) && !resetCover && <button type="button" className="text-button" onClick={() => { setImage(undefined); setResetCover(true); }}>Automatisch</button>}</div>
        </div>
      </div>
      <div className="editor-scroll">
        {ids.length > 0 && <><h3>In der Playlist <span className="muted">· {ids.length}</span></h3>
          {ids.map((id, i) => { const t = byId.get(id); return <div className="mini-row" key={id}>
            <TrackCover track={t}/><div className="row-label"><strong>{t?.title ?? "Datei fehlt"}</strong><small>{t?.artists.join(", ") ?? id}</small></div>
            <button type="button" className="icon-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Nach oben"><ArrowUp size={16}/></button>
            <button type="button" className="icon-btn" disabled={i === ids.length - 1} onClick={() => move(i, 1)} aria-label="Nach unten"><ArrowDown size={16}/></button>
            <button type="button" className="icon-btn" onClick={() => setIds(old => old.filter(x => x !== id))} aria-label="Entfernen"><Trash2 size={16}/></button>
          </div>; })}</>}
        <h3>Musik hinzufügen</h3>
        <label className="search-field"><Search size={18}/><input value={query} onChange={e => { setQuery(e.target.value); setLimit(30); }} placeholder="Titel, Interpret, Jahr oder Genre suchen"/></label>
        <div className="result-list">{results.slice(0, limit).map(t => <div className="mini-row" key={t.id}>
          <TrackCover track={t}/><div className="row-label"><strong>{t.title}</strong><small>{t.artists.join(", ")} · {t.year ?? "—"}</small></div>
          <small className="muted">{formatTime(t.duration)}</small>
          <button type="button" className="icon-btn" onClick={() => setIds(old => old.includes(t.id) ? old : [...old, t.id])} aria-label="Hinzufügen"><Plus size={18}/></button>
        </div>)}
        {!results.length && <p className="muted">Keine passenden Songs gefunden.</p>}
        {results.length > limit && <button type="button" className="text-button" onClick={() => setLimit(n => n + 30)}>Mehr anzeigen</button>}</div>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="dialog-footer"><button type="button" className="secondary-btn" onClick={onClose}>Abbrechen</button><button className="primary-btn" disabled={busy} type="submit">Speichern</button></div>
    </form>
  </dialog>;
}
