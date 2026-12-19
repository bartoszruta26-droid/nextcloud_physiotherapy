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
  start_server() {
    php -d memory_limit=1G -S "127.0.0.1:$port" >>"$tmp/server.log" 2>&1 &
    server=$!
    curl -fsS --retry 4 --retry-connrefused "http://127.0.0.1:$port/status.php" -o /dev/null
  }
  start_server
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
  physio_api() {
    local status
    status=$(curl -sS -b "$jar" -o "$tmp/result" -w '%{http_code}' -X "$1" \
      -H "requesttoken: $csrf" -H 'Content-Type: application/json' -H 'Accept: application/json' \
      --data "$4" "$base/apps/nextcloud_physiotherapy/api/v1/$2")
    echo "Physiotherapy $1 ${2%%/*} expected $3 received $status"
    [[ "$status" == "$3" ]]
  }
  result_id() {
    php -r '$id=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR)["id"];
      if (!preg_match("/^[a-f0-9]{32}$/D",$id)) exit(1); echo $id;' "$tmp/result"
  }
  recommend() {
    local payload
    printf -v payload '{"revision":%d,"entry":{"kind":"recommendation","eventDate":"2024-01-01","body":"Synthetic","details":{"homeExercises":"Fixture"},"sourcePlans":["%s:%d"]}}' "$2" "$plan_id" "$3"
    patient_api POST "$4" "/$1/medical" --data "$payload"
  }
  physio_api POST exercises 201 '{"exercise":{"title":"Fixture","category":"rehabilitation"}}'
  exercise_id=$(result_id)
  printf -v plan '{"title":"Synthetic","items":[{"exerciseId":"%s","sets":1}]}' "$exercise_id"
  physio_api POST plans 201 "{\"plan\":$plan}"
  plan_id=$(result_id)
  physio_api PUT "plans/$plan_id" 200 "{\"revision\":1,\"plan\":$plan}"
  physio_api PUT "plans/$plan_id" 409 "{\"revision\":1,\"plan\":$plan}"
  # Exercise the actual Files backend with a reviewed synthetic plan.
  local preview_request export_request review_hash export_name export_dav denied
  # Chart programs are independent of grants and retain immutable versions.
  printf -v chart_request '{"source":"%s","revision":2,"title":"Individual"}' "$plan_id"
  physio_api POST "patients/$created/programs" 404 "$chart_request"
  physio_api POST "patients/$first/programs" 404 "${chart_request/\"revision\":2/\"revision\":1}"
  physio_api POST "patients/$first/programs" 201 "$chart_request"
  chart_plan=$(result_id)
  [[ "$chart_plan" != "$plan_id" ]]
  physio_api GET plans 200 '{}'
  php -r '
    $plans=array_column(json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR),null,"id");
    $url=$plans[$argv[2]]["chartUrl"]??"";
    if(!str_ends_with($url,"#chart-program-".$argv[2])||str_contains($url,$argv[3])||isset($plans[$argv[4]]["chartUrl"]))exit(1);
  ' "$tmp/result" "$chart_plan" "$first" "$plan_id"
  patient_api GET 200 "/program/$chart_plan"
  php -r '
    $r=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR);
    if($r["id"]!==$argv[2]||$r["givenName"]!=="Gamma"||count($r)!==5)exit(1);
  ' "$tmp/result" "$first"
  patient_api GET 404 "/program/$plan_id"
  jar="$tmp/colleague.cookies"
  open_records
  patient_api GET 404 "/program/$chart_plan"
  jar="$tmp/clinician.cookies"
  open_records
  # Check that a linked recipient's session reaches only the owning chart.
  physio_api POST plan-grants 201 "{\"planId\":\"$chart_plan\",\"recipient\":\"colleague\",\"days\":1,\"revision\":1}"
  report_grant=$(result_id)
  physio_api POST "patients/$first/plans" 201 "{\"grantId\":\"$report_grant\",\"confirmedRecipient\":\"colleague\"}"
  jar="$tmp/colleague.cookies"
  open_records
  printf -v report_session '{"requestId":"80000000000000000000000000000009","session":{"revision":1,"status":"completed","painBefore":4,"painAfter":0,"comment":"Private fixture","items":[{"index":0,"exerciseId":"%s","completed":true,"repetitions":9,"difficulty":0}]}}' "$exercise_id"
  physio_api POST "plan-grants/$report_grant/sessions" 200 "$report_session"
  physio_api POST "plan-grants/$report_grant/sessions" 200 "$report_session"
  report_url="patients/$first/sessions/period?period=month&date=$(date -u +%F)&zone=UTC"
  physio_api GET "$report_url" 200 '{}'
  php -r 'if(json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR)["sessions"]!==0)exit(1);' "$tmp/result"
  jar="$tmp/clinician.cookies"
  open_records
  physio_api GET "$report_url" 200 '{}'
  php -r '$raw=file_get_contents($argv[1]);$r=json_decode($raw,true,512,JSON_THROW_ON_ERROR);
    if($r["sessions"]!==1 || $r["completed"]!==1 || $r["repetitions"]!==9 ||
      $r["meanPainChange"]!=-4 || $r["difficultyEntries"]!==1 || str_contains($raw,"Private fixture"))exit(1);' "$tmp/result"
  physio_api DELETE "plan-grants/$report_grant" 200 '{}'
  physio_api PUT "plans/$chart_plan" 200 "{\"revision\":1,\"plan\":$plan}"
  physio_api PUT "plans/$chart_plan" 409 "{\"revision\":1,\"plan\":$plan}"
  physio_api DELETE "plans/$chart_plan" 200 '{}'
  patient_api GET 404 "/program/$chart_plan"
  physio_api GET "patients/$first/sessions/period?period=week&date=2001-03-25&zone=Europe%2FWarsaw" 200 '{}'
  php -r '$report=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR);
    if(count($report["days"])!==7 || $report["sessions"]!==0 || $report["meanPainChange"]!==null) exit(1);' "$tmp/result"
  physio_api GET "patients/$first/sessions/period?period=month&date=2026-02-30&zone=UTC" 400 '{}'
  physio_api GET "patients/$first/programs" 200 '{}'
  php -r '
    $rows=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR)["items"];
    if(count($rows)!==2 || array_map("intval",array_column($rows,"revision"))!==[2,1]
      || array_column($rows,"plan_id")!==[$argv[2],$argv[2]]
      || $rows[1]["plan"]["title"]!=="Individual" || $rows[0]["plan"]["title"]!=="Synthetic") exit(1);
  ' "$tmp/result" "$chart_plan"
  physio_api GET "patients/$created/programs" 200 '{}'
  php -r 'if(json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR)["items"]!==[]) exit(1);' "$tmp/result"
  # Transfer a new synthetic program without sharing either patient record.
  physio_api POST "patients/$first/programs" 201 "$chart_request"
  moving=$(result_id)
  offer_path="patients/$first/programs/handoff"
  accept_path="patients/$created/programs/handoff"
  printf -v offer '{"action":"offer","peer":"colleague","program":"%s","revision":1}' "$moving"
  physio_api POST "$offer_path" 409 "${offer/colleague/imaging}"
  physio_api POST "$offer_path" 201 "$offer"
  read_code() {
    php -r '$v=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR)["code"];
      if(!preg_match("/^[a-f0-9]{32}$/D",$v))exit(1); echo $v;' "$tmp/result"
  }
  revoked=$(read_code)
  physio_api POST "$offer_path" 200 "{\"action\":\"cancel\",\"program\":\"$moving\"}"
  physio_api POST "$offer_path" 201 "$offer"
  valid=$(read_code)
  jar="$tmp/colleague.cookies"
  open_records
  printf -v accept '{"action":"accept","peer":"clinician","code":"%s"}' "$valid"
  physio_api POST "$accept_path" 409 "${accept/$valid/$revoked}"
  physio_api POST "$offer_path" 409 "$accept"
  physio_api POST "$accept_path" 201 "$accept"
  transferred=$(result_id)
  physio_api POST "$accept_path" 409 "$accept"
  patient_api GET 200 "/program/$transferred"
  [[ $(result_id) == "$created" ]]
  physio_api DELETE "plans/$transferred" 200 '{}'
  jar="$tmp/clinician.cookies"
  open_records
  patient_api GET 404 "/program/$moving"
  physio_api GET "patients/$first/programs" 200 '{}'
  php -r '$rows=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR)["items"];
    if(!in_array($argv[2],array_column($rows,"plan_id"),true))exit(1);' "$tmp/result" "$moving"
  printf -v preview_request '{"planId":"%s","revision":2}' "$plan_id"
  physio_api POST public-plan-preview 200 "$preview_request"
  review_hash=$(php -r '
    $v=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR);
    if (!$v["text"] || $v["requiresReview"]!==true || hash("sha256",$v["text"])!==$v["reviewDigest"]) exit(1);
    file_put_contents($argv[2],$v["text"]);
    echo $v["reviewDigest"];' "$tmp/result" "$tmp/reviewed.txt")
  printf -v export_request '{"planId":"%s","revision":2,"reviewDigest":"%s","reviewed":true}' "$plan_id" "$review_hash"
  physio_api POST public-plan-file 400 "${export_request/true/false}"
  physio_api POST public-plan-file 400 "${export_request/\"revision\":2/\"revision\":1}"
  physio_api POST public-plan-file 400 "${export_request/$review_hash/$(printf '%064d' 0)}"
  physio_api POST public-plan-file 201 "$export_request"
  export_name=$(php -r '
    $v=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR);
    fwrite(STDERR,"Files route ".($v["fileUrl"] ?? "missing")." id=".($v["fileId"] ?? "missing").PHP_EOL);
    if ($v["shared"]!==false || $v["revision"]!==2 || $v["fileId"]<1 ||
        !preg_match("~(?:/|[?&]fileid=)".$v["fileId"]."(?:[/?&]|$)~D",$v["fileUrl"]) ||
        !preg_match("/^konspekt-cwiczen-[a-f0-9]{16}[.]txt$/D",$v["name"])) exit(1);
    echo rawurlencode($v["name"]);' "$tmp/result")
  local file_path redirect
  file_path=$(php -r 'echo parse_url(json_decode(file_get_contents($argv[1]),true)["fileUrl"],PHP_URL_PATH);' "$tmp/result")
  redirect=$(curl -sS -b "$jar" -o /dev/null -w '%{http_code} %{redirect_url}' "http://127.0.0.1:$port$file_path")
  echo "Files permalink $redirect"
  [[ "$redirect" == 30*"/apps/files/"* ]]
  export_dav="http://127.0.0.1:$port/remote.php/dav/files/clinician/$export_name"
  curl -fsS -u "clinician:$password" "$export_dav" -o "$tmp/plan-download.txt"
  cmp "$tmp/reviewed.txt" "$tmp/plan-download.txt"
  denied=$(curl -sS -u "colleague:$password" -o /dev/null -w '%{http_code}' "$export_dav")
  echo "Files WebDAV second account HTTP $denied"
  [[ "$denied" == 403 || "$denied" == 404 ]]
  echo "Files verified reviewed plan bytes and cross-user isolation"
  recommend "$first" 2 1 409
  recommend "$first" 2 2 201
  assert_record "$first" Gamma 3
  patient_api GET 200 "/$first/medical"
  php -r '$rows=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR);
    if (count($rows)!==1 || $rows[0]["sourcePlans"]!==[$argv[2].":2"]) exit(1);' "$tmp/result" "$plan_id"
  cp "$tmp/result" "$tmp/recommendation.json"
  entry_id=$(php -r 'echo json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR)[0]["id"];' "$tmp/result")
  printf -v consult '{"entry":"%s","recipient":"colleague","days":1,"revision":3}' "$entry_id"
  patient_api POST 404 "/$first/consultations" --data "${consult/colleague/imaging}"
  patient_api POST 404 "/$first/consultations" --data "${consult/\"days\":1/\"days\":31}"
  patient_api POST 404 "/$first/consultations" --data "${consult/\"revision\":3/\"revision\":2}"
  patient_api POST 201 "/$first/consultations" --data "$consult"
  consult_id=$(result_id)
  patient_api GET 404 "/consultations/$consult_id"
  jar="$tmp/colleague.cookies"
  open_records
  patient_api GET 200 /consultations/incoming
  php -r '$data=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR);
    if(count($data["items"])!==1||$data["items"][0]["id"]!==$argv[2]||count($data["items"][0])!==3)exit(1);' "$tmp/result" "$consult_id"
  patient_api GET 200 "/consultations/$consult_id"
  php -r '$data=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR);
    if($data["kind"]!=="recommendation"||$data["body"]!=="Synthetic"||isset($data["sourcePlans"])||count($data)!==4)exit(1);' "$tmp/result"
  patient_api POST 409 "/consultations/$consult_id/answer" --data '{"body":"Denied"}'
  patient_api DELETE 404 "/consultations/$consult_id"
  patient_api GET 404 "/$first/medical"
  jar="$tmp/clinician.cookies"
  open_records
  patient_api GET 200 "/$first/consultations"
  php -r '$data=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR);
    if((int)$data["items"][0]["total"]!==1||!$data["items"][0]["latest"])exit(1);' "$tmp/result"
  patient_api DELETE 200 "/consultations/$consult_id"
  jar="$tmp/colleague.cookies"
  open_records
  patient_api GET 404 "/consultations/$consult_id"
  jar="$tmp/colleague.cookies"
  open_records
  patient_api GET 404 "/$first/medical"
  recommend "$created" 1 2 409
  assert_record "$created" Beta 1
  curl -fsS -b "$jar" -H "requesttoken: $csrf" -H 'Content-Type: application/json' \
    --data '{"exercise":{"title":"AtlasFixture42","category":"rehabilitation","sets":3,"repetitions":7}}' \
    "$base/apps/nextcloud_exercise_atlas/api/v1/exercises" -o "$tmp/atlas-created"
  page anatomy_atlas 200 anatomy-query
  if [[ "$engine" == sqlite ]]; then
    # Audit the installed package, including every compressed member and shared pack.
    php -d memory_limit=512M > "$tmp/models.tsv" <<'PHP'
