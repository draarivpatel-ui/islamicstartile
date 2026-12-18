# IslamicStarTile Studio

IslamicStarTile is a standalone, offline-first browser studio for InnovArt 2027. It constructs exact Hankin polygons-in-contact star rosettes, traces continuous interlace strapwork, measures fabrication geometry in millimeters, and exports layered SVG, CSV, Markdown, and JSON workspace files without any network service or package dependency.

## Run the studio

Open `index.html` directly in a modern browser. The geometric engine, application state, icons, manifest, service worker, and all drawing code are local files. When the page is opened through a local static file server, `sw.js` also installs an offline cache. No package installation step exists.

## Test and syntax checks

```sh
node --check src/islamicstartile_engine.js
node --check src/app.js
node --check sw.js
node --check scripts/generate_icons.mjs
node --check tests/islamicstartile.test.mjs
node --test tests/islamicstartile.test.mjs
```

The test suite uses only the built-in Node test runner and prints a line of the form `EXACT_ASSERTION_COUNT N`.

## Geometric model

The engine generates four periodic base nets over a configurable `cols x rows` patch:

1. `square_4444`, the 4.4.4.4 square grid used for Khatam star and cross compositions.
2. `hex_666`, the 6.6.6 regular hexagonal grid used for six-fold stars and rosettes.
3. `oct_sq_488`, the 4.8.8 truncated-square net of regular octagons and squares.
4. `dodec_hex_4612`, the 4.6.12 great rhombitrihexagonal net of squares, hexagons, and dodecagons.

Vertices are deduplicated by exact construction keys, polygon orientation is counterclockwise, and every interior edge is shared by at most two polygons. Coordinates are stored in millimeters after scaling by the configurable base edge length.

At every polygon edge midpoint, two Hankin rays enter the polygon at contact angle `theta`. The optional `delta` parameter splits the midpoint into two symmetric contact points along the edge. At each polygon corner, the forward ray of the incoming edge and the backward ray of the outgoing edge are paired with a closed-form ray intersection. Exact collinear degeneracies, such as 45 degrees on a square or 30 degrees on a hexagon, use a canonical symmetric join. Near-degenerate numerical cases are clamped to a finite distance so exported geometry cannot contain non-finite coordinates.

## Interlace and fabrication analysis

The analyzer builds a graph of strap centerline segments. At shared polygon edges it pairs straightest continuations to trace continuous strap runs. It reports:

- crossing count and crossing coordinates
- contact interlace count and interior crossing count
- positive segment count and length statistics
- open and closed strap count
- ribbon width and approximate ribbon area
- naive and deduplicated laser-cutline lengths in millimeters
- closed polygon tile, strap segment, and strap run bill of materials

## Exports

The SVG exporter writes real millimeter units and separate layers for construction polygons, strapwork ribbons, over and under gap halos, deduplicated laser cutlines, and metadata. The CSV exporter includes summary metrics, a bill of materials, crossing rows, segment statistics, formula-injection-safe cells, and a theta sweep of star-point sharpness. The Markdown exporter produces a compact studio brief. JSON workspace files validate their schema before loading.

## Architectural presets

The studio includes curated presets for:

- Alhambra 8-Fold Classic
- Isfahan 12-Fold Grand Rosette
- Damascus 6-Fold Hexagonal Star
- Cairo Khatam Tight Weave
- Open Hankin Delta-Offset Lattice
- Minimalist Mashrabiya Laser Screen

## Project layout

```text
index.html                    browser studio shell
styles.css                    responsive dark, light, and print styles
src/islamicstartile_engine.js geometric engine and exporters
src/app.js                    interactive canvas application
sw.js                         offline cache worker
manifest.webmanifest          local application manifest
assets/icons/                 generated PNG icons
scripts/generate_icons.mjs    zero-dependency icon generator
tests/islamicstartile.test.mjs deterministic assertion suite
```

## Dependency and privacy posture

`package.json` intentionally has empty `dependencies` and `devDependencies` objects. The application does not load remote fonts, scripts, images, styles, analytics, or network APIs. Workspace autosave is stored only in browser `localStorage`.
