import test from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { parseFilename, scanLibrary } from "../src/lib/library.server";

test("filename parsing preserves title separators and multiple artists", () => {
  assert.deepEqual(parseFilename("Part 1 - Part 2 - Alice & Bob - 2020.mp3"), {
    title: "Part 1 - Part 2", artists: ["Alice", "Bob"], year: 2020,
  });
});

test("filename years are separate from artists and optional", () => {
  assert.deepEqual(parseFilename("Blinding Lights - The Weeknd - 2019.mp3"), {
    title: "Blinding Lights", artists: ["The Weeknd"], year: 2019,
  });
  assert.deepEqual(parseFilename("Song - Alice, Bob & Carol.mp3"), {
    title: "Song", artists: ["Alice", "Bob", "Carol"], year: undefined,
  });
  assert.equal(parseFilename("Song - Alice - 0000.mp3").year, undefined);
  assert.deepEqual(parseFilename("Song - Alice - 0000.mp3").artists, ["Alice"]);
  assert.deepEqual(parseFilename("We Do What We Want (Slowed) - Alan Fitzpatrick -12.08.2016.mp3"), {
    title: "We Do What We Want (Slowed)", artists: ["Alan Fitzpatrick"], year: 2016,
  });
  assert.deepEqual(parseFilename("Song - Alice & Bob - 2019.MP3"), {
    title: "Song", artists: ["Alice", "Bob"], year: 2019,
  });
});
test("scan reads audio tags, caches metadata and reports invalid files", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "msic-test-"));
  try {
    const dir = path.join(root, "public", "music");
    await fs.mkdir(dir, { recursive: true });
    const tagFrame = (id: string, text: string) => {
      const data = Buffer.concat([Buffer.from([0]), Buffer.from(text, "latin1")]);
      const head = Buffer.alloc(10);
      head.write(id); head.writeUInt32BE(data.length, 4);
      return Buffer.concat([head, data]);
    };
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aY9sAAAAASUVORK5CYII=", "base64");
    const picture = Buffer.concat([Buffer.from([0]), Buffer.from("image/png"), Buffer.from([0, 3, 0]), png]);
    const pictureHead = Buffer.alloc(10);
    pictureHead.write("APIC"); pictureHead.writeUInt32BE(picture.length, 4);
    const tags = Buffer.concat([tagFrame("TALB", "Test Album"), tagFrame("TCON", "Jazz"), pictureHead, picture]);
    const header = Buffer.from([0x49, 0x44, 0x33, 3, 0, 0, (tags.length >> 21) & 127, (tags.length >> 14) & 127, (tags.length >> 7) & 127, tags.length & 127]);
    const frame = Buffer.alloc(417);
    Buffer.from([0xff, 0xfb, 0x90, 0x00]).copy(frame);
    await fs.writeFile(path.join(dir, "Test Song - Alice & Bob - 2020.mp3"), Buffer.concat([header, tags, ...Array(80).fill(frame)]));
    await fs.writeFile(path.join(dir, "Broken.mp3"), "not audio");
    const result = await scanLibrary(root);
    assert.equal(result.tracks.length, 1);
    assert.equal(result.errors.length, 1);
    const t = result.tracks[0];
    assert.equal(t.title, "Test Song");
    assert.deepEqual(t.artists, ["Alice", "Bob"]);
    assert.equal(t.album, "Test Album");
    assert.deepEqual(t.genres, ["Jazz"]);
    assert.ok(t.duration > 0);
    assert.ok(t.cover?.startsWith("/api/covers/"));
    const coverHash = t.cover!.split("/").at(-1);
    assert.deepEqual(await fs.readFile(path.join(root, ".data", "covers", coverHash + ".bin")), png);
    const cache = path.join(root, ".data", "metadata", t.id + ".json");
    const before = await fs.stat(cache);
    assert.deepEqual((await scanLibrary(root)).tracks, JSON.parse(JSON.stringify(result.tracks)));
    assert.equal((await fs.stat(cache)).mtimeMs, before.mtimeMs);
    const stale = JSON.parse(await fs.readFile(cache, "utf8"));
    stale.signature = stale.signature.replace("v5:", "v3:");
    stale.track.artists = ["Alice & Bob - 2020"];
    delete stale.track.year;
    await fs.writeFile(cache, JSON.stringify(stale));
    const refreshed = (await scanLibrary(root)).tracks[0];
    assert.deepEqual(refreshed.artists, ["Alice", "Bob"]);
    assert.equal(refreshed.year, 2020);
    await fs.appendFile(path.join(dir, t.filename), frame);
    await scanLibrary(root);
    assert.notEqual((await fs.stat(cache)).mtimeMs, before.mtimeMs);
  } finally { await fs.rm(root, { recursive: true, force: true }); }
});
