# Optional Nextcloud integrations

Use public OCP interfaces and documented APIs only. All integrations default off; detect enabled apps and supported versions, fail closed for protected data. No direct writes into another app's database.

| Provider | Consumer | Boundary |
|---|---|---|
| Files / Viewer | both atlases, Physiotherapy, DICOM | user-authorized files; recheck ACL on every access |
| Guests (guest accounts) | Physiotherapy | explicit recipient grants only; never grant patient registry access automatically |
| Tables | Exercise Atlas | opt-in nonclinical catalogue exchange; no patient export by default |
| Cookbook | Exercise Atlas | UX reference; format adapter only after schema and license verification |
| Books | Anatomy Atlas | optional educational reading; identify actual app and API before implementation |
| Media Player | Exercise Atlas, Physiotherapy | authorized local media playback; verify app identity and supported API |
| DICOM viewer | DICOM Plus | optional viewer handoff, no automatic patient matching |
| FHIR | Patients | optional standards adapter, explicit consent/authority and resource mapping; verify actual provider and FHIR version |
| Health | Patients | optional authorized measurements import with provenance; no automatic diagnosis |
| Calendar / Contacts | Patients, Physiotherapy | minimal metadata, explicit account and calendar selection |

Provider names are candidates, not verified installed apps or API contracts. Verify licenses, compatibility, maintenance and data handling before implementation. Blender is offline asset authoring, not a server runtime dependency.

## Anatomy catalogue integration acceptance checklist

- Exercise Atlas remains usable when Anatomy Atlas is disabled or absent.
- Companion links respect the current user's enabled applications.
- Anatomy catalogue requests use the same authenticated Nextcloud session.
- List endpoint: GET /api/v1/structures; optional q and group parameters.
- Detail endpoint: GET /api/v1/structures/{id}; unknown identifiers return 404.
- Preserve local identifiers independently of translated labels.
- Exercise anatomy references must not be inferred automatically from ambiguous free text.
- Preserve existing bodyRegion values during any future migration.
- Do not transmit patient identifiers or clinical records to the educational catalogue.
- Verify standalone installation, enabled integration and disabled integration before beta release.

External reference for evaluation: https://gitlab.com/DuarteSantos8/opengym/-/blob/main/catalogue/README.md (permanent exercise identifiers and separate localization). No external code or media imported.

## Exercise catalogue API filters

Authenticated GET `/api/v1/exercises` accepts optional `q`, `category`, `muscle`, `difficulty` and `equipment` query parameters. Filters are combined with AND; muscle matches either primary or secondary muscle identifiers. Equipment uses case-insensitive substring matching. Omitting all parameters preserves the original list response. Results remain limited to exercises visible to the current user. Example: `?category=strength&muscle=deltoid&difficulty=beginner`.

