export type Track = {
  id: string;
  filename: string;
  title: string;
  artists: string[];
  year?: number;
  releaseDate?: string;
  album?: string;
  genres: string[];
  duration: number;
  cover?: string;
  src: string;
  added: number;
};

export type Playlist = {
  id: string;
  name: string;
  trackIds: string[];
  coverId?: string;
  created: number;
};

export type RepeatMode = "off" | "all" | "one";
export type Settings = { volume: number; shuffle: boolean; repeat: RepeatMode };
export type LocalState = {
  playlists: Playlist[];
  settings: Settings;
  recentTrackIds?: string[];
  recentPlaylistIds?: string[];
};
