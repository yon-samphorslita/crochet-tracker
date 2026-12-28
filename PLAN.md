# Crochet Tracker: build plan

A phone-first app for following crochet charts. Add a chart photo, line up a grid, and track the current row or round.

- Runs fully in the browser: no backend, no login
- Installs from a link as a PWA and works offline
- Charts stay on the user's phone and are never uploaded

**Version 1 is done when** one real crochet piece has been finished using only this app.

## Tech

| Part | Choice | Why |
|---|---|---|
| Build | Vite 8 | Fast, and all screens run on the client |
| UI | React 19 + TypeScript | Already familiar |
| Styling | Tailwind CSS 4 (`@tailwindcss/vite`) | Design colors become theme tokens |
| Pages | React Router 8 (library mode) | Four screens, no framework features needed |
| Storage | Dexie 4 (IndexedDB) + `dexie-react-hooks` | Stores image files, not only text |
| Install and offline | `vite-plugin-pwa` 2 | Creates the manifest and service worker |
| Tests | Vitest 5 | For row and direction logic |
| Hosting | Vercel | HTTPS link, deploys on push |

Use Node 22.22 or newer (React Router 8 needs it). Next.js is not needed: there is no server, SEO or API work here. Don't add a state library either. Dexie holds saved data and `useState` holds the rest.

## Setup

```bash
git clone https://github.com/yon-samphorslita/crochet-tracker.git
cd crochet-tracker
npm create vite@latest . -- --template react-ts
npm install
npm install dexie dexie-react-hooks react-router
npm install -D tailwindcss @tailwindcss/vite vite-plugin-pwa vitest
```

The `.` puts the app straight into the cloned repo, with no second `crochet-tracker` folder. Add this `PLAN.md` after that step. If the repo already has files, such as a README, and Vite asks what to do, choose **Ignore files and continue**, not the option that removes files.

## Folders

```text
src/
  main.tsx
  App.tsx              routes
  index.css            Tailwind import and theme colors
  db/
    db.ts              Dexie tables
    projects.ts        create, update, delete, save progress
    images.ts          save and load chart photos
    backup.ts          export and import
  lib/
    progress.ts        step -> row, copy, direction (pure functions)
    grid.ts            grid lines and row position (pure functions)
    chartReader.ts     filled and empty squares, groups per row (pure functions)
    gridFinder.ts      finds the filet grid in a photo (pure functions)
    roundFinder.ts     finds lace rounds in a photo (pure functions)
    filetPattern.ts    foundation chain and stitches (pure functions)
    ring.ts            round sizes and center (pure functions)
    backupFile.ts      write, read and check backup files (pure functions)
    limits.ts          largest allowed values, shared by forms and backups
    storage.ts         ask the browser to keep our data
    image.ts           check and shrink a photo before saving
  hooks/
    useWakeLock.ts
    useGrayImage.ts    loads photo pixels for reading the squares
    usePhotoSearch.ts  runs the grid or round search for a photo
    useSaveTap.ts      saves progress and keeps the error message
  components/          Button, Stepper, ChartView, GridOverlay, RingMarker, RowMarker,
                       PhotoImage (creates and cleans up object URLs)
  pages/
    ProjectsPage.tsx   /
    SetupPage.tsx      /projects/:id/setup
    TrackPage.tsx      /projects/:id
```

`TrackPage` shows the filet or lace view based on the project's `mode`.

## Data

```ts
type Mode = 'filet' | 'lace'

interface Project {
  id: string
  name: string
  mode: Mode
  notes: string
  // filet: grid edges as 0-1 fractions of the image
  grid?: { left: number; top: number; right: number; bottom: number; cols: number }
  startSide: 'left' | 'right'      // where row 1 begins
  // lace: ring center and one radius per round, as fractions of image width
  ring?: { cx: number; cy: number; radii: number[] }
  total: number                    // rows or rounds in the chart, 0 until setup is done
  copies: number | null            // null = keep repeating (long scarves)
  step: number                     // rows completed since the start
  squareCount: number              // squares done in the current row, back to 0 when step changes
  createdAt: number
  updatedAt: number
}

interface ProjectImage {
  projectId: string                // same id as the project
  blob: Blob
}
```

Photos live in their own `images` table. Saving progress rewrites the whole project record, so a photo stored inside it would be rewritten on every tap. Create and delete a project and its image in one Dexie transaction.

