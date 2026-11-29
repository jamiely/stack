Tower Stacker — third-party notices

THREE 0.183.2: MIT, full text in THREE-LICENSE.txt.
Draco glTF decoder 1.5.6: Apache-2.0, full upstream text in DRACO-LICENSE.txt.
The three public/draco decoder files match byte-for-byte the corresponding
javascript/draco_decoder_gltf.js, draco_decoder_gltf.wasm and
draco_wasm_wrapper_gltf.js at google/draco tag 1.5.6, commit
9f856abaafb4b39f1f013763ff061522e0261c6f:
https://github.com/google/draco/tree/9f856abaafb4b39f1f013763ff061522e0261c6f
SHA-256 (in the order above):
8625489da79a805f4f2a7d511c3e52d8b4085608a9d2a4d5f4f9de5db0aea04f
a680d927bed9cb864ddbd63521868891af2bfbe755092761b4837487618df8ac
8bb2952d2ba7d67e1414f8df819410cb0434a666be53f671fff75f68843d76f6
That upstream tree supplies LICENSE but no Draco NOTICE file; no NOTICE was
invented. The decoder is also identical to THREE 0.183.2's glTF decoder.

Flying Saucer A by stageweight: CC BY 4.0. See flying_saucer_a_LICENSE.txt
for source, license URL, attribution and glTF-to-GLB repacking statement.
Quaternius yeti/bat: CC0. See ASSET_CREDITS.md and
quaternius_bat_LICENSE.txt for source and provenance (credit is optional).
These CC0 terms do NOT apply to the other character or dance GLBs.

UNRESOLVED PROVENANCE: AJ, Amy, Timmy, Remy and hip-hop/chicken/house/YMCA
character/dance assets have no established source/redistribution permission.
Their inclusion here is not a license grant or certification of release
readiness. Resolve those permissions before publication.

Desktop distributions additionally contain LICENSE.electron.txt (Electron MIT)
and LICENSES.chromium.html (Chromium and bundled third parties), copied from
the exact target runtime extracted by electron-builder. These are not browser
dependencies and are added only when packaging the desktop app.

This directory is the single source for static notices, copied deterministically
to web output and to desktop resources/third-party-notices (on macOS inside
Contents/Resources). Runtime notices are added there by the packaging hook.
Runtime notices are captured by afterExtract before electron-builder's macOS
cleanup, then placed inside app resources by afterPack. Both steps fail on
missing legal files.
No project-wide license is granted by these third-party notices.
