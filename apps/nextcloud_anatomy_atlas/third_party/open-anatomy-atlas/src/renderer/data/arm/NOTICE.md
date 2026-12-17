# BodyParts3D 3.0 · Selected right upper limb structures

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution-Share Alike 2.1 Japan.

The adapted meshes and their index are distributed under [CC BY-SA 2.1 JP](https://creativecommons.org/licenses/by-sa/2.1/jp/), separately from the software licence.

[Source STL files, converted by Kevin Mattheus Moerman and contributors](https://github.com/Kevin-Mattheus-Moerman/BodyParts3D/tree/2c83c698788cff57f6317bddcf712e7acfbea7d8/assets/BodyParts3D_data/stl).
Each element k in index.json identifies its source file as k.stl. sourceSHA256 identifies the input bytes.
[Archive](https://doi.org/10.18908/lsdba.nbdc00837-000) · [Mitsuhashi et al., 2009](https://doi.org/10.1093/nar/gkn613).

Blender 4.3.2 removed duplicate triangles during import, simplified individual surfaces to approximately 2,000 triangles, and exported coordinates in metres (X,Z,-Y), smooth normals and triangle indices. Polish and Latin names were added. No mirroring. This educational subset omits most vessels, nerves, several hand muscles and other soft tissues. Do not infer anatomical absence, reliable distances or treatment guidance from the model.

## Conversion notes

1. Check each binary STL against sourceSHA256 in the index. Use the order of the elements array.
2. In Blender 4.3.2 import each part with Y forward and Z up. Preserve its origin. Apply Decimate in Collapse mode with ratio min(1, 2000 / imported face count).
3. For each vertex store (X, Z, −Y) divided by 1000 as little-endian float32. Transform vertex normals with the same axis rotation and round each component times 32767 to signed int16.
4. Concatenate positions for all parts, then normals padded to a four-byte boundary, then unsigned 32-bit triangle indices with accumulated vertex offsets. Coordinates remain in one shared reference frame.
5. Update bounding boxes, element offsets, counts, buffer lengths and the SHA-256 digest in index.json. Run node --test tests/bodyparts-arm.test.js.

The eight right carpal bones (elements 24–31) use the same pinned source and licence. These smaller meshes were imported without decimation in Blender 4.3.2 and appended in proximal then distal row order.

Elements 32–50 add five right metacarpals and fourteen phalanges from the same pinned source under the same licence. Imported in Blender 4.3.2 without decimation, in order I–V for metacarpals, proximal and distal phalanges and II–V for middle phalanges. The 27 hand bones shown exclude accessory and sesamoid bones.

Elements 51–78 add selected muscles and individual heads of the right forearm and hand from the same pinned STL collection and licence. Blender 4.3.2 applied the collapse reduction above to each mesh. The superficial finger flexor is represented by its radial head only (FMA38640). Separate heads are counted as structures, not whole muscles.