<?php
use OCA\NextcloudAnatomyAtlas\Service\ModelLibrary;
$root = 'apps/nextcloud_anatomy_atlas';
require $root.'/lib/Service/ModelLibrary.php';
$models = ModelLibrary::models();
$counts = [];
$seen = [];
foreach ($models as $id => $model) {
    $type = isset($model['offset']) ? 'packed' : pathinfo($model['file'], PATHINFO_EXTENSION);
    $counts[$type] = ($counts[$type] ?? 0) + 1;
    if ($type === 'glb' && isset($seen[$model['file']])) continue;
    $bytes = ModelLibrary::read($model);
    if (!$bytes || ($type === 'glb' && substr($bytes, 0, 4) !== 'glTF')) {
        throw new RuntimeException("Invalid model $id");
    }
    $seen[$model['file']] = true;
    if ($counts[$type] === 1) echo $id, " ", hash('sha256', $bytes), "\n";
}
$log = fopen('php://stderr','w');
fprintf($log, "Installed BodyParts3D: %d %s\n", count($models), json_encode($counts));
$compressed = 0;
$required = array_flip(['skeletal','nervous','lymphatic','visceral','muscular','cardiovascular','joints']);
foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root.'/third_party')) as $file) {
    if (!$file->isFile()) continue;
    if (stripos($file->getFilename(), 'draco') !== false) fprintf($log, "Draco asset %s\n", $file);
    if (strtolower($file->getExtension()) !== 'glb') continue;
    $stream = fopen($file->getPathname(), 'rb');
    $header = unpack('a4magic/Vversion/Vsize/Vlength/a4type', fread($stream, 20));
    if ($header['magic'] !== 'glTF' || $header['version'] !== 2 || $header['size'] !== $file->getSize()
        || $header['type'] !== 'JSON' || $header['length'] > $header['size'] - 20) {
        throw new RuntimeException("Invalid GLB $file");
    }
    $json = json_decode(fread($stream, $header['length']), true, 512, JSON_THROW_ON_ERROR);
    fclose($stream);
    if (in_array('KHR_draco_mesh_compression', $json['extensionsUsed'] ?? [], true)) {
        fprintf($log, "Draco GLB %s\n", $file);
        $compressed++;
        if ($file->getPath() === $root.'/third_party/z-anatomy') unset($required[$file->getBasename('.glb')]);
    }
}
fprintf($log, "Draco GLB count %d\n", $compressed);
if ($required) throw new RuntimeException('Missing Draco systems: '.implode(',', array_keys($required)));
if (count($models) < 3210 || !isset($counts['obj'], $counts['glb'], $counts['packed'])) exit(1);
PHP
    while read -r model_id digest; do
      curl -fsS -b "$jar" "$base/apps/nextcloud_anatomy_atlas/model/$model_id" -o "$tmp/model"
      [[ $(sha256sum "$tmp/model" | cut -d ' ' -f1) == "$digest" ]]
      echo "HTTP model verified $model_id"
    done < "$tmp/models.tsv"
    if [[ ${GITHUB_ACTIONS:-} == true ]]; then
      occ app:disable firstrunwizard
      npm install --prefix "$tmp/browser" --no-audit --no-fund --ignore-scripts playwright-core@1.56.1
      BASE="$base" JAR="$jar" NODE_PATH="$tmp/browser/node_modules" node <<'NODE'
