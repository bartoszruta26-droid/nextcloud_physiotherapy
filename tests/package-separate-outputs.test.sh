#!/usr/bin/env bash
# Check overlapping local package runs with separate outputs and no network.
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
repo="$tmp/source only"
export TMPDIR="$tmp/staging"
export BARRIER="$tmp/barrier"
mkdir -p "$repo/scripts" "$TMPDIR" "$BARRIER"
cp -- "$root/scripts/package-nextcloud.sh" "$root/scripts/verify-nextcloud-package.sh" "$repo/scripts/"
apps=(nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus
      nextcloud_anatomy_atlas nextcloud_exercise_atlas)
for app in "${apps[@]}"; do
  base="$repo"
  if [[ "$app" != nextcloud_physiotherapy ]]; then base="$repo/apps/$app"; fi
  mkdir -p "$base"/{appinfo,lib/AppInfo,templates,js,css,img}
  printf '<info><id>%s</id></info>\n' "$app" > "$base/appinfo/info.xml"
  touch "$base/appinfo/routes.php" "$base/lib/AppInfo/Application.php" "$base/templates/main.php"
  printf '%s\n' "$app" > "$base/README.md"
done
printf 'fixture license\n' > "$repo/LICENSE"
printf '{}\n' > "$repo/apps/nextcloud_dicomplus/package.json"
cat > "$repo/apps/nextcloud_dicomplus/build-assets.sh" <<'FIXTURE'
set -euo pipefail
cd -- "$(dirname -- "$0")"
case "$RUN_ID" in
  one) other=two;;
  two) other=one;;
  *) exit 71;;
esac
: > "$BARRIER/$RUN_ID"
for ((attempt=0; attempt<200; attempt++)); do
  [[ ! -f "$BARRIER/$other" ]] || break
  sleep .02
done
[[ -f "$BARRIER/$other" ]]
mkdir -p js/vendor
printf 'fixture parser %s\n' "$RUN_ID" > js/vendor/dicomParser.min.js
printf 'fixture parser license\n' > js/vendor/dicom-parser.LICENSE
FIXTURE

RUN_ID=one bash "$repo/scripts/package-nextcloud.sh" "$tmp/output one" > "$tmp/one.log" 2>&1 &
one=$!
RUN_ID=two bash "$repo/scripts/package-nextcloud.sh" "$tmp/output two" > "$tmp/two.log" 2>&1 &
two=$!
status=0
wait "$one" || status=1
wait "$two" || status=1
if ((status)); then cat "$tmp/one.log" "$tmp/two.log" >&2; exit 1; fi
for run in one two; do
  for app in "${apps[@]}"; do
    bash "$root/scripts/verify-nextcloud-package.sh" "$tmp/output $run/$app.tar.gz" "$app"
  done
  actual="$(tar -xOzf "$tmp/output $run/nextcloud_dicomplus.tar.gz" nextcloud_dicomplus/js/vendor/dicomParser.min.js)"
  [[ "$actual" == "fixture parser $run" ]]
done
[[ -z "$(find "$TMPDIR" -mindepth 1 -print -quit)" ]]
[[ ! -e "$repo/dist" && ! -e "$repo/apps/nextcloud_dicomplus/js/vendor" ]]
echo 'Two overlapping test builds produced five verified packages per output.'
