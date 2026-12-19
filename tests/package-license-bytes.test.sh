#!/usr/bin/env bash
# C-09: exact bytes of the first- and third-party notices in local archives.
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
repo="$tmp/source"
out="$tmp/output"
mkdir -p "$repo/scripts" "$tmp/bin"
cp -- "$root/scripts/package-nextcloud.sh" "$root/scripts/verify-nextcloud-package.sh" "$repo/scripts/"
apps=(nextcloud_physiotherapy nextcloud_patients nextcloud_dicomplus nextcloud_anatomy_atlas nextcloud_exercise_atlas)
for app in "${apps[@]}"; do
  base="$repo"
  if [[ "$app" != nextcloud_physiotherapy ]]; then base="$repo/apps/$app"; fi
  for part in appinfo lib/AppInfo templates js css img; do mkdir -p "$base/$part"; done
  printf '<info><id>%s</id></info>\n' "$app" > "$base/appinfo/info.xml"
  touch "$base/appinfo/routes.php" "$base/lib/AppInfo/Application.php" "$base/templates/main.php" "$base/README.md"
done
dicom="$repo/apps/nextcloud_dicomplus"
cp -- "$root/apps/nextcloud_dicomplus/build-assets.sh" "$dicom/"
printf '{}\n' > "$dicom/package.json"
printf 'First-party fixture\r\nSecond line\r\n' > "$repo/LICENSE"
printf 'QR fixture, no final newline' > "$repo/js/qrcode-LICENSE.txt"
printf 'Biofeedback fixture\n\n' > "$dicom/js/biofeedback-LICENSE.txt"
printf 'Parser fixture\r\nNo final newline' > "$tmp/parser-license"
export FIXTURE_PARSER_LICENSE="$tmp/parser-license"
cat > "$tmp/bin/npm" <<'STUB'
#!/usr/bin/env bash
set -euo pipefail
[[ "$1" == install ]]
mkdir -p node_modules/dicom-parser/dist
printf 'not executable, test fixture\n' > node_modules/dicom-parser/dist/dicomParser.min.js
cp -- "$FIXTURE_PARSER_LICENSE" node_modules/dicom-parser/LICENSE
STUB
chmod +x "$tmp/bin/npm"
PATH="$tmp/bin:$PATH" bash "$repo/scripts/package-nextcloud.sh" "$out"
assert_bytes() {
  local app=$1 member=$2 expected=$3
  tar -xOzf "$out/$app.tar.gz" "$app/$member" > "$tmp/license-under-test"
  cmp -- "$expected" "$tmp/license-under-test" || { echo "License bytes differ: $app/$member" >&2; return 1; }
}
for app in "${apps[@]}"; do
  assert_bytes "$app" LICENSE "$repo/LICENSE"
done
assert_bytes nextcloud_physiotherapy js/qrcode-LICENSE.txt "$repo/js/qrcode-LICENSE.txt"
assert_bytes nextcloud_dicomplus js/biofeedback-LICENSE.txt "$dicom/js/biofeedback-LICENSE.txt"
assert_bytes nextcloud_dicomplus js/vendor/dicom-parser.LICENSE "$tmp/parser-license"
echo 'Eight packaged notice files match their fixture sources byte for byte.'
