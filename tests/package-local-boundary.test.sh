#!/usr/bin/env bash
# A successful package build must not include local-client working files.
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
repo="$tmp/repo"
out="$tmp/output"
mkdir -p "$repo/scripts"
cp -- "$root/scripts/package-nextcloud.sh" "$root/scripts/verify-nextcloud-package.sh" "$repo/scripts/"
printf 'fixture license\n' > "$repo/LICENSE"
apps=(nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus nextcloud_anatomy_atlas nextcloud_exercise_atlas)
for app in "${apps[@]}"; do
  base="$repo"
  if [[ "$app" != nextcloud_physiotherapy ]]; then base="$repo/apps/$app"; fi
  for part in appinfo lib/AppInfo templates js css img; do mkdir -p "$base/$part"; done
  printf '<info><id>%s</id></info>\n' "$app" > "$base/appinfo/info.xml"
  touch "$base/appinfo/routes.php" "$base/lib/AppInfo/Application.php" "$base/templates/main.php"
  printf '%s\n' "$app" > "$base/js/fixture-marker.js"
  printf 'fixture readme\n' > "$base/README.md"
done
printf '{}\n' > "$repo/apps/nextcloud_dicomplus/package.json"
cat > "$repo/apps/nextcloud_dicomplus/build-assets.sh" <<'ASSET_STUB'
set -euo pipefail
cd -- "$(dirname -- "$0")"
mkdir -p js/vendor node_modules
printf 'dummy parser\n' > js/vendor/dicomParser.min.js
printf 'dummy license\n' > js/vendor/dicom-parser.LICENSE
printf 'not distributed\n' > node_modules/fixture-marker
ASSET_STUB
for local_only in platforms/webui clients/android clients/native shared tests; do
  mkdir -p "$repo/$local_only"
  printf 'local only\n' > "$repo/$local_only/local-fixture-marker"
done

bash "$repo/scripts/package-nextcloud.sh" "$out"
for app in "${apps[@]}"; do
  archive="$out/$app.tar.gz"
  bash "$repo/scripts/verify-nextcloud-package.sh" "$archive" "$app"
  marker=$(tar -xOzf "$archive" "$app/js/fixture-marker.js")
  [[ "$marker" == "$app" ]]
  listing=$(tar -tzf "$archive")
  if grep -Eq '(^|/)(platforms|clients|shared|tests|node_modules)(/|$)|local-fixture-marker' <<< "$listing"; then
    echo "Local working file in archive: $app" >&2
    exit 1
  fi
done
[[ "$(find "$out" -maxdepth 1 -type f -name '*.tar.gz' | wc -l)" -eq "${#apps[@]}" ]]
echo 'Five isolated packages contain their own markers and no local-client files.'
