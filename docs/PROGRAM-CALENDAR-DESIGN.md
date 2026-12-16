# Native Nextcloud Calendar integration — proposed design

Status: design only; no calendar writes implemented. Existing session planner remains unchanged.

## Scheduling modes
- Author private calendar: appointments for multiple patients.
- Dedicated private shared-purpose patient calendar: multiple patient IDs, never shared with patients.
- One calendar per patient: private by default; optional explicit sharing with the verified patient account only.

## Data and authority
Physiotherapy remains authoritative for plan revisions and patient assignment; Calendar is authoritative for appointment time. Store a server-side mapping of owner, opaque patient reference, plan ID/revision, calendar URI, event UID and ETag. Resolve patient access server-side via Patients integration; never trust a client-supplied patient ID alone. Do not put diagnoses, names, clinical notes, patient IDs or bearer links in event titles, descriptions or URLs. Use generic event titles. No public links or automatic invitations. Separate calendar permissions from medical record permissions.

## Implementation backlog and acceptance
1. Discover supported native Calendar/CalDAV interfaces and capabilities; no direct writes to Nextcloud calendar database.
2. Select a writable calendar under the authenticated principal; reject unauthorized calendars.
3. Persist scoped patient-to-calendar mapping with unique constraints.
4. Support weekly and actual calendar-month views (28–31 days), timezone-aware.
5. Preview scheduled sessions with explicit dates, durations and plan revisions.
6. Confirm before writing; stable opaque event UID prevents duplicate retries.
7. Update using ETag preconditions; surface conflicts without overwriting.
8. Read back events and reconcile moved or deleted appointments; no automatic resurrection.
9. Explicit cancellation with ownership check; preserve unrelated calendar entries.
10. Separate calendar per patient provisioning; private by default, explicit verified sharing.
11. Test DST, month boundaries, partial failures, retries, revocation and concurrent edits.
12. Integration acceptance on supported Nextcloud versions using synthetic patients A/B: cross-patient reads/writes denied, no clinical metadata in calendar payloads, no invitations without confirmation.

Calendar absence or unsupported API must leave the existing planner functional. No actual patient data in tests or logs. Review retention, access revocation and audit requirements before deployment.

## Availability and parallel training
Home sessions use event-level TRANSP:TRANSPARENT in the therapist calendar; supervised sessions use OPAQUE. Do not mark a mixed calendar globally transparent, because that would hide supervised availability. Same-patient and incompatible supervised overlaps are advisory warnings, not write prohibitions. Group sessions may share a therapist and time. Patient-facing availability must be evaluated separately. No patient identifiers or clinical titles in iCalendar payloads. See https://docs.nextcloud.com/server/27/user_manual/en/groupware/calendar.html .

## Deployment compatibility baseline
Primary target: Nextcloud Server 27.1.11 (Hub 6). Preserve PHP 8.1 compatibility. Use only APIs verified against server tag v27.1.11; prefer standard CalDAV and feature detection. Test calendar discovery, read/write permissions, ETag handling, transparency, timezone handling, and missing Calendar app on an isolated 27.1.11 instance with synthetic records. Do not infer compatibility from package builds. Keep newer supported versions as secondary targets. Nextcloud 27 is upstream end-of-life; do not approve production medical-data deployment without a supported security maintenance arrangement or upgrade.

## Local implementation status
The template loads the training time, schedule, timezone, event and export modules in dependency order. These modules prepare local drafts only; they do not publish or persist events. Patient export requires an explicit patient scope; this filter is not authorization. Duplicate UIDs in a preview are blocked. UTC conversion currently supports Warsaw civil dates in 2000–2099 under current offset rules; ambiguous times require explicit resolution. Duration is elapsed time. The next UI step must use verified patient selection and must not silently publish events.

## Server mapping persistence (development)

The `physio_cal_map` migrations define owner-scoped mapping keys and an owner/calendar/id pagination index. `CalendarMappingRepository` derives the owner from the authenticated session; find, insert, conditional update/remove and paginated reads are implemented. Updates require matching previous ETag and sequence, preserve UID and reject sequence rollback. ETag-only changes are allowed. Offset pagination is not a consistent snapshot during concurrent writes. Calendar and patient authorization must be verified separately before exposing any endpoint. No live CalDAV writes are enabled by this repository. Before release, test fresh installation and upgrade on Nextcloud 27.1.11 with synthetic users, duplicate mappings, stale writes, cross-owner reads and deletion, and database collation differences. Do not treat package build success as proof of migration execution.
