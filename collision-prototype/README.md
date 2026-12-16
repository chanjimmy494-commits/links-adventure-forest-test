# Chunk-streamed overworld collision prototype

The full 16,384 × 16,384 source map ZIP and the full-size master collision source remain authoritative. The browser runtime does not fetch or decode that full map.

## Screen layout

The world is divided into an 8 × 8 grid of 2,048 × 2,048-pixel screens. Names are column letter + row number:

```
       A    B    C    D    E    F    G    H
  1   A1   B1   C1   D1   E1   F1   G1   H1
  2   A2   B2   C2   D2   E2   F2   G2   H2
  3   A3   B3   C3   D3   E3   F3   G3   H3
  4   A4   B4   C4   D4   E4   F4   G4   H4
  5   A5   B5   C5   D5   E5   F5   G5   H5
  6   A6   B6   C6   D6   E6   F6   G6   H6
  7   A7   B7   C7   D7   E7   F7   G7   H7
  8   A8   B8   C8   D8   E8   F8   G8   H8
```

Each screen has `ground.png` and `collision.json`; `index.json` records coordinates and N/S/E/W neighbours. `overview.png` is a 512 × 512 overview image.

## Build

`tools/build-screens.py` uses Pillow to extract the first PNG from the root source ZIP, crop all 64 screens, split the master collision grid, and create the index and overview. GitHub Actions runs this build on changes to the source map, collision master, or build script, then commits the generated assets.

The crops use exact adjacent pixel ranges with no gaps, overlaps, or gutters. Artwork that crosses a screen boundary is therefore split only at the pixel boundary and appears continuous when neighbouring screens are drawn together. No independent per-screen object redraw is performed.

## Runtime loading

The runtime fetches `screens/index.json`, then the starting screen E4. It queues neighbouring screens one at a time, caches loaded screens by name, and on touch devices evicts screens more than two screen positions away. Rendering is clipped to the camera's visible screen intersections. Collision checks use the owning screen's local 64 × 64 grid; at a boundary, the adjacent screen's collision data is used when loaded.

The initial master collision source is deliberately empty. Paint collision deliberately; the map artwork is not a walkability mask. Browser saves are stored per screen in localStorage and exports contain the currently cached screens.

## Browser Network check

After the build has completed, reload the Pages prototype with DevTools → Network open and filter by `screens/`. The expected initial requests are `index.json`, E4's ground/collision pair, then nearby screen pairs sequentially. The runtime never requests the full source ZIP or the original 16K map PNG.
