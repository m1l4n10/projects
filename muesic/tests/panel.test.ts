import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PlaybackPanel } from "../src/components/PlaybackPanel";
import { createQueue } from "../src/lib/playback-queue";
import { panelIconAction, toggleQueueView } from "../src/lib/panel-state";
import type { Playlist, Track } from "../src/lib/types";

test("the persistent panel shows the playlist name and only the active view", () => {
  const track: Track = { id: "a", filename: "a.mp3", title: "Titel", artists: ["Interpret"], year: 2020, genres: ["Jazz"], duration: 90, src: "/a", added: 0 };
  const playlist: Playlist = { id: "p", name: "Mein Mix", trackIds: ["a"], created: 0 };
  const tracks = new Map([[track.id, track]]);
  const queue = createQueue([track], false, { label: playlist.name, playlistId: playlist.id }, () => "entry", id => tracks.get(id));
  const props = { current: track, queue, tracks, playlists: [playlist], playing: true,
    onIconClick: () => {}, onPlay: () => {}, onRemove: () => {}, onMove: () => {} };
  const song = renderToStaticMarkup(createElement(PlaybackPanel, { ...props, view: "song" }));
  const waiting = renderToStaticMarkup(createElement(PlaybackPanel, { ...props, view: "queue" }));
  assert.match(song, /Mein Mix/);
  assert.match(song, /Erscheinungsdatum/);
  assert.match(song, /<dd>2020<\/dd>/);
  const dated = renderToStaticMarkup(createElement(PlaybackPanel, { ...props, current: { ...track, releaseDate: "2020-05-12" }, view: "song" }));
  assert.match(dated, /12\.5\.2020/);
  assert.match(song, /Seitenmenü schließen/);
  assert.doesNotMatch(song, /Warteschlange schließen|role="tab"/);
  assert.match(waiting, /Mein Mix/);
  assert.match(waiting, /Zur Songansicht/);
  assert.match(song, /lucide-list-video/);
  assert.match(waiting, /lucide-chevron-left/);
  assert.ok(song.indexOf('panel-view-button') < song.indexOf('panel-playlist-link'));
  assert.doesNotMatch(waiting, /Erscheinungsdatum|role="tab"/);
});

test("panel icon has explicit state transitions", () => {
  assert.equal(panelIconAction("song"), "closed");
  assert.equal(panelIconAction("queue"), "song");
  assert.equal(panelIconAction("closed"), "closed");
});

test("queue button toggles the same panel without closing it", () => {
  assert.equal(toggleQueueView("song"), "queue");
  assert.equal(toggleQueueView("queue"), "song");
  assert.equal(toggleQueueView("closed"), "queue");
});
