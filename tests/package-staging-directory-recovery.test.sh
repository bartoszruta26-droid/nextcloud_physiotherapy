#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Exercise real archive staging with synthetic files and no network.
set -euo pipefail
export LC_ALL=C
root=$(cd -- "$(dirname -- "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
repo="$tmp/fixture repo"
out="$tmp/candidates"
apps=(nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus
      nextcloud_anatomy_atlas nextcloud_exercise_atlas)

mkdir -p "$repo/scripts"
cp "$root/scripts/"{package-nextcloud,verify-nextcloud-package}.sh "$repo/scripts/"
for app in "${apps[@]}"; do
 appdir="$repo/apps/$app"
 if [[ "$app" == nextcloud_physiotherapy ]]; then appdir="$repo"; fi
 mkdir -p "$appdir"/{appinfo,lib/AppInfo,templates,js,css,img}
 printf '<info><id>%s</id></info>\n' "$app" >"$appdir/appinfo/info.xml"
 touch "$appdir/appinfo/routes.php" "$appdir/lib/AppInfo/Application.php" "$appdir/templates/main.php"
 printf 'Synthetic fixture.\n' >"$appdir/README.md"
done
printf '{}\n' >"$repo/apps/nextcloud_dicomplus/package.json"
cat >"$repo/apps/nextcloud_dicomplus/build-assets.sh" <<'STUB'
#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
mkdir -p js/vendor
printf 'fixture, not JavaScript\n' >js/vendor/dicomParser.min.js
printf 'synthetic notice\n' >js/vendor/dicom-parser.LICENSE
STUB
printf 'synthetic original notice\n' >"$repo/LICENSE"
bash "$repo/scripts/package-nextcloud.sh" "$out" >"$tmp/before.log"
(cd -- "$out" && sha256sum ./*.tar.gz) >"$tmp/before.sha256"
[[ $(wc -l <"$tmp/before.sha256") -eq 5 ]]

printf 'synthetic updated notice\n' >"$repo/LICENSE"
blocked="$tmp/not a directory"
printf 'Leave this sentinel intact.\n' >"$blocked"
cp -- "$blocked" "$tmp/sentinel"
if TMPDIR="$blocked" bash "$repo/scripts/package-nextcloud.sh" "$out" >"$tmp/failure.log" 2>&1; then
 echo 'Invalid staging location unexpectedly accepted' >&2
 exit 7
fi
grep -Fq 'mktemp:' "$tmp/failure.log"
! grep -Fq 'Packages in ' "$tmp/failure.log"
cmp -- "$tmp/sentinel" "$blocked"
(cd -- "$out" && sha256sum --strict -c "$tmp/before.sha256")
[[ $(find "$out" -maxdepth 1 -type f -name '*.tar.gz' | wc -l) -eq 5 ]]

stage="$tmp/writable stage"
mkdir -- "$stage"
TMPDIR="$stage" bash "$repo/scripts/package-nextcloud.sh" "$out" >"$tmp/retry.log"
[[ -z $(find "$stage" -mindepth 1 -print -quit) ]]
for app in "${apps[@]}"; do
 bash "$repo/scripts/verify-nextcloud-package.sh" "$out/$app.tar.gz" "$app"
 [[ $(tar -xOzf "$out/$app.tar.gz" "$app/LICENSE") == 'synthetic updated notice' ]]
done
echo 'An invalid staging location preserved all five candidates; the explicit retry rebuilt them.'
