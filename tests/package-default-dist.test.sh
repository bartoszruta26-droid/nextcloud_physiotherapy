#!/usr/bin/env bash
# When no output is specified, all candidates belong in the source tree's dist.
set -euo pipefail
root="$(CDPATH= cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
repo="$tmp/source repo"
caller="$tmp/other directory"
mkdir -p "$repo/scripts" "$caller/dist"
cp "$root/scripts/"{package-nextcloud,verify-nextcloud-package}.sh "$repo/scripts/"
printf 'fixture license\n' > "$repo/LICENSE"
printf 'do not alter\n' > "$caller/dist/marker.txt"
apps=(nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus
      nextcloud_anatomy_atlas nextcloud_exercise_atlas)
for app in "${apps[@]}"; do
  base="$repo"
  if [[ "$app" != nextcloud_physiotherapy ]]; then base="$repo/apps/$app"; fi
  mkdir -p "$base"/{appinfo,lib/AppInfo,templates,js,css,img}
  printf '<info><id>%s</id></info>\n' "$app" > "$base/appinfo/info.xml"
  touch "$base/appinfo/routes.php" "$base/lib/AppInfo/Application.php" "$base/templates/main.php"
  printf 'synthetic readme\n' > "$base/README.md"
done
dicom="$repo/apps/nextcloud_dicomplus"
printf '{}\n' > "$dicom/package.json"
cat > "$dicom/build-assets.sh" <<'STUB'
set -euo pipefail
cd -- "$(dirname -- "$0")"
mkdir -p js/vendor
printf 'fixture parser\n' > js/vendor/dicomParser.min.js
printf 'fixture license\n' > js/vendor/dicom-parser.LICENSE
STUB

(
  CDPATH= cd -- "$caller"
  bash '../source repo/scripts/package-nextcloud.sh'
) > "$tmp/log"
grep -Fxq "Packages in $repo/dist" "$tmp/log"
for app in "${apps[@]}"; do
  bash "$repo/scripts/verify-nextcloud-package.sh" "$repo/dist/$app.tar.gz" "$app"
done
[[ "$(cat "$caller/dist/marker.txt")" == 'do not alter' ]]
[[ -z "$(find "$caller" -type f -name '*.tar.gz' -print -quit)" ]]
printf 'Five default candidates in source dist; caller dist unchanged.\n'
