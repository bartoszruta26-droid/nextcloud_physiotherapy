#!/usr/bin/env bash
# Verify packages built by the repository, without extracting them.
set -euo pipefail
[[ $# == 2 ]] || { echo 'Usage: verify-nextcloud-package.sh ARCHIVE APP_ID' >&2; exit 2; }
archive=$1
app=$2
case "$app" in nextcloud_physiotherapy|nextcloud_patients|nextcloud_dicomplus|nextcloud_anatomy_atlas|nextcloud_exercise_atlas) ;; *) echo 'Unknown app ID' >&2; exit 2;; esac
if [[ "$archive" == "-" ]]; then
 echo 'Archive must be a local file, not stdin. Use ./- for a file named -.' >&2
 exit 1
fi
if [[ ! -f "$archive" ]]; then
 printf 'Archive is not a regular file: %s\n' "$archive" >&2
 exit 1
fi
listing=$(tar -tzf "$archive")
[[ -n "$listing" ]] || { echo 'Empty archive' >&2; exit 1; }
while IFS= read -r entry; do
 [[ "$entry" == "$app/"* ]] || { echo 'Unexpected package root' >&2; exit 1; }
 case "/$entry/" in */../*|*/./*|*/node_modules/*|*/.git/*) echo 'Unexpected package entry' >&2; exit 1;; esac
done <<< "$listing"
for required in appinfo/info.xml appinfo/routes.php lib/AppInfo/Application.php templates/main.php LICENSE; do
 grep -Fxq "$app/$required" <<< "$listing" || { echo "Missing $required" >&2; exit 1; }
done
info=$(tar -xOzf "$archive" "$app/appinfo/info.xml")
grep -Fq "<id>$app</id>" <<< "$info" || { echo 'Mismatched application ID' >&2; exit 1; }
if [[ "$app" == nextcloud_dicomplus ]]; then
 for required in js/vendor/dicomParser.min.js js/vendor/dicom-parser.LICENSE; do
  grep -Fxq "$app/$required" <<< "$listing" || { echo "Missing $required" >&2; exit 1; }
 done
fi
printf 'Verified package layout: %s\n' "$app"
