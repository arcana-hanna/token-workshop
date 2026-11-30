# Token Workshop

A round-token maker for tabletop games. Pick the part of a picture that should pop out of a ring, style the ring (shape, metal, texture, lighting, energy), and export a WebP (the default) or PNG.
The exported image carries its own project data, so you can import it later and keep editing.

The app is **one self-contained HTML file** (`dist/index.html`) with no runtime dependencies. No AI features, no network calls.

## Features

- Select / Brush / magic wand with live sensitivity, Auto subject detection, grow, shrink, invert
- **Soft selection**: the selection holds partial opacity, so hair and fur keep their fine, see-through strands
- **Fix edges automatically** (one tap, also part of Auto on every new picture): soft matte against the local background colour (found automatically, there is no colour picker), halo removal (defringe), speck and hole clean-up. The Edges panel has Auto detail, Shrink / grow, Feather, and under More: Halo removal, Close small gaps, Remove specks & holes
- Hair-aware brush (adds only what differs from the background), soft brush, mask view (black and white)
- Picture adjustments: brightness, contrast, saturation, and Match to ring
- Table-size preview (40 / 80 / 120 px) on the chosen preview background
- Export: token, ring only, pop-out only, or all layers as a .zip; PNG or WebP (both keep the editable project)
- Isolate view (pop-out only), see-through pop-out while moving, preview backgrounds (checkerboard, table map, dark)
- Ring shapes, metals, textures, lighting, energy lightning, looks
- **Colour choice**: preset metals and gradients, swatches taken from your picture, a **dropper** next to every colour (click or touch the token to pick exactly the colour you see; Esc cancels; code in `11c-dropper.js`), and the round box for any colour through the normal colour window
- Autosave in the browser (IndexedDB), restored on the next visit
- Keyboard access: roving toolbar, arrow-key cursor with Enter for Select / Brush
- Project data embedded in exported PNG and WebP files (`tkWs` chunk), validated on import

## Develop

```
npm install
npm run build      # src/ -> dist/index.html (and dist/app.js for linting)
npm run lint
npm test           # builds, then runs the Playwright tests
npm run shots      # reference screenshots into ./screenshots
```

Tests use Playwright. If your browsers are not installed yet: `npx playwright install chromium`.

## Layout

```
src/index.html      markup template
src/styles.css      styles
src/js/NN-*.js      classic scripts, concatenated in filename order into one scope
build.mjs           inlines styles + scripts into dist/index.html
tests/              node:test + Playwright (smoke, hardening, view, autosave, keyboard, edges, adjust, export, magnet, dropper, suggest)
.github/workflows/  ci.yml (lint + tests), pages.yml (deploy to GitHub Pages)
```

Source files, in order: core helpers, ring shapes, ring textures, state, masks, edge tools, adjustments and halo removal, Auto suggestions (two files), edge snapping, hide-a-side, history, render, pointer, magnetic lasso, image load, project file (PNG chunk, validation), UI controls, suggestion UI, colour dropper, guided mode, looks, tabs/export, autosave, table-size preview, keyboard + boot.
There are no ES modules on purpose: every file shares the same globals (`st` is the app state), which keeps the output a single plain script.

**Load order matters.** Files run top to bottom as one script. Functions can be called from anywhere (they are hoisted), but `const`/`let` values only exist after their file has run. Files before `14-keyboard-boot.js` may define things and wire up controls, but must not call `loadCanvas`, `draw` or `commit`: the app starts in `14`. Shared lists like `SLI` (slider handles) are declared early, in `04-state.js`.

## Publish on GitHub Pages

1. Create a repository and push this folder (`git init && git add . && git commit -m "Token Workshop" && git branch -M main && git remote add origin <url> && git push -u origin main`).
2. In the repository: **Settings → Pages → Source: GitHub Actions**.
3. Every push to `main` builds and deploys `dist/index.html` as the site's `index.html`.

Or skip the pipeline: upload `dist/index.html` as `index.html` yourself.

## Later (ideas on the list, not built yet)

- **Use ring from this token**: drop an exported token and take only its ring settings for the current picture
- **Installable and offline** (PWA): web manifest and service worker, so it can be installed on phone and desktop

## Quality harness

`npm run quality` builds a synthetic portrait whose true opacity is known (strands, glows, a veil, eyes, paper grain, JPEG noise, a flat grey backdrop), runs Auto on it and prints IoU, false positives and the error when the cut-out is placed on dark, gold and white backgrounds. It also measures the manual workflow (magic wand on the background, invert, shrink once) as a baseline. `tests/quality.test.mjs` fails if Auto drops below set limits or stops beating that baseline clearly. `node scripts/compare-real.mjs <image>` writes Auto and wand results for a real picture to `screenshots/`.

## Manual gap and feather tools

