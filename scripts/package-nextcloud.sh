#!/usr/bin/env bash
set -euo pipefail
root="$(cd -- "$(dirname -- "$0")/.." && pwd)"
out="$root/dist"
if [ "$#" -gt 0 ]; then out="$1"; fi
mkdir -p "$out"
out="$(cd -- "$out" && pwd)"
stage="$(mktemp -d)"
trap 'rm -rf -- "$stage"' EXIT
cd "$root"
mkdir -p "$stage/nextcloud_physiotherapy"
for part in appinfo lib templates js css img; do cp -a "$part" "$stage/nextcloud_physiotherapy/"; done
cp LICENSE "$stage/nextcloud_physiotherapy/"
for app in nextcloud_patients nextcloud_dicomplus; do
 mkdir -p "$stage/$app"
 for part in appinfo lib templates js css img README.md; do cp -a "apps/$app/$part" "$stage/$app/"; done
 cp LICENSE "$stage/$app/"
done
cp apps/nextcloud_dicomplus/package.json apps/nextcloud_dicomplus/build-assets.sh "$stage/nextcloud_dicomplus/"
bash "$stage/nextcloud_dicomplus/build-assets.sh"
rm -rf -- "$stage/nextcloud_dicomplus/node_modules"
for app in nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus; do
 tar -C "$stage" -czf "$out/$app.tar.gz" "$app"
done
printf 'Packages in %s\n' "$out"
