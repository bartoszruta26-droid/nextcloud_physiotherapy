#!/usr/bin/env bash
# Compile the real TUI against a recording library, never the actual data store.
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
cat > "$tmp/library.hpp" <<'CPP'
#pragma once
#include <iostream>
#include <string>
#include <vector>
namespace physio {
struct Json {
    bool empty() const { return true; }
    const Json* begin() const { return this; }
    const Json* end() const { return this; }
    const Json& at(const char*) const { return *this; }
    const Json& operator[](const char*) const { return *this; }
    bool operator==(const std::string&) const { return false; }
    template<class T> T get() const { return T{}; }
    std::string value(const char*, const char*) const { return {}; }
    std::string dump(int=0) const { return "{}"; }
};
struct Library {
    Json query(const std::string& = "exercises", const std::string& = "") { return {}; }
    Json add(const std::string& title, const std::string& category) {
        std::cout<<"WRITE "<<title<<" "<<category<<"\n"; return {};
    }
    Json add_plan(const std::string&, const std::vector<std::string>&) {
        std::cout<<"WRITE PLAN\n"; return {};
    }
    Json rename(const std::string&, const std::string&, const std::string&) { return {}; }
    bool remove(const std::string&, const std::string&) { return false; }
};
}
CPP
# Keep the source copy adjacent to the stub header so quoted includes are isolated.
cp "$root/clients/native/tui.cpp" "$tmp/tui.cpp"
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$tmp/tui.cpp" -o "$tmp/tui"
printf '4\nPróba\n' | "$tmp/tui" > "$tmp/partial-exercise"
printf '5\nPróba konspektu\n' | "$tmp/tui" > "$tmp/partial-plan"
printf '4\nPróba\nfitness\n0\n' | "$tmp/tui" > "$tmp/complete"
grep -Fq 'Kategoria (' "$tmp/partial-exercise"
grep -Fq 'Identyfikatory ćwiczeń' "$tmp/partial-plan"
if grep -Fq 'WRITE' "$tmp/partial-exercise" "$tmp/partial-plan"; then
    echo 'Incomplete interactive input reached a write' >&2
    exit 1
fi
grep -Eq 'WRITE Próba fitness$' "$tmp/complete"
echo 'End-of-input before a required field leaves the recording library unchanged.'