- **Close small gaps** (Edges): removes background-coloured pockets up to the chosen width, such as the paper between curls. Wider openings are left for the Remove brush.
- **Feather** (Edges): fades the outer edge of hard selections inward. Soft hair pixels are untouched. Show mask displays the feathered result.
- **Region size** (Select options): the wand can skip small bits or big areas, so it can pick only the small gaps.

## Auto on dark and textured backdrops

Two extra steps in Auto: isolated weak patches (paper stains, wood highlights) that never touch solid subject are dropped, and on dark backdrops the solid core is closed into one silhouette and filled, because shadows and dark hair cannot be told from a dark background by colour alone. Limits: black hair on a black or dark-brown backdrop (about the same colour) is still lost; select it with the wand or the Brush instead. `node scripts/auto-real.mjs <backdrop colour> <image>...` shows Auto on real pictures.

## Auto always shows four different options

The **Auto** button (Pop-out step) opens a full-screen layer with four large options; nothing is applied until you click one. Behind the scenes (`05d-suggest.js`, `05d2-suggest-more.js`):

1. **Eleven ideas run** on a small copy of the picture: outlines (whole figure, and near the ring), outlines plus colours, colour match, connected background, plain background, grow from the ring centre (tight and wide), light/dark split, and "unlike the border" colours. Each whole-figure result also gets a "head and hair only" version.
2. **Choosing** (`sgPick`): the best pop-out, the best whole figure, then whatever adds the most variety. Two options count as the same when they overlap by 90% or more, so near-copies are dropped. The plausibility score is only a rough guide, so the cut-off is generous.
3. **Filling up** (`sgFill`): if fewer than four really differ, new variants of the best two are made (tighter, looser, smoother, and for a whole figure a higher or lower cut) and the best-scoring ones that differ are kept. The last resort is plain round shapes around the ring. So there are always four, even for a flat grey picture.

`sgFour` is the one call that does steps 2 and 3. Tests: `tests/suggest.test.mjs` (busy, plain, flat, noise and tiny pictures).

`autoUniform` (the plain-background matte) is written as a generator, `autoUniformSteps`, with a pause point between its phases. `autoUniform()` runs it straight through (tests, Finish); `autoUniformAsync()` lets the page paint and react between phases, and is what the Auto sliders and the Auto layer use. Only the newest slider run may apply its result.

## Tweaking Auto

The Edges panel has **Auto detail** and **Shrink / grow**. They run Auto again with your values (and replace the current selection): low sensitivity needs a clear difference from the background, high keeps even faint or same-coloured parts such as black hair on a dark backdrop. Shrink / grow moves the whole outline in or out in whole pixels, like shrinking a wand selection. They work when the picture has a fairly plain background.

## Simplified controls

Pop-out tab: Fix edges automatically, Auto detail, Shrink / grow and Feather are always visible; Halo removal, Close small gaps and Remove specks & holes sit under More. Refine, the wand's region size and the edge sliders (edge reach, background match, hair softness, edge shift) and background colour picker were removed. Brush softness lives in the Brush options. Preview (P) shows the finished token without outlines. Wand Sensitivity now maps non-linearly so the whole slider is useful.

Auto is a little more sensitive by default on dark backdrops, where dark hair and shadows are close to the background colour. Wet black hair on a dark shelf now comes out whole; shrink the outline a few pixels to trim leftover backdrop.

## Layout

Desktop and landscape tablets use a workbench: one horizontal toolbar, a wrapping options bar and a board that takes all remaining space (container-query units), with the table-size strip beside it (below it on narrow screens), and the tabbed inspector on the right. Portrait tablets put the strip beside the board; phones keep the sticky stage with the tab bar at the bottom, and the first-run hint is hidden on small boards. Grid cells in the preview backgrounds are measured in pixels so they stay square.

## Latest changes
- **Lasso** (key `L`): hold and draw, release to select the enclosed area. Shift or Alt (or the Remove switch) subtracts.
- **Preview** keeps the brush circle.
- **Zoom**: the toolbar zoom always moves the workspace (down to 40%, the picture is dimmed outside the ring). In Move, *Picture −/+* resize the picture.
- **Auto detail / Shrink** sliders always compute at full quality (short debounce, "Updating…" indicator).
- **Match colour to ring** only matches colour strength, never brightness or contrast.
- **Ring tab**: collapsible sections; Colour comes first and is open, picture colours are one tap away, presets are tucked into "Preset metals & gradients".
- **Gradient**: *Colour balance* slider moves the split towards the first or second colour (`gMid`, saved in projects).
- **Export name** is taken from the dropped picture (`<name>-token`).

