#!/usr/bin/env bash
set -euo pipefail
root="$(cd -- "$(dirname -- "$0")/.." && pwd)"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
app=nextcloud_physiotherapy
mkdir -p "$tmp/$app/appinfo" "$tmp/$app/lib/AppInfo" "$tmp/$app/templates"
printf '<info><id>%s</id></info>\n' "$app" > "$tmp/$app/appinfo/info.xml"
touch "$tmp/$app/appinfo/routes.php" "$tmp/$app/lib/AppInfo/Application.php" "$tmp/$app/templates/main.php" "$tmp/$app/LICENSE"
make_archive(){ tar -C "$tmp" -czf "$tmp/test.tar.gz" "$app"; }
verify(){ bash "$root/scripts/verify-nextcloud-package.sh" "$tmp/test.tar.gz" "$1"; }
reject(){ if verify "$1"; then echo 'Invalid package accepted' >&2; exit 1; fi; }
make_archive; verify "$app"
reject nextcloud_patients
reject invalid
printf '<info><id>wrong</id></info>\n' > "$tmp/$app/appinfo/info.xml"
make_archive; reject "$app"
printf '<info><id>%s</id></info>\n' "$app" > "$tmp/$app/appinfo/info.xml"
rm "$tmp/$app/LICENSE"; make_archive; reject "$app"
touch "$tmp/$app/LICENSE"
mkdir -p "$tmp/$app/node_modules"; touch "$tmp/$app/node_modules/test"; make_archive; reject "$app"
app=nextcloud_dicomplus
mkdir -p "$tmp/$app/appinfo" "$tmp/$app/lib/AppInfo" "$tmp/$app/templates" "$tmp/$app/js/vendor"
printf '<info><id>%s</id></info>\n' "$app" > "$tmp/$app/appinfo/info.xml"
touch "$tmp/$app/appinfo/routes.php" "$tmp/$app/lib/AppInfo/Application.php" "$tmp/$app/templates/main.php" "$tmp/$app/LICENSE"
printf 'fixture, not executable\n' > "$tmp/$app/js/vendor/dicomParser.min.js"
printf 'fixture license\n' > "$tmp/$app/js/vendor/dicom-parser.LICENSE"
make_archive; verify "$app"
for asset in dicomParser.min.js dicom-parser.LICENSE; do
 mv -- "$tmp/$app/js/vendor/$asset" "$tmp/$app/js/vendor/$asset.backup"
 make_archive
 reject "$app"
 mv -- "$tmp/$app/js/vendor/$asset.backup" "$tmp/$app/js/vendor/$asset"
done
make_archive; verify "$app"
# An incomplete download must not be accepted even if tar can list its entries.
cp "$tmp/test.tar.gz" "$tmp/intact.tar.gz"
archive_size=$(wc -c < "$tmp/intact.tar.gz")
head -c "$((archive_size - 8))" "$tmp/intact.tar.gz" > "$tmp/test.tar.gz"
reject "$app"
# Plain text saved under the expected archive name is also not a package.
printf '%s\n' 'Not a tar.gz archive.' > "$tmp/test.tar.gz"
reject "$app"
cp "$tmp/intact.tar.gz" "$tmp/test.tar.gz"
verify "$app"
# Distinguish a valid gzip with no members from the supported Patients package.
tar -czf "$tmp/test.tar.gz" --files-from /dev/null
if verify nextcloud_patients > "$tmp/empty.log" 2>&1; then
 echo 'Empty but readable archive accepted' >&2
 exit 1
fi
grep -Fxq 'Empty archive' "$tmp/empty.log"

app=nextcloud_patients
mkdir -p "$tmp/$app/appinfo" "$tmp/$app/lib/AppInfo" "$tmp/$app/templates"
printf '<info><id>%s</id></info>\n' "$app" > "$tmp/$app/appinfo/info.xml"
touch "$tmp/$app/appinfo/routes.php" "$tmp/$app/lib/AppInfo/Application.php" "$tmp/$app/templates/main.php" "$tmp/$app/LICENSE"
make_archive; verify "$app"
reject nextcloud_physiotherapy
reject nextcloud_dicomplus
# The two atlas packages share the same layout but never the same app ID.
for app in nextcloud_anatomy_atlas nextcloud_exercise_atlas; do
 mkdir -p "$tmp/$app/appinfo" "$tmp/$app/lib/AppInfo" "$tmp/$app/templates"
 printf '<info><id>%s</id></info>\n' "$app" > "$tmp/$app/appinfo/info.xml"
 touch "$tmp/$app/appinfo/routes.php" "$tmp/$app/lib/AppInfo/Application.php" "$tmp/$app/templates/main.php" "$tmp/$app/LICENSE"
done
for app in nextcloud_anatomy_atlas nextcloud_exercise_atlas; do
 if [[ "$app" == nextcloud_anatomy_atlas ]]; then other=nextcloud_exercise_atlas; else other=nextcloud_anatomy_atlas; fi
 make_archive
 verify "$app"
 reject "$other"
 printf '<info><id>%s</id></info>\n' "$other" > "$tmp/$app/appinfo/info.xml"
 make_archive
 if verify "$app" > "$tmp/atlas-id.log" 2>&1; then
  echo 'Atlas package accepted the other atlas manifest' >&2
  exit 1
 fi
 grep -Fxq 'Mismatched application ID' "$tmp/atlas-id.log"
done
echo 'Package verification tests OK'
