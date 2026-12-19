#!/usr/bin/env bash
# Verify relative package output against an ordinary caller directory with CDPATH set.
set -euo pipefail
root="$(CDPATH= cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
repo="$tmp/source repo"
work="$tmp/caller"
decoy="$tmp/search path"
target="candidate output"
mkdir -p "$repo/scripts" "$work" "$decoy/$target" "$tmp/staging"
cp "$root/scripts/"{package-nextcloud,verify-nextcloud-package}.sh "$repo/scripts/"
printf 'fixture license\n' > "$repo/LICENSE"
printf 'unchanged\n' > "$decoy/$target/marker.txt"

apps=(nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus
      nextcloud_anatomy_atlas nextcloud_exercise_atlas)
for app in "${apps[@]}"; do
  base="$repo"
  if [[ "$app" != nextcloud_physiotherapy ]]; then base="$repo/apps/$app"; fi
  mkdir -p "$base"/{appinfo,lib/AppInfo,templates,js,css,img}
  printf '<info><id>%s</id></info>\n' "$app" > "$base/appinfo/info.xml"
  touch "$base/appinfo/routes.php" "$base/lib/AppInfo/Application.php" "$base/templates/main.php"
  printf 'fixture readme\n' > "$base/README.md"
done
dicom="$repo/apps/nextcloud_dicomplus"
printf '{}\n' > "$dicom/package.json"
cat > "$dicom/build-assets.sh" <<'ASSETS'
set -euo pipefail
cd -- "$(dirname -- "$0")"
mkdir -p js/vendor
printf 'fixture source\n' > js/vendor/dicomParser.min.js
printf 'fixture license\n' > js/vendor/dicom-parser.LICENSE
ASSETS

(
  cd -- "$work"
  export CDPATH="$decoy"
  export TMPDIR="$tmp/staging"
  bash "$repo/scripts/package-nextcloud.sh" "$target"
) > "$tmp/log" 2>&1 || { cat "$tmp/log" >&2; exit 1; }

grep -Fxq "Packages in $work/$target" "$tmp/log"
for app in "${apps[@]}"; do
  bash "$repo/scripts/verify-nextcloud-package.sh" "$work/$target/$app.tar.gz" "$app"
done
[[ "$(cat "$decoy/$target/marker.txt")" == unchanged ]]
[[ -z "$(find "$decoy" "$repo" -type f -name '*.tar.gz' -print -quit)" ]]
[[ -z "$(find "$tmp/staging" -mindepth 1 -print -quit)" ]]
printf 'Five verified candidates are relative to the caller, not CDPATH.\n'
