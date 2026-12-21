#!/usr/bin/env bash
# A valid candidate can be checked after download or rename without changing its identity.
set -euo pipefail
root=$(cd -- "$(dirname -- "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
app=nextcloud_exercise_atlas
fixture="$tmp/source/$app"
mkdir -p "$fixture/appinfo" "$fixture/lib/AppInfo" "$fixture/templates" "$tmp/pobrane paczki"
printf '<info><id>%s</id></info>\n' "$app" > "$fixture/appinfo/info.xml"
touch "$fixture/appinfo/routes.php" "$fixture/lib/AppInfo/Application.php" "$fixture/templates/main.php" "$fixture/LICENSE"
archive="$tmp/pobrane paczki/- Atlas ćwiczeń [kopia].tar.gz"
tar -C "$tmp/source" -czf "$archive" "$app"
cp -- "$archive" "$tmp/reference.tar.gz"
expected="Verified package layout: $app"
check() {
 local name=$1 result
 result=$(bash "$root/scripts/verify-nextcloud-package.sh" "$name" "$app")
 [[ "$result" == "$expected" ]]
}
check "$archive"
(
 cd -- "$tmp"
 check "pobrane paczki/${archive##*/}"
 cd -- "$tmp/pobrane paczki"
 check "./${archive##*/}"
)
# The verifier performs no extraction and does not rewrite the original.
[[ -f "$archive" && ! -e "$tmp/pobrane paczki/$app" ]]
cmp -s -- "$archive" "$tmp/reference.tar.gz"
printf '%s\n' 'Archive path: three supported forms verified without extraction.'
