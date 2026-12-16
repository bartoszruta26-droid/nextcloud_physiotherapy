# Public plan controller contracts

Implementation pending. Do not register public routes until integration tests pass.

- Management controller: authenticated owner, CSRF protection, preview, explicit review, publication, list and revoke.
- Public page: native Nextcloud public-page authentication, expiry and revocation checks on every request.
- Account eligibility: native user manager; eligibility alone does not identify a guest or grant access.
- Guests integration: optional app, verify supported guest identification and app restrictions before enabling.
- PDF: explicit review before export; native file sharing policies apply.
- QR: use server-generated canonical publication URL, never an arbitrary user-supplied path.
- Public responses: no-store, no-referrer, noindex; no patient records or external media by default.
- Acceptance: test owner isolation, disabled accounts, expired and revoked links, mandatory passwords, source deletion and admin policy changes.