## Four steps (Image → Pop-out → Ring → Export)
- **Image**: Move (pop-out see-through), Picture −/+, zoom, rotate, flip, Picture colour (brightness, contrast, saturation) and Fill behind picture.
- **Pop-out**: Select, Lasso, Brush, Auto, Clear, Isolate; Edges (Fix edges, Auto detail, Shrink / grow, Feather, More); *Look & canvas* (Show pop-out, Shadow, Auto-fit) is collapsed.
- **Ring**: collapsible sections, Colour first. *Match picture colour to ring* sits next to the colours and jumps back to the Image step, where you can fine-tune the sliders. The toolbar Auto jumps to the Pop-out step.
- **Export**: size, what to export, file name (taken from the dropped picture), download.
### Auto suggestions
Auto applies nothing by itself. It uses the ring position as a hint (the ring is aimed at the face) and runs several different methods: plain-background matte, connected background, colour match, and edge-following fills (whole picture or only near the ring). Each is offered as a whole-figure and, where it makes sense, a head-and-hair-only version (everything well below the ring centre is dropped, so shoulders disappear behind the border). They are scored without any reference answer (outline strength, ring centre covered, nothing running off the picture border, a plausible share of the ring band), near-duplicates are dropped and up to four are shown with a "Best guess" badge. Tap to preview on the canvas, tap again (or "Use this") to apply; Undo reverts. Opening a picture selects nothing; entering the Pop-out step offers suggestions. Before scoring, each automatic outline is **edge-snapped** with the same live-wire search as the Magnet tool: the outline is cut into short pieces, each piece is re-routed along the picture's real edges inside a narrow corridor around the old outline, and a piece is only replaced when the new route follows clearly stronger edges. This corrects the small errors of the reduced-size analysis. No AI models are used.

### Magnetic lasso
The **Magnet** tool (E) works like Lasso, but the outline sticks to clear edges in the picture (a live-wire over the colour gradient). It only looks near your cursor: the cursor snaps onto a clear edge only when that edge is a few screen pixels away (nearer edges win, faint texture is ignored), and the line may stray only a short way from the path your cursor took (about 16 screen pixels), so a strong edge farther away can never pull the outline off course and you can always draw an area right next to one. Both distances follow what you see on screen, so zooming in makes the tool more precise. The corridor routing is `magRoute` in `08a-magnetic.js`. Hold and trace along an edge, release to close it; or click to place points, then Finish (Enter, double-click or clicking the first point). Back (Backspace) removes the last point, Cancel (Esc) drops the outline. Hold Shift or Alt, or use Remove, to subtract.

### Editable saves
"Keep editable" now embeds only what can be seen: the frame of the token mapped back into the source picture, plus a 10% margin, stored as WebP (PNG/JPEG only where WebP is not available). The picture offsets, zoom and mask are rewritten for the cropped picture so it reopens in exactly the same place. Older files with the whole picture still open. WebP is the default file format.

### Frame
- **Image frame**: when you zoom the workspace out, a dashed outline shows the edge of the saved image. Hide or show it in the toolbar's More menu (*Show image frame*). It turns red when the pop-out leaves the frame.
- **Auto-fit canvas** keeps the ring centred and makes the frame exactly as big as ring or pop-out needs, so one of them always touches the edge (no gaps).
- **Fit pop-out to frame** (Image step): *Scale down to fit* and *Push left / right / up / down* keep the pop-out inside a frame where the ring touches all four sides. They switch Auto-fit off.
- The ring's outer edge has a 1 px alpha falloff so stray antialiased bits fade out (chain and gems protrude by design and are left alone).

Changing the backdrop of a picture was deliberately left out: this is a token maker, not an image editor.


## Guided and Studio (v4)

* **Guided** (default for new visitors): each step shows only the essentials. **Fine-tune** under each step holds every other control; open drawers are remembered. Tools are named by outcome: Click (wand), Paint (brush), Trace (magnetic lasso). Lasso and Isolate move into the More menu.
* **Studio**: every control at once, with the original tool names. There is no button for it: add `?studio` to the page address (for example `index.html?studio`). The tests use this.
* **Find** (Ctrl/⌘+K, no header button): searches every tool, slider and button, opens the right step and Fine-tune drawer, and focuses the control.
* **Edge style**: Crisp, Natural, Soft set feather and halo removal together. Every individual control stays in Fine-tune, plus a **Nudge edge** amount (1-10 px).
* **Hide a side**: None, Bottom, Left, Right, Top, or drag the two round handles on the ring to hide any arc of the pop-out behind the ring. Non-destructive (a setting, saved with the token, undoable). Fine-tune sets the arc width and how far the pop-out may overlap the ring.
* **Tips**: one dismissible line per step (switch off in Help). **Progress**: finished steps show a check. **Ring looks** are drawn on your own picture and pop-out.
* **Edit history**: a read-only list of what was done is stored in the saved token (Export, Fine-tune).
* Tests open the page with `?studio`; pass `guided: true` to `openApp` for the Guided view.

* **Auto** opens a full-screen layer with large options ("Choose which option to apply."). One click applies; Cancel/Esc closes; Undo reverts.
* **Image step**: a new picture starts fully inside the ring. The wheel (or pinch) zooms the picture around the cursor/fingers; in the selection steps the wheel zooms the view.
