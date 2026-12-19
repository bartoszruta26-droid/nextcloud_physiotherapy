#!/usr/bin/env bash
set -euo pipefail
umask 077
app=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d)
pids=()
cleanup() {
  for pid in "${pids[@]}"; do kill "$pid" 2>/dev/null || true; done
  if [[ -f gateway.log ]]; then
    grep -E 'fixture-error|\[[0-9]{3}\]: (MKCOL|GET|PUT|POST|PROPFIND|MOVE)' gateway.log nc.log | tail -30 || true
  fi
  rm -rf -- "$tmp"
}
trap cleanup EXIT
cd "$tmp"
archive=nextcloud-27.1.11.tar.bz2
for file in "$archive" "$archive.sha256"; do
  curl -fsS --retry 3 --max-time 180 "https://download.nextcloud.com/server/releases/$file" -o "$file"
done
sha256sum --check "$archive.sha256"
tar -xjf "$archive"
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj '/CN=localhost' \
  -addext 'subjectAltName=IP:127.0.0.1' -keyout key.pem -out cert.pem 2>/dev/null
# Keep the TLS endpoint on loopback. Only this test gateway trusts the ephemeral certificate.
cat > proxy.cjs <<'JS'
const fs=require('node:fs'), http=require('node:http'), https=require('node:https')
https.createServer({key:fs.readFileSync('key.pem'),cert:fs.readFileSync('cert.pem')},(req,res)=>{
  const upstream=http.request({host:'127.0.0.1',port:18127,path:req.url,method:req.method,headers:req.headers},reply=>{
    res.writeHead(reply.statusCode,reply.headers)
    reply.pipe(res)
  })
  upstream.on('error',()=>{res.writeHead(502);res.end()})
  req.pipe(upstream)
}).listen(18443,'127.0.0.1')
JS
base=https://127.0.0.1:18443
password=$(openssl rand -hex 24)
(
  cd nextcloud
  php occ maintenance:install --database sqlite --admin-user fixture --admin-pass "$password"
  php occ config:system:set trusted_domains 1 --value=127.0.0.1:18443
  php occ config:system:set overwriteprotocol --value=https
  php occ status
)
php -S 127.0.0.1:18127 -t nextcloud >nc.log 2>&1 &
pids+=($!)
node proxy.cjs &
pids+=($!)
curl --retry 8 --retry-connrefused --cacert cert.pem -fsS "$base/status.php" | jq -e '.versionstring=="27.1.11"'
curl --cacert cert.pem -fsS -u "fixture:$password" -X MKCOL "$base/remote.php/dav/files/fixture/Atlas"
appPassword=$(openssl rand -hex 32)
(
  cd nextcloud
  FIXTURE_PASS="$password" FIXTURE_TOKEN="$appPassword" php -r '
    define("OC_CONSOLE", true);
    require "lib/base.php";
    $provider = \OC::$server->get(\OC\Authentication\Token\IProvider::class);
    $provider->generateToken(getenv("FIXTURE_TOKEN"), "fixture", "fixture", getenv("FIXTURE_PASS"),
        "Next GPT integration", \OC\Authentication\Token\IToken::PERMANENT_TOKEN);
  '
)
[[ -n "$appPassword" && "$appPassword" != "$password" ]]
curl --cacert cert.pem -fsS -u "fixture:$appPassword" -X MKCOL "$base/remote.php/dav/files/fixture/Shared"
share=$(curl --cacert cert.pem -fsS -u "fixture:$appPassword" -H 'OCS-APIRequest: true' \
  -d 'path=/Shared&shareType=3&permissions=15' "$base/ocs/v2.php/apps/files_sharing/api/v1/shares?format=json" | jq -er '.ocs.data.token')
export NEXT_GPT_DATA_DIR="$tmp/data"
mkdir "$NEXT_GPT_DATA_DIR"
export NEXT_GPT_PHP_MASTER_KEY=$(openssl rand -base64 32)
token=$(openssl rand -hex 32)
limited=$(openssl rand -hex 32)
export NEXT_GPT_CLIENTS=$(jq -cn --arg limitedHash "$(printf %s "$limited" | sha256sum | cut -d' ' -f1)" --arg hash "$(printf %s "$token" | sha256sum | cut -d' ' -f1)" '{($limitedHash):{profile:"fixture",rights:["read","write"],scopes:["private"],folders:{private:{read:["Anatomia/Opisy"],write:["Anatomia/Opisy"]}}},($hash):{profile:"fixture",rights:["read","write","edit","history","catalog","draft"]}}')
jq -cn --arg password "$appPassword" --arg share "$share" --arg url "$base" '{NC_LOGIN:"fixture",NC_PASSWORD:$password,NC_URL:$url,NC_FOLDER:"Atlas",NC_SHARE_TOKEN:$share}' |
  php "$app/manage-profiles.php" put fixture Fixture
