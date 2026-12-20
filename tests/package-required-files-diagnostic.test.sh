#!/usr/bin/env bash
# Exercise exact diagnostics with incomplete local build outputs, never a live install.
set -euo pipefail
root="$(cd -- "$(dirname -- "$0")/.." && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
app=nextcloud_exercise_atlas
base="$tmp/$app"
archive="$tmp/test.tar.gz"
mkdir -p "$base"/{appinfo,lib/AppInfo,templates}
printf '<info><id>%s</id></info>\n' "$app" > "$base/appinfo/info.xml"
required=(appinfo/info.xml appinfo/routes.php lib/AppInfo/Application.php templates/main.php LICENSE)
for item in "${required[@]:1}"; do
  printf 'locally built fixture\n' > "$base/$item"
done

verify() {
  tar -C "$tmp" -czf "$archive" "$app" || return
  bash "$root/scripts/verify-nextcloud-package.sh" "$archive" "$app"
}

verify > "$tmp/stdout" 2> "$tmp/stderr"
grep -Fxq -- "Verified package layout: $app" "$tmp/stdout"
[[ ! -s "$tmp/stderr" ]]
for item in "${required[@]}"; do
  mv -- "$base/$item" "$tmp/held"
  status=0
  verify > "$tmp/stdout" 2> "$tmp/stderr" || status=$?
  [[ $status == 1 && ! -s "$tmp/stdout" ]]
  [[ "$(cat -- "$tmp/stderr")" == "Missing $item" ]]
  mv -- "$tmp/held" "$base/$item"
  printf 'Missing %s reported precisely\n' "$item"
done
verify
