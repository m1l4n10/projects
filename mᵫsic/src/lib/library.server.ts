import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { parseFile } from "music-metadata";
import type { Track } from "./types";

export const coverDir = path.join(process.cwd(), ".data", "covers");
const hash = (value: string | Uint8Array) => createHash("sha256").update(value).digest("hex");

export function parseFilename(filename: string) {
  const stem = path.basename(filename, path.extname(filename)).trim();
  // Some files use a date after a dash without a following space.
  const date = /(?:\s+-\s*|\s+)(\d{2})\.(\d{2})\.(\d{4})$/.exec(stem);
  const validDate = date && Number(date[1]) >= 1 && Number(date[1]) <= 31
    && Number(date[2]) >= 1 && Number(date[2]) <= 12 && Number(date[3]) >= 1000;
  const base = validDate ? stem.slice(0, date.index) : stem;
  const parts = base.split(/\s+-\s+/).map(s => s.trim());
  const last = parts.at(-1);
  const yearPart = last && /^\d{4}$/.test(last) && parts.length >= 2 ? Number(parts.pop()) : undefined;
  const year = validDate ? Number(date[3]) : yearPart && yearPart >= 1000 ? yearPart : undefined;
  const artist = parts.length > 1 ? parts.pop()! : "";
  const artists = artist.split(/\s*(?:;|,|\s&\s|\sfeat\.?\s|\sft\.?\s)\s*/i).map(s => s.trim()).filter(Boolean);
  return { title: parts.join(" - ") || filename, artists: artists.length ? artists : ["Unbekannter Interpret"], year };
}

async function readTrack(filename: string, root: string): Promise<Track> {
  const musicDir = path.join(root, "public", "music");
  const cacheDir = path.join(root, ".data", "metadata");
  const localCoverDir = path.join(root, ".data", "covers");
  const file = path.join(musicDir, filename);
  const stat = await fs.stat(file);
  const id = hash(filename).slice(0, 24);
  const cacheFile = path.join(cacheDir, id + ".json");
  const signature = `v5:${stat.size}:${stat.mtimeMs}`;
  try {
    const cached = JSON.parse(await fs.readFile(cacheFile, "utf8")) as { signature: string; track: Track };
    if (cached.signature === signature) {
      if (cached.track.cover) await fs.access(path.join(localCoverDir, cached.track.cover.split("/").at(-1) + ".bin"));
      return cached.track;
    }
  } catch { /* No usable cache yet. */ }
  const metadata = await parseFile(file, { duration: true });
  if (!metadata.format.duration || !Number.isFinite(metadata.format.duration)) throw new Error("Keine Audiodaten");
  const parsed = parseFilename(filename);
  const common = metadata.common;
  const filenameDate = /(?:\s+-\s*|\s+)(\d{2})\.(\d{2})\.(\d{4})(?=\.mp3$)/i.exec(filename);
  const dateCandidate = filenameDate
    ? `${filenameDate[3]}-${filenameDate[2]}-${filenameDate[1]}` : common.date;
  const dateMatch = dateCandidate?.match(/^(\d{4}-\d{2}-\d{2})(?:$|T)/);
  const releaseDate = dateMatch && !Number.isNaN(Date.parse(dateMatch[1]))
    && new Date(dateMatch[1]).toISOString().slice(0, 10) === dateMatch[1] ? dateMatch[1] : undefined;
  const picture = common.picture?.[0];
  let cover: string | undefined;
  if (picture) {
    const coverHash = hash(picture.data);
    await fs.mkdir(localCoverDir, { recursive: true });
    await fs.writeFile(path.join(localCoverDir, coverHash + ".bin"), picture.data);
    cover = "/api/covers/" + coverHash;
  }
  const track: Track = {
    id, filename, ...parsed,
    artists: parsed.artists[0] === "Unbekannter Interpret" && common.artists?.length ? common.artists : parsed.artists,
    year: parsed.year,
    releaseDate,
    album: common.album,
    genres: common.genres ?? [],
    duration: metadata.format.duration && Number.isFinite(metadata.format.duration) ? metadata.format.duration : 0,
    cover, src: "/api/audio/" + encodeURIComponent(filename), added: stat.birthtimeMs || stat.mtimeMs,
  };
  await fs.mkdir(cacheDir, { recursive: true });
  await fs.writeFile(cacheFile, JSON.stringify({ signature, track }));
  return track;
}

export async function scanLibrary(root = process.cwd()) {
  const musicDir = path.join(root, "public", "music");
  await fs.mkdir(musicDir, { recursive: true });
  const entries = await fs.readdir(musicDir, { withFileTypes: true });
  const files = entries.filter(e => e.isFile() && /\.mp3$/i.test(e.name)).map(e => e.name);
  // Limit concurrent parsers for large collections.
  const tracks: Track[] = [];
  const errors: { filename: string; message: string }[] = [];
  for (let i = 0; i < files.length; i += 8) {
    await Promise.all(files.slice(i, i + 8).map(async filename => {
      try { tracks.push(await readTrack(filename, root)); }
      catch { errors.push({ filename, message: "Datei konnte nicht gelesen werden." }); }
    }));
  }
  tracks.sort((a, b) => b.added - a.added || a.title.localeCompare(b.title, "de"));
  return { tracks, errors };
}
