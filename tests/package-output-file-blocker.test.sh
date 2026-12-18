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
check_blocked_output() {
  local output="$1" status=0
  PATH="$tmp/bin:$PATH" bash "$repo/scripts/package-nextcloud.sh" "$output" \
    > "$tmp/stdout" 2> "$tmp/stderr" || status=$?
  if [[ "$status" != 1 || -s "$tmp/stdout" ]] ||
     ! grep -Fxq -- "Could not create package output directory: $output" "$tmp/stderr" ||
     [[ "$(sha256sum -- "$blocker")" != "$expected" ]] ||
     [[ -e "$TRACE" || -e "$repo/dist" ]] ||
     [[ -n "$(find "$TMPDIR" -mindepth 1 -print -quit)" ]]; then
    printf 'Unexpected packaging failure mode for %s (status %s)\n' "${output#"$tmp/"}" "$status" >&2
    cat -- "$tmp/stderr" >&2
    exit 1
  fi
  printf 'Blocked without staging: %s\n' "${output#"$tmp/"}"
}

for output in "$blocker" "$blocker/nested"; do
  check_blocked_output "$output"
done

# Diagnostics from the host mkdir may differ. Even silent failure gets
# the packager's own actionable output path without any staging.
cat > "$tmp/bin/mkdir" <<'STUB'
#!/usr/bin/env bash
exit 1
STUB
chmod +x "$tmp/bin/mkdir"
for output in "$blocker" "$blocker/nested"; do
  check_blocked_output "$output"
done
