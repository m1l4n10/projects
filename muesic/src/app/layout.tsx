import type { Metadata } from "next";
import { Studio } from "@/components/Studio";
import "./globals.css";
export const metadata: Metadata = { title: "mᵫsic", description: "Dein lokaler Musikplayer und deine Playlists." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="de"><body><Studio />{children}</body></html>;
}
