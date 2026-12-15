#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Smoke test of locally built, trusted project packages in a disposable container.
set -euo pipefail
if [[ $# -lt 1 || $# -gt 3 || -z "$1" ]]; then
 echo 'Usage: bash scripts/smoke-nextcloud-install.sh PACKAGE_DIR [LOCAL_IMAGE [EXPECTED_VERSION]]' >&2
 exit 2
fi
root="$(cd -- "$(dirname -- "$0")/.." && pwd)"
out="$(cd -- "$1" && pwd)"
image="${2:-nextcloud:27.1.11-apache}"
expected="${3:-27.1.11}"
[[ "$expected" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo 'Expected exact server version' >&2; exit 2; }
command -v docker >/dev/null || { echo 'Docker not installed; installation smoke test not run' >&2; exit 2; }
docker image inspect "$image" >/dev/null || { echo 'Required trusted image not present locally; no automatic pull' >&2; exit 2; }
apps=(nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus)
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
 occ app:disable "$app"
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
cleanup
echo 'PASS: fresh SQLite installation, enable and re-enable on exact server version.'
echo 'Not tested: HTTP routes, user isolation, migration from previous app versions, UI, clinical validation.'
