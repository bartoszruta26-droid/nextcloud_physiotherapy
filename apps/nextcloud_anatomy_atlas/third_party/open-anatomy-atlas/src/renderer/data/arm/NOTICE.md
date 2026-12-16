# BodyParts3D 3.0 · Selected right upper limb structures

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution-Share Alike 2.1 Japan.

The adapted meshes and their index are distributed under [CC BY-SA 2.1 JP](https://creativecommons.org/licenses/by-sa/2.1/jp/), separately from the software licence.

[Source STL files, converted by Kevin Mattheus Moerman and contributors](https://github.com/Kevin-Mattheus-Moerman/BodyParts3D/tree/2c83c698788cff57f6317bddcf712e7acfbea7d8/assets/BodyParts3D_data/stl).
Each element k in index.json identifies its source file as k.stl. sourceSHA256 identifies the input bytes.
[Archive](https://doi.org/10.18908/lsdba.nbdc00837-000) · [Mitsuhashi et al., 2009](https://doi.org/10.1093/nar/gkn613).

Blender 4.3.2 removed duplicate triangles during import, simplified individual surfaces to approximately 2,000 triangles, and exported coordinates in metres (X,Z,-Y), smooth normals and triangle indices. Polish and Latin names were added. No mirroring. This educational subset omits most vessels, nerves, hand and surrounding tissues. Do not infer anatomical absence, reliable distances or treatment guidance from the model.

Rebuild from the repository root using the source STL directory and Blender 4.3.2.

```sh
blender -b --factory-startup --python-exit-code 1 -P scripts/build-bodyparts-arm.py -- /path/to/stl apps/nextcloud_anatomy_atlas/third_party/open-anatomy-atlas/src/renderer/data/arm
```
