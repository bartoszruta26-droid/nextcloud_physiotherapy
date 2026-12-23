#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
set -euo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
app=nextcloud_physiotherapy
mkdir -p "$tmp/bin" "$tmp/directory" "$tmp/$app/"{appinfo,lib/AppInfo,templates}
mkfifo "$tmp/incoming"
export TAR_TRACE="$tmp/tar.calls"
cat > "$tmp/bin/tar" <<'STUB'
#!/usr/bin/env bash
printf 'unexpected tar call\n' >> "$TAR_TRACE"
exit 79
STUB
chmod +x "$tmp/bin/tar"
script="$root/scripts/verify-nextcloud-package.sh"
check_refused(){
 local file=$1 message=$2 rc=0
 PATH="$tmp/bin:$PATH" bash "$script" "$file" "$app" </dev/null > "$tmp/out" 2> "$tmp/err" || rc=$?
 if [[ "$rc" -ne 1 || -e "$TAR_TRACE" ]]; then
  printf 'Invalid archive operand entered tar or returned wrong status: %s (%s)\n' "$file" "$rc" >&2
  exit 1
 fi
 test ! -s "$tmp/out"
 printf '%s\n' "$message" | cmp - "$tmp/err"
}
check_refused - 'Archive must be a local file, not stdin. Use ./- for a file named -.'
for object in directory incoming missing; do
 check_refused "$tmp/$object" "Archive is not a regular file: $tmp/$object"
done

printf '<info><id>%s</id></info>\n' "$app" > "$tmp/$app/appinfo/info.xml"
touch "$tmp/$app/appinfo/routes.php" "$tmp/$app/lib/AppInfo/Application.php" "$tmp/$app/templates/main.php" "$tmp/$app/LICENSE"
tar -C "$tmp" -czf "$tmp/-" "$app"
(
 cd -- "$tmp"
 bash "$script" ./- "$app" > "$tmp/out" 2> "$tmp/err"
)
test ! -s "$tmp/err"
printf 'Verified package layout: %s\n' "$app" | cmp - "$tmp/out"
echo 'Verified local archive preflight and an explicit file named dash.'