Save one `step` number and work everything else out from it. Undo is then only `step - 1`, and the values can't disagree.

Check these in order:

```text
1. not set up  total === 0            -> send the user to setup, skip the math below
2. finished    copies !== null && step >= total * copies
                                      -> show the finished screen, not a next row
3. otherwise
   row       = (step % total) + 1
   copy      = floor(step / total) + 1
   direction = even step starts at startSide, odd step goes the other way
```

Next does nothing once the project is finished, and undo does nothing at step 0.

Direction uses `step`, not `row`, because the work is turned after every row, including between copies. On a chart with an odd number of rows, such as the 19-row heart, copy 2 therefore starts from the other side. This assumes copies are worked as one continuous piece. Confirm it on the heart chart in step 3.

## Build steps

Finish and commit each step before starting the next.

### 1. Base and project list (Jan 2-3)
- Add the Tailwind plugin to `vite.config.ts` and a `test` script to `package.json`
- Theme colors, fonts, routes, Dexie tables
- Add a project: name, mode, photo from camera or gallery
- Accept only image files under a size limit, and show a clear message if a photo can't be read
- Shrink photos to 2000 px on the longest side before saving
- Add a `vercel.json` rewrite to `index.html`, so refreshing `/projects/:id` doesn't return a 404
- Deploy to Vercel now, so every later step is tested on a real phone

**Check:** add a project, close the browser, reopen it, and the photo is still there. On the Vercel link, refresh a project page and it still loads.

### 2. Line up the grid (Jan 9-10)
- SVG grid drawn over the image
- Find the corners, squares across and rows in the photo. The user checks and corrects them.
- Draggable corners using pointer events. The grid stays a straight rectangle in version 1.
- Steppers for squares across and rows, and a row 1 side switch

**Check:** the grid lines up on 3 of your real charts. If it's fiddly, stop and use a simple movable row marker instead.

### 3. Track filet rows (Jan 16-17)
- Highlight the current row, fade finished rows, show the direction arrow
- Next, undo, square counter, copies
- Foundation chain and stitches for each group, with ch 2, skip 2 (default) or ch 1, skip 1
- A note for each row or round, shown when it is reached
- Paste a written pattern to fill in all the row or round notes at once
- Show the project notes as extra instructions below the Next button
- Read filled and empty squares from the photo, and show each row as groups in working order
- Save after every tap
- Tests for `progress.ts`: first row, last row, new copy, finish, next after finish, undo at 0, total of 0, direction in copy 2 with odd and even totals

**Check:** refresh in the middle of a chart and land on the same row.

### 4. Lace and rounds (Jan 23-24)
- Find the center, the number of rounds and their shapes in the photo. The user can correct the number.
- As a fallback, set circles by hand: drag the center, resize the ring, remember the size for each round
- Next round and undo use the same progress code

### 5. Install, offline and backup (Jan 30-31)
- App name, icons and `display: standalone` in the manifest
- Self-host the fonts so they load offline
- Keep the screen awake, and ask again when the app comes back into view
- Call `navigator.storage.persist()`
- Export and import a backup file that includes the images
- On iPhone, the installed app doesn't share storage with Safari. Export a backup in Safari before installing, then import it in the installed app.

**Check:** install it, turn on airplane mode, and track a row. Then restore a backup in another browser.

### 6. Polish and use it (Feb 6-7)
- Empty, loading and error states, delete with a confirm step
- Crochet a real piece and fix what annoys you

## Design tokens

```css
@import "tailwindcss";

@theme {
  --color-ground: #FBEFF5;
  --color-ink: #3D1B35;
  --color-muted: #704A66;
  --color-line: #E3C3D4;
  --color-soft: #F3DAE6;
  --color-berry: #A82D68;
  --color-berry-dark: #8F2257;
  --color-marker: #2F6FD0;
  --font-display: "Gabarito Variable", sans-serif;
  --font-sans: "Figtree Variable", sans-serif;
}
```

- Blue is only for "you are here"
- Buttons are at least 44 px tall, and the Next button is 76 px

## Not in version 1

Accounts, sync, sharing, reading lace symbols from the photo, tilted-photo correction, yarn estimates.

## Code rules

- Simple control flow, early returns, clear names, no magic numbers
- Row and grid math stays in `lib/` as pure functions, not inside components
- Revoke object URLs when a component unmounts
