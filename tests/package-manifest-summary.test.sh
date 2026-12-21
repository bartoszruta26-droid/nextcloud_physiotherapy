#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Check that the summary describes each staged archive's own manifest.
set -euo pipefail
export LC_ALL=C
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
repo="$tmp/fixture repo"
out="$tmp/five packages"
mkdir -p "$repo/scripts"
cp -- "$root/scripts/"{package-nextcloud,verify-nextcloud-package}.sh "$repo/scripts/"
printf '%s\n' 'Synthetic license notice' > "$repo/LICENSE"
apps=(nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus nextcloud_anatomy_atlas nextcloud_exercise_atlas)
for i in "${!apps[@]}"; do
  app="${apps[i]}"
  base="$repo"
  if [[ "$i" != 0 ]]; then base="$repo/apps/$app"; fi
  mkdir -p "$base"/{appinfo,lib/AppInfo,templates,js,css,img}
  touch "$base/appinfo/routes.php" "$base/lib/AppInfo/Application.php" "$base/templates/main.php" "$base/README.md"
  version="0.$((i+1)).3"
  min="$((27+i))"
  max="$((31+i))"
  if ((i % 2 == 0)); then
    printf '<info><id>%s</id><version>%s</version><dependencies><nextcloud min-version="%s" max-version="%s"/></dependencies></info>\n' \
      "$app" "$version" "$min" "$max" > "$base/appinfo/info.xml"
  else
    printf '<info>\n <id>%s</id>\n <version>%s</version>\n <dependencies><nextcloud min-version="%s" max-version="%s"/></dependencies>\n</info>\n' \
      "$app" "$version" "$min" "$max" > "$base/appinfo/info.xml"
  fi
  printf '%s: %s nextcloud min-version="%s" max-version="%s"/\n' "$app" "$version" "$min" "$max" >> "$tmp/expected"
done
printf '{}\n' > "$repo/apps/nextcloud_dicomplus/package.json"
cat > "$repo/apps/nextcloud_dicomplus/build-assets.sh" <<'STUB'
#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
mkdir -p js/vendor
printf 'local test fixture\n' > js/vendor/dicomParser.min.js
printf 'synthetic license\n' > js/vendor/dicom-parser.LICENSE
STUB
bash "$repo/scripts/package-nextcloud.sh" "$out" > "$tmp/build.log"
grep -E '^nextcloud_[a-z_]+:' "$tmp/build.log" | sed 's/[[:blank:]]*$//' > "$tmp/actual"
diff -u "$tmp/expected" "$tmp/actual"
for i in "${!apps[@]}"; do
  app="${apps[i]}"
  base="$repo"
  if [[ "$i" != 0 ]]; then base="$repo/apps/$app"; fi
  tar -xOzf "$out/$app.tar.gz" "$app/appinfo/info.xml" > "$tmp/packed.xml"
  cmp "$base/appinfo/info.xml" "$tmp/packed.xml"
done
printf '%s\n' 'All five manifest summaries match their individual package metadata.'
