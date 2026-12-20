#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Exercise the interactive menu without opening or editing a real library.
set -euo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
tmp="$(mktemp -d)"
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
    std::string text;
    const Json& at(const char*) const { return *this; }
    const Json& operator[](const char*) const { return *this; }
    bool operator==(const std::string& value) const { return text == value; }
    template<class T> T get() const { return T(text); }
    std::string value(const char*, const char*) const { return "fixture"; }
    std::string dump(int = 0) const { return text; }
};
struct Rows : std::vector<Json> {
    using std::vector<Json>::vector;
    std::string dump() const { return "[]"; }
};
struct Library {
    Rows query(const std::string& kind = "exercises", const std::string& term = "") {
        std::cerr << "QUERY " << kind << " [" << term << "]\n";
        if (kind == "exercises" && term.empty()) return {{"Fikcyjne ćwiczenie"}};
        return {};
    }
    Json add(const std::string&, const std::string&) { throw std::logic_error("unexpected add"); }
    Json add_plan(const std::string&, const std::vector<std::string>&) { throw std::logic_error("unexpected add plan"); }
    Json rename(const std::string&, const std::string&, const std::string&) { throw std::logic_error("unexpected rename"); }
    bool remove(const std::string&, const std::string&) { throw std::logic_error("unexpected remove"); }
};
}
CPP
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$tmp/tui.cpp" -o "$tmp/tui"

# The empty menu line and an unknown option are mistakes; a valid search with
# no results is not. Commands supplied after explicit exit must not execute.
printf '\n9\n6\nBrakujący\n1\n0\n5\n' | "$tmp/tui" >"$tmp/out" 2>"$tmp/events"
printf '%s\n' \
    'Nieznana opcja. Wybierz numer z menu.' \
    'Nieznana opcja. Wybierz numer z menu.' \
    'QUERY plans [Brakujący]' \
    'QUERY exercises []' | cmp - "$tmp/events"
test "$(grep -c 'Brak wyników\.' "$tmp/out")" -eq 1
test "$(grep -c 'Fikcyjne ćwiczenie | fixture |' "$tmp/out")" -eq 1
echo 'Menu recovery, empty search result and explicit exit passed.'
