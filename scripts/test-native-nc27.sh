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
test_http() {
  # Exercise real HTML routes and independent sessions on loopback only.
  occ config:system:set trusted_domains 1 --value=127.0.0.1
  occ group:add physio-clinicians
  occ group:add physio-imaging
  password=$(openssl rand -hex 18)
  for user in clinician colleague imaging; do
    OC_PASS="$password" occ user:add --password-from-env "$user"
  done
  occ group:adduser physio-clinicians clinician
  occ group:adduser physio-clinicians colleague
  occ group:adduser physio-imaging imaging
  port=$(php -r '$s=stream_socket_server("tcp://127.0.0.1:0"); echo explode(":",stream_socket_get_name($s,false))[1];')
  base="http://127.0.0.1:$port/index.php"
  php -d memory_limit=1G -S "127.0.0.1:$port" >"$tmp/server.log" 2>&1 &
  server=$!
  trap 'kill "$server" 2>/dev/null || true; rm -rf -- "$tmp"' EXIT
  login() {
    jar="$tmp/$1.cookies"
    curl -fsS --retry 3 --retry-connrefused -c "$jar" "$base/login" > "$tmp/login"
    token=$(php -r '$d=new DOMDocument(); @$d->loadHTMLFile($argv[1]); echo $d->getElementsByTagName("head")->item(0)->getAttribute("data-requesttoken");' "$tmp/login")
    [[ -n "$token" ]]
    curl -fsS -b "$jar" -c "$jar" --data-urlencode "requesttoken=$token" \
      --data-urlencode "user=$1" --data-urlencode "password=$password" "$base/login" -o /dev/null
  }
  page() {
    local status
    status=$(curl -sS -b "$jar" -D "$tmp/headers" -o "$tmp/page" -w '%{http_code}' "$base/apps/nextcloud_$1/")
    echo "$(basename "$jar") $1 expected $2 received $status"
    [[ "$status" == "$2" ]]
    if [[ "$2" == 200 ]]; then
      grep -Fq "id=\"$3\"" "$tmp/page"
    elif grep -Fq "id=\"$3\"" "$tmp/page"; then
      return 1
    fi
    if [[ "$1" == patients || "$1" == dicomplus ]]; then
      grep -iq '^cache-control:.*no-store' "$tmp/headers"
    fi
  }
  patient_api() {
    local method=$1 expected=$2 suffix=$3 status
    shift 3
    status=$(curl -sS -b "$jar" -D "$tmp/api.headers" -o "$tmp/result" -w '%{http_code}' \
      -X "$method" -H "requesttoken: $csrf" -H 'Content-Type: application/json' \
      -H 'Accept: application/json' "$base/apps/nextcloud_patients/api/v1/patients$suffix" "$@")
    echo "$(basename "$jar") Patients $method expected $expected received $status"
    [[ "$status" == "$expected" ]]
    grep -iq '^cache-control:.*no-store' "$tmp/api.headers"
  }
  open_records() {
    page patients 200 patient-app
    csrf=$(php -r '$d=new DOMDocument(); @$d->loadHTMLFile($argv[1]); echo $d->getElementsByTagName("head")->item(0)->getAttribute("data-requesttoken");' "$tmp/page")
    [[ -n "$csrf" ]]
  }
  assert_record() {
    patient_api GET 200 ''
    php -r '
      $rows=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR);
      if (count($rows)!==1 || $rows[0]["id"]!==$argv[2] ||
          $rows[0]["givenName"]!==$argv[3] || $rows[0]["revision"]!==(int)$argv[4] ||
          $rows[0]["archived"]!==false) exit(1);
    ' "$tmp/result" "$@"
  }
  create_record() {
    patient_api POST 201 '' --data "{\"patient\":{\"givenName\":\"$1\",\"familyName\":\"Synthetic\"}}"
    created=$(php -r 'echo json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR)["id"];' "$tmp/result")
    [[ "$created" =~ ^[a-f0-9]{32}$ ]]
  }
  login clinician
  open_records
  create_record Alpha
  first=$created
  assert_record "$first" Alpha 1
  login colleague
  open_records
  create_record Beta
  assert_record "$created" Beta 1
  change='{"revision":1,"patient":{"givenName":"Gamma","familyName":"Synthetic"}}'
  patient_api PUT 409 "/$first" --data "$change"
  patient_api POST 409 "/$first/archive" --data '{"revision":1}'
  jar="$tmp/clinician.cookies"
  open_records
  assert_record "$first" Alpha 1
  patient_api PUT 200 "/$first" --data "$change"
  patient_api PUT 409 "/$first" --data "$change"
  assert_record "$first" Gamma 2
  page anatomy_atlas 200 anatomy-query
  page exercise_atlas 200 atlas-query
  page physiotherapy 200 physio-app
  page dicomplus 403 dicom-app
  login imaging
  page patients 403 patient-app
  page dicomplus 200 dicom-app
  occ group:removeuser physio-imaging imaging
  page dicomplus 403 dicom-app
  kill "$server"
  trap 'rm -rf -- "$tmp"' EXIT
}
test_http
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