Reference implementations: [wger filters](https://github.com/wger-project/wger/blob/master/wger/exercises/api/filtersets.py) and [openGym catalogue](https://gitlab.com/DuarteSantos8/opengym/-/blob/main/catalogue/README.md). No external code or media copied.

### Optional exercise pagination

The existing exercise list accepts `offset` (default 0, negative values treated as 0) and `limit` (default 0, nonpositive values mean no limit). Positive limits are capped at 200. Pagination is applied after filtering and retains the existing JSON array response. It currently slices in memory rather than at database level.

### Exercise ordering

Optional `ordering` accepts `title`, `-title`, `difficulty`, `-difficulty`. Unknown or empty values preserve existing order. Titles compare case-insensitively; difficulty follows beginner, intermediate, advanced. Ties use ascending identifier. Ordering precedes pagination. Convention follows [wger API](https://github.com/wger-project/docs/blob/master/docs/api/api.rst); no upstream code copied.


### Muscle explorer: reuse and beta acceptance

Reuse the existing anatomy atlas `img/body-regions.svg` geometry as a schematic, not a clinically precise muscle illustration. Keep the exercise atlas independently installable. External reference implementations: [openGym muscle explorer](https://gitlab.com/DuarteSantos8/opengym/-/merge_requests/87), [MuscleMap](https://github.com/Jsplice/MuscleMap) (upstream declares MIT), and [Anatome](https://github.com/Rippy1911/anatome) (upstream declares Apache-2.0). Verify pinned source and asset notices before importing external geometry; no external runtime requests or patient data transfers.

Acceptance criteria:
- Stable muscle IDs remain the source of truth; never infer activation from free text.
- Primary and secondary muscles are distinguishable without relying solely on color.
- Keyboard-accessible text controls provide equivalent filtering to any SVG interaction.
- Changing a muscle filter resets the page offset and retains other filters.
- Counts are derived only from exercises visible to the authenticated user.
- Unknown muscle IDs remain visible as text; no fabricated anatomical mapping.
- Standalone installation works without the anatomy atlas or an internet connection.
- Clinical validation is a separate release gate.

## Muscle map integration acceptance criteria

Reuse the four vendored MuscleMap SVGs (MIT, https://github.com/Jsplice/MuscleMap), the Anatomy Atlas IURLGenerator imagePath convention and the existing exercise muscle filter. The openGym explorer (https://gitlab.com/DuarteSantos8/opengym/-/merge_requests/87) is a UX reference, not imported code.

- Display male/female front/back views with localized alternative text.
- Preserve source group and surface identifiers; explicitly map group IDs to catalogue muscle IDs, never infer clinical equivalence.
- Keep keyboard-accessible muscle selection equivalent to pointer selection.
- Preserve search, category, equipment, difficulty and ordering on selection; reset pagination.
- Keep the existing dropdown functional without JavaScript.
- Verify all four views, asset packaging, localization and empty results before release.
- Educational illustration only; no patient information or clinical scoring in the map.

### Exercise atlas diagram selection

The catalogue accepts optional GET parameters `sex=male|female` and `view=front|back`. Invalid values fall back independently to male and front. The bundled SVG is resolved through Nextcloud's IURLGenerator, following the anatomy atlas controller pattern. Pagination preserves the selected diagram. The diagrams are educational, not diagnostic; interactive region selection is not implemented by this change. No external service receives catalogue or patient data.

Reference implementations for future region selection: [MuscleMap](https://github.com/Jsplice/MuscleMap) (MIT; verify asset provenance before copying), [openGym muscle explorer](https://gitlab.com/DuarteSantos8/opengym/-/merge_requests/87). No additional third-party assets are imported by this change.

### Muscle counts
Counts describe the authenticated user's filtered catalogue before pagination. Each exercise contributes at most once per muscle, regardless of primary or secondary membership. Map links and filter options display zero when no matching exercise is available. Counts are not clinical recommendations.

## 3D atlas acquisition and licensing gate

Reviewed upstream notices: [Open Anatomy Atlas](https://github.com/CognitionLabSNUC/open-anatomy-atlas/blob/main/NOTICE.md) and [Anatomy Atlas 3D](https://github.com/Grypa-JJ/anatomy-atlas-3d/blob/main/ATTRIBUTION.md). Both distinguish MIT application code from mesh licenses. Prefer BodyParts3D 4.0/4.3 for a first commercially usable educational atlas, subject to verifying the exact release and its official license at https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html. Z-Anatomy requires per-asset attribution and exclusion of non-commercial kidney and inner-ear assets for commercial deployment. Do not treat the repository license as a blanket geometry license.

Integration acceptance: pin upstream revision and dataset release; record source URL, author, license, checksum and transformations for each distributed asset; retain notices; use local files with no patient data sent upstream; keep 3D optional and the existing SVG catalogue functional offline; map FMA identifiers explicitly to local catalogue IDs; test package size, loading, rotation, zoom, layer visibility and keyboard fallback. No 3D geometry imported by this documentation change.

## Wikipedia and Wikimedia Commons
The anatomy page links every catalogue entry to Polish Wikipedia search using the existing Polish label, falling back to English. These are search links, not verified article mappings. Future curated mappings should store Wikidata IDs and verified Polish/English article titles. Commons SVG assets require individual source, author, license and modification records; do not hotlink images or automatically transmit patient information. Reuse Open Anatomy Atlas importers and renderer where compatible with Nextcloud; preserve MIT notices and separate dataset licenses. Z-Anatomy kidney and inner-ear assets with NC restrictions must be excluded from commercial bundles.
