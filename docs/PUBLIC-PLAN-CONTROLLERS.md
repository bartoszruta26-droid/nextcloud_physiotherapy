# Public plan controller contracts

The owner preview is registered as an authenticated POST route in `appinfo/routes.php` with the normal Nextcloud CSRF protection. The guest page is not registered; no anonymous access is enabled. Do not register public routes until integration tests pass.

- Management controller: authenticated owner, CSRF protection, preview, explicit review, publication, list and revoke.
- Public page: native Nextcloud public-page authentication, expiry and revocation checks on every request.
- Account eligibility: native user manager; eligibility alone does not identify a guest or grant access.
- Guests integration: optional app, verify supported guest identification and app restrictions before enabling.
- PDF: explicit review before export; native file sharing policies apply.
- QR: use server-generated canonical publication URL, never an arbitrary user-supplied path.
- Public responses: no-store, no-referrer, noindex; no patient records or external media by default.
- Acceptance: test owner isolation, disabled accounts, expired and revoked links, mandatory passwords, source deletion and admin policy changes.

## Current implementation boundary

- `PublicPlanController` resolves the owner from the native user session and rejects disabled accounts.
- `PublicPlanPageController` reserves an unavailable response only; it is not a native Public Pages implementation.
- `PublicPlanResponse` provides no-store, no-referrer and noindex headers for both scaffolds.
- The player adapter forwards a narrow exercise field list to the existing playback core, excluding private notes and record identifiers. Free-text fields still require owner review.
- The speech adapter selects only voices reporting local service; if no matching local voice exists, narration is unavailable.
- The current frontend unit tests can be run with `node --test tests/public-plan-*.test.js`. They do not prove Nextcloud integration or clinical suitability.
- Next: verify native API compatibility in disposable Nextcloud instances, integrate persistence and revocation, then implement the native guest page.

## Native policy for publication preparation

The owner-only draft preparation now uses `OCP\\Share\\IManager` and the live user session. It checks the app opt-in, enabled account, owner match, native sharing and public link switches, user sharing exclusions, mandatory password policy and enforced expiration. The stricter valid limit wins; inconsistent expiration settings prevent preparation. The app always requires a bounded expiration.

The methods are documented by Nextcloud's public interface at https://github.com/nextcloud/server/blob/master/lib/public/Share/IManager.php. The adapter calls the session-based link policy without supplying the optional user parameter introduced in version 33.

This is not yet a publication or password verification mechanism: the password-planned flag only describes a prospective draft. Do not treat it as proof of password protection. A real publication must validate the actual share configuration, recheck native policy and handle revocation and expiry at access time. A guest request has no owner session, so it must not reuse this preparation adapter as its authorization check.

The pure policy and isolated adapter fixture tests are included via `tests/PlanShareDataTest.php` in the existing PHP check pipeline. The fixture interfaces are not substitutes for a real Nextcloud compatibility test.

## Owner handout preview

Saved plan cards offer **Kopia dla pacjenta**. The browser requests the exact saved revision using the server-generated owner preview URL and the native request token. The result is displayed as plain text with private notes, private description and internal exercise identifiers excluded. The browser passes only the allowed exercise fields to the existing TXT formatter.

The download button remains disabled until the owner checks the review confirmation. A newer request or closing the panel discards the previous visible copy; late responses cannot restore it. The download uses a generic filename and creates no public link, Nextcloud share, or stored publication. Free-text fields can still identify a patient and must be reviewed.

The JavaScript regression suite covers minimization, approval, revision mismatch, malformed input, load failure and stale responses. The disposable integration fixture checks current-owner preview, cross-owner denial and stale revision rejection at the service layer. It does not yet test the authenticated HTTP route in a browser.

## Local print / PDF handout

After confirming the review, select **Drukuj / PDF**. This opens a separate blank browser window containing only the reviewed text, assigned through textContent. There is no embedded external media, no patient card, no application dashboard, and no new server request or public share. Use the print button in that separate window and choose the browser's PDF destination if available. The file is generated by the browser or operating system; Physiotherapy does not generate a server-side PDF. The generic document title contains no plan title or identifying data.

Popup blocking produces an explicit fallback message; TXT remains available. A print failure can be retried and the local window can be closed explicitly. The approved text already displayed in a print window remains visible until that window is closed; closing the original review does not revoke a local copy. Always close the print window after use on shared equipment.

The frontend tests verify the review gate, literal rendering, isolation from other document contents, blocked popup, print retry and close. A real Nextcloud browser, mobile browser and print/PDF destination still require manual verification. No anonymous link or native Files share is created by this feature.

## Save reviewed handout to native Nextcloud Files

**Zapisz w Plikach Nextcloud** creates a UTF-8 TXT file in the authenticated owner's file root, after explicit review confirmation. The owner preview supplies a canonical minimized handout string and its SHA-256 digest. The client enables the file action only if its visible text exactly matches the server's canonical text and the digest is well formed. The new authenticated POST action rechecks the owner, enabled account, saved revision, approval and digest; it never accepts arbitrary file content or a destination path from the browser.

The file is created through the public Nextcloud Files API (`IRootFolder::getUserFolder`, `Folder::getNonExistingName`, `Folder::newFile`) under a generic randomized basename. Physiotherapy does not create a share or change permissions. A user can then deliberately use the native Files interface to share that TXT according to the server's configuration (e.g. selected account, Guests invitation, or public link where allowed). Existing server workflow or storage policies still apply. The file is a separate copy; later plan edits, deletion or grant revocation do not automatically delete files or revoke their native shares.

Repeated clicks are blocked while a request is pending. On an uncertain outcome, the interface instructs the owner to check Files before attempting another save. Closing a review does not undo a write already submitted. There is no interactive guest page or server PDF generation in this feature.

Tests cover exact reviewed bytes, invalid digest or revision, other owner, anonymous session, and no writes on rejected isolated requests. The disposable Nextcloud matrix now contains a real file creation/content/cleanup case using its synthetic admin account. Browser and supported-version integration execution must be verified before release.
