#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
set -euo pipefail
root="$(cd -- "$(dirname -- "$0")/.." && pwd -P)"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
mkdir -p "$tmp/bin" "$tmp/caller"
export TRACE="$tmp/calls"

# Do not stage a package even if the script fails to recognize the help flag.
cat > "$tmp/bin/mkdir" <<'STUB'
#!/usr/bin/env bash
printf '%s\n' "$@" >> "$TRACE"
exit 79
STUB
chmod +x "$tmp/bin/mkdir"
export PATH="$tmp/bin:$PATH"

script="$root/scripts/package-nextcloud.sh"
cd -- "$tmp/caller"
bash "$script" --help > "$tmp/out" 2> "$tmp/err"
grep -Fxq 'Usage: package-nextcloud.sh [OUTPUT_DIR]' "$tmp/out"
grep -Fq './--help for a directory literally named --help' "$tmp/out"
[[ ! -s "$tmp/err" && ! -e "$TRACE" && ! -e --help ]]

status=0
bash "$script" --help extra > "$tmp/out" 2> "$tmp/err" || status=$?
[[ "$status" == 2 && ! -s "$tmp/out" && ! -e "$TRACE" ]]
grep -Fxq 'Usage: package-nextcloud.sh [OUTPUT_DIR]' "$tmp/err"

status=0
bash "$script" ./--help > "$tmp/out" 2> "$tmp/err" || status=$?
[[ "$status" == 1 && ! -s "$tmp/out" ]]
printf '%s\n' -p -- ./--help | cmp - "$TRACE"
grep -Fxq 'Could not create package output directory: ./--help' "$tmp/err"

echo 'Help is read-only and ./--help remains an explicit output path.'
