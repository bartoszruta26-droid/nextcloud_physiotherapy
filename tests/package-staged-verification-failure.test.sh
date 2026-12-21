#!/usr/bin/env bash
# A failed final app verification must not replace the previous package set.
set -euo pipefail
export LC_ALL=C
root="$(cd -- "$(dirname -- "$0")/.." && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
repo="$tmp/fixture repo"
out="$tmp/candidates"
mkdir -p "$repo/scripts"
cp "$root/scripts/"{package-nextcloud,verify-nextcloud-package}.sh "$repo/scripts/"

fixture_app(){
 local app="$1" directory="$2"
 mkdir -p "$directory"/{appinfo,lib/AppInfo,templates,js,css,img}
 printf '<info><id>%s</id></info>\n' "$app" > "$directory/appinfo/info.xml"
 touch "$directory/appinfo/routes.php" "$directory/lib/AppInfo/Application.php" "$directory/templates/main.php"
 printf '%s\n' 'synthetic-only fixture' > "$directory/README.md"
}
fixture_app nextcloud_physiotherapy "$repo"
fixture_app nextcloud_patients "$repo/apps/nextcloud_patients"
fixture_app nextcloud_dicomplus "$repo/apps/nextcloud_dicomplus"
fixture_app nextcloud_anatomy_atlas "$repo/apps/nextcloud_anatomy_atlas"
fixture_app nextcloud_exercise_atlas "$repo/apps/nextcloud_exercise_atlas"
apps=(nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus
      nextcloud_anatomy_atlas nextcloud_exercise_atlas)
printf 'synthetic license\n' > "$repo/LICENSE"
printf '{}\n' > "$repo/apps/nextcloud_dicomplus/package.json"
cat > "$repo/apps/nextcloud_dicomplus/build-assets.sh" <<'STUB'
#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
mkdir -p js/vendor
printf 'local test fixture\n' > js/vendor/dicomParser.min.js
printf 'synthetic license\n' > js/vendor/dicom-parser.LICENSE
STUB

mkdir -p "$tmp/staging" "$tmp/previous"
bash "$repo/scripts/package-nextcloud.sh" "$out" > "$tmp/initial.log"
for app in "${apps[@]}"; do
 cp "$out/$app.tar.gz" "$tmp/previous/"
done

# Model an ordinary packaging mistake in the last app, after four successful verifications.
manifest="$repo/apps/nextcloud_exercise_atlas/appinfo/info.xml"
printf '<info><id>incorrect_fixture_id</id></info>\n' > "$manifest"
printf 'changed synthetic license\n' > "$repo/LICENSE"
status=0
TMPDIR="$tmp/staging" bash "$repo/scripts/package-nextcloud.sh" "$out" \
 > "$tmp/failed.log" 2> "$tmp/failed.err" || status=$?
[[ "$status" -eq 1 ]]
grep -Fxq 'Mismatched application ID' "$tmp/failed.err"
grep -Fxq 'Package verification failed: nextcloud_exercise_atlas' "$tmp/failed.err"
[[ "$(grep -c '^Verified package layout: ' "$tmp/failed.log")" -eq 4 ]]
if grep -Fq 'Packages in ' "$tmp/failed.log"; then exit 1; fi
for app in "${apps[@]}"; do
 cmp "$tmp/previous/$app.tar.gz" "$out/$app.tar.gz"
done
archives=("$out"/*.tar.gz)
[[ "${#archives[@]}" -eq "${#apps[@]}" ]]
[[ -z "$(find "$tmp/staging" -mindepth 1 -print -quit)" ]]

printf '<info><id>nextcloud_exercise_atlas</id></info>\n' > "$manifest"
TMPDIR="$tmp/staging" bash "$repo/scripts/package-nextcloud.sh" "$out" > "$tmp/retry.log"
for app in "${apps[@]}"; do
 bash "$repo/scripts/verify-nextcloud-package.sh" "$out/$app.tar.gz" "$app"
 [[ "$(tar -xOzf "$out/$app.tar.gz" "$app/LICENSE")" == 'changed synthetic license' ]]
done
[[ -z "$(find "$tmp/staging" -mindepth 1 -print -quit)" ]]
echo 'Final verification identifies the failed app, retains the previous five archives, and permits explicit retry.'
