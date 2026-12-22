#!/usr/bin/env bash
# Exercise failure of the asset builder itself; no npm, network, or server.
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
repo="$tmp/repo"
out="$tmp/out directory"
export TMPDIR="$tmp/staging"
mkdir -p "$repo/scripts" "$out" "$TMPDIR"
cp -- "$root/scripts/package-nextcloud.sh" "$repo/scripts/"
printf 'fixture license\n' > "$repo/LICENSE"
for part in appinfo lib templates js css img; do mkdir -p "$repo/$part"; done
for app in nextcloud_patients nextcloud_dicomplus; do
  for part in appinfo lib templates js css img; do mkdir -p "$repo/apps/$app/$part"; done
  printf 'synthetic fixture\n' > "$repo/apps/$app/README.md"
done
for app in nextcloud_anatomy_atlas nextcloud_exercise_atlas; do
  for part in appinfo lib templates img; do mkdir -p "$repo/apps/$app/$part"; done
done
printf '{}\n' > "$repo/apps/nextcloud_dicomplus/package.json"
cat > "$repo/apps/nextcloud_dicomplus/build-assets.sh" <<'ASSET_STUB'
printf '%s\n' 'synthetic asset build failed' >&2
exit 73
ASSET_STUB
cat > "$repo/scripts/verify-nextcloud-package.sh" <<'VERIFY_STUB'
printf '%s\n' 'verification must not begin' >&2
exit 74
VERIFY_STUB
for app in nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus nextcloud_anatomy_atlas nextcloud_exercise_atlas; do
  printf 'previous synthetic %s\n' "$app" > "$out/$app.tar.gz"
done
(cd -- "$out" && sha256sum -- *.tar.gz) > "$tmp/before"
status=0
bash "$repo/scripts/package-nextcloud.sh" "$out" > "$tmp/stdout" 2> "$tmp/stderr" || status=$?
[[ "$status" == 73 ]]
grep -Fxq 'synthetic asset build failed' "$tmp/stderr"
grep -Fxq 'Asset build failed for nextcloud_dicomplus (exit 73); no packages were replaced.' "$tmp/stderr"
if grep -Fq 'verification must not begin' "$tmp/stderr" || grep -Fq 'Packages in' "$tmp/stdout"; then
  echo 'An asset build failure cannot start verification or claim success.' >&2
  exit 1
fi
(cd -- "$out" && sha256sum -- *.tar.gz) > "$tmp/after"
cmp "$tmp/before" "$tmp/after"
[[ -z "$(find "$TMPDIR" -mindepth 1 -print -quit)" ]]
echo 'Asset failure propagated, staging cleaned, five previous outputs unchanged.'
