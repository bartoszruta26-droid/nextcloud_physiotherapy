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
