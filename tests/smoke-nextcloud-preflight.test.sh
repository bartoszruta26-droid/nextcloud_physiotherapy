#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Verify the preflight ordering with fixture archives and no Docker daemon.
set -euo pipefail
root="$(cd -- "$(dirname -- "$0")/.." && pwd -P)"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
packages="$tmp/paczki próbne"
mkdir -p "$tmp/bin" "$packages" "$tmp/tree"
for app in nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus; do
 d="$tmp/tree/$app"
 mkdir -p "$d"/{appinfo,lib/AppInfo,templates,js/vendor}
 printf '<info><id>%s</id></info>\n' "$app" > "$d/appinfo/info.xml"
 touch "$d/appinfo/routes.php" "$d/lib/AppInfo/Application.php" "$d/templates/main.php" "$d/LICENSE"
 touch "$d/js/vendor/dicomParser.min.js" "$d/js/vendor/dicom-parser.LICENSE"
 tar -C "$tmp/tree" -czf "$packages/$app.tar.gz" "$app"
done
cat > "$tmp/bin/docker" <<'FIXTURE'
#!/usr/bin/env bash
printf '%s\n' "$1" >> "$MOCK_LOG"
if [[ "$1" == image && "$2" == inspect ]]; then exit 0; fi
# Even the valid control never reaches a real container.
exit 73
FIXTURE
chmod +x "$tmp/bin/docker"
export PATH="$tmp/bin:$PATH" MOCK_LOG="$tmp/commands"
script="$root/scripts/smoke-nextcloud-install.sh"
control=0
bash "$script" "$packages" > "$tmp/control" 2>&1 || control=$?
[[ "$control" == 73 ]]
[[ "$(cat "$MOCK_LOG")" == $'image\nrun' ]]
app=nextcloud_dicomplus
printf '<info><id>wrong_fixture</id></info>\n' > "$tmp/tree/$app/appinfo/info.xml"
tar -C "$tmp/tree" -czf "$packages/$app.tar.gz" "$app"
: > "$MOCK_LOG"
if bash "$script" "$packages" > "$tmp/failure" 2>&1; then exit 1; fi
[[ "$(cat "$MOCK_LOG")" == image ]]
grep -Fq 'Mismatched application ID' "$tmp/failure"
if grep -Fq 'PASS:' "$tmp/failure"; then exit 1; fi
echo 'Preflight handles a package directory with spaces and Polish text; invalid third package still stops before creation (mock only).'

: > "$MOCK_LOG"
status=0
bash "$script" "" > "$tmp/empty" 2>&1 || status=$?
[[ "$status" == 2 ]]
[[ ! -s "$MOCK_LOG" ]]
grep -Fxq 'Usage: bash scripts/smoke-nextcloud-install.sh PACKAGE_DIR [LOCAL_IMAGE [EXPECTED_VERSION]]' "$tmp/empty"
echo 'Empty package directory rejected before Docker calls.'

# Misspelled opt-in flags must not silently skip requested coverage.
for flag in PHYSIO_REAL_DB_TEST PHYSIO_REAL_HTTP_TEST PHYSIO_REAL_RESTART_TEST; do
 : > "$MOCK_LOG"
 status=0
 env "$flag=yes" bash "$script" "$packages" > "$tmp/mode" 2>&1 || status=$?
 [[ "$status" == 2 ]]
 [[ ! -s "$MOCK_LOG" ]]
 grep -Fxq 'Smoke modes must be 0 or 1' "$tmp/mode"
done
echo 'Invalid test modes rejected before Docker calls.'
