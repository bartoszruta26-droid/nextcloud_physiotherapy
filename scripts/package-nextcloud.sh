#!/usr/bin/env bash
set -euo pipefail
# Paths are relative to the invocation, not to the caller's shell search path.
unset CDPATH
if [[ $# -gt 1 || ( $# -eq 1 && -z "$1" ) ]]; then
 echo 'Usage: package-nextcloud.sh [OUTPUT_DIR]' >&2
 exit 2
fi
root="$(cd -- "$(dirname -- "$0")/.." && pwd)"
out="$root/dist"
if [ "$#" -gt 0 ]; then out="$1"; fi
mkdir -p "$out"
out="$(cd -- "$out" && pwd)"
# A directory with a package filename is not a valid publication target.
for app in nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus nextcloud_anatomy_atlas nextcloud_exercise_atlas; do
 if [[ -d "$out/$app.tar.gz" ]]; then
  printf 'Package output is a directory: %s\n' "$out/$app.tar.gz" >&2
  exit 1
 fi
done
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
for app in nextcloud_anatomy_atlas nextcloud_exercise_atlas; do
 mkdir -p "$stage/$app"
 for part in appinfo lib templates img; do cp -a "apps/$app/$part" "$stage/$app/"; done
 for part in js css l10n third_party README.md; do
  if [[ -e "apps/$app/$part" ]]; then cp -a "apps/$app/$part" "$stage/$app/"; fi
 done
 cp LICENSE "$stage/$app/"
done
cp apps/nextcloud_dicomplus/package.json apps/nextcloud_dicomplus/build-assets.sh "$stage/nextcloud_dicomplus/"
bash "$stage/nextcloud_dicomplus/build-assets.sh"
rm -rf -- "$stage/nextcloud_dicomplus/node_modules"
# Produce and verify all packages before replacing any existing output.
mkdir -p "$stage/packages"
for app in nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus nextcloud_anatomy_atlas nextcloud_exercise_atlas; do
 tar -C "$stage" -czf "$stage/packages/$app.tar.gz" "$app"
 bash "$root/scripts/verify-nextcloud-package.sh" "$stage/packages/$app.tar.gz" "$app"
done
for app in nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus nextcloud_anatomy_atlas nextcloud_exercise_atlas; do
 mv -T -- "$stage/packages/$app.tar.gz" "$out/$app.tar.gz"
done
printf 'Packages in %s\n' "$out"