php -d post_max_size=32M -d upload_max_filesize=24M -d curl.cainfo="$tmp/cert.pem" -S 127.0.0.1:18088 -t "$app/public" >gateway.log 2>&1 &
pids+=($!)
api=http://127.0.0.1:18088
curl --retry 5 --retry-connrefused -sS -o /dev/null "$api/index.php"
call() {
  curl -fsS -H "Authorization: Bearer $token" -H 'Content-Type: application/json' --data "$2" "$api/$1"
}
echo 'Publishing UTF-8 text via the HTTP gateway'
call index.php/publishText '{"atlas":"Anatomia","name":"demo.txt","text":"Próba 27"}' | jq -e '.verification=="verified"'
echo 'Checking restricted client over REST, multipart and MCP'
restricted() {
  curl -sS -H "Authorization: Bearer $limited" "$@"
}
for op in browse upload enqueueBinary enqueueBatch; do
  test "$(restricted -o /dev/null -w '%{http_code}' -H 'Content-Type: application/json' --data '{"scope":"public","items":[{"scope":"private"},{"scope":"public"}]}' "$api/index.php/$op")" = 403
done
test "$(restricted -o /dev/null -w '%{http_code}' -F scope=public "$api/index.php/upload")" = 403
restricted -H 'Content-Type: application/json' --data '{"jsonrpc":"2.0","id":9,"method":"tools/call","params":{"name":"browse","arguments":{"scope":"public"}}}' "$api/mcp.php" | jq -e '.error.message=="Forbidden destination"'
restricted -H 'Content-Type: application/json' --data '{"path":"Anatomia/Opisy/demo.txt"}' "$api/index.php/readText" | jq -e '.text=="Próba 27"'
echo 'Checking subtree grants on the same private profile'
for request in 'browse {}' 'browse {"path":"Anatomia/Opisy2"}' 'copyResource {"path":"Anatomia/Opisy/demo.txt","destination":"Inne/demo.txt"}' 'enqueueBatch {"items":[{"scope":"private","atlas":"Anatomia","name":"a.txt","text":"a"},{"scope":"private","atlas":"Ćwiczenia","name":"b.txt","text":"b"}]}'; do
  test "$(restricted -o /dev/null -w '%{http_code}' -H 'Content-Type: application/json' --data "${request#* }" "$api/index.php/${request%% *}")" = 403
done
restricted -H 'Content-Type: application/json' --data '{"jsonrpc":"2.0","id":10,"method":"tools/call","params":{"name":"browse","arguments":{"path":"Anatomia"}}}' "$api/mcp.php" | jq -e '.error.message=="Forbidden destination"'
restricted -H 'Content-Type: application/json' --data '{"atlas":"Anatomia","name":"allowed.txt","text":"ok"}' "$api/index.php/publishText" | jq -e '.verification=="verified"'
restricted -H 'Content-Type: application/json' --data '{"jsonrpc":"2.0","id":11,"method":"tools/call","params":{"name":"readText","arguments":{"path":"Anatomia/Opisy/allowed.txt"}}}' "$api/mcp.php" | jq -e '(.result.content[0].text|fromjson).text=="ok"'
echo 'Reading back via MCP'
call mcp.php '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"readText","arguments":{"path":"Anatomia/Opisy/demo.txt"}}}' |
  jq -e '(.result.content[0].text|fromjson).text=="Próba 27"'
echo 'Editing through MCP and rejecting a stale second writer'
doc='{"path":"Anatomia/Opisy/demo.txt"}'
original=$(call index.php/readText "$doc")
tag=$(jq -er '.etag' <<<"$original")
sha=$(jq -er '.sha256' <<<"$original")
edit=$(jq -cn --argjson doc "$doc" --arg etag "$tag" --arg sha "$sha" '$doc+{baseSha256:$sha,etag:$etag,text:"Wersja druga",confirm:true}')
call mcp.php "$(jq -cn --argjson edit "$edit" '{jsonrpc:"2.0",id:2,method:"tools/call",params:{name:"updateText",arguments:$edit}}')" |
  jq -e '(.result.content[0].text|fromjson) | .updated and .verification=="verified"'
call index.php/updateText "$(jq -c '.text="stale overwrite"' <<<"$edit")" |
  jq -e '.updated==false and .error=="version_conflict"'
call index.php/readText "$doc" | jq -e '.text=="Wersja druga"'
for name in demo.png demo.wav demo.mp4; do
  echo "Testing binary transport $name"
  size=1
  if [[ $name == demo.mp4 ]]; then size=12; fi
  dd if=/dev/urandom of="$name" bs=1M count="$size" status=none
  path=$(curl -fsS -H "Authorization: Bearer $token" -F atlas=Anatomia -F name="$name" -F file="@$name" "$api/index.php/upload" | jq -er 'select(.verification=="verified")|.path')
  digest=$(sha256sum "$name" | cut -d' ' -f1)
  call index.php/verifyFile "$(jq -cn --arg path "$path" --arg sha256 "$digest" '{path:$path,sha256:$sha256}')" | jq -e '.matches'
done
echo 'Checking public share through independent owner readback'
call index.php/publishText '{"scope":"public","atlas":"Anatomia","name":"shared.txt","text":"shared fixture"}' | jq -e '.path=="Anatomia/Opisy/shared.txt"'
test "$(curl --cacert cert.pem -fsS -u "fixture:$appPassword" "$base/remote.php/dav/files/fixture/Shared/Anatomia/Opisy/shared.txt")" = 'shared fixture'
echo 'Recovering uncertain jobs against real DAV content'
php -d curl.cainfo="$tmp/cert.pem" -r '
require $argv[1]."/WorkspaceFactory.php";
$dir=getenv("NEXT_GPT_DATA_DIR");
$registry=new NextGpt\ServerRegistry(new NextGpt\CredentialStore($dir."/profiles.enc",NextGpt\MasterKeyProvider::fromEnvironment()));
$w=(new NextGpt\WorkspaceFactory($registry,$dir."/workspaces"))->open("fixture");
$inspect=$w["gateway"]->inspect(...);
foreach ([["demo.txt","Wersja druga","complete"],["demo.txt","different","conflict"],["absent.txt","missing","queued"]] as [$name,$text,$expected]) {
    $queue=$w["queue"];
    $queue->enqueue([["scope"=>"private","atlas"=>"Anatomia","name"=>$name,"text"=>$text]]);
    $job=$queue->claim();
    $queue->finish($job["id"],$job["lease"],false);
    if ($w["recovery"]->reconcile("text",$job["id"],$inspect,true)!==$expected) throw new Exception($expected);
}
$id=$w["binary"]->enqueue("private","Anatomia","demo.mp4",fopen("demo.mp4","rb"),filesize("demo.mp4"));
$w["binary"]->run(static fn()=>throw new RuntimeException("lost response"));
if ($w["recovery"]->reconcile("binary",$id,$inspect)!=="complete") throw new Exception("binary recovery");
' "$app"
echo 'Checking approved set version across REST and MCP'
before=$(call index.php/atlasMedia '{"exercise":"ex1","setVersion":"latest"}' | jq -er '.setVersion | select(length==64)')
php -d curl.cainfo="$tmp/cert.pem" -r '
require $argv[1]."/WorkspaceFactory.php";
$dir=getenv("NEXT_GPT_DATA_DIR");
$registry=new NextGpt\ServerRegistry(new NextGpt\CredentialStore($dir."/profiles.enc",NextGpt\MasterKeyProvider::fromEnvironment()));
$gateway=(new NextGpt\WorkspaceFactory($registry,$dir."/workspaces"))->open("fixture")["gateway"];
$draft=$gateway->draftMedia("Anatomia/Opisy/demo.txt","ex1","FMA:1","Fixture","CC0");
$gateway->approveDraft($draft["revision"]);
' "$app"
call index.php/atlasMedia "$(jq -cn --arg v "$before" '{exercise:"ex1",setVersion:$v}')" | jq -e '.restart==true and .entries==[]'
call mcp.php '{"jsonrpc":"2.0","id":13,"method":"tools/call","params":{"name":"atlasMedia","arguments":{"exercise":"ex1","setVersion":"latest"}}}' |
  jq -e --arg old "$before" '(.result.content[0].text|fromjson) | .restart==false and .setVersion!=$old and .entries[0].path=="Anatomia/Opisy/demo.txt"'
echo 'Native NC27 gateway tests passed'
