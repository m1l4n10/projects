"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AudioLines, ArrowLeft, ArrowRight, ChevronRight, Disc3, FolderOpen, House, Library, ListMusic, ListPlus, ListEnd, Pause, Play, Plus, RefreshCw, Search, Shuffle, Trash2, Pencil } from "lucide-react";
import type { LocalState, Playlist, RepeatMode, Settings, Track } from "@/lib/types";
import { formatTime, matches, recommend } from "@/lib/music";
import { advanceQueue, createQueue, emptyQueue, enqueue, moveQueued, playQueued, removeQueued, setQueueShuffle } from "@/lib/playback-queue";
import type { PlaybackQueue, QueueSource } from "@/lib/playback-queue";
import { deleteCover, loadState, saveState } from "@/lib/storage";
import { PlaylistCover, TrackCover, forgetCover } from "./Cover";
import { PlaylistEditor } from "./PlaylistEditor";
import { PlayerBar } from "./PlayerBar";
import { PlaybackPanel } from "./PlaybackPanel";
import { panelIconAction, toggleQueueView } from "@/lib/panel-state";
import type { PanelView } from "@/lib/panel-state";

const defaults: Settings = { volume: .7, shuffle: false, repeat: "off" };
const navigation = [
  { href: "/", label: "Startseite", icon: House },
  { href: "/search", label: "Suche", icon: Search },
  { href: "/library", label: "Deine Bibliothek", icon: Library },
  { href: "/playlists", label: "Playlists", icon: ListMusic },
];
type Editor = { playlist?: Playlist; initialTrack?: string };

