# Independent atlas extraction

Two independently installable Nextcloud apps are being extracted. The manifests are scaffolds, not functional releases. Do not publish packages until implementation and tests pass.

## Anatomy Atlas
Own SVG assets and stable anatomical structure identifiers. Blender is an offline authoring tool; export licensed GLB/glTF assets for browser rendering. Keep source attribution and asset licenses. Expose read-only versioned structure metadata through authenticated API; no patient records. Use Nextcloud Files through public OCP APIs for user-owned assets and enforce permissions. Evaluate public 3D viewer apps only after compatibility and license review.

## Exercise Atlas
Own exercise catalogue, search, illustrations, import and export. Extract existing exercise services and body-region mapping without deleting original data. Use stable IDs and versioned snapshots. Nextcloud Files for media, optional Cookbook as design reference, optional Tables for authorized export, Folder Video Player for playback where supported. No hard dependencies on optional apps.

## Physiotherapy
Retain plans, dosage, player and recipient grants. Consume atlas interfaces through optional capability discovery. Existing plans retain snapshots and work when either atlas is disabled.

## Patients and DICOM
Remain independent; no public sharing of patient records. Calendar and Contacts integration must be opt-in and minimize medical data. DICOM remains technical preview.

## Acceptance gates
- Inventory actual source and licenses before moving assets.
- Implement own routing, controllers, UI, migrations and access checks for both atlases.
- Idempotent migration with mapping of legacy IDs; preserve originals until verified; rollback and backup documentation.
- Test installation, disable/enable and upgrade independently on supported Nextcloud versions; test two-user isolation and missing optional apps.
- Update packaging and CI only when complete; verify all five archives.
- No clinical validation claims.
