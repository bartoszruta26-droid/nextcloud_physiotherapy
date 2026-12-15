#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Exercise shell control flow only. Never invoke a real Docker daemon.
set -euo pipefail
root="$(cd -- "$(dirname -- "$0")/.." && pwd)"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
mkdir -p "$tmp/bin" "$tmp/packages" "$tmp/tree"
apps=(nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus)
for app in "${apps[@]}"; do
 d="$tmp/tree/$app"
 mkdir -p "$d/appinfo" "$d/lib/AppInfo" "$d/templates"
 printf '<info><id>%s</id></info>\n' "$app" > "$d/appinfo/info.xml"
 touch "$d/appinfo/routes.php" "$d/lib/AppInfo/Application.php" "$d/templates/main.php" "$d/LICENSE"
 if [[ "$app" == nextcloud_dicomplus ]]; then
  mkdir -p "$d/js/vendor"
  touch "$d/js/vendor/dicomParser.min.js" "$d/js/vendor/dicom-parser.LICENSE"
 fi
 tar -C "$tmp/tree" -czf "$tmp/packages/$app.tar.gz" "$app"
done
cat > "$tmp/bin/docker" <<'MOCK'
#!/usr/bin/env bash
set -euo pipefail
printf '%s\n' "$*" >> "$MOCK_LOG"
case "$1" in
 image) [[ "${MOCK_MODE:-}" != missing ]];;
 run)
  [[ " $* " == *' --network none '* && " $* " == *' --pull=never '* ]]
  [[ " $* " != *' --privileged '* && " $* " != *' --volume '* && " $* " != *' --publish '* ]]
  echo synthetic-container;;
 rm) [[ "$*" == 'rm -fv synthetic-container' ]]; [[ "${MOCK_MODE:-}" != fail-cleanup ]];;
 restart) [[ "$*" == "restart synthetic-container" && "${MOCK_MODE:-}" != fail-restart ]];;
 cp) [[ "$3" == synthetic-container:/tmp/* || "$3" == synthetic-container:/var/www/html/physio-smoke-fixture.php || "$3" == synthetic-container:/var/www/html/physio-restart-fixture.php ]];;
 exec)
  shift
  if [[ "$1" == -i ]]; then
   shift; [[ "$1" == synthetic-container ]]; shift
   # Only execute the JSON verification PHP expression, never shell commands.
   [[ "$1" == php && "$2" == -r ]]; exec "$@"
  elif [[ "$*" == '-u www-data -w /var/www/html -e PHYSIO_DISPOSABLE_SMOKE=1 synthetic-container php /var/www/html/physio-smoke-fixture.php /var/www/html' ]]; then
   case "${MOCK_MODE:-}" in
    fixture-silent) :;;
    fixture-error) exit 7;;
    *) echo 'PASS disposable full database lifecycle';;
   esac
  elif [[ "$*" == '-u www-data -w /var/www/html -e PHYSIO_DISPOSABLE_SMOKE=1 synthetic-container php /var/www/html/physio-restart-fixture.php seed' ]]; then
   if [[ "${MOCK_MODE:-}" != seed-silent ]]; then echo 'PASS restart fixture seeded'; fi
  elif [[ "$*" == '-u www-data -w /var/www/html -e PHYSIO_DISPOSABLE_SMOKE=1 synthetic-container php /var/www/html/physio-restart-fixture.php verify' ]]; then
   if [[ "${MOCK_MODE:-}" != verify-silent ]]; then echo 'PASS restart fixture verified'; fi
  elif [[ "$1" == -u ]]; then
   [[ "$2" == www-data && "$3" == -w && "$4" == /var/www/html && "$5" == synthetic-container && "$6" == php && "$7" == occ ]]
   shift 7
   case "$1" in
    status) if [[ "${MOCK_MODE:-}" == wrong-version ]]; then echo '{"installed":true,"versionstring":"27.1.10"}'; else echo '{"installed":true,"versionstring":"27.1.11"}'; fi;;
    app:list)
     checks=$(grep -c ' app:list ' "$MOCK_LOG")
     if [[ "${MOCK_MODE:-}" == missing-enabled ]] || [[ "${MOCK_MODE:-}" == missing-reenabled && "$checks" == 2 ]] || [[ "${MOCK_MODE:-}" == missing-after-restart && "$checks" == 3 ]]; then
      echo '{"enabled":{"nextcloud_physiotherapy":"0.6.0","nextcloud_patients":"0.3.0"},"disabled":{"nextcloud_dicomplus":"0.1.0"}}'
     else
      echo '{"enabled":{"nextcloud_physiotherapy":"0.6.0","nextcloud_patients":"0.3.0","nextcloud_dicomplus":"0.1.0"}}'
     fi;;
    app:enable) [[ "${MOCK_MODE:-}" != fail-enable ]];;
    maintenance:install|config:system:set|app:disable) :;;
    *) exit 91;;
   esac
  else
   [[ "$1" == synthetic-container ]]; shift
   case "$1" in php) echo fixture-password;; sh) :;; rm) [[ "$*" == 'rm -- /var/www/html/physio-smoke-fixture.php' || "$*" == 'rm -- /var/www/html/physio-restart-fixture.php' ]];; *) exit 92;; esac
  fi;;
 *) exit 93;;
esac
MOCK
chmod +x "$tmp/bin/docker"
export PATH="$tmp/bin:$PATH" MOCK_LOG="$tmp/commands"
script="$root/scripts/smoke-nextcloud-install.sh"
bash -n "$script"
run(){ : > "$MOCK_LOG"; MOCK_MODE="$1" bash "$script" "$tmp/packages" > "$tmp/output" 2>&1; }
run success
grep -Fq 'PASS: fresh SQLite installation' "$tmp/output"
[[ $(grep -c ' app:enable ' "$MOCK_LOG") == 6 ]]
[[ $(grep -c ' app:disable ' "$MOCK_LOG") == 3 ]]
grep -Fxq 'rm -fv synthetic-container' "$MOCK_LOG"
for mode in wrong-version fail-enable; do
 if run "$mode"; then echo "Unexpected success: $mode" >&2; exit 1; fi
 grep -Fxq 'rm -fv synthetic-container' "$MOCK_LOG"
 if grep -Fq 'PASS:' "$tmp/output"; then exit 1; fi
done
for mode in missing-enabled missing-reenabled; do
 if run "$mode"; then echo "Inactive app accepted: $mode" >&2; exit 1; fi
 grep -Fq 'Not enabled: nextcloud_dicomplus' "$tmp/output"
 grep -Fxq 'rm -fv synthetic-container' "$MOCK_LOG"
 if grep -Fq 'PASS:' "$tmp/output"; then exit 1; fi
 if [[ "$mode" == missing-enabled ]]; then
  [[ $(grep -c ' app:list ' "$MOCK_LOG") == 1 ]]
  if grep -q ' app:disable ' "$MOCK_LOG"; then exit 1; fi
 else
  [[ $(grep -c ' app:list ' "$MOCK_LOG") == 2 ]]
  [[ $(grep -c ' app:disable ' "$MOCK_LOG") == 3 ]]
 fi
done
if run missing; then echo 'Missing image accepted' >&2; exit 1; fi
if grep -q '^run ' "$MOCK_LOG"; then echo 'Container started with missing image' >&2; exit 1; fi
echo 'Smoke script control flow: success, wrong version, failed enable, inactive app before/after re-enable, missing image OK (mock only)'

if run fail-cleanup; then echo 'Cleanup failure accepted' >&2; exit 1; fi
grep -Fq 'Error: disposable container cleanup failed' "$tmp/output"
if grep -Fq 'PASS:' "$tmp/output"; then exit 1; fi
[[ $(grep -c '^rm -fv synthetic-container$' "$MOCK_LOG") == 1 ]]
echo 'Cleanup failure prevents PASS and returns nonzero (mock only)'

# The opt-in fixture must prove completion, not just return zero.
PHYSIO_REAL_DB_TEST=1 run fixture-success
grep -Fxq 'PASS disposable full database lifecycle' "$tmp/output"
grep -Fq 'PASS: fresh SQLite installation' "$tmp/output"
grep -Fxq 'exec synthetic-container rm -- /var/www/html/physio-smoke-fixture.php' "$MOCK_LOG"
for mode in fixture-silent fixture-error; do
 if PHYSIO_REAL_DB_TEST=1 run "$mode"; then echo "Fixture failure accepted: $mode" >&2; exit 1; fi
 if grep -Fq 'PASS: fresh SQLite installation' "$tmp/output"; then exit 1; fi
 grep -Fxq 'rm -fv synthetic-container' "$MOCK_LOG"
done
echo 'Opt-in fixture completion and failure checked with mock Docker.'

run success
grep -Fxq 'Coverage: database lifecycle not requested.' "$tmp/output"
grep -Fxq 'Coverage: local HTTP status and login page not requested.' "$tmp/output"
PHYSIO_REAL_DB_TEST=1 run fixture-success
grep -Fxq 'Coverage: disposable database lifecycle executed.' "$tmp/output"
grep -Fxq 'Coverage: local HTTP status and login page not requested.' "$tmp/output"
echo 'Final coverage reflects selected smoke modes (mock only).'

PHYSIO_REAL_RESTART_TEST=1 run restart-success
grep -Fxq 'PASS restart fixture seeded' "$tmp/output"
grep -Fxq 'PASS restart fixture verified' "$tmp/output"
grep -Fxq 'Coverage: synthetic data persistence across container restart executed.' "$tmp/output"
[[ $(grep -c '^restart synthetic-container$' "$MOCK_LOG") == 1 ]]
[[ $(grep -c ' app:list ' "$MOCK_LOG") == 3 ]]
grep -Fxq 'exec synthetic-container rm -- /var/www/html/physio-restart-fixture.php' "$MOCK_LOG"
for mode in seed-silent fail-restart verify-silent; do
 if PHYSIO_REAL_RESTART_TEST=1 run "$mode"; then echo "Restart fixture failure accepted: $mode" >&2; exit 1; fi
 if grep -Fq 'PASS: fresh SQLite installation' "$tmp/output"; then exit 1; fi
 grep -Fxq 'rm -fv synthetic-container' "$MOCK_LOG"
 if [[ "$mode" == seed-silent ]]; then
  if grep -q '^restart ' "$MOCK_LOG"; then exit 1; fi
 fi
done
echo 'Restart completion, failure and cleanup checked with mock Docker.'

# A missing app after restart must stop before executing the verification fixture.
if PHYSIO_REAL_RESTART_TEST=1 run missing-after-restart; then echo 'Missing app after restart accepted' >&2; exit 1; fi
grep -Fq 'Not enabled: nextcloud_dicomplus' "$tmp/output"
grep -Fxq 'rm -fv synthetic-container' "$MOCK_LOG"
if grep -Fq 'physio-restart-fixture.php verify' "$MOCK_LOG"; then exit 1; fi
if grep -Fq 'PASS: fresh SQLite installation' "$tmp/output"; then exit 1; fi
echo 'Restart activation failure blocks verification and cleans the fixture container.'
