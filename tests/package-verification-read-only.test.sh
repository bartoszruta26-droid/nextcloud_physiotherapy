#!/usr/bin/env bash
# C-07: verify multiple local archive types without unpacking them into the caller's directory.
set -euo pipefail
root="$(cd -- "$(dirname -- "$0")/.." && pwd -P)"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
mkdir -p "$tmp/tree" "$tmp/receipts" "$tmp/work"
sentinel="$tmp/work/notatka.txt"
printf 'prywatny fikcyjny plik roboczy\n' > "$sentinel"
cp -- "$sentinel" "$tmp/expected"
for app in nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus nextcloud_anatomy_atlas nextcloud_exercise_atlas; do
  dir="$tmp/tree/$app"
  mkdir -p "$dir/appinfo" "$dir/lib/AppInfo" "$dir/templates"
  printf '<info><id>%s</id></info>\n' "$app" > "$dir/appinfo/info.xml"
  touch "$dir/appinfo/routes.php" "$dir/lib/AppInfo/Application.php" "$dir/templates/main.php" "$dir/LICENSE"
  if [[ "$app" == nextcloud_dicomplus ]]; then
    mkdir -p "$dir/js/vendor"
    printf 'synthetic fixture\n' > "$dir/js/vendor/dicomParser.min.js"
    printf 'synthetic license\n' > "$dir/js/vendor/dicom-parser.LICENSE"
  fi
  archive="$tmp/receipts/$app.tar.gz"
  tar -C "$tmp/tree" -czf "$archive" "$app"
  original=$(sha256sum -- "$archive")
  log="$tmp/$app.log"
  (cd -- "$tmp/work" && bash "$root/scripts/verify-nextcloud-package.sh" "$archive" "$app") > "$log"
  grep -Fxq "Verified package layout: $app" "$log"
  [[ "$(sha256sum -- "$archive")" == "$original" ]]
  [[ "$(find "$tmp/work" -mindepth 1 -maxdepth 1 -printf '%f\n')" == "notatka.txt" ]]
  cmp -- "$sentinel" "$tmp/expected"
done
printf 'Five synthetic packages passed read-only verification.\n'
