#!/usr/bin/env bash
# Run the actual TUI parser, but record library calls without opening any store.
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
printf 'PLAN Fikcyjna próba\nITEM z\nITEM a\nITEM z\n' > "$tmp/expected"
"$tmp/tui" add-plan 'Fikcyjna próba' z a z > "$tmp/cli.out" 2> "$tmp/cli.calls"
printf '5\r\nFikcyjna próba\r\n  z\ta   z  \r\n0\r\n' |
    "$tmp/tui" > "$tmp/menu.out" 2> "$tmp/menu.calls"
cmp "$tmp/expected" "$tmp/cli.calls"
cmp "$tmp/expected" "$tmp/menu.calls"
echo 'CLI and interactive forms preserve the same plan order and repetition.'
