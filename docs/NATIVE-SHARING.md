# Native Nextcloud sharing architecture

References: https://docs.nextcloud.com/server/stable/developer_manual/digging_deeper/publicpage.html and https://docs.nextcloud.com/server/stable/developer_manual/client_apis/OCS/ocs-share-api.html

Use native IUserManager/IUserSession and optional Guests for authenticated recipients. Use documented Sharee API for recipient selection, respecting administrator discovery restrictions. For interactive public plans prefer Nextcloud Public Pages controllers and native password authentication; for exported PDF/files use native Share API. Do not equate file share tokens with plan tokens.

## Implementation sequence

1. Verify Public Pages API against every supported Nextcloud version.
2. Verify Guests availability and app allowlist.
3. Respect server sharing policy, including disabled public links and mandatory passwords; fail closed if policy cannot be established.
4. Store explicit owner-authorized minimal plan snapshots with revision checks.
5. Store token digests and expiry; revoke on owner request or source deletion.
6. Integrate native public page authentication without exposing plan payload before authorization.
7. Provide read-only player and TTS, no patient records or external requests.
8. Use native Share API for separately generated PDF exports.
9. Provide link copying and QR after explicit publication.
10. Verify expiry, revocation, password, cross-owner isolation and disabled sharing policy with synthetic data.
11. Verify guest restrictions independently of public links.
12. Run supported-version integration tests before release.

Public Pages provides a framework, not automatic application-specific authorization or sharing-policy enforcement. No public endpoint should be enabled until these checks pass. This document refines issue #426; implementation remains pending.
