# Public plan controller contracts

Controller scaffolds exist. Neither the owner preview nor guest page is registered in `appinfo/routes.php`; no public access is enabled. Do not register public routes until integration tests pass.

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
- Next: verify native API compatibility and administrative sharing policy, integrate persistence and revocation, then test in a disposable Nextcloud instance.
