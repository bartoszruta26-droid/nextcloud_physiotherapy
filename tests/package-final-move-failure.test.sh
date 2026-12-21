#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Late output failure must not be reported as a successful package set.
set -euo pipefail
export LC_ALL=C
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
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

mkdir -p "$tmp/bin" "$tmp/staging"
export MOVE_TRACE="$tmp/moves" REAL_MV="$(command -v mv)"
cat > "$tmp/bin/mv" <<'STUB'
#!/usr/bin/env bash
printf '%s\n' "${@: -1}" >> "$MOVE_TRACE"
case "${@: -1}" in
  */nextcloud_patients.tar.gz) echo 'fixture output move failed' >&2; exit 76 ;;
  *) exec "$REAL_MV" "$@" ;;
esac
STUB
chmod +x "$tmp/bin/mv"

status=0
PATH="$tmp/bin:$PATH" TMPDIR="$tmp/staging" \
 bash "$repo/scripts/package-nextcloud.sh" "$out" > "$tmp/failed.log" 2>&1 || status=$?
test "$status" -eq 76
grep -Fxq 'fixture output move failed' "$tmp/failed.log"
if grep -Fq 'Packages in ' "$tmp/failed.log"; then
 echo 'Failed final move was reported as a completed package set' >&2
 exit 1
fi
printf '%s\n' "$out/nextcloud_physiotherapy.tar.gz" "$out/nextcloud_patients.tar.gz" |
 cmp - "$MOVE_TRACE"
test -z "$(find "$tmp/staging" -mindepth 1 -print -quit)"

# Publication uses separate moves. Do not rely on the failed directory;
# verify a full, explicit retry under a fresh directory.
retry="$tmp/fresh output"
bash "$repo/scripts/package-nextcloud.sh" "$retry" >"$tmp/retry.log"
grep -Fxq "Packages in $retry" "$tmp/retry.log"
files=("$retry"/*.tar.gz)
test "${#files[@]}" -eq "${#apps[@]}"
for app in "${apps[@]}"; do
 bash "$repo/scripts/verify-nextcloud-package.sh" "$retry/$app.tar.gz" "$app"
done
echo 'Failed final move was reported as failure; the explicit fresh retry is complete.'
