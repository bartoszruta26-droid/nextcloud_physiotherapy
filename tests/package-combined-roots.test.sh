#!/usr/bin/env bash
# C-07: an accidentally combined bundle is not a single installable app.
set -euo pipefail
root="$(CDPATH= cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
atlas=nextcloud_exercise_atlas
plans=nextcloud_physiotherapy
file="$tmp/candidate.tar.gz"
for app in "$atlas" "$plans"; do
 mkdir -p "$tmp/$app"/{appinfo,lib/AppInfo,templates}
 printf '<info><id>%s</id></info>\n' "$app" > "$tmp/$app/appinfo/info.xml"
 touch "$tmp/$app/appinfo/routes.php" "$tmp/$app/lib/AppInfo/Application.php" "$tmp/$app/templates/main.php" "$tmp/$app/LICENSE"
 tar -C "$tmp" -czf "$file" "$app"
 bash "$root/scripts/verify-nextcloud-package.sh" "$file" "$app"
done

assert_combined_rejected() {
 local expected=$1 other=$2
 tar -C "$tmp" -czf "$file" "$expected" "$other"
 if bash "$root/scripts/verify-nextcloud-package.sh" "$file" "$expected" > "$tmp/verification.log" 2>&1; then
  printf 'Combined archive incorrectly accepted as %s\n' "$expected" >&2
  return 1
 fi
 grep -Fxq 'Unexpected package root' "$tmp/verification.log"
 printf 'Combined archive correctly rejected as %s\n' "$expected"
}
assert_combined_rejected "$atlas" "$plans"
assert_combined_rejected "$plans" "$atlas"
