#!/usr/bin/env bash
# Run as an unprivileged user. SQLite by default. Server databases require a fresh CI runner.
set -euo pipefail
unset CDPATH
root=$(cd "$(dirname "$0")/.." && pwd)
[[ $EUID != 0 ]] || { echo "Run without root privileges" >&2; exit 2; }
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
cd "$tmp"
archive=nextcloud-27.1.11.tar.bz2
for file in "$archive" "$archive.sha256"; do
  curl -fsSL --retry 3 "https://download.nextcloud.com/server/releases/$file" -o "$file"
done
digest=$(awk 'NR==1 {print $1}' "$archive.sha256")
[[ $digest =~ ^[[:xdigit:]]{64}$ ]]
printf '%s  %s\n' "$digest" "$archive" | sha256sum -c -
tar -xjf "$archive"
bash "$root/scripts/package-nextcloud.sh" "$tmp/packages"
cd nextcloud
occ() { php -d memory_limit=1G occ "$@"; }
engine=${1:-sqlite}
args=(--database "$engine" --database-name owncloud)
case "$engine" in
  sqlite) ;;
  pgsql|mysql)
    [[ ${GITHUB_ACTIONS:-} == true && ${RUNNER_ENVIRONMENT:-} == github-hosted ]]
    args+=(--database-host 127.0.0.1 --database-user nc_test --database-pass "${NC_TEST_PASSWORD:?}")
    ;;
  *) exit 2 ;;
esac
occ maintenance:install "${args[@]}" --admin-user testadmin --admin-pass "$(openssl rand -hex 24)"
driver=$(occ config:system:get dbtype)
echo "Requested $engine, configured $driver"
[[ "$driver" == "$engine" || ( "$engine" == sqlite && "$driver" == sqlite3 ) ]]
occ status --output=json | php -r '
$s=json_decode(stream_get_contents(STDIN),true,512,JSON_THROW_ON_ERROR);
if (!$s["installed"] || $s["versionstring"] !== "27.1.11" || $s["needsDbUpgrade"]) exit(1);'
apps=(nextcloud_patients nextcloud_anatomy_atlas nextcloud_exercise_atlas nextcloud_dicomplus nextcloud_physiotherapy)
check_enabled() {
  occ app:list --output=json | php -r '
  $enabled=json_decode(stream_get_contents(STDIN),true,512,JSON_THROW_ON_ERROR)["enabled"];
  foreach (array_slice($argv,1) as $id) {
    $expected=(string)simplexml_load_file("apps/$id/appinfo/info.xml")->version;
    if (!$expected || ($enabled[$id] ?? null) !== $expected) {
      fwrite(STDERR,"Unexpected installed version for $id\n"); exit(1);
    }
    echo "$id $expected OK\n";
  }' "$@"
}
for app in "${apps[@]}"; do
  tar -xzf "$tmp/packages/$app.tar.gz" -C apps
  occ app:enable "$app"
  check_enabled "$app"
  occ app:disable "$app"
done
for app in "${apps[@]}"; do occ app:enable "$app"; done
check_enabled "${apps[@]}"
if [[ "$engine" == sqlite ]]; then
php -r 'if (!is_file("data/owncloud.db")) exit(1);
$db=new PDO("sqlite:data/owncloud.db");
if ($db->query("PRAGMA integrity_check")->fetchColumn() !== "ok") exit(1);'
fi
for ((i=${#apps[@]}-1;i>=0;i--)); do
  app=${apps[i]}
  occ app:remove "$app"
  [[ ! -e "apps/$app" ]]
done
occ status
