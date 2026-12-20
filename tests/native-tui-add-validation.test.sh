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
    std::string dump(int = 0) const { return "{\"added\":true}"; }
};
struct Rows : std::vector<Json> { std::string dump() const { return "[]"; } };
struct Library {
    Rows query(const std::string& = "", const std::string& = "") { return {}; }
    Json add(const std::string& title, const std::string& category) {
        std::cerr << "ADD|" << title << '|' << category << '\n';
        if (category != "fitness") throw std::invalid_argument("Odrzucono testową kategorię");
        return {};
    }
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
title='Fikcyjne ćwiczenie ze spacją'
status=0
"$tmp/tui" add "$title" invalid > "$tmp/out" 2> "$tmp/err" || status=$?
test "$status" -eq 1
test ! -s "$tmp/out"
printf 'ADD|%s|invalid\nOdrzucono testową kategorię\n' "$title" | cmp - "$tmp/err"

"$tmp/tui" add "$title" fitness > "$tmp/out" 2> "$tmp/err"
printf '{"added":true}\n' | cmp - "$tmp/out"
printf 'ADD|%s|fitness\n' "$title" | cmp - "$tmp/err"

printf '4\n%s\ninvalid\n4\n%s\nfitness\n0\n' "$title" "$title" | "$tmp/tui" > "$tmp/out" 2> "$tmp/err"
printf 'ADD|%s|invalid\nOdrzucono testową kategorię\nADD|%s|fitness\n' "$title" "$title" | cmp - "$tmp/err"
test "$(grep -o 'Kategoria (' "$tmp/out" | wc -l)" -eq 2
test "$(grep -oF 'Dodano ćwiczenie.' "$tmp/out" | wc -l)" -eq 1
printf '4\n%s\ninvalid\n0\n' "$title" | "$tmp/tui" > "$tmp/out" 2> "$tmp/err"
if grep -Fq 'Dodano ćwiczenie.' "$tmp/out"; then
    echo 'Rejected exercise must not be confirmed' >&2
    exit 1
fi
# The final category is a complete line even when a pasted input has no final LF.
title='Fikcyjna  próba z menu'
printf '4\r\n%s\r\nfitness' "$title" | "$tmp/tui" > "$tmp/out" 2> "$tmp/err"
printf 'ADD|%s|fitness\n' "$title" | cmp - "$tmp/err"
test "$(grep -oF 'Dodano ćwiczenie.' "$tmp/out" | wc -l)" -eq 1
echo '5 synthetic add cases passed'
