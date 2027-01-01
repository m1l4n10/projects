# Projects

## Language Breakdown

<img src="./assets/language-breakdown.svg" alt="Full-width language breakdown bars for the projects, with a color legend and percentages." width="100%">

Counts use nonblank lines in application source and tests, excluding dependencies, generated files, configuration, documentation, and media.


## FilmeX

**A personalized entertainment discovery experience.** FilmeX could help viewers explore movies, series, genres, and live programming in one place. Search, curated collections, individual profiles, and a personal watchlist make it easier for each person to find what to watch next.

- **Built with:** HTML, CSS, and JavaScript
- **Open:** [FilmeX/index.html](./FilmeX/index.html) in a browser
- **Add files:** Static assets such as images can go in `FilmeX/assets/`; styles and scripts are organized in `assets/css/` and `assets/js/`.

## muesic

**A personal music library and listening studio.** muesic helps listeners organize and play music from their own collection, build and manage playlists, control playback queues, and discover what to listen to next through recommendations based on their library.

- **Built with:** Next.js, React, and TypeScript
- **Run:** `cd muesic`, `npm install`, then `npm run dev`
- **Add music:** Put MP3 files in `muesic/public/music/`.
- **Requirements:** Node.js 20.9 or later

## muesic Development

Add MP3 files to `muesic/public/music/`; the app reads their metadata and embedded artwork. Library data and extracted covers are stored on the server, while playlists and settings are saved in the browser.

```bash
cd muesic
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). To run the checks:

```bash
npm test
npm run typecheck
npm run build
```
