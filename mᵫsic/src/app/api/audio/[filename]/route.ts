import { createReadStream, promises as fs } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function serve(request: Request, filename: string, head: boolean) {
  if (path.basename(filename) !== filename || !/\.mp3$/i.test(filename)) return new Response(null, { status: 404 });
  const file = path.join(process.cwd(), "public", "music", filename);
  try {
    const stat = await fs.stat(file);
    if (!stat.isFile()) return new Response(null, { status: 404 });
    const size = stat.size;
    const headers = new Headers({ "Content-Type": "audio/mpeg", "Accept-Ranges": "bytes", "Cache-Control": "private, no-cache" });
    const range = request.headers.get("range");
    let start = 0, end = size - 1, status = 200;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match || (!match[1] && !match[2])) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
      if (!match[1]) start = Math.max(0, size - Number(match[2]));
      else { start = Number(match[1]); if (match[2]) end = Math.min(end, Number(match[2])); }
      if (start > end || start >= size || !Number.isSafeInteger(start) || !Number.isSafeInteger(end))
        return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
      status = 206;
      headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    }
    headers.set("Content-Length", String(end - start + 1));
    const body = head ? null : Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream<Uint8Array>;
    return new Response(body, { status, headers });
  } catch { return new Response(null, { status: 404 }); }
}
type Context = { params: Promise<{ filename: string }> };
export async function GET(request: Request, context: Context) {
  return serve(request, (await context.params).filename, false);
}
export async function HEAD(request: Request, context: Context) {
  return serve(request, (await context.params).filename, true);
}
