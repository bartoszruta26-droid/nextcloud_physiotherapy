#!/usr/bin/env bash
# A synthetic asset build may change the staging tree, not the source tree.
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
repo="$tmp/repo"
out="$tmp/candidates"
export TMPDIR="$tmp/staging"
mkdir -p "$repo/scripts" "$TMPDIR"
cp -- "$root/scripts/"{package-nextcloud,verify-nextcloud-package}.sh "$repo/scripts/"
printf '%s\n' 'fictional license' > "$repo/LICENSE"
apps=(nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus nextcloud_anatomy_atlas nextcloud_exercise_atlas)
for app in "${apps[@]}"; do
  base="$repo"
  if [[ "$app" != nextcloud_physiotherapy ]]; then base="$repo/apps/$app"; fi
  mkdir -p "$base"/{appinfo,lib/AppInfo,templates,js,css,img}
  printf '<info><id>%s</id></info>\n' "$app" > "$base/appinfo/info.xml"
  touch "$base/appinfo/routes.php" "$base/lib/AppInfo/Application.php" "$base/templates/main.php"
  printf 'fixture readme\n' > "$base/README.md"
done
dicom="$repo/apps/nextcloud_dicomplus"
mkdir -p "$dicom/js/vendor"
printf 'existing source file\n' > "$dicom/js/vendor/dicomParser.min.js"
printf 'existing source license\n' > "$dicom/js/vendor/dicom-parser.LICENSE"
printf '{}\n' > "$dicom/package.json"
cat > "$dicom/build-assets.sh" <<'STUB'
set -euo pipefail
cd -- "$(dirname -- "$0")"
mkdir -p js/vendor node_modules
printf 'new staged asset\n' > js/vendor/dicomParser.min.js
printf 'new staged license\n' > js/vendor/dicom-parser.LICENSE
printf 'temporary dependency\n' > node_modules/fixture-marker
STUB

snapshot() {
  (cd -- "$repo" && find . -type f -print0 | sort -z | xargs -0 -r sha256sum --)
}
snapshot > "$tmp/before"
bash "$repo/scripts/package-nextcloud.sh" "$out"
snapshot > "$tmp/after"
cmp "$tmp/before" "$tmp/after"
[[ ! -e "$dicom/node_modules" ]]
[[ -z "$(find "$TMPDIR" -mindepth 1 -print -quit)" ]]
for app in "${apps[@]}"; do
  bash "$repo/scripts/verify-nextcloud-package.sh" "$out/$app.tar.gz" "$app"
done
archive="$out/nextcloud_dicomplus.tar.gz"
[[ "$(tar -xOzf "$archive" nextcloud_dicomplus/js/vendor/dicomParser.min.js)" == 'new staged asset' ]]
[[ "$(tar -xOzf "$archive" nextcloud_dicomplus/js/vendor/dicom-parser.LICENSE)" == 'new staged license' ]]
[[ "$(find "$out" -maxdepth 1 -type f -name '*.tar.gz' | wc -l)" -eq "${#apps[@]}" ]]
echo 'Staged assets reach the candidate; source files and scratch directory stay unchanged.'
