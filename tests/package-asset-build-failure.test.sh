#!/usr/bin/env bash
# A failed local asset build cannot publish staged output.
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
if [[ "${MISSING_VENDOR_LICENSE:-0}" == 0 ]]; then
 printf 'synthetic license\n' > js/vendor/dicom-parser.LICENSE
fi
if [[ "${FAIL_ASSET_BUILD:-0}" == 1 ]]; then
 printf "%s\n" "synthetic asset build failed after writing both files" >&2
 exit 74
fi
STUB


mkdir -p "$tmp/staging"
bash "$repo/scripts/package-nextcloud.sh" "$out"
(cd -- "$out" && sha256sum ./*.tar.gz > "$tmp/before.sha256")
[[ "$(wc -l < "$tmp/before.sha256")" -eq "${#apps[@]}" ]]
printf 'changed synthetic license\n' > "$repo/LICENSE"
status=0
FAIL_ASSET_BUILD=1 TMPDIR="$tmp/staging" \
 bash "$repo/scripts/package-nextcloud.sh" "$out" > "$tmp/build.log" 2>&1 || status=$?
[[ "$status" -eq 74 ]]
grep -Fxq 'synthetic asset build failed after writing both files' "$tmp/build.log"
! grep -Fq 'Packages in ' "$tmp/build.log"
(cd -- "$out" && sha256sum --strict -c "$tmp/before.sha256")
archives=("$out"/*.tar.gz)
[[ "${#archives[@]}" -eq "${#apps[@]}" ]]
[[ -z "$(find "$tmp/staging" -mindepth 1 -print -quit)" ]]
bash "$repo/scripts/package-nextcloud.sh" "$out"
for app in "${apps[@]}"; do
 bash "$repo/scripts/verify-nextcloud-package.sh" "$out/$app.tar.gz" "$app"
 [[ "$(tar -xOzf "$out/$app.tar.gz" "$app/LICENSE")" == 'changed synthetic license' ]]
done
echo 'Failed asset generation preserves all five candidates; explicit retry publishes them.'

# A tar failure on the fifth application must not publish the four candidates
# that already passed verification. Exercise the later stage independently.
(cd -- "$out" && sha256sum ./*.tar.gz > "$tmp/before-tar.sha256")
printf 'license after archive retry\n' > "$repo/LICENSE"
mkdir -p "$tmp/tools"
real_tar="$(command -v tar)"
cat > "$tmp/tools/tar" <<'STUB'
#!/usr/bin/env bash
set -euo pipefail
if [[ $# -eq 5 && "$1" == -C && "$3" == -czf ]]; then
 printf '%s\n' "$5" >> "$TAR_TRACE"
 if [[ "$5" == nextcloud_exercise_atlas ]]; then
  printf '%s\n' 'synthetic partial archive' > "$4"
  printf '%s\n' 'synthetic fifth archive failure' >&2
  exit 29
 fi
fi
exec "$REAL_TAR" "$@"
STUB
chmod +x "$tmp/tools/tar"
status=0
PATH="$tmp/tools:$PATH" REAL_TAR="$real_tar" TAR_TRACE="$tmp/tar.calls" TMPDIR="$tmp/staging" \
 bash "$repo/scripts/package-nextcloud.sh" "$out" > "$tmp/tar.log" 2>&1 || status=$?
[[ "$status" -eq 29 ]]
printf '%s\n' "${apps[@]}" | cmp - "$tmp/tar.calls"
grep -Fxq 'synthetic fifth archive failure' "$tmp/tar.log"
for app in "${apps[@]:0:4}"; do grep -Fxq "Verified package layout: $app" "$tmp/tar.log"; done
! grep -Fq 'Packages in ' "$tmp/tar.log"
(cd -- "$out" && sha256sum --strict -c "$tmp/before-tar.sha256")
archives=("$out"/*.tar.gz)
[[ "${#archives[@]}" -eq "${#apps[@]}" ]]
[[ -z "$(find "$tmp/staging" -mindepth 1 -print -quit)" ]]

bash "$repo/scripts/package-nextcloud.sh" "$out"
for app in "${apps[@]}"; do
 bash "$repo/scripts/verify-nextcloud-package.sh" "$out/$app.tar.gz" "$app"
 [[ "$(tar -xOzf "$out/$app.tar.gz" "$app/LICENSE")" == 'license after archive retry' ]]
done
echo 'Fifth archive failure preserves all five outputs; explicit retry replaces them.'
