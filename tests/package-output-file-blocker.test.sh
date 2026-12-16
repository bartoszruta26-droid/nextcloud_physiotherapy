#!/usr/bin/env bash
# A regular file must not be replaced when it blocks the output directory.
set -euo pipefail
export LC_ALL=C
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
repo="$tmp/source root"
mkdir -p "$repo/scripts" "$tmp/bin" "$tmp/staging directory"
cp -- "$root/scripts/package-nextcloud.sh" "$repo/scripts/"
export TMPDIR="$tmp/staging directory" TRACE="$tmp/mktemp-called"
cat > "$tmp/bin/mktemp" <<'STUB'
#!/usr/bin/env bash
printf 'staging requested\n' > "$TRACE"
exit 81
STUB
chmod +x "$tmp/bin/mktemp"
blocker="$tmp/regular file"
printf 'must remain byte-for-byte identical\n' > "$blocker"
expected="$(sha256sum -- "$blocker")"
for output in "$blocker" "$blocker/nested"; do
  status=0
  PATH="$tmp/bin:$PATH" bash "$repo/scripts/package-nextcloud.sh" "$output" \
    > "$tmp/stdout" 2> "$tmp/stderr" || status=$?
  [[ "$status" == 1 ]]
  [[ ! -s "$tmp/stdout" ]]
  grep -Fq -- "$blocker" "$tmp/stderr"
  [[ "$(sha256sum -- "$blocker")" == "$expected" ]]
  [[ ! -e "$TRACE" && ! -e "$repo/dist" ]]
  [[ -z "$(find "$TMPDIR" -mindepth 1 -print -quit)" ]]
  printf 'Blocked without staging: %s\n' "${output#"$tmp/"}"
done
