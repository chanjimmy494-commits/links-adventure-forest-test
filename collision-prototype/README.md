# Overworld collision prototype

This is an isolated prototype in `/collision-prototype/`. It does not replace or modify the existing game entry point.

## Included
- Loads the 16,384 × 16,384 Light World PNG from the ZIP committed at the repository root.
- Uses the repository's `Links_Adventure_Loop/sprites/hero_swordsman.png` Link-style swordsman sprite sheet for four cardinal facings.
- Normalized eight-way keyboard and on-screen touch movement, with cardinal facing. The touch directional pad supports press-and-hold movement.
- Camera follow over one continuous world image.
- Independent 32-pixel collision grid with an editor overlay.
- Local browser save and `collision.json` export.

## Collision authoring status
The initial collision layer is intentionally empty. The map artwork is not a machine-readable collision map; assigning solid terrain without inspecting the map would create false positives and false walkable areas. Use the editor to mark buildings, tree trunks/footprints, dense vegetation, cliffs, rocks, water, fences, and walls as solid. Keep bridges, roads, paths, and open grass walkable. Save locally while editing, then export `collision.json` to preserve/share the authored layer.

## Run
Serve the repository root over HTTP (or enable GitHub Pages for this branch) and open `collision-prototype/`. The ZIP loader extracts the first PNG in the archive in-browser. It requires a modern browser with `DecompressionStream('deflate-raw')`.

## Technical note
The source map remains one 16K image. The renderer only draws the camera's visible source rectangle, but decoding a single PNG still requires the browser to hold a decoded image surface. This prototype is intended to measure actual browser/device behavior before deciding whether to convert the map into streamed chunks or tiles.
