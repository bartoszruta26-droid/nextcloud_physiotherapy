#!/usr/bin/env bash
# Recover a synthetic packaging run after an interrupted promotion, without reusing its output.
set -euo pipefail
export LC_ALL=C
root="$(cd -- "$(dirname -- "$0")/.." && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
repo="$tmp/fixture repo"
out="$tmp/candidates"
mkdir -p "$repo/scripts"
cp "$root/scripts/"{package-nextcloud,verify-nextcloud-package}.sh "$repo/scripts/"

fixture_app(){
 local app="$1" directory="$2"
 mkdir -p "$directory"/{appinfo,lib/AppInfo,templates,js,css,img}
 printf '<info><id>%s</id></info>\n' "$app" > "$directory/appinfo/info.xml"
 touch "$directory/appinfo/routes.php" "$directory/lib/AppInfo/Application.php" "$directory/templates/main.php"
 printf '%s\n' 'synthetic-only fixture' > "$directory/README.md"
}
fixture_app nextcloud_physiotherapy "$repo"
fixture_app nextcloud_patients "$repo/apps/nextcloud_patients"
fixture_app nextcloud_dicomplus "$repo/apps/nextcloud_dicomplus"
fixture_app nextcloud_anatomy_atlas "$repo/apps/nextcloud_anatomy_atlas"
fixture_app nextcloud_exercise_atlas "$repo/apps/nextcloud_exercise_atlas"
for app in nextcloud_anatomy_atlas nextcloud_exercise_atlas; do
 mkdir -p "$repo/apps/$app/l10n"
 printf '{}\n' > "$repo/apps/$app/l10n/pl.json"
done
mkdir -p "$repo/apps/nextcloud_exercise_atlas/third_party/musclemap"
printf 'synthetic MIT notice\n' > "$repo/apps/nextcloud_exercise_atlas/third_party/musclemap/LICENSE"
printf 'synthetic license\n' > "$repo/LICENSE"
printf '{}\n' > "$repo/apps/nextcloud_dicomplus/package.json"
cat > "$repo/apps/nextcloud_dicomplus/build-assets.sh" <<'STUB'
#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
mkdir -p js/vendor
printf 'local test fixture\n' > js/vendor/dicomParser.min.js
if [[ "${MISSING_VENDOR_LICENSE:-0}" == 0 ]]; then
 printf 'synthetic license\n' > js/vendor/dicom-parser.LICENSE
fi
STUB

bash "$repo/scripts/package-nextcloud.sh" "$out"
(
 cd -- "$out"
 [[ $(find . -maxdepth 1 -name '*.tar.gz' -type f | wc -l) -eq 5 ]]
 for app in nextcloud_anatomy_atlas nextcloud_exercise_atlas; do
  [[ "$(tar -xOzf "$app.tar.gz" "$app/l10n/pl.json")" == '{}' ]]
 done
 [[ "$(tar -xOzf nextcloud_exercise_atlas.tar.gz nextcloud_exercise_atlas/third_party/musclemap/LICENSE)" == 'synthetic MIT notice' ]]
 sha256sum ./*.tar.gz > "$tmp/original.sha256"
)

# Inject failure at the second promotion; never write outside the fixture.
real_mv="$(command -v mv)"
mkdir -p "$tmp/mv-bin" "$tmp/mv-stage"
cat > "$tmp/mv-bin/mv" <<'STUB_MV'
#!/usr/bin/env bash
set -euo pipefail
dst="${@: -1}"
case "$dst" in
 "$FIXTURE_OUT/nextcloud_physiotherapy.tar.gz")
  "$REAL_MV" "$@"
  printf '%s\n' first > "$FIXTURE_TRACE"
  ;;
 "$FIXTURE_OUT/nextcloud_patients.tar.gz")
  grep -Fxq first "$FIXTURE_TRACE"
  printf '%s\n' 'synthetic second promotion failure' >&2
  exit 74
  ;;
 *) printf 'Unexpected mock destination: %s\n' "$dst" >&2; exit 98 ;;
esac
STUB_MV
chmod +x "$tmp/mv-bin/mv"
printf 'changed root fixture\n' > "$repo/LICENSE"
status=0
PATH="$tmp/mv-bin:$PATH" REAL_MV="$real_mv" TMPDIR="$tmp/mv-stage" FIXTURE_OUT="$out" FIXTURE_TRACE="$tmp/promotion.trace" \
 bash "$repo/scripts/package-nextcloud.sh" "$out" > "$tmp/mv-failed.log" 2>&1 || status=$?
[[ "$status" == 74 ]]
grep -Fxq 'synthetic second promotion failure' "$tmp/mv-failed.log"
! grep -Fq 'Packages in ' "$tmp/mv-failed.log"
[[ -z "$(find "$tmp/mv-stage" -mindepth 1 -print -quit)" ]]

# Capture the interrupted directory; do not treat it as a valid release.
(cd "$out" && sha256sum ./*.tar.gz > "$tmp/interrupted.sha256")
recovered="$tmp/fresh candidates"
bash "$repo/scripts/package-nextcloud.sh" "$recovered" > "$tmp/recovered.log"
grep -Fxq "Packages in $recovered" "$tmp/recovered.log"
[[ $(find "$recovered" -maxdepth 1 -name '*.tar.gz' -type f | wc -l) == 5 ]]
for app in nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus nextcloud_anatomy_atlas nextcloud_exercise_atlas; do
 bash "$repo/scripts/verify-nextcloud-package.sh" "$recovered/$app.tar.gz" "$app"
 [[ "$(tar -xOzf "$recovered/$app.tar.gz" "$app/LICENSE")" == 'changed root fixture' ]]
done
(cd "$out" && sha256sum -c "$tmp/interrupted.sha256")
echo 'Fresh output contains five verified new archives; interrupted directory unchanged.'
