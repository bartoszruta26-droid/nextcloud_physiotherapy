#!/usr/bin/env bash
# Package the same synthetic tree twice; failing verification must not replace outputs.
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
printf 'changed root fixture\n' > "$repo/LICENSE"
if MISSING_VENDOR_LICENSE=1 bash "$repo/scripts/package-nextcloud.sh" "$out" > "$tmp/failed.log" 2>&1; then
 echo 'Incomplete DICOM archive was accepted' >&2
 exit 1
fi
grep -Fq 'Missing js/vendor/dicom-parser.LICENSE' "$tmp/failed.log"
(cd -- "$out" && sha256sum -c "$tmp/original.sha256")
echo 'All five previous candidates survive failure of DICOM verification.'

# Fail while writing the second candidate, before the verifier can inspect it.
real_tar="$(command -v tar)"
mkdir -p "$tmp/bin" "$tmp/staging"
cat > "$tmp/bin/tar" <<'STUB_TAR'
#!/usr/bin/env bash
set -euo pipefail
if [[ "$*" == *' -czf '* && "$*" == *'/nextcloud_patients.tar.gz '* ]]; then
 printf '%s\n' 'synthetic archive write failure' >&2
 exit 73
fi
exec "$REAL_TAR" "$@"
STUB_TAR
chmod +x "$tmp/bin/tar"
if PATH="$tmp/bin:$PATH" REAL_TAR="$real_tar" TMPDIR="$tmp/staging" \
 bash "$repo/scripts/package-nextcloud.sh" "$out" > "$tmp/tar-failed.log" 2>&1; then
 echo 'Archive write failure was reported as success' >&2
 exit 1
fi
grep -Fq 'synthetic archive write failure' "$tmp/tar-failed.log"
(cd -- "$out" && sha256sum -c "$tmp/original.sha256")
[[ -z "$(find "$tmp/staging" -mindepth 1 -print -quit)" ]]
echo 'All previous packages survive archive write failure, and staging is cleaned.'

# Invalid output arguments must not stage, publish or overwrite anything.
for mode in extra empty; do
 status=0
 if [[ "$mode" == extra ]]; then
  bash "$repo/scripts/package-nextcloud.sh" "$out" extra > "$tmp/args.log" 2>&1 || status=$?
 else
  bash "$repo/scripts/package-nextcloud.sh" "" > "$tmp/args.log" 2>&1 || status=$?
 fi
 [[ "$status" == 2 ]]
 grep -Fxq 'Usage: package-nextcloud.sh [OUTPUT_DIR]' "$tmp/args.log"
 (cd -- "$out" && sha256sum -c "$tmp/original.sha256")
done
echo 'Invalid output arguments leave all candidates unchanged.'

# A successful rebuild must publish all five updated archive contents.
bash "$repo/scripts/package-nextcloud.sh" "$out"
for app in nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus nextcloud_anatomy_atlas nextcloud_exercise_atlas; do
 bash "$repo/scripts/verify-nextcloud-package.sh" "$out/$app.tar.gz" "$app"
 [[ "$(tar -xOzf "$out/$app.tar.gz" "$app/LICENSE")" == 'changed root fixture' ]]
done
(cd -- "$out" && sha256sum ./*.tar.gz > "$tmp/rebuilt.sha256" && sha256sum -c "$tmp/rebuilt.sha256")
if cmp -s "$tmp/original.sha256" "$tmp/rebuilt.sha256"; then
 echo 'Rebuilt candidate hashes unexpectedly unchanged' >&2
 exit 1
fi
echo 'Successful rebuild publishes all five verified updated archives.'

# A directory at an expected archive name must not affect other outputs.
blocked="$tmp/blocked publication"
mkdir -p "$blocked/nextcloud_patients.tar.gz"
printf 'preserve first candidate\n' > "$blocked/nextcloud_physiotherapy.tar.gz"
printf 'preserve third candidate\n' > "$blocked/nextcloud_dicomplus.tar.gz"
(cd -- "$blocked" && sha256sum nextcloud_physiotherapy.tar.gz nextcloud_dicomplus.tar.gz > "$tmp/blocked.sha256")
if bash "$repo/scripts/package-nextcloud.sh" "$blocked" > "$tmp/blocked.log" 2>&1; then
 echo 'Invalid publication directory accepted' >&2
 exit 1
fi
grep -Fq 'Package output is a directory:' "$tmp/blocked.log"
(cd -- "$blocked" && sha256sum -c "$tmp/blocked.sha256")
[[ -d "$blocked/nextcloud_patients.tar.gz" ]]
[[ -z "$(find "$blocked/nextcloud_patients.tar.gz" -mindepth 1 -print -quit)" ]]
echo 'Invalid publication target leaves other outputs untouched.'

# The default output belongs to the source tree, but an explicit relative
# path belongs to the caller. A separate working directory must not mix them.
caller="$tmp/caller with spaces"
mkdir -p "$caller"
(
 cd -- "$caller"
 bash "$repo/scripts/package-nextcloud.sh" > "$tmp/default-path.log"
)
grep -Fxq "Packages in $repo/dist" "$tmp/default-path.log"
[[ ! -e "$caller/dist" ]]
(cd -- "$repo/dist" && sha256sum ./*.tar.gz > "$tmp/default-path.sha256")
printf '%s\n' 'relative output source fixture' > "$repo/LICENSE"
relative="relative packages"
(
 cd -- "$caller"
 bash "$repo/scripts/package-nextcloud.sh" "$relative" > "$tmp/relative-path.log"
)
grep -Fxq "Packages in $caller/$relative" "$tmp/relative-path.log"
[[ ! -e "$repo/$relative" ]]
[[ "$(find "$caller/$relative" -maxdepth 1 -type f -name '*.tar.gz' | wc -l)" -eq 5 ]]
for app in nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus nextcloud_anatomy_atlas nextcloud_exercise_atlas; do
 archive="$caller/$relative/$app.tar.gz"
 bash "$repo/scripts/verify-nextcloud-package.sh" "$archive" "$app"
 [[ "$(tar -xOzf "$archive" "$app/LICENSE")" == 'relative output source fixture' ]]
done
(cd -- "$repo/dist" && sha256sum -c "$tmp/default-path.sha256")
echo 'Default and relative outputs stay separate when called outside the source tree.'
