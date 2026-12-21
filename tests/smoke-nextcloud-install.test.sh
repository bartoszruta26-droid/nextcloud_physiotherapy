#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Exercise shell control flow only. Never invoke a real Docker daemon.
set -euo pipefail
root="$(cd -- "$(dirname -- "$0")/.." && pwd)"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
mkdir -p "$tmp/bin" "$tmp/packages" "$tmp/tree"
apps=(nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus nextcloud_anatomy_atlas nextcloud_exercise_atlas)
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
     missing=''
     case "${MOCK_MODE:-}" in
      missing-enabled) missing=nextcloud_dicomplus;;
      missing-reenabled) if [[ "$checks" == 2 ]]; then missing=nextcloud_dicomplus; fi;;
      missing-after-restart) if [[ "$checks" == 3 ]]; then missing=nextcloud_dicomplus; fi;;
      missing-anatomy-atlas) missing=nextcloud_anatomy_atlas;;
      missing-exercise-atlas-reenabled) if [[ "$checks" == 2 ]]; then missing=nextcloud_exercise_atlas; fi;;
     esac
     enabled=''
     for app in nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus nextcloud_anatomy_atlas nextcloud_exercise_atlas; do
      if [[ "$app" != "$missing" ]]; then enabled+="${enabled:+,}\"$app\":\"0.0.0\""; fi
     done
     printf '{"enabled":{%s}}\n' "$enabled";;
    app:enable) [[ "${MOCK_MODE:-}" != fail-enable ]];;
    maintenance:install|config:system:set|app:disable) :;;
    *) exit 91;;
   esac
  else
   [[ "$1" == synthetic-container ]]; shift
   case "$1" in
    apache2ctl) [[ "$*" == 'apache2ctl -k start' && "${MOCK_MODE:-}" != fail-http-start ]] || exit 17;;
    php)
     if [[ "${2:-}" == -r && "${3:-}" == *'PASS local HTTP status'* ]]; then
      [[ "$#" == 4 && "$4" == 27.1.11 ]] || exit 92
      case "${MOCK_MODE:-}" in
       fail-http-status) printf '%s\n' 'Mock HTTP status failed' >&2; exit 19;;
       fail-http-login) printf '%s\n' 'PASS local HTTP status'; printf '%s\n' 'Mock HTTP login failed' >&2; exit 23;;
       *) printf '%s\n' 'PASS local HTTP status' 'PASS local HTTP login page';;
      esac
     else
      echo fixture-password
     fi;;
    sh) :;;
    rm) [[ "$*" == 'rm -- /var/www/html/physio-smoke-fixture.php' || "$*" == 'rm -- /var/www/html/physio-restart-fixture.php' ]];;
    *) exit 92;;
   esac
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
[[ $(grep -c ' app:enable ' "$MOCK_LOG") == 10 ]]
[[ $(grep -c ' app:disable ' "$MOCK_LOG") == 5 ]]
for app in "${apps[@]}"; do
 grep -Fxq "cp $tmp/packages/$app.tar.gz synthetic-container:/tmp/$app.tar.gz" "$MOCK_LOG"
 [[ $(grep -Fxc "exec -u www-data -w /var/www/html synthetic-container php occ app:enable $app" "$MOCK_LOG") == 2 ]]
 grep -Fxq "exec -u www-data -w /var/www/html synthetic-container php occ app:disable $app" "$MOCK_LOG"
done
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
  [[ $(grep -c ' app:disable ' "$MOCK_LOG") == 5 ]]
 fi
done
for fixture in missing-anatomy-atlas:nextcloud_anatomy_atlas:1 missing-exercise-atlas-reenabled:nextcloud_exercise_atlas:2; do
 IFS=: read -r mode app checks <<< "$fixture"
 if run "$mode"; then echo "Inactive atlas accepted: $app" >&2; exit 1; fi
 grep -Fxq "Not enabled: $app" "$tmp/output"
 [[ $(grep -c ' app:list ' "$MOCK_LOG") == "$checks" ]]
 grep -Fxq 'rm -fv synthetic-container' "$MOCK_LOG"
 if grep -Fq 'PASS:' "$tmp/output"; then exit 1; fi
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

# Exercise separate outcomes of the opt-in HTTP mode. The stub returns
# outcomes only; it never starts Apache or runs the embedded HTTP probe.
PHYSIO_REAL_HTTP_TEST=1 run http-success
grep -Fxq 'PASS local HTTP status' "$tmp/output"
grep -Fxq 'PASS local HTTP login page' "$tmp/output"
grep -Fxq 'Coverage: local HTTP status and login page executed.' "$tmp/output"
grep -Fxq 'exec synthetic-container apache2ctl -k start' "$MOCK_LOG"
grep -Fxq 'rm -fv synthetic-container' "$MOCK_LOG"

for pair in fail-http-start:17 fail-http-status:19 fail-http-login:23; do
 IFS=: read -r mode expected_status <<< "$pair"
 status=0
 PHYSIO_REAL_HTTP_TEST=1 run "$mode" || status=$?
 [[ "$status" == "$expected_status" ]]
 [[ $(grep -Fxc 'rm -fv synthetic-container' "$MOCK_LOG") == 1 ]]
 if grep -Fq 'PASS: fresh SQLite installation' "$tmp/output"; then exit 1; fi
 if grep -Fq 'Coverage: local HTTP status and login page executed.' "$tmp/output"; then exit 1; fi
 if [[ "$mode" == fail-http-start ]]; then
  if grep -Fq 'PASS local HTTP status' "$MOCK_LOG"; then exit 1; fi
 elif [[ "$mode" == fail-http-login ]]; then
  grep -Fxq 'PASS local HTTP status' "$tmp/output"
  if grep -Fxq 'PASS local HTTP login page' "$tmp/output"; then exit 1; fi
 fi
done
echo 'HTTP opt-in: success and three distinct cleanup paths (mock only).'
