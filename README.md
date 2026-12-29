# HopTo Hop-1 · V16 R6

The [published landing page](https://hopto-hop1.vercel.app/) is a standalone static deployment. Changes to this repository do not automatically update that deployment. Its upload contains the contents of `public/` except `phone.html`, plus a `vercel.json` containing only the response headers from the repository configuration.

## Local preview

Run `node build.mjs` with Node 24. Open `public/index.html` or serve `public/` with an HTTP server supporting byte ranges. `public/phone.html` frames the same page at phone width for desktop review. No packages are required for the page build.

## Editing

- `project.json` contains the offer, six features, feature descriptions and specifications. `build.mjs` renders the page, FAQ and pricing from the same data. The old line-indexed V14 copy is archived in `copy.md` for comparison only.
- Edit `element.js` and `theme.css` at the root. Run the build again to refresh the committed HTML, CSS and JS in public. The 3D source files live in `assets/studio/`. Earlier media can be recovered from Git history. V16 loads a separate Three.js assembly view on approach. Motion-reduced and data-saving sessions use the static assembly toggle.
- `public/v15` contains two intro clips and six feature clips with their own stills. The introductory Mars image is concept artwork from V14. Four other location clips and two motion studies form the feature gallery.

## Media notes

- Ascent uses B006C047 (0.10–2.20 s, slowed). Skyline uses the waterfront platform clip (51.45–54.95 s).
- Hop uses B006C056 (0–3.20 s). Fly uses the waterfront clip 海面2 (19.50–23.74 s).
- Payload combines A004C051 (2.15–4.47 s) with a corresponding X6 POV shot (9.44–11.92 s). Customize uses the V14 Halloween excerpt, which is soft in the source.
- Flip and recovery are illustrative animations of the original Hop-1.glb. Their timing is illustrative, not a measurement. Recovery repeats from the inverted position.

## V16 additions

The assembly bundle uses the V14 geometry and studio lighting with the extra scenes removed. Rebuild it only when changing the model or renderer. Run from the repository root.

```sh
npm ci --prefix assets/studio/tools
gzip -nc -9 assets/studio/model/Hop-1.glb > assets/studio/model/scene.gz
assets/studio/tools/node_modules/.bin/esbuild assets/studio/tools/view.js --bundle --target=es2022 --format=iife --minify --loader:.gz=binary --outfile=public/v16/assembly.js
node build.mjs
```

R6 uses separate 960 × 1280 mobile edits of the opening films. Ascent starts at 0.68 s in B006C047 and covers 2.10 s of footage. Skyline uses the same time range as desktop. Both follow the subject and extend the softened frame edges behind the text. Each runs for 3.5 s without audio. Desktop uses the V15 edits. On mobile the dock replaces the hero action once it begins to scroll out of view and stays available through the footer, except in dialogs.

The overview credits the original Hopcopter research. See [HopTo](https://www.hoptotech.com/about-us) and [CityUHK](https://www.cityu.edu.hk/en/hktech300/start-ups/seed-fund-teams/hopto-technology-co-limited).

The page goes straight from the assembly to the six feature clips. It keeps the overview pinned for 74% of the viewport height. The fully separated pose holds for the final 40% of that distance. Normal scrolling is never intercepted. Body, label and heading sizes live in the type scale in `theme.css`. The video dialog uses each clip’s native aspect ratio. At short landscape sizes the description sits beside the footage.

The field reel includes the B004C096 trade show keep-ups clip (11.60–19.20 s), plus web cuts from plains, control, city, ledge and meadow. Close-up field footage can show earlier prototypes. Remote operation and battery information use the original pilot and battery images. The range control lifts the top pack from the original widepack render. The sidewall, recess and lift are illustrative. There is no verified internal pack photograph. The provisional kit list appears in Full specifications.

## Scope

This public preview requests that search engines skip indexing. All reservation actions open the same demonstration. It does not create records, send email, process payments or use analytics. Never collect real leads with it. The refund process, stacking of discounts, deposit credit, CES redemption terms and delivery dates need final campaign terms.
