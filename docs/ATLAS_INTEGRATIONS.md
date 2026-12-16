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
