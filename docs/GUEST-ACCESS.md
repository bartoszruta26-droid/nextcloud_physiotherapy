# Guest access to exercise plans

Use native [Nextcloud Guests](https://github.com/nextcloud/guests) accounts where available. Do not create a second identity store. A guest account is authenticated; anonymous links are a separate feature (#426).

## Administrator setup

1. Install a Guests release compatible with the server.
2. Enable Physiotherapy in the guest application allowlist only after reviewing its permissions.
3. Invite a synthetic guest through the native sharing UI.
4. Use the actual Nextcloud UID, not an assumed email-derived UID.
5. Create an existing plan grant for that UID.
6. Sign in as the guest and verify incoming grants and player access.

## Acceptance matrix (pending execution)

| Scenario | Expected |
|---|---|
| Guests disabled | Existing account grants remain functional |
| Guest app not allowed | Physiotherapy unavailable |
| Allowed guest with grant | Only granted snapshot accessible |
| Guest without grant | No access to other owners' plans |
| Different guest | No access to first guest's grant |
| Expired grant | Denied |
| Revoked grant | Denied |
| Disabled guest account | Login denied |
| Guest UID differs from email | Grant uses actual UID |
| Guest attempts to modify owner's plan | Denied |
| Guest attempts to enumerate patients | Denied |
| Anonymous browser | No account grant access |

Do not assume the Guests allowlist makes application-specific records private: enforce owner/recipient checks server-side. Do not whitelist Patients solely to support exercise playback. Review guest creation/edit/share capabilities before deployment. Use synthetic data for all acceptance tests. Anonymous links remain separately scoped, revocable and opt-in.
