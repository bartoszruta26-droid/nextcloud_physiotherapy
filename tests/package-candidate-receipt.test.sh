#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C
root=$(cd -- "$(dirname -- "$0")/.." && pwd)
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
artifact="$scratch/Paczki ćwiczebne"
mkdir -- "$artifact"
cd -- "$artifact"

expected=0123456789abcdef0123456789abcdef01234567
other=fedcba9876543210fedcba9876543210fedcba98
printf '%s\n' "$expected" > SOURCE_SHA
printf 'Synthetic build receipt\n' > BUILD_INFO.txt
apps=(nextcloud_anatomy_atlas nextcloud_dicomplus nextcloud_exercise_atlas nextcloud_patients nextcloud_physiotherapy)
for app in "${apps[@]}"; do
  printf 'synthetic bytes for %s\n' "$app" > "$app.tar.gz"
done
sha256sum ./*.tar.gz > SHA256SUMS
cp -- SHA256SUMS pristine
verify(){ bash "$root/scripts/verify-nextcloud-candidate-receipt.sh" "$artifact" "$1"; }
reject(){
  if verify "$1" > "$scratch/receipt.log" 2>&1; then
    printf 'Invalid receipt was accepted\n' >&2; exit 1
  fi
  grep -Fq -- "$2" "$scratch/receipt.log"
}

verify "$expected"
reject "$other" 'SOURCE_SHA does not match'
printf 'changed bytes\n' >> nextcloud_patients.tar.gz
reject "$expected" 'SHA256SUMS does not match'
printf 'synthetic bytes for nextcloud_patients\n' > nextcloud_patients.tar.gz
head -n 4 pristine > SHA256SUMS
reject "$expected" 'SHA256SUMS does not match'
cp -- pristine SHA256SUMS
printf '\n' >> SHA256SUMS
reject "$expected" 'SHA256SUMS does not match'
cp -- pristine SHA256SUMS
mv -- nextcloud_exercise_atlas.tar.gz "$scratch/exercise-save"
reject "$expected" 'Missing or empty candidate archive'
mv -- "$scratch/exercise-save" nextcloud_exercise_atlas.tar.gz
: > BUILD_INFO.txt
reject "$expected" 'Missing or empty receipt file: BUILD_INFO.txt'
printf 'Synthetic build receipt\n' > BUILD_INFO.txt
verify "$expected"
printf '8 receipt scenarios passed on synthetic bytes.\n'
