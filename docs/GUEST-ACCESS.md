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

## Native account grant checks

The direct grant controller now calls `NativeAccountPlanPolicy` for new grants. This policy uses the current enabled account, exact canonical target UID, `IUserManager`, `IGroupManager` and `OCP\\Share\\IManager`. It respects sharing disabled globally or for the owner, native target discovery, same-group restrictions, and enforced internal expiry. Existing read/list/revoke actions additionally require an enabled session.

The implementation does not classify an account as a guest and does not depend on private Guests classes. Guests invitations and app permissions remain owned by the Guests app. No account is created, no allowlist is modified, and Patients is not enabled for guests by this integration.

When same-group restrictions are active, Physiotherapy currently requires actual common group membership even if the native file share policy would allow an exception. Native discovery restrictions can also reject a known target UID; this is intentional until scoped recipient selection is integrated. Existing grants are not automatically revoked on changes to server sharing settings; owners can revoke them and they remain subject to expiry and source existence. These conservative choices must be reviewed in integration testing before release.

The existing PHP data check includes isolated positive and negative policy fixtures; the real disposable Nextcloud matrix now checks native sharing method availability and rejection without an authenticated session. A real guest invitation, allowlist and multi-account HTTP flow still require validation.
