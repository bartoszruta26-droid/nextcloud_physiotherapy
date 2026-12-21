#!/usr/bin/env bash
# Exercise EOF boundaries of the actual TUI with a recording library.
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
cp "$root/clients/native/tui.cpp" "$tmp/tui.cpp"
cat > "$tmp/library.hpp" <<'CPP'
#pragma once
#include <iostream>
#include <string>
#include <vector>
namespace physio {
struct Json {
    bool has_record = false;
    bool empty() const { return !has_record; }
    const Json* begin() const { return this; }
    const Json* end() const { return this + (has_record ? 1 : 0); }
    const Json& at(const char*) const { return *this; }
    const Json& operator[](const char*) const { return *this; }
    bool operator==(const std::string&) const { return false; }
    template<class T> T get() const { return {}; }
    std::string value(const char*, const char*) const { return {}; }
    std::string dump(int = 0) const { return "{}"; }
};
struct Library {
    Json query(const std::string& = "exercises", const std::string& = "") { return {true}; }
    Json add(const std::string&, const std::string&) { return {}; }
    Json rename(const std::string&, const std::string&, const std::string&) { return {}; }
    bool remove(const std::string&, const std::string&) { return false; }
    Json add_plan(const std::string& title, const std::vector<std::string>& ids) {
        std::cerr << "PLAN " << title << '\n';
        for (const auto& id : ids) std::cerr << "ITEM " << id << '\n';
        return {};
    }
};
}
CPP
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$tmp/tui.cpp" -o "$tmp/tui"
# End-of-file during the ID prompt and end-of-file after a complete final
# line differ. An ordinary ID of 0 is not the top-level menu command.
printf '5\r\nFikcyjny konspekt\r\n' |
    "$tmp/tui" > "$tmp/missing.out" 2> "$tmp/missing.calls"
test ! -s "$tmp/missing.calls"
grep -Fq 'Identyfikatory ćwiczeń w kolejności' "$tmp/missing.out"
if grep -Fq '{}' "$tmp/missing.out"; then
    echo 'Incomplete input announced a saved plan' >&2
    exit 1
fi

for input in '0' 'ex-2 0 ex-2'; do
    printf '5\r\nFikcyjny konspekt\r\n%s' "$input" |
        "$tmp/tui" > "$tmp/complete.out" 2> "$tmp/complete.calls"
    read -r -a items <<< "$input"
    { printf 'PLAN Fikcyjny konspekt\n'; printf 'ITEM %s\n' "${items[@]}"; } | cmp - "$tmp/complete.calls"
    grep -Fq '{}' "$tmp/complete.out"
done

echo 'Incomplete input does not save; a complete final line saves in the supplied order.'