const { chromium } = require('playwright-core')
const fs = require('node:fs')
;(async () => {
  const browser = await chromium.launch({channel:'chrome', args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
  try {
    const context = await browser.newContext({deviceScaleFactor:2})
    const page = await context.newPage()
    await page.addInitScript(() => {
      Object.defineProperty(navigator,'hardwareConcurrency',{get:() => 4})
    })
    const base = process.env.BASE
    const cookies = fs.readFileSync(process.env.JAR,'utf8').split('\n')
      .map(line => line.replace(/^#HttpOnly_/, '').split('\t'))
      .filter(fields => fields.length === 7)
      .map(fields => ({name:fields[5], value:fields[6], url:new URL(base).origin}))
    await page.context().addCookies(cookies)
    page.on('pageerror', e => console.error(e.message.slice(0,200)))
    page.on('console', m => { if (m.type()==='error') console.error(m.text().slice(0,200)) })
    page.on('response', r => { if (r.status()>=400) console.error(r.status(),new URL(r.url()).pathname) })
    await page.goto(base+'/apps/nextcloud_anatomy_atlas/',{waitUntil:'domcontentloaded'})
    await page.evaluate(() => {
      const models = document.querySelector('select[aria-label="Model anatomiczny"]')
      const query = document.querySelector('input[placeholder*="FMA lub FJ"]')
      const rows = Array.from(models.options)
      const other = rows.filter(o => o.dataset.region === 'Pozostałe')
      const counts = {}
      for (const o of other) {
        const {system,fma} = o.dataset
        if (!system || system === 'Pozostałe' || !/^FMA[0-9]+$/.test(fma)) throw Error('Unclassified '+o.value)
        counts[system] = (counts[system] || 0)+1
      }
      if (other.length !== 651 || new Set(other.map(o=>o.value)).size !== 651 ||
          new Set(other.map(o=>o.dataset.fma)).size !== 425 || Object.keys(counts).length !== 12)
        throw Error('Review BodyParts3D baseline '+JSON.stringify(counts))
      const search = text => {
        query.value = text
        query.dispatchEvent(new Event('input',{bubbles:true}))
      }
      const target = other.find(o => other.some(x => x !== o && x.dataset.fma === o.dataset.fma))
      const expected = rows.filter(o => o.dataset.fma === target.dataset.fma).map(o=>o.value)
      search(target.value.replace('FJ','fj: '))
      if (models.length !== 1 || models.value !== target.value) throw Error('Exact FJ lookup')
      const related = document.querySelector('[data-same-fma]')
      if (related.hidden) throw Error('Missing related models')
      related.click()
      const check = () => {
        if (JSON.stringify(Array.from(models.options,o=>o.value)) !== JSON.stringify(expected)) throw Error('FMA group mismatch')
      }
      check()
      search(target.dataset.fma.replace('FMA','fma: '))
      check()
      search('')
      if (models.length !== rows.length) throw Error('Incomplete catalogue after reset')
    })
    console.log('Chrome verified 651 classified models, 425 FMA IDs and exact group lookup')
    const directLinks = await page.evaluate(() => {
      const root = document.querySelector('#bp-view')
      const select = root.querySelector('select')
      const link = root.querySelector('[data-plan-muscle]')
      const links = []
      const choose = id => {
        select.value = id
        if (!select.value) throw Error('Missing model '+id)
        select.dispatchEvent(new Event('change'))
      }
      for (const [key,id] of Object.entries(JSON.parse(root.dataset.planModels))) {
        if (id.includes(',')) continue
        choose(id)
        if (link.hidden || !link.hash.endsWith('&structures='+key)) throw Error('Invalid plan filter '+key)
        links.push([key,link.href])
      }
      if (Array.from(select.options).some(o => !(+o.dataset.triangles > 0))) throw Error('Missing triangle metadata')
      choose('FJ1286')
      root.querySelector('[data-same-fma]').click()
      const group = root.querySelector('[data-fma-compare]')
      if (group.hidden || select.value !== 'FJ1286' || group.children.length !== 2 ||
          !group.querySelector('[aria-pressed="true"]').textContent.includes('6704')) throw Error('Lost FMA selection')
      group.querySelector('[data-part="FJ1285"]').click()
      if (select.value !== 'FJ1285' || !group.querySelector('[aria-pressed="true"]').textContent.includes('28918')) throw Error('FMA switch')
      if (!link.hidden || link.hasAttribute('href')) throw Error('Stale plan link')
      return links
    })
    if (directLinks.length < 12) throw Error('Missing direct mappings')
    await page.locator('#bp-view [data-load]').click()
    await page.waitForFunction(() => /BodyParts3D · Trójkąty: 28918$/.test(document.querySelector('#bp-view output').textContent))
    const bp = page.locator('#bp-view')
    const firstModel = await bp.locator('a[download]').evaluate(a => a.href)
    let refetches = 0
    const blockRepeat = route => {
      refetches++
      return route.abort()
    }
    await page.route(firstModel, blockRepeat)
    try {
      for (const [part, count] of [['FJ1286',6704], ['FJ1285',28918]]) {
        await bp.locator('[data-part="'+part+'"]').click()
        await bp.locator('[data-load]').click()
        await page.waitForFunction(n => document.querySelector('#bp-view output').textContent.endsWith('BodyParts3D · Trójkąty: '+n), count)
      }
      if (refetches) throw Error('Repeated BodyParts3D request')
      console.log('Chrome verified cached FMA return with model download blocked')
    } finally {
      await page.unroute(firstModel, blockRepeat)
    }
    const planPage = await page.context().newPage()
    for (const [key,href] of directLinks.filter(([k])=>k.startsWith('achilles-'))) {
      await planPage.goto(href,{waitUntil:'domcontentloaded'})
      await planPage.waitForFunction(k => {
        const input = document.querySelector('[data-plan-structures]')
        return input && input.selectedOptions.length === 1 && input.value === k
      },key,{timeout:15000})
      await planPage.goto('about:blank')
    }
    await planPage.goto(base+'/apps/nextcloud_exercise_atlas/?q=AtlasFixture42')
    await planPage.locator('[data-atlas-plan]').first().click()
    const editor = planPage.locator('#physio-plan-form')
    const append = planPage.getByRole('button',{name:'Dodaj z atlasu: AtlasFixture42'})
    await append.waitFor()
    await editor.locator('[name=title]').fill('Synthetic draft')
    await editor.locator('[name=description]').fill('Existing notes')
    await append.click()
    if (await editor.locator('[name=title]').inputValue() !== 'Synthetic draft' ||
        await editor.locator('[name=description]').inputValue() !== 'Existing notes' ||
        await editor.locator('#physio-plan-items article').count() !== 1 ||
        await append.isVisible()) throw Error('Atlas append corrupted draft')
    const [response] = await Promise.all([
      planPage.waitForResponse(r => new URL(r.url()).pathname.endsWith('/api/v1/plans') && r.request().method()==='POST'),
      editor.locator('button[type=submit]').click({timeout:10000})
    ])
    const payload = response.request().postDataJSON().plan
    if (response.status() !== 201 || payload.items.length !== 1 ||
        payload.items[0].sets !== 3 || payload.items[0].repetitions !== 7) throw Error('Atlas plan save failed')
    console.log('Chrome verified atlas card to saved plan with dose')
    await planPage.close()
    console.log('Chrome verified direct plan links',directLinks.length)
    const box = page.locator('#z-view')
    const downloads = []
    page.on('request', request => {
      const path = new URL(request.url()).pathname
      if (path.includes('/z-anatomy/') && path.endsWith('.glb')) downloads.push(path)
    })
    const globalSearch = box.getByLabel('Szukaj we wszystkich układach Z-Anatomy')
    const firstGlobal = box.locator('[data-global-results] button').first()
    for (const key of ['nervous','visceral','cardiovascular','lymphatic','muscular','joints','skeletal']) {
      await globalSearch.fill(key)
      await firstGlobal.waitFor()
    }
    if (downloads.length) throw Error('Geometry requested during index search')
    await firstGlobal.click()
    await page.waitForFunction(() => !document.querySelector('#z-view > button').disabled, null, {timeout:90000})
    const afterPick = await box.locator('output').innerText()
    if (!/Z-Anatomy · Trójkąty: [1-9]/.test(afterPick)) throw Error('Missing selection geometry: '+afterPick)
    if (!/^Zaznaczono: [1-9]/.test(afterPick)) throw Error('Global pick failed: '+afterPick+' downloads='+downloads.length)
    await firstGlobal.click()
    if (downloads.length !== 1 || !downloads[0].endsWith('/skeletal.glb')) throw Error('Unexpected GLB downloads')
    const unavailable = '**/z-anatomy/visceral.glb'
    await page.route(unavailable, route => route.fulfill({status:503,body:'Unavailable'}))
    await box.locator('select').selectOption('visceral')
    await box.getByRole('button',{name:'Wczytaj model',exact:true}).click()
    await page.waitForFunction(() => document.querySelector('#z-view output').textContent.startsWith('Nie udało'))
    if (await box.locator('[data-layers] button').count() !== 1 ||
        !await box.locator('canvas').isVisible()) throw Error('Lost previous scene on failed replacement')
    await page.unroute(unavailable)
    await globalSearch.fill('')
    await box.getByRole('button',{name:'Resetuj widok struktur'}).click()
    console.log('Chrome global search and selective geometry loading verified')
    const drawn = await box.locator('canvas').evaluate(canvas => {
      const gl = canvas.getContext('webgl2')
      return canvas.clientWidth > 0 && canvas.clientHeight > 0 && gl && !gl.isContextLost()
    })
    if (!drawn) throw Error('Missing WebGL canvas')
    const quality = box.getByRole('button',{name:'Tryb oszczędny'})
    const pixels = () => box.locator('canvas').evaluate(c => c.width*c.height)
    const low = await pixels()
    if (await quality.getAttribute('aria-pressed') !== 'true' || !low || low > 750000)
      throw Error('Automatic WebGL budget failed')
    await quality.click()
    const high = await pixels()
    if (high <= low || high > 2500000) throw Error('Manual WebGL budget failed')
    await quality.click()
    if (await pixels() !== low) throw Error('Budget toggle not reversible')
    console.log('Chrome pixel budgets verified',low,high)
    await box.locator('select').selectOption('joints')
    const add = box.getByRole('button',{name:'Dodaj warstwę'})
    await add.click()
    const layers = box.locator('[data-layers] button')
    await layers.nth(1).waitFor({timeout:60000})
    await add.click()
    if (await layers.count() !== 2) throw Error('Duplicate layer')
    const search = box.getByRole('searchbox')
    const hits = box.locator('[data-mesh-results] button')
    await search.fill('KOSCI')
    if (await hits.count() !== 8) throw Error('Expected one page of bones')
    const firstHit = await hits.first().innerText()
    await box.getByRole('button',{name:'Następne wyniki'}).click()
    if (await hits.first().innerText() === firstHit) throw Error('Pagination failed')
    await search.fill(firstHit)
    await search.press('Enter')
    if (await hits.first().getAttribute('aria-pressed') !== 'true') throw Error('Keyboard selection failed')
    await box.getByRole('button',{name:'Ukryj',exact:true}).click()
    await hits.first().click()
    if (!(await box.locator('output').innerText()).includes('Zaznaczono: 1 · Ukryto: 0')) throw Error('Hidden search result not restored')
    await box.getByRole('button',{name:'Resetuj widok struktur'}).click()
    await search.fill('zzzznomatch')
    if (await hits.count()) throw Error('Unexpected mesh match')
    await search.fill('')
    const slider = box.getByLabel('Pozycja przekroju')
    for (const name of ['Strzałkowy','Czołowy','Poprzeczny']) {
      const cut = box.getByRole('button',{name,exact:true})
      await cut.click()
      if (await cut.getAttribute('aria-pressed') !== 'true') throw Error(name)
      await slider.press('ArrowRight')
      await box.getByRole('button',{name:'Odwróć przekrój'}).click()
    }
    await box.getByRole('button',{name:'Bez przekroju'}).click()
    if (!await slider.isDisabled()) throw Error('Section still active')
    const canvas = box.locator('canvas')
    await canvas.scrollIntoViewIfNeeded()
    const rect = await canvas.boundingBox()
    let count = 0
    await box.locator('input[type=checkbox]').check()
    await canvas.scrollIntoViewIfNeeded()
    for (const y of [0.18,0.28,0.42,0.51,0.62,0.76,0.85,0.12,0.35]) {
      for (const x of [0,-1,1,-2,2,-3,3]) {
        await canvas.click({position:{x:rect.width/2+x*rect.height/32,y:rect.height*y}})
        const label = await box.locator('output').innerText()
        count = Number(label.match(/Zaznaczono: ([0-9]+)/)?.[1] || 0)
        if (count === 2) {
          const position = {x:rect.width/2+x*rect.height/32,y:rect.height*y}
          await canvas.click({position})
          if (!/^Zaznaczono: 1 ·/.test(await box.locator('output').innerText())) throw Error('Repeated pick did not deselect')
          await canvas.click({position})
          if (await box.locator('output').innerText() !== label) throw Error('Repeated pick changed mesh or triangle count')
          console.log('Chrome verified repeated Z-Anatomy picking')
          break
        }
        if (count === 1) break
      }
      if (count === 2) break
    }
    if (count !== 2) throw Error('Could not select two skeletal meshes')
    const partPanel = box.locator('[data-part-opacity]')
    await partPanel.locator('summary').click()
    const partControls = partPanel.locator('input')
    await partControls.nth(1).waitFor()
    await box.locator('input[type=range]').first().evaluate(input => {
      input.value = '45'
      input.dispatchEvent(new Event('input'))
    })
    const levels = () => partControls.evaluateAll(items => items.map(item => item.value).sort().join(','))
    if (await levels() !== '45,45') throw Error('Group opacity not synchronized')
    await partControls.first().press('ArrowRight')
    if (await levels() !== '45,46') throw Error('Independent opacity failed')
    await partPanel.locator('summary').click()
    const view = name => box.getByRole('button',{name,exact:true}).click()
    await view('Czołowy')
    await slider.press('ArrowRight')
    await box.getByText('Moje widoki na tym urządzeniu',{exact:true}).click()
    await view('Zapisz widok 1')
    const snapshot = slot => page.evaluate(n => {
      const key = Object.keys(localStorage).find(k => k.startsWith('["z-atlas-v1",') && k.endsWith(','+n+']'))
      return JSON.parse(localStorage.getItem(key))
    },slot)
    const previewOne = box.locator('[data-view-preview="1"]')
    const description = await previewOne.textContent()
    if (!description.includes('Zaznaczono: 2') || !description.includes('Zmienione krycie: 2') ||
        !description.includes('Czołowy')) throw Error('Wrong view preview: '+description)
    const saved = await snapshot(1)
    if (saved.states.filter(row => row[1]).map(row => row[3]).sort().join(',') !== '45,46') throw Error('Wrong saved opacity')
    const requestsBeforeRestore = downloads.length
    await view('Resetuj widok struktur')
    await view('Odtwórz widok 1')
    await partPanel.locator('summary').click()
    await partControls.nth(1).waitFor()
    if (await levels() !== '45,46') throw Error('Individual opacity restore failed')
    await partPanel.locator('summary').click()
    console.log('Chrome verified independent opacity and restoration')
    if (downloads.length !== requestsBeforeRestore ||
        !(await box.locator('output').innerText()).startsWith('Zaznaczono: 2')) throw Error('Scene reuse failed')
    console.log('Chrome verified failed replacement recovery and same-layer reuse')
    await box.locator('select').selectOption('lymphatic')
    await view('Wczytaj model')
    await page.waitForFunction(() => document.querySelector('#z-view output').textContent.startsWith('Obróć'),null,{timeout:90000})
    await view('Zapisz widok 2')
    const beforeFailure = await snapshot(2)
    if (beforeFailure.layers.join() !== 'lymphatic') throw Error('Wrong initial layer')
    const missingJoint = '**/z-anatomy/joints.glb'
    let intercepted = false
    await page.route(missingJoint, route => {
      intercepted = true
      return route.fulfill({status:503,body:'Unavailable'})
    })
    await view('Odtwórz widok 1')
    await page.waitForFunction(() => document.querySelector('#z-view output').textContent.startsWith('Nie udało się wykonać'),null,{timeout:90000})
    await page.unroute(missingJoint)
    await view('Zapisz widok 3')
    if (!intercepted || JSON.stringify(beforeFailure) !== JSON.stringify(await snapshot(3)))
      throw Error('Failed restore changed the previous scene')
    await view('Usuń widok 3')
    await view('Usuń widok 2')
    console.log('Chrome verified second-layer failure preserved complete view')
    await page.reload({waitUntil:'domcontentloaded'})
    await box.getByText('Moje widoki na tym urządzeniu',{exact:true}).click()
    await view('Odtwórz widok 1')
    await page.waitForFunction(() => document.querySelector('#z-view output').textContent.startsWith('Zaznaczono: 2'),null,{timeout:90000})
    await view('Zapisz widok 2')
    const restored = await snapshot(2)
    for (const k of ['states','layers','side','axis','slice','multi','opacity','isolated']) {
      if (JSON.stringify(saved[k]) !== JSON.stringify(restored[k])) throw Error('View mismatch '+k)
    }
    for (const k of ['camera','target']) {
      if (saved[k].some((n,i) => Math.abs(n-restored[k][i])>1e-6)) throw Error('Camera mismatch')
    }
    if (await previewOne.textContent() !== description) throw Error('View preview changed after reload')
    await view('Usuń widok 1')
    if (!(await previewOne.textContent()).includes('Puste miejsce')) throw Error('Stale view preview')
    console.log('Chrome verified view preview across save, reload and removal')
    await view('Usuń widok 2')
    if (await snapshot(1) || await snapshot(2)) throw Error('Local views still present')
    console.log('Chrome saved views verified after reload')
    for (const name of ['Izoluj','Ukryj']) await box.getByRole('button',{name,exact:true}).click()
    if (!(await box.locator('output').innerText()).includes('Ukryto: 2')) throw Error('Hide failed')
    const concealed = box.locator('[data-hidden-structures]')
    await concealed.locator('summary').click()
    const restoreButtons = concealed.locator('button')
    await restoreButtons.nth(1).waitFor()
    const remaining = await restoreButtons.first().innerText()
    await restoreButtons.nth(1).click()
    if (await restoreButtons.count() !== 1 || await restoreButtons.first().innerText() !== remaining ||
        !(await box.locator('output').innerText()).includes('Ukryto: 1')) throw Error('Partial restore failed')
    await box.getByRole('button',{name:'Pokaż wszystkie'}).click()
    if (await concealed.isVisible() || await restoreButtons.count()) throw Error('Stale hidden structures')
    console.log('Chrome verified selective restore and hidden list cleanup')
    if (!(await box.locator('output').innerText()).includes('Ukryto: 0')) throw Error('Restore failed')
    await box.getByRole('button',{name:'Resetuj widok struktur'}).click()
    await search.fill('skeletal')
    await hits.first().click()
    await search.fill('joints')
    if (!await hits.count()) throw Error('Missing joint layer')
    await layers.nth(1).click()
    if (await hits.count() || !(await box.locator('output').innerText()).startsWith('Zaznaczono: 1')) throw Error('Stale layer or lost selection')
    console.log('Chrome mesh search verified')
    if (await layers.count() !== 1) throw Error('Layer removal failed')
    console.log('Chrome layers and section controls verified')
    console.log('Chrome selection and visibility verified')
    await box.locator('[data-clear]').click()
    await box.locator('canvas').waitFor({state:'hidden'})
    console.log('Chrome WebGL2 skeletal model loaded and closed')
  } finally { await browser.close() }
})().catch(err => {console.error(err); process.exitCode=1})
NODE
    fi
  fi
  page exercise_atlas 200 atlas-query
  page physiotherapy 200 physio-app
  page dicomplus 403 dicom-app
  jar="$tmp/clinician.cookies"
  open_records
  assert_history() {
    patient_api GET 200 "/$first/medical"
    cmp "$tmp/recommendation.json" "$tmp/result"
    assert_record "$first" Gamma 3
  }
  assert_plan() {
    physio_api GET plans 200 '{}'
    php -r '$rows=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR);
      if (count($rows)!==1 || $rows[0]["id"]!==$argv[2] ||
          $rows[0]["revision"]!==(int)$argv[3] || $rows[0]["items"][0]["sets"]!==(int)$argv[4]) exit(1);
    ' "$tmp/result" "$plan_id" "$1" "$2"
  }
  assert_plan 2 1
  local dav="http://127.0.0.1:$port/remote.php/dav/files/clinician/fixture.txt"
  local fixture=data/clinician/files/fixture.txt
  printf 'Synthetic file v1\n' > "$tmp/original"
  curl -fsS -u "clinician:$password" -T "$tmp/original" "$dav" -o /dev/null
  cmp "$tmp/original" "$fixture"
  occ config:system:set ci_restore_marker --value=original
  local db_args=(-h 127.0.0.1) restore_db=nc_restore
  if [[ "$engine" == pgsql ]]; then
    PGPASSWORD="$NC_TEST_PASSWORD" pg_dump "${db_args[@]}" -U nc_test -Fc owncloud > "$tmp/backup.db"
  elif [[ "$engine" == mysql ]]; then
    MYSQL_PWD="$NC_TEST_PASSWORD" mariadb-dump "${db_args[@]}" -u nc_test \
      --single-transaction --skip-lock-tables --skip-add-drop-table --hex-blob owncloud > "$tmp/backup.db"
  else
    # The server is idle between synchronous requests. Store the copy outside the web root.
    php -r '$db=new PDO("sqlite:data/owncloud.db");
      $db->exec("VACUUM INTO ".$db->quote($argv[1]));' "$tmp/backup.db"
  fi
  [[ -s "$tmp/backup.db" ]]
  # Small synthetic fixtures only. Keep the ephemeral key outside the archive.
  tar -cf "$tmp/snapshot.tar" config/config.php "$fixture" -C "$tmp" backup.db
  openssl rand 32 > "$tmp/key"
  snapshot() {
    php -d memory_limit=512M -r '
      $key=file_get_contents($argv[2]);
      $data=file_get_contents($argv[3]);
      if ($data===false || $key===false) exit(1);
      $n=SODIUM_CRYPTO_SECRETBOX_NONCEBYTES;
      if ($argv[1]==="seal") {
        $nonce=random_bytes($n);
        $out=$nonce.sodium_crypto_secretbox($data,$nonce,$key);
      } else {
        $out=sodium_crypto_secretbox_open(substr($data,$n),substr($data,0,$n),$key);
        if ($out===false) exit(42);
      }
      if (file_put_contents($argv[4],$out)!==strlen($out)) exit(1);
    ' "$1" "$tmp/key" "$2" "$3"
  }
  snapshot seal "$tmp/snapshot.tar" "$tmp/sealed"
  sha256sum "$tmp/sealed" > "$tmp/backup.sha256"
  rm "$tmp/snapshot.tar" "$tmp/backup.db"
  head -c -1 "$tmp/sealed" > "$tmp/truncated"
  local rc=0
  snapshot open "$tmp/truncated" "$tmp/rejected" || rc=$?
  [[ $rc == 42 && ! -e "$tmp/rejected" ]]
  echo "Truncated ciphertext rejected before extraction"
  printf 'Synthetic file v2\n' > "$tmp/changed"
  curl -fsS -u "clinician:$password" -T "$tmp/changed" "$dav" -o /dev/null
  cmp "$tmp/changed" "$fixture"
  occ config:system:set ci_restore_marker --value=changed
  [[ $(occ config:system:get ci_restore_marker) == changed ]]
  printf -v revised '{"revision":2,"plan":{"title":"Changed","items":[{"exerciseId":"%s","sets":3}]}}' "$exercise_id"
  physio_api PUT "plans/$plan_id" 200 "$revised"
  assert_plan 3 3
  recommend "$first" 3 2 409
  assert_history
  occ app:disable nextcloud_physiotherapy
  open_records
  assert_history
  recommend "$first" 3 3 400
  assert_history
  occ app:enable nextcloud_physiotherapy
  open_records
  assert_plan 3 3
  assert_history
  sha256sum -c "$tmp/backup.sha256"
  kill "$server"
  wait "$server" || true
  snapshot open "$tmp/sealed" "$tmp/restored.tar"
  mkdir "$tmp/restored"
  tar -xf "$tmp/restored.tar" -C "$tmp/restored"
  mv "$tmp/restored/backup.db" "$tmp/backup.db"
  cp "$tmp/restored/config/config.php" config/config.php
  cp -p "$tmp/restored/$fixture" "$fixture"
  [[ $(occ config:system:get ci_restore_marker) == original ]]
  # Restore server dumps into new databases, preserving the original test database.
  if [[ "$engine" == pgsql ]]; then
    sudo -u postgres createdb -O nc_test "$restore_db"
    PGPASSWORD="$NC_TEST_PASSWORD" pg_restore "${db_args[@]}" -U nc_test \
      --single-transaction --no-owner --no-acl -d "$restore_db" "$tmp/backup.db"
  elif [[ "$engine" == mysql ]]; then
    sudo mariadb -e "CREATE DATABASE nc_restore CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;
      GRANT ALL ON nc_restore.* TO 'nc_test'@'127.0.0.1';"
    MYSQL_PWD="$NC_TEST_PASSWORD" mariadb "${db_args[@]}" -u nc_test "$restore_db" < "$tmp/backup.db"
  else
    php -r '$src=new SQLite3($argv[1],SQLITE3_OPEN_READONLY);
      if ($src->querySingle("PRAGMA integrity_check")!=="ok" ||
          !$src->backup(new SQLite3("data/owncloud.db",SQLITE3_OPEN_READWRITE))) exit(1);' "$tmp/backup.db"
  fi
  if [[ "$engine" != sqlite ]]; then
    occ config:system:set dbname --value="$restore_db"
    [[ $(occ config:system:get dbname) == "$restore_db" ]]
  fi
  start_server
  curl -fsS -u "clinician:$password" "$dav" -o "$tmp/recovered"
  cmp "$tmp/original" "$tmp/recovered"
  echo "Restored configuration and WebDAV content verified"
  open_records
  assert_plan 2 1
  assert_history
  jar="$tmp/colleague.cookies"
  open_records
  assert_record "$created" Beta 1
  patient_api GET 404 "/$first/medical"
  echo "$engine restore verified through Physiotherapy and Patients"
  jar="$tmp/clinician.cookies"
  open_records
  printf -v invitation '{"entry":"%s","recipient":"colleague","days":1,"revision":3,"allowReply":1}' "$entry_id"
  patient_api POST 201 "/$first/consultations" --data "$invitation"
  reply_id=$(result_id)
  patient_api POST 409 "/consultations/$reply_id/answer" --data '{"body":"Not the recipient"}'
  patient_api POST 201 "/$first/consultations" --data "$invitation"
  stale_id=$(result_id)
  jar="$tmp/colleague.cookies"
  open_records
  patient_api GET 200 "/consultations/$reply_id"
  php -r 'if((json_decode(file_get_contents($argv[1]),true)["canAnswer"]??null)!==true)exit(1);' "$tmp/result"
  patient_api POST 400 "/consultations/$reply_id/answer" --data '{"body":"   "}'
  patient_api POST 201 "/consultations/$reply_id/answer" --data '{"body":"Synthetic opinion","consultant":"clinician"}'
  patient_api POST 409 "/consultations/$reply_id/answer" --data '{"body":"Duplicate"}'
  patient_api POST 409 "/consultations/$stale_id/answer" --data '{"body":"Stale"}'
  patient_api GET 404 "/consultations/$reply_id"
  patient_api GET 404 "/$first/medical"
  jar="$tmp/clinician.cookies"
  open_records
  assert_record "$first" Gamma 4
  patient_api GET 200 "/$first/medical"
  php -r '$rows=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR);
    if(count($rows)!==2 || $rows[0]["createdBy"]!=="colleague" || $rows[0]["kind"]!=="consultation" ||
      $rows[0]["sourceEntry"]!==$rows[1]["id"] || $rows[0]["body"]!=="Synthetic opinion" || $rows[1]["body"]!=="Synthetic")exit(1);' "$tmp/result"
  patient_api GET 200 "/$first/audit"
  php -r '$rows=json_decode(file_get_contents($argv[1]),true,512,JSON_THROW_ON_ERROR)["items"];
    if(count(array_filter($rows,fn($r)=>$r["action"]==="consult_reply"&&$r["actor"]==="colleague"))!==1)exit(1);' "$tmp/result"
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
