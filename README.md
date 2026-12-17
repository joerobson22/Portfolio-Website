# Portfolio Website - Joe Robson

joe-robson.com

An interactive, dark-mode 3D room built with Three.js. You face one wall: photos on the left, the desk and window in the middle, shelves on the right. No build step: it's plain HTML, CSS and ES modules, deployed by GitHub Pages.

- **Monitor**: click it to browse projects. Public, non-fork GitHub repos load live; make a repo private to hide it.
- **PC tower**: click to turn the monitor off and on.
- **Shelves**: hover an item to pick it up. Lower-shelf items show a caption.
- **Photo wall**: click to look closer, then click a photo to open it. The wall re-arranges itself to fit however many photos there are.
- **About**: experience and contact details.
- **Simple version**: the original page lives at `classic.html`.

## Editing content

Almost everything lives in `src/config.js`:

- `REPO_OVERRIDES`: thumbnails, titles and tags for GitHub repos, or `hide: true`.
- `EXTRA_PROJECTS`: projects that aren't on GitHub (itch.io games, etc.).
- `SHELF_CAPTIONS`: the text under the Kilimanjaro model, football and fundraiser frame.
- `PHOTOS`: the photo wall. Use the resized copies in `images/room/` (about 900px tall) to keep the page fast.
- `ABOUT`: the About panel.

## Running locally

Any static server works, for example `npx http-server .`, then open http://localhost:8080.

## Layout

- `src/main.js`: renderer, camera views, picking, UI wiring.
- `src/room.js`, `src/desk.js`, `src/shelves.js`, `src/gallery.js`: the 3D scene.
- `src/projects.js`: GitHub loading and the monitor's project list.
- `src/textures.js`: procedural textures (floor, city, football...).
- `src/audio.js`: synthesised sounds (no audio files).
- `vendor/`: Three.js r187 and the Inter font, self-hosted.
