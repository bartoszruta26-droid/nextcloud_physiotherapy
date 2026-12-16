#!/usr/bin/env bash
# Exercise the native CLI against a recording stub. No library on disk is opened.
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
cp "$root/clients/native/tui.cpp" "$tmp/tui.cpp"
cat > "$tmp/library.hpp" <<'CPP'
#pragma once
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>
namespace physio {
struct Json {
    const Json& at(const char*) const { return *this; }
    const Json& operator[](const char*) const { return *this; }
    bool operator==(const std::string&) const { return false; }
    template<class T> T get() const { return T{}; }
    std::string value(const char*, const char*) const { return {}; }
    std::string dump(int = 0) const { return "{\"renamed\":true}"; }
};
struct Rows : std::vector<Json> { std::string dump() const { return "[]"; } };
struct Library {
    Rows query(const std::string& = "", const std::string& = "") { return {}; }
    Json add(const std::string&, const std::string&) { throw std::logic_error("unexpected add"); }
    Json add_plan(const std::string&, const std::vector<std::string>&) {
        throw std::logic_error("unexpected add plan");
    }
    Json rename(const std::string& kind,const std::string& id,const std::string& title) {
        std::cerr << "RENAME|" << kind << '|' << id << '|' << title << '\n';
        if (id == "missing") throw std::runtime_error("Brak fikcyjnego rekordu");
        return {};
    }
    bool remove(const std::string&, const std::string&) { throw std::logic_error("unexpected remove"); }
};
}
CPP
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$tmp/tui.cpp" -o "$tmp/tui"
for kind in exercises plans; do
    title='Fikcyjny tytuł ćwiczenia'
    "$tmp/tui" rename "$kind" same-id "$title" > "$tmp/out" 2> "$tmp/err"
    printf '{"renamed":true}\n' | cmp - "$tmp/out"
    printf 'RENAME|%s|same-id|%s\n' "$kind" "$title" | cmp - "$tmp/err"
    status=0
    "$tmp/tui" rename "$kind" missing "$title" > "$tmp/out" 2> "$tmp/err" || status=$?
    test "$status" -eq 1
    test ! -s "$tmp/out"
    printf 'RENAME|%s|missing|%s\nBrak fikcyjnego rekordu\n' "$kind" "$title" | cmp - "$tmp/err"
done
echo '4 synthetic rename cases passed'