export function Studio() {
  const pathname = usePathname();
  const router = useRouter();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [fileErrors, setFileErrors] = useState<{ filename: string; message: string }[]>([]);
  const [state, setState] = useState<LocalState>({ playlists: [], settings: defaults });
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [notice, setNotice] = useState("");
  const [editor, setEditor] = useState<Editor>();
  const [chooseTrack, setChooseTrack] = useState<string>();
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(60);
  const [queue, setQueue] = useState<PlaybackQueue>(emptyQueue);
  const [panel, setPanel] = useState<PanelView>("song");
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const audio = useRef<HTMLAudioElement>(null);
  const byId = useMemo(() => new Map(tracks.map(t => [t.id, t])), [tracks]);
  const currentEntry = queue.entries[queue.index];
  const currentId = currentEntry?.trackId;
  const current = byId.get(currentId);
  const playlist = pathname.startsWith("/playlists/") ? state.playlists.find(p => p.id === pathname.split("/")[2]) : undefined;
  const activeSection = navigation.find(n => n.href === pathname || (n.href !== "/" && pathname.startsWith(n.href + "/"))) ?? navigation[0];
  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/library", { cache: "no-store", signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error();
      const data = await response.json() as { tracks: Track[]; errors: typeof fileErrors };
      setConnected(true);
      setTracks(old => JSON.stringify(old) === JSON.stringify(data.tracks) ? old : data.tracks);
      setFileErrors(data.errors);
    } catch { setConnected(false); setNotice("Die Musikbibliothek konnte nicht geladen werden."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    let active = true;
    void loadState().then(saved => {
      if (active && saved) setState({ playlists: saved.playlists ?? [], settings: { ...defaults, ...saved.settings } });
    }).catch(() => { if (active) setNotice("Lokaler Speicher ist nicht verfügbar."); })
      .finally(() => { if (active) setReady(true); });
    void refresh();
    const timer = window.setInterval(() => { void refresh(); }, 30000);
    const onVisible = () => { if (!document.hidden) void refresh(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { active = false; clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [refresh]);
  useEffect(() => {
    if (ready) void saveState(state).catch(() => setNotice("Änderungen konnten nicht lokal gespeichert werden."));
  }, [state, ready]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 6000);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => { setQuery(""); setLimit(60); }, [pathname]);
  useEffect(() => { if (audio.current) audio.current.volume = state.settings.volume; }, [state.settings.volume]);
  useEffect(() => {
    const el = audio.current;
    if (!el || !current) return;
    if (playing) void el.play().catch(err => {
      if (err.name !== "AbortError") { setPlaying(false); setNotice("Dieser Titel konnte nicht abgespielt werden."); }
    });
    else el.pause();
  }, [current?.id, current?.src, currentEntry?.key, playing]); // Keep the audio element mounted across routes.
  useEffect(() => { setTime(0); setDuration(current?.duration ?? 0); }, [current?.id, current?.duration]);
  function settings(patch: Partial<Settings>) {
    setState(s => ({ ...s, settings: { ...s.settings, ...patch } }));
  }
  const librarySource: QueueSource = { label: "Deine Bibliothek" };
  const beginPlayback = useCallback(() => {
    setPlaying(true);
  }, []);
  function start(list: Track[], id?: string, source: QueueSource = librarySource, shuffle = state.settings.shuffle) {
    if (!list.length) return;
    const next = createQueue(list, shuffle, source, () => crypto.randomUUID(), id => byId.get(id), id);
    if (next.entries[next.index]?.trackId === currentId && audio.current) { audio.current.currentTime = 0; setTime(0); }
    setQueue(next); beginPlayback();
  }
  function step(delta: number, ended = false) {
    if (!current || !queue.entries.length) return;
    if (delta < 0 && (audio.current?.currentTime ?? 0) > 3) {
      if (audio.current) audio.current.currentTime = 0;
      setTime(0); return;
    }
    const result = advanceQueue(queue, delta, state.settings.repeat, ended);
    if (result.action === "stop") {
      setPlaying(false);
      if (audio.current) audio.current.currentTime = 0;
      setTime(0); return;
    }
    if (result.action === "restart" || result.queue.entries[result.queue.index]?.trackId === currentId) {
      if (audio.current) {
        audio.current.currentTime = 0;
        if (ended && result.action === "restart") void audio.current.play().catch(() => setPlaying(false));
      }
      setTime(0);
    }
    setQueue(result.queue); setPlaying(true);
  }
  function toggleShuffle() {
    const enabled = !state.settings.shuffle;
    settings({ shuffle: enabled });
    setQueue(q => setQueueShuffle(q, enabled, id => byId.get(id)));
  }
  function addToQueue(track: Track, source: QueueSource) {
    const entry = { key: crypto.randomUUID(), trackId: track.id, source };
    setQueue(q => enqueue(q, entry));
    setNotice("Zur Warteschlange hinzugefügt.");
  }
  const playFromQueue = useCallback((key: string) => {
    const next = playQueued(queue, key);
    const entry = next.entries[next.index];
    if (!entry || !byId.has(entry.trackId)) return;
    if (entry.trackId === currentId && audio.current) audio.current.currentTime = 0;
    setQueue(next); beginPlayback();
    if (key === currentEntry?.key && audio.current) void audio.current.play().catch(() => setPlaying(false));
  }, [queue, byId, currentId, currentEntry?.key, beginPlayback]);
  const handlePanelIcon = useCallback(() => setPanel(panelIconAction), []);
  const openSongPanel = useCallback(() => setPanel("song"), []);
  const removeFromQueue = useCallback((key: string) => setQueue(q => removeQueued(q, key)), []);
  const moveInQueue = useCallback((from: string, to: string) => setQueue(q => moveQueued(q, from, to)), []);
  function cycleRepeat() {
    const modes: RepeatMode[] = ["off", "all", "one"];
    settings({ repeat: modes[(modes.indexOf(state.settings.repeat) + 1) % 3] });
  }
  function savePlaylist(p: Playlist) {
    const exists = state.playlists.some(x => x.id === p.id);
    setState(s => ({ ...s, playlists: exists ? s.playlists.map(x => x.id === p.id ? p : x) : [...s.playlists, p] }));
    setEditor(undefined);
    if (!exists) router.push(`/playlists/${p.id}`);
  }
  function addToPlaylist(id: string, trackId: string) {
    setState(s => ({ ...s, playlists: s.playlists.map(p => p.id === id && !p.trackIds.includes(trackId) ? { ...p, trackIds: [...p.trackIds, trackId] } : p) }));
    setChooseTrack(undefined);
  }
  function deletePlaylist(p: Playlist) {
    if (!window.confirm(`Playlist „${p.name}“ löschen?`)) return;
    setState(s => ({ ...s, playlists: s.playlists.filter(x => x.id !== p.id) }));
    if (p.coverId) { forgetCover(p.coverId); void deleteCover(p.coverId); }
    router.push("/playlists");
  }
  const playlistTracks = useMemo(() => playlist ? playlist.trackIds.map(id => byId.get(id)).filter((t): t is Track => !!t) : [], [playlist, byId]);
  const filtered = useMemo(() => tracks.filter(t => matches(t, query)), [tracks, query]);
  const suggestions = useMemo(() => playlist ? recommend(tracks, playlistTracks) : [], [tracks, playlistTracks, playlist]);
  const trackRows = (list: Track[], context: Track[] = list, source: QueueSource = librarySource) => <div className="track-table">
    <div className="table-head"><span>#</span><span>Titel</span><span>Album</span><span>Jahr</span><span>Zeit</span><span/></div>
    {list.map((t, i) => <div className={`track-row ${currentId === t.id ? "selected" : ""}`} key={t.id}>
      <button className="row-play" onClick={() => currentId === t.id ? (playing ? setPlaying(false) : beginPlayback()) : start(context, t.id, source)} aria-label={`Titel ${t.title} abspielen`}>{currentId === t.id && playing ? <Pause size={15}/> : <><span>{i + 1}</span><Play size={15}/></>}</button>
      <button className="track-title" onClick={() => start(context, t.id, source)}><TrackCover track={t}/><span className="row-label"><strong>{t.title}</strong><small>{t.artists.join(", ")}</small></span></button>
      <span className="truncate muted">{t.album ?? "—"}</span><span className="muted">{t.year ?? "—"}</span><span className="muted">{formatTime(t.duration)}</span>
      <div className="track-actions"><button className="icon-btn" onClick={() => addToQueue(t, source)} aria-label={`${t.title} zur Warteschlange hinzufügen`} title="Zur Warteschlange hinzufügen"><ListEnd size={18}/></button>
      <button className="icon-btn" onClick={() => setChooseTrack(t.id)} aria-label={`${t.title} zu Playlist hinzufügen`} title="Zu Playlist hinzufügen"><ListPlus size={19}/></button></div>
    </div>)}
  </div>;
  return <div className={`studio ${panel !== "closed" ? "panel-open" : ""}`}>
    <aside className="sidebar">
      <Link href="/" className="brand"><span className="brand-mark"><AudioLines size={25} strokeWidth={2.5}/></span><span>mᵫsic<small>Lokaler Musikplayer</small></span></Link>
      <div className="side-label">MENÜ</div>
      <nav className="side-nav" aria-label="Hauptnavigation">{navigation.map(({ href, label, icon: Icon }) =>
        <Link key={href} href={href} aria-label={label} className={activeSection.href === href ? "nav-link current" : "nav-link"} aria-current={activeSection.href === href ? "page" : undefined}><Icon size={20}/><span>{label}</span></Link>)}</nav>
      <div className="side-divider"/>
      <div className="side-label side-label-row">DEINE PLAYLISTS <button className="icon-btn" onClick={() => setEditor({})} aria-label="Playlist erstellen"><Plus size={18}/></button></div>
      <div className="side-playlists">
        {state.playlists.length ? state.playlists.map(p => <Link className={`side-playlist ${playlist?.id === p.id ? "current" : ""}`} key={p.id} href={`/playlists/${p.id}`}><PlaylistCover playlist={p} tracks={byId}/><span className="truncate">{p.name}</span></Link>)
          : <button className="side-empty" onClick={() => setEditor({})}><span><Plus size={16}/></span>Playlist erstellen</button>}
      </div>
      <div className="side-bottom"><span className="local-icon"><Disc3 size={19}/></span><span><strong>Lokaler Modus</strong><small>Deine Musik, dein Gerät</small></span></div>
    </aside>
    <main className="main-area">
      <header className="topbar">
        <div className="top-left"><div className="history-buttons"><button className="history-btn" onClick={() => router.back()} aria-label="Zurück"><ArrowLeft size={17}/></button><button className="history-btn" onClick={() => router.forward()} aria-label="Vorwärts"><ArrowRight size={17}/></button></div>
          <div className="breadcrumb"><span>Musikstudio</span><ChevronRight size={15}/><strong>{playlist?.name ?? activeSection.label}</strong></div></div>
        <div className={`status-pill ${connected ? "" : "disconnected"}`}><span/> {connected ? "Lokal verbunden" : loading ? "Verbinden …" : "Nicht verbunden"}</div>
      </header>
      <div className="content">
        {pathname === "/" && <>
          <section className="hero">
            <div className="hero-grid"/><div className="hero-copy"><div className="hero-kicker"><span className="kicker-line"/> DEIN MUSIKSTUDIO</div>
              <h1>Dein Sound.<br/>Dein Raum.</h1>
              <p>Deine lokale Musikbibliothek, deine Playlists und alles, was du gerne hörst.</p>
              <div className="hero-actions"><Link href="/library" className="primary-btn"><Library size={17}/> Bibliothek öffnen</Link><button className="hero-secondary" onClick={() => setEditor({})}><Plus size={17}/> Playlist erstellen</button></div>
            </div>
            <div className="hero-art" aria-hidden="true"><img src="/art/vinyl.svg" alt=""/><span className="art-caption">mᵫsic · STEREO / 01</span></div>
          </section>
          <section className="section-block"><div className="section-heading"><div><span className="eyebrow">SCHNELLZUGRIFF</span><h2>Deine Sammlungen</h2></div></div>
            <div className="collection-grid">
              <Link href="/library" className="collection-card"><img src="/art/collection.svg" alt=""/><span><strong>Deine Bibliothek</strong><small>{tracks.length} {tracks.length === 1 ? "Titel" : "Titel"} · Lokale Musik</small></span><ChevronRight size={19}/></Link>
              <Link href="/playlists" className="collection-card"><img src="/art/playlists.svg" alt=""/><span><strong>Deine Playlists</strong><small>{state.playlists.length} {state.playlists.length === 1 ? "Playlist" : "Playlists"}</small></span><ChevronRight size={19}/></Link>
            </div>
          </section>
          <section className="section-block recent"><div className="section-heading"><div><span className="eyebrow">BIBLIOTHEK</span><h2>Zuletzt hinzugefügt</h2></div><Link href="/library" className="text-button">Alle ansehen <ArrowRight size={16}/></Link></div>
            {tracks.length ? <div className="album-grid">{tracks.slice(0, 10).map(t => <button className="album-card" key={t.id} onClick={() => start(tracks, t.id)}><TrackCover track={t}/><span className="album-play"><Play size={19} fill="currentColor"/></span><strong>{t.title}</strong><small>{t.artists.join(", ")}</small></button>)}</div>
              : <EmptyLibrary loading={loading} onRefresh={refresh}/>}
          </section>
        </>}
        {(pathname === "/library" || pathname === "/search") && <>
          <div className="page-heading"><span className="eyebrow">LOKALES MUSIKSTUDIO</span><h1>{pathname === "/library" ? "Deine Bibliothek" : "Suche"}</h1>
            <p>{pathname === "/library" ? `${tracks.length} Titel in deiner lokalen Sammlung` : "Durchsuche deine gesamte lokale Musikbibliothek."}</p></div>
          <div className="list-toolbar"><label className="search-field"><Search size={19}/><input autoFocus={pathname === "/search"} value={query} onChange={e => { setQuery(e.target.value); setLimit(60); }} placeholder="Titel, Interpret, Jahr oder Genre suchen"/></label>
            {pathname === "/library" && <button className="secondary-btn" onClick={() => void refresh()}><RefreshCw size={17}/> Aktualisieren</button>}</div>
          {fileErrors.length > 0 && <p className="error">{fileErrors.length} Datei(en) konnten nicht gelesen werden: {fileErrors.map(e => e.filename).join(", ")}</p>}
          {filtered.length ? <><div className="list-toolbar"><button className="primary-btn" onClick={() => start(filtered, undefined, { label: pathname === "/search" ? "Suche" : "Deine Bibliothek" })}><Play size={17} fill="currentColor"/> Abspielen</button><button className="secondary-btn" onClick={() => { settings({ shuffle: true }); start(filtered, undefined, { label: pathname === "/search" ? "Suche" : "Deine Bibliothek" }, true); }}><Shuffle size={17}/> Shuffle</button></div>
            {trackRows(filtered.slice(0, limit), filtered, { label: pathname === "/search" ? "Suche" : "Deine Bibliothek" })}{filtered.length > limit && <button className="secondary-btn more-btn" onClick={() => setLimit(n => n + 60)}>Mehr anzeigen</button>}</>
            : tracks.length ? <p className="muted">Keine passenden Titel gefunden.</p> : <EmptyLibrary loading={loading} onRefresh={refresh}/>}
        </>}
        {pathname === "/playlists" && <>
          <div className="page-heading"><span className="eyebrow">DEINE SAMMLUNG</span><h1>Playlists</h1><p>Deine selbst zusammengestellten Wiedergabelisten.</p></div>
          <button className="primary-btn" onClick={() => setEditor({})}><Plus size={18}/> Playlist erstellen</button>
          {state.playlists.length ? <div className="album-grid playlist-grid">{state.playlists.map(p => <Link className="album-card" href={`/playlists/${p.id}`} key={p.id}><PlaylistCover playlist={p} tracks={byId}/><strong>{p.name}</strong><small>{p.trackIds.length} Titel</small></Link>)}</div>
            : <div className="empty-panel"><ListMusic size={30}/><div><strong>Noch keine Playlists</strong><p>Erstelle deine erste Playlist und füge Titel aus deiner Bibliothek hinzu.</p></div></div>}
        </>}
        {pathname.startsWith("/playlists/") && (playlist ? <>
          <div className="playlist-heading"><PlaylistCover playlist={playlist} tracks={byId}/><div><span className="eyebrow">PLAYLIST</span><h1>{playlist.name}</h1><p>{playlistTracks.length} Titel · {formatTime(playlistTracks.reduce((n, t) => n + t.duration, 0))} Min.</p></div></div>
          <div className="list-toolbar"><button className="primary-btn" disabled={!playlistTracks.length} onClick={() => start(playlistTracks, undefined, { label: playlist.name, playlistId: playlist.id })}><Play size={17} fill="currentColor"/> Abspielen</button>
            <button className="secondary-btn" onClick={() => setEditor({ playlist })}><Pencil size={16}/> Bearbeiten</button>
            <button className="icon-btn" onClick={() => deletePlaylist(playlist)} aria-label="Playlist löschen"><Trash2 size={18}/></button></div>
          {playlistTracks.length ? trackRows(playlistTracks, playlistTracks, { label: playlist.name, playlistId: playlist.id }) : <p className="muted">Füge über „Bearbeiten“ Titel hinzu.</p>}
          <section className="section-block"><div className="section-heading"><div><span className="eyebrow">FÜR DIESE PLAYLIST</span><h2>Empfohlen</h2></div></div>
            <div className="recommend-list">{suggestions.map(t => <div className="mini-row" key={t.id}><TrackCover track={t}/><div className="row-label"><strong>{t.title}</strong><small>{t.artists.join(", ")}</small></div><button className="icon-btn" onClick={() => addToPlaylist(playlist.id, t.id)} aria-label="Zur Playlist hinzufügen"><Plus size={19}/></button></div>)}</div>
            {!suggestions.length && <p className="muted">Keine weiteren Titel in der Bibliothek verfügbar.</p>}
          </section>
        </> : ready && <div className="empty-panel">Playlist nicht gefunden. <Link href="/playlists">Zu den Playlists</Link></div>)}
      </div>
    </main>
    {panel !== "closed" && <PlaybackPanel view={panel} onIconClick={handlePanelIcon} current={current} queue={queue} tracks={byId} playlists={state.playlists} playing={playing}
      onPlay={playFromQueue} onRemove={removeFromQueue} onMove={moveInQueue}/>}
    <audio ref={audio} src={current?.src} preload="metadata" onTimeUpdate={e => setTime(e.currentTarget.currentTime)}
      onPlay={() => setPlaying(true)} onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onLoadedMetadata={e => { if (Number.isFinite(e.currentTarget.duration)) setDuration(e.currentTarget.duration); }}
      onEnded={() => step(1, true)} onError={() => { if (current) { setPlaying(false); setNotice("Audiodatei konnte nicht abgespielt werden."); } }}/>
    <PlayerBar track={current} playing={playing} time={time} duration={duration} volume={state.settings.volume} shuffle={state.settings.shuffle} repeat={state.settings.repeat}
      onPlay={() => playing ? setPlaying(false) : beginPlayback()} onPrev={() => step(-1)} onNext={() => step(1)}
      onSeek={n => { if (audio.current) audio.current.currentTime = n; setTime(n); }}
      onVolume={volume => settings({ volume })} onShuffle={toggleShuffle} onRepeat={cycleRepeat}
      queueVisible={panel === "queue"} onQueue={() => setPanel(toggleQueueView)} panelClosed={panel === "closed"} onOpenSong={openSongPanel}/>
    {editor && <PlaylistEditor key={editor.playlist?.id ?? editor.initialTrack ?? "new"} {...editor} tracks={tracks} onClose={() => setEditor(undefined)} onSave={savePlaylist}/>}
    {chooseTrack && <ChoosePlaylist playlists={state.playlists} onClose={() => setChooseTrack(undefined)} onSelect={id => addToPlaylist(id, chooseTrack)} onCreate={() => { setEditor({ initialTrack: chooseTrack }); setChooseTrack(undefined); }}/>}
    {notice && <div role="status" className="toast">{notice}</div>}
  </div>;
}

function EmptyLibrary({ loading, onRefresh }: { loading: boolean; onRefresh: () => void }) {
  return <div className="empty-panel"><span className="empty-icon"><FolderOpen size={24}/></span><div><strong>{loading ? "Bibliothek wird geladen …" : "Deine Bibliothek wartet auf Musik"}</strong>
    <p>Lege MP3-Dateien in <code>public/music/</code> ab. Sie erscheinen hier automatisch.</p></div>
    <button className="icon-btn" onClick={onRefresh} aria-label="Bibliothek aktualisieren" title="Aktualisieren"><RefreshCw size={18}/></button></div>;
}
function ChoosePlaylist({ playlists, onClose, onSelect, onCreate }: { playlists: Playlist[]; onClose: () => void; onSelect: (id: string) => void; onCreate: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} className="choose-dialog" onCancel={onClose}><h2>Zu Playlist hinzufügen</h2>
    {playlists.map(p => <button key={p.id} className="choose-option" onClick={() => onSelect(p.id)}><ListMusic size={17}/>{p.name}</button>)}
    <div className="choose-footer">
      <button className="secondary-btn" onClick={onCreate}><Plus size={17}/> Neue Playlist</button>
      <button className="secondary-btn" onClick={onClose}>Schließen</button>
    </div></dialog>;
}
