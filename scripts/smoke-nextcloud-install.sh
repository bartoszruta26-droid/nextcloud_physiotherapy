#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Smoke test of locally built, trusted project packages in a disposable container.
set -euo pipefail
usage='Usage: bash scripts/smoke-nextcloud-install.sh PACKAGE_DIR [LOCAL_IMAGE [EXPECTED_VERSION]]'
if [[ ${1:-} == -h || ${1:-} == --help ]]; then
 if (( $# != 1 )); then
  printf '%s\n' "$usage" >&2
  exit 2
 fi
 printf '%s\n' "$usage" \
  'Runs a disposable SQLite installation with existing project archives and a trusted local image.' \
  'Defaults: nextcloud:27.1.11-apache and expected server version 27.1.11; no automatic image pull.' \
  'Set PHYSIO_REAL_DB_TEST, PHYSIO_REAL_HTTP_TEST or PHYSIO_REAL_RESTART_TEST to 1 to request additional checks.' \
  'Use ./--help or ./-h for a package directory with one of those names.'
 exit 0
fi
if [[ $# -lt 1 || $# -gt 3 || -z "$1" ]]; then
 printf '%s\n' "$usage" >&2
 exit 2
fi
root="$(cd -- "$(dirname -- "$0")/.." && pwd)"
out="$(cd -- "$1" && pwd)"
image="${2:-nextcloud:27.1.11-apache}"
expected="${3:-27.1.11}"
[[ "$expected" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo 'Expected exact server version' >&2; exit 2; }
for mode in "${PHYSIO_REAL_DB_TEST:-0}" "${PHYSIO_REAL_HTTP_TEST:-0}" "${PHYSIO_REAL_RESTART_TEST:-0}"; do
 [[ "$mode" == 0 || "$mode" == 1 ]] || { echo 'Smoke modes must be 0 or 1' >&2; exit 2; }
done
command -v docker >/dev/null || { echo 'Docker not installed; installation smoke test not run' >&2; exit 2; }
docker image inspect "$image" >/dev/null || { echo 'Required trusted image not present locally; no automatic pull' >&2; exit 2; }
apps=(nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus nextcloud_anatomy_atlas nextcloud_exercise_atlas)
for app in "${apps[@]}"; do
 bash "$root/scripts/verify-nextcloud-package.sh" "$out/$app.tar.gz" "$app"
done
cid=''
cleanup(){
 if [[ -z "$cid" ]]; then return 0; fi
 local owned="$cid"
 cid=''
 if ! docker rm -fv "$owned" >/dev/null; then
  echo 'Error: disposable container cleanup failed' >&2
  return 1
 fi
}
trap 'status=$?; cleanup || { if [[ "$status" == 0 ]]; then status=1; fi; }; exit "$status"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
# No network, host mounts, published ports, existing volumes or server credentials.
cid=$(docker run --pull=never -d --network none --user 0:0 --label org.physiotherapy.smoke=true --entrypoint /bin/sleep "$image" infinity)
docker exec "$cid" sh -ec 'test -f /usr/src/nextcloud/occ; test ! -f /var/www/html/config/config.php; cp -a /usr/src/nextcloud/. /var/www/html/; chown -R www-data:www-data /var/www/html'
occ(){ docker exec -u www-data -w /var/www/html "$cid" php occ "$@"; }
# Generated credential exists only for this disposable fixture.
password=$(docker exec "$cid" php -r 'echo bin2hex(random_bytes(24));')
occ maintenance:install --database sqlite --admin-user smoke_admin --admin-pass "$password"
unset password
occ config:system:set appstoreenabled --type=boolean --value=false
status=$(occ status --output=json)
printf '%s\n' "$status" | docker exec -i "$cid" php -r '$s=json_decode(stream_get_contents(STDIN),true,512,JSON_THROW_ON_ERROR);if(($s["installed"]??false)!==true||($s["versionstring"]??"")!==$argv[1]){fwrite(STDERR,"Unexpected installation/version\n");exit(1);}echo "Server ".$s["versionstring"]." installed\n";' "$expected"
for app in "${apps[@]}"; do
 docker cp "$out/$app.tar.gz" "$cid:/tmp/$app.tar.gz"
 docker exec "$cid" sh -ec 'test ! -e "/var/www/html/apps/$1"; tar -xzf "/tmp/$1.tar.gz" -C /var/www/html/apps --no-same-owner; chown -R www-data:www-data "/var/www/html/apps/$1"; rm "/tmp/$1.tar.gz"' sh "$app"
 occ app:enable "$app"
done
check_enabled(){
 occ app:list --output=json | docker exec -i "$cid" php -r '$s=json_decode(stream_get_contents(STDIN),true,512,JSON_THROW_ON_ERROR);foreach(array_slice($argv,1) as $id){if(!isset($s["enabled"][$id])){fwrite(STDERR,"Not enabled: ".$id."\n");exit(1);}echo $id." ".$s["enabled"][$id]." enabled\n";}' "${apps[@]}"
}
check_enabled
for app in "${apps[@]}"; do
 occ app:disable "$app" || {
  disable_status=$?
  printf 'Error: could not disable application in disposable container: %s (exit %s)\n' "$app" "$disable_status" >&2
  exit "$disable_status"
 }
 occ app:enable "$app"
done
check_enabled
if [[ "${PHYSIO_REAL_DB_TEST:-0}" == 1 ]]; then
 # The Nextcloud bootstrap expects SCRIPT_FILENAME inside its server root.
 # The container has no HTTP service and is removed after this fixture.
 echo 'Starting disposable patient database lifecycle'
 docker cp "$root/tests/nextcloud-real-patient-lifecycle.php" "$cid:/var/www/html/physio-smoke-fixture.php"
 result=$(docker exec -u www-data -w /var/www/html -e PHYSIO_DISPOSABLE_SMOKE=1 "$cid" php /var/www/html/physio-smoke-fixture.php /var/www/html)
 printf '%s\n' "$result"
 if ! grep -Fxq 'PASS disposable full database lifecycle' <<< "$result"; then
  echo 'Error: patient lifecycle did not reach completion' >&2
  exit 1
 fi
 docker exec "$cid" rm -- /var/www/html/physio-smoke-fixture.php
fi
if [[ "${PHYSIO_REAL_RESTART_TEST:-0}" == 1 ]]; then
 docker cp "$root/tests/nextcloud-real-restart.php" "$cid:/var/www/html/physio-restart-fixture.php"
 restart_fixture(){ docker exec -u www-data -w /var/www/html -e PHYSIO_DISPOSABLE_SMOKE=1 "$cid" php /var/www/html/physio-restart-fixture.php "$1"; }
 seeded=$(restart_fixture seed)
 printf '%s\n' "$seeded"
 grep -Fxq 'PASS restart fixture seeded' <<< "$seeded"
 docker restart "$cid" >/dev/null
 check_enabled
 verified=$(restart_fixture verify)
 printf '%s\n' "$verified"
 grep -Fxq 'PASS restart fixture verified' <<< "$verified"
 docker exec "$cid" rm -- /var/www/html/physio-restart-fixture.php
fi
if [[ "${PHYSIO_REAL_HTTP_TEST:-0}" == 1 ]]; then
 # Only inside the disposable network-none container; no published ports.
 occ config:system:set trusted_domains 0 --value=localhost
 docker exec "$cid" apache2ctl -k start
 docker exec "$cid" php -r '
 $url="http://localhost/status.php";
 $body=false;
 for($i=0;$i<20;$i++){
  $body=@file_get_contents($url,false,stream_context_create(["http"=>["timeout"=>2,"follow_location"=>0]]));
  if($body!==false)break;
  usleep(250000);
 }
 if($body===false)throw new RuntimeException("Local HTTP status unavailable");
 $s=json_decode($body,true,512,JSON_THROW_ON_ERROR);
 if(($s["installed"]??false)!==true||($s["maintenance"]??true)!==false||($s["versionstring"]??"")!==$argv[1])throw new RuntimeException("Unexpected HTTP status");
 echo "PASS local HTTP status\n";
 $body=file_get_contents("http://localhost/index.php/login",false,stream_context_create(["http"=>["timeout"=>10,"follow_location"=>0]]));
 if($body===false||!preg_match("~^HTTP/\\S+ 200(?: |$)~",$http_response_header[0]??"")||stripos($body,"login")===false)throw new RuntimeException("Login page unavailable");
 echo "PASS local HTTP login page\n";
 ' "$expected"
fi
cleanup
echo 'PASS: fresh SQLite installation, enable and re-enable on exact server version.'
if [[ "${PHYSIO_REAL_DB_TEST:-0}" == 1 ]]; then
 echo 'Coverage: disposable database lifecycle executed.'
else
 echo 'Coverage: database lifecycle not requested.'
fi
if [[ "${PHYSIO_REAL_HTTP_TEST:-0}" == 1 ]]; then
 echo 'Coverage: local HTTP status and login page executed.'
else
 echo 'Coverage: local HTTP status and login page not requested.'
fi
if [[ "${PHYSIO_REAL_RESTART_TEST:-0}" == 1 ]]; then
 echo 'Coverage: synthetic data persistence across container restart executed.'
else
 echo 'Coverage: restart persistence not requested.'
fi
echo 'Not tested: authenticated application API, user isolation, migration from previous app versions, UI, clinical validation.'
