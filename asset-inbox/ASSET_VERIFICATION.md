# Tesla Roadster 2020 — Asset Verification Report

**Audit date:** 2026-11-27  
**Scope:** Source-file, structure, attribution, and local browser-loading follow-up.

## Source and attribution

- **Model:** Tesla Roadster 2020
- **Author:** metarex.4d
- **Source:** https://sketchfab.com/3d-models/tesla-roadster-2020-1fbf29e297bd4a17ac39a00a378441d8
- **Listing licence:** Creative Commons Attribution 4.0 International (CC BY 4.0), confirmed on the original listing.
- **Suggested credit:** “Tesla Roadster 2020” by metarex.4d, via Sketchfab, under the Creative Commons Attribution licence. Link to the source listing and the applicable licence. Record any changes when an optimized or modified derivative is made.
- **Changes to the source files:** None. The original FBX and textures remain unchanged in `asset-inbox/`; the homepage serves an optimized GLB derivative. Runtime paint overrides the preserved `car main paint` material.
- **Derivative modifications:** Converted locally with AssimpJS; geometry compressed with Meshopt; textures embedded as WebP with a 2048 px maximum dimension. Geometry simplification, scene flattening, and mesh joining are disabled.

## File received

- **Path:** `asset-inbox/tesla roadster 2020.fbx`
- **Size:** 19,118,652 bytes (about 18.2 MiB)
- **Format:** Binary FBX, version 7400 (FBX 7.4). This is a standalone FBX file, not an archive.
- The `asset-inbox/textures/` directory contains the 12 supplied image files. They are unchanged and are no longer copied as separate deployed files.

## Structural inspection evidence

The FBX binary was parsed locally to inspect its scene graph, geometry arrays, material objects, texture references and object connections. The converted GLB was also inspected for its scene hierarchy, material names, embedded images and compressed geometry. Blender was not available. The supplied inspection images show a recognizable Roadster silhouette and an obsidian paint preview; these checks do not replace a Blender inspection of normals, UV quality, or every surface.

- **85** geometry objects and **85** model nodes, with **300** scene connections.
- The geometry arrays contain approximately **608,850 triangles**, consistent with the listing’s rounded **608.9k** figure.
- Summing FBX geometry control points gives **314,336 vertices**. This differs slightly from the listing’s **312.2k** metric; vertex-counting conventions can differ. The listing figure is retained as the publisher’s metadata.
- All 85 inspected geometry objects contain normals, UV layers and material layers.
- Mesh/object names identify separate exterior areas including front and rear bumpers, fenders, windows, windshield, roof, spoiler, headlights, tail lights and wheel parts. The scene also includes `TR.DEF-Body` and wheel nodes such as `TR.DEF-Wheel.Ft.L`, `TR.DEF-Wheel.Bk.L` and `TR.DEF-Wheel.Bk.R`.
- The named wheel nodes support independent wheel handling. The browser arrival animates the named wheel pivots while the vehicle moves; wheel-axis accuracy has not been independently checked in Blender.
- Door geometry is not exposed as independently named left/right door models or hinge pivots. The file contains a `Doors_001.001` geometry entry, but no independently animatable door hierarchy was verified; door opening is therefore not implemented with this asset.
- FBX global metadata declares Y-up and `UnitScaleFactor = 1`. Browser bounds normalize the model to a 7.2-unit scene length. This is a presentation scale, not a verified real-world unit conversion.

## Paint and material separation

The FBX contains **26 named material objects**, including `car main paint`, `Glass mid tint`, `Glass Clear`, `Rims`, `Sidewall`, `Thread`, `Brake Disc`, `headlights main`, `headlights AHO`, indicators, chrome, interior and seats. The optimized GLB retains 15 material names after deduplication, including `car main paint`, glass, rims, tyres and indicators.

`car main paint` is a distinct material connected to `TR.DEF-Body` and several exterior model nodes. Glass has separate glass materials, and wheels, tyres and lighting also have separate named materials. The homepage overrides only the `car main paint` material with an obsidian physical material; glass, tyres, wheels and lights retain their imported material assignments. Paint is assigned across multiple exterior pieces, rather than to one single body mesh.

## Texture status

The FBX declares 12 texture slots pointing to 10 unique image filenames, including `Thread.png`, `Thread-Normal.png`, `Sidewall.png`, `Sidewall-Normal.png`, `color.png`, `normal.png`, and four `Fabric004_4K_*` images. Texture entries refer to external files under a relative `textures\\` directory and the creator machine’s original `D:\\3d assets\\...\\textures\\` path. The FBX has no embedded video/image content. The optimized GLB embeds eight WebP images; source texture files remain in `asset-inbox/textures/`.

**Result:** material assignments are present, but texture completeness and rendered texture quality cannot be verified. Missing referenced images may cause incomplete material appearance in an importer.

## Browser optimization assessment

The original FBX contains roughly 608.9k triangles and is about 18.2 MiB; with textures, the source payload totals 30,710,001 bytes. The homepage now serves a 3,722,924-byte GLB (about 88% smaller). The converted scene retains 92 nodes, 84 meshes, the named wheel pivots, and `car main paint`; all eight image resources are embedded. Geometry is compressed, not simplified. The original source files are retained unchanged for reproducible conversion with `npm run optimize:model`.

## Audit status

**Verified:** received file type and FBX version; scene object counts; geometry arrays and triangle count; presence of normals/UV/material layers; named material and model relationships; separate named paint/glass/wheel/light materials; optimized GLB structure, embedded images, preserved wheel pivots and paint material; listing attribution metadata.

**Pending:** Blender inspection of surface quality and wheel pivots; real-world scale confirmation; performance testing on mid-range mobile hardware.
