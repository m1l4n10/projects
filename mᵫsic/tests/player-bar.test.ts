import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PlayerBar } from "../src/components/PlayerBar";
import type { RepeatMode } from "../src/lib/types";

test("player indicators follow mode state and queue precedes volume", () => {
  const noop = () => {};
  for (const shuffle of [false, true]) for (const repeat of ["off", "all", "one"] as RepeatMode[]) {
    const html = renderToStaticMarkup(createElement(PlayerBar, {
      playing: false, time: 0, duration: 0, volume: .7, shuffle, repeat,
      onPlay: noop, onPrev: noop, onNext: noop, onSeek: noop, onVolume: noop,
      onShuffle: noop, onRepeat: noop, queueVisible: false, onQueue: noop,
      panelClosed: false, onOpenSong: noop,
    }));
    assert.equal((html.match(/class="shuffle-dot"/g) ?? []).length, Number(shuffle) + Number(repeat !== "off"));
    assert.ok(html.indexOf('aria-label="Warteschlange"') < html.indexOf('class="volume-group"'));
    assert.ok(html.indexOf('class="volume-group"') < html.indexOf('aria-label="Lautstärke"'));
  }
});
