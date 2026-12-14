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
echo 'Package verification tests OK'
