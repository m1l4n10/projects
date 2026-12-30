import { scanLibrary } from "@/lib/library.server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  try { return Response.json(await scanLibrary()); }
  catch { return Response.json({ error: "Musikordner konnte nicht gelesen werden." }, { status: 500 }); }
}
