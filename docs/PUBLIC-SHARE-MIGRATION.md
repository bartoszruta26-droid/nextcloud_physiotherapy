# Public plan migration acceptance

Migration 000500 creates physio_public_plans. It does not publish any plan or register a public route.

- Verify fresh installation and upgrade from 0.6.0 on supported database engines.
- Verify repeat schema inspection leaves existing records untouched.
- Verify unique token digest and primary key constraints.
- Verify nullable password hash and revocation timestamp.
- Verify owner/plan and expiry indexes.
- Verify no plaintext token is stored.
- Verify public snapshot excludes patient records and private notes.
- Verify expired and revoked rows cannot authorize access.
- Verify source deletion prevents access and schedules payload cleanup.
- Verify server policy and native password integration before enabling routes.

All checks are pending runtime execution. Use synthetic fixtures only. Do not deploy this schema as a completed public sharing feature. Existing authenticated grants remain independent.
