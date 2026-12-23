#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
set -euo pipefail
export LC_ALL=C
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
repo="$tmp/fixture repo"
out="$tmp/output"
mkdir -p "$repo/scripts"
cp -- "$root/scripts/"{package-nextcloud,verify-nextcloud-package}.sh "$repo/scripts/"
printf '%s\n' 'Synthetic license notice' > "$repo/LICENSE"

apps=(nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus nextcloud_anatomy_atlas nextcloud_exercise_atlas)
for app in "${apps[@]}"; do
  base="$repo"
  if [[ "$app" != nextcloud_physiotherapy ]]; then base="$repo/apps/$app"; fi
  mkdir -p "$base"/{appinfo,lib/AppInfo,templates,js,css,img}
  touch "$base/appinfo/routes.php" "$base/lib/AppInfo/Application.php" "$base/templates/main.php" "$base/README.md"
  printf '<info><id>%s</id></info>\n' "$app" > "$base/appinfo/info.xml"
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

for app in nextcloud_anatomy_atlas nextcloud_exercise_atlas; do
  mkdir -p "$repo/apps/$app/l10n"
  printf '{"fixture":"%s"}\n' "$app" > "$repo/apps/$app/l10n/pl.json"
done
bash "$repo/scripts/package-nextcloud.sh" "$out" > "$tmp/build1.log"
for app in nextcloud_anatomy_atlas nextcloud_exercise_atlas; do
  [[ "$(tar -xOzf "$out/$app.tar.gz" "$app/l10n/pl.json")" == "{\"fixture\":\"$app\"}" ]]
done

rm -- "$repo/apps/nextcloud_anatomy_atlas/l10n/pl.json"
rmdir -- "$repo/apps/nextcloud_anatomy_atlas/l10n"
printf '{"fixture":"exercise-v2"}\n' > "$repo/apps/nextcloud_exercise_atlas/l10n/pl.json"
bash "$repo/scripts/package-nextcloud.sh" "$out" > "$tmp/build2.log"
for app in "${apps[@]}"; do
  bash "$repo/scripts/verify-nextcloud-package.sh" "$out/$app.tar.gz" "$app"
done
tar -tzf "$out/nextcloud_anatomy_atlas.tar.gz" > "$tmp/anatomy.members"
if grep -Fq 'nextcloud_anatomy_atlas/l10n/' "$tmp/anatomy.members"; then
  echo 'Removed optional translation survived the rebuild' >&2
  exit 1
fi
[[ "$(tar -xOzf "$out/nextcloud_exercise_atlas.tar.gz" nextcloud_exercise_atlas/l10n/pl.json)" == '{"fixture":"exercise-v2"}' ]]
printf '%s\n' 'The rebuild removes only the retired optional atlas resource.'
