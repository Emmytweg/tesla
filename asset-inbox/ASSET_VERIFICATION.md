# Tesla Roadster 2020 — Asset Verification Report

**Audit date:** 2026-11-27  
**Scope:** Source-file, structure, attribution, and local browser-loading follow-up.

## Source and attribution

- **Model:** Tesla Roadster 2020
- **Author:** metarex.4d
- **Source:** https://sketchfab.com/3d-models/tesla-roadster-2020-1fbf29e297bd4a17ac39a00a378441d8
- **Listing licence:** Creative Commons Attribution 4.0 International (CC BY 4.0), confirmed on the original listing.
- **Suggested credit:** “Tesla Roadster 2020” by metarex.4d, via Sketchfab, under the Creative Commons Attribution licence. Link to the source listing and the applicable licence. Record any changes when an optimized or modified derivative is made.
- **Changes to the source files:** None. An unchanged copy is served by the homepage; paint is overridden at runtime.

## File received

- **Path:** `asset-inbox/tesla roadster 2020.fbx`
- **Size:** 19,118,652 bytes (about 18.2 MiB)
- **Format:** Binary FBX, version 7400 (FBX 7.4). This is a standalone FBX file, not an archive.
- The current `asset-inbox/textures/` directory contains 12 supplied image files. These are copied unchanged alongside the deployed FBX.

## Structural inspection evidence

The FBX binary was parsed locally to inspect its scene graph, geometry arrays, material objects, texture references and object connections. Blender was not available. The supplied inspection images show a recognizable Roadster silhouette and an obsidian paint preview; browser testing also confirmed that the model renders from the local FBX. These checks do not replace a Blender inspection of normals, UV quality, or every surface.

- **85** geometry objects and **85** model nodes, with **300** scene connections.
- The geometry arrays contain approximately **608,850 triangles**, consistent with the listing’s rounded **608.9k** figure.
- Summing FBX geometry control points gives **314,336 vertices**. This differs slightly from the listing’s **312.2k** metric; vertex-counting conventions can differ. The listing figure is retained as the publisher’s metadata.
- All 85 inspected geometry objects contain normals, UV layers and material layers.
- Mesh/object names identify separate exterior areas including front and rear bumpers, fenders, windows, windshield, roof, spoiler, headlights, tail lights and wheel parts. The scene also includes `TR.DEF-Body` and wheel nodes such as `TR.DEF-Wheel.Ft.L`, `TR.DEF-Wheel.Bk.L` and `TR.DEF-Wheel.Bk.R`.
- The named wheel nodes support independent wheel handling. The browser arrival animates the named wheel pivots while the vehicle moves; wheel-axis accuracy has not been independently checked in Blender.
- Door geometry is not exposed as independently named left/right door models or hinge pivots. The file contains a `Doors_001.001` geometry entry, but no independently animatable door hierarchy was verified; door opening is therefore not implemented with this asset.
- FBX global metadata declares Y-up and `UnitScaleFactor = 1`. Browser bounds normalize the model to a 7.2-unit scene length. This is a presentation scale, not a verified real-world unit conversion.

## Paint and material separation

The FBX contains **26 named material objects**, including `car main paint`, `Glass mid tint`, `Glass Clear`, `Rims`, `Sidewall`, `Thread`, `Brake Disc`, `headlights main`, `headlights AHO`, indicators, chrome, interior and seats.

`car main paint` is a distinct material connected to `TR.DEF-Body` and several exterior model nodes. Glass has separate glass materials, and wheels, tyres and lighting also have separate named materials. The homepage overrides only the `car main paint` material with an obsidian physical material; glass, tyres, wheels and lights retain their imported material assignments. Paint is assigned across multiple exterior pieces, rather than to one single body mesh.

## Texture status

The FBX declares 12 texture slots pointing to 10 unique image filenames, including `Thread.png`, `Thread-Normal.png`, `Sidewall.png`, `Sidewall-Normal.png`, `color.png`, `normal.png`, and four `Fabric004_4K_*` images. Texture entries refer to external files under a relative `textures\\` directory and the creator machine’s original `D:\\3d assets\\...\\textures\\` path. The FBX has no embedded video/image content. The homepage remaps referenced texture basenames to the local `public/models/textures/` directory. Browser network inspection confirmed the model and all referenced image files loaded.

**Result:** material assignments are present, but texture completeness and rendered texture quality cannot be verified. Missing referenced images may cause incomplete material appearance in an importer.

## Browser optimization assessment

At roughly 608.9k triangles and 18.2 MiB for the FBX alone, this is a detailed source model, not yet an optimized web delivery. The FBX and textures total about 30.7 MB as served. The homepage currently loads the original FBX and textures without compression; converting to GLB, reducing geometry where acceptable, and resizing/compressing texture maps remain follow-up work. Blender and a local FBX-to-GLB tool were not available during this implementation.

## Audit status

**Verified:** received file type and FBX version; scene object counts; geometry arrays and triangle count; presence of normals/UV/material layers; named material and model relationships; separate named paint/glass/wheel/light materials; local texture availability and browser loading; recognizable browser-rendered silhouette; listing attribution metadata.

**Pending:** Blender inspection of surface quality and wheel pivots; real-world scale confirmation; optimized web delivery; performance testing on mid-range mobile hardware.
