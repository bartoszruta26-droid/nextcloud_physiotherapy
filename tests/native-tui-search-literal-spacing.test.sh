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
#include <cstdlib>
#include <stdexcept>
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
    Library() { if (std::getenv("PHYSIO_TEST_FAIL_OPEN")) throw std::runtime_error("unexpected library open"); }
    Json query(const std::string& kind = "exercises", const std::string& term = "") {
        std::cerr << "QUERY " << kind << " | " << term << "\n"; return {};
    }
    Json add(const std::string& title, const std::string& category) {
        std::cout<<"WRITE "<<title<<" "<<category<<"\n"; return {};
    }
    Json add_plan(const std::string&, const std::vector<std::string>&) {
        std::cout<<"WRITE PLAN\n"; return {};
    }
    Json rename(const std::string&, const std::string&, const std::string&) { return {}; }
    bool remove(const std::string& kind, const std::string& id) {
        std::cerr << "REMOVE " << kind << " " << id << "\n"; return id == "fixture";
    }
};
}
CPP
# Keep the source copy adjacent to the stub header so quoted includes are isolated.
cp "$root/clients/native/tui.cpp" "$tmp/tui.cpp"
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$tmp/tui.cpp" -o "$tmp/tui"

# The TUI hands the whole literal query to the library in both entry paths.
term='  próba   tekstu  '
printf '3\n%s\n0\n' "$term" | "$tmp/tui" > "$tmp/menu" 2> "$tmp/interactive"
"$tmp/tui" list plans "$term" > "$tmp/json" 2> "$tmp/noninteractive"
printf 'QUERY exercises | %s\n' "$term" | cmp - "$tmp/interactive"
printf 'QUERY plans | %s\n' "$term" | cmp - "$tmp/noninteractive"
printf '{}\n' | cmp - "$tmp/json"
if grep -Eq 'WRITE|REMOVE' "$tmp/menu" "$tmp/interactive" "$tmp/noninteractive"; then exit 1; fi

# A literal zero as the search term is not the top-level exit command.
printf '3\n0\n6\n0\n0\n' | "$tmp/tui" > "$tmp/zero-menu" 2> "$tmp/zero-menu.calls"
printf 'QUERY exercises | 0\nQUERY plans | 0\n' | cmp - "$tmp/zero-menu.calls"
test "$(grep -c 'Brak wyników\.' "$tmp/zero-menu")" -eq 2
"$tmp/tui" list exercises 0 > "$tmp/zero-json" 2> "$tmp/zero-cli.calls"
printf 'QUERY exercises | 0\n' | cmp - "$tmp/zero-cli.calls"
printf '{}\n' | cmp - "$tmp/zero-json"
