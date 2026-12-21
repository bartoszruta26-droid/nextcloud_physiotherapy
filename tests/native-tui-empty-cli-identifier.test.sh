#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Exercise CLI identifiers before the local library is opened.
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
cp "$root/clients/native/tui.cpp" "$tmp/tui.cpp"
cat > "$tmp/library.hpp" <<'CPP'
#pragma once
#include <cstdlib>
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
    Library() {
        std::cerr << "OPEN\n";
        if(std::getenv("PHYSIO_TEST_UNAVAILABLE")) throw std::runtime_error("Fikcyjna biblioteka niedostępna");
    }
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
    bool remove(const std::string& kind, const std::string& id) {
        std::cerr << "REMOVE|" << kind << '|' << id << '\n';
        return id != "missing";
    }
};
}
CPP
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$tmp/tui.cpp" -o "$tmp/tui"
for kind in exercises plans; do
    for id in '' $' \t\r\n'; do
        for action in show rename remove; do
            args=("$action" "$kind" "$id")
            case "$action" in
                rename) args+=("Przykładowy tytuł");;
                remove) args+=("--confirm");;
            esac
            status=0
            PHYSIO_TEST_UNAVAILABLE=1 "$tmp/tui" "${args[@]}" >"$tmp/out" 2>"$tmp/err" || status=$?
            test "$status" -eq 2
            test ! -s "$tmp/out"
            printf 'Podaj identyfikator rekordu.\n' | cmp - "$tmp/err"
        done
    done
    "$tmp/tui" rename "$kind" fixture 'Nazwa próbna' >"$tmp/out" 2>"$tmp/err"
    printf 'OPEN\nRENAME|%s|fixture|Nazwa próbna\n' "$kind" | cmp - "$tmp/err"
    "$tmp/tui" remove "$kind" fixture --confirm >"$tmp/out" 2>"$tmp/err"
    printf 'OPEN\nREMOVE|%s|fixture\n' "$kind" | cmp - "$tmp/err"
    "$tmp/tui" list "$kind" '' >"$tmp/out" 2>"$tmp/err"
    printf '[]\n' | cmp - "$tmp/out"
done
echo '18 synthetic CLI cases passed'
