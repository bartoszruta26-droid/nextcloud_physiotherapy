# Nextcloud Physiotherapy

Native Nextcloud application for cataloguing gymnastics, fitness and rehabilitation exercises. MVP v0.1.0. Existing MIT license retained; no third-party code copied.

Target: Nextcloud Server 27.1.11 through 35; compatibility declaration is provisional until the matrix passes. PHP 8.1 syntax baseline. Nextcloud 27 is legacy; do not deploy medical data on an unsupported server.

Install into an app directory named exactly nextcloud_physiotherapy, then run `sudo -u www-data php occ app:enable nextcloud_physiotherapy` from the Nextcloud installation. See docs/TESTING.md for verification before production.

Private-by-default exercises; share read-only with a specific existing Nextcloud user; revoke by username. Media references are plain text and do not grant file access. No public links, patient records or clinical decision automation in this version.

Inspiration: Cookbook (structured catalogue), Library (collections), Folder Video Player (media playback), Tables (filters and tabular workflows). These are design references, not hard dependencies.
