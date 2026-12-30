import { promises as fs } from "node:fs";
import path from "node:path";
import { coverDir } from "@/lib/library.server";
export const runtime = "nodejs";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{64}$/.test(id)) return new Response(null, { status: 404 });
  try {
    const data = await fs.readFile(path.join(coverDir, id + ".bin"));
    const type = data[0] === 0xff && data[1] === 0xd8 ? "image/jpeg"
      : data[0] === 0x89 && data[1] === 0x50 ? "image/png"
      : data.subarray(0, 4).toString() === "RIFF" ? "image/webp" : "application/octet-stream";
    return new Response(new Uint8Array(data), { headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable" } });
  } catch { return new Response(null, { status: 404 }); }
}
