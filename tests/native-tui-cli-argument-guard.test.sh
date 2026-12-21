#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Exercise CLI argument and remove behavior with a recording library stub.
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
    bool created_plan = false;
    const Json& at(const char*) const { return *this; }
    const Json& operator[](const char*) const { return *this; }
    bool operator==(const std::string&) const { return false; }
    template<class T> T get() const { return T{}; }
    std::string value(const char*, const char*) const { return {}; }
    std::string dump(int = 0) const { return created_plan ? "{\"created\":true}" : "{\"renamed\":true}"; }
};
struct Rows : std::vector<Json> { std::string dump() const { return "[]"; } };
struct Library {
    Library() {
        std::cerr << "OPEN\n";
        if(std::getenv("PHYSIO_TEST_UNAVAILABLE")) throw std::runtime_error("Fikcyjna biblioteka niedostępna");
    }
    Rows query(const std::string& = "", const std::string& = "") { return {}; }
    Json add(const std::string&, const std::string&) { throw std::logic_error("unexpected add"); }
    Json add_plan(const std::string& title, const std::vector<std::string>& ids) {
        std::cerr << "ADD_PLAN|" << title;
        for(const auto& id : ids) std::cerr << '|' << id;
        std::cerr << '\n';
        return {true};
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
export PHYSIO_TEST_UNAVAILABLE=1
for flag in --help -h; do
    "$tmp/tui" "$flag" >"$tmp/out" 2>"$tmp/err"
    grep -Fq 'Usage: physio-tui' "$tmp/out"
    test ! -s "$tmp/err"
done
expect_usage_without_open() {
    local status=0
    "$tmp/tui" "$@" >"$tmp/out" 2>"$tmp/err" || status=$?
    test "$status" -eq 2
    test ! -s "$tmp/out"
    grep -Fq 'Usage: physio-tui' "$tmp/err"
    if grep -Eq '^OPEN|^REMOVE' "$tmp/err"; then return 1; fi
}
expect_usage_without_open remove exercises fixture
expect_usage_without_open remove plans fixture --yes
expect_usage_without_open remove plans fixture --confirm extra
expect_usage_without_open remove unknown fixture --confirm
expect_usage_without_open list unknown
expect_usage_without_open show exercises
expect_usage_without_open add-plan
expect_usage_without_open add-plan 'Fikcyjny konspekt'
unset PHYSIO_TEST_UNAVAILABLE
"$tmp/tui" add-plan 'Fikcyjny  konspekt' fixture-single >"$tmp/out" 2>"$tmp/err"
printf '{"created":true}\n' | cmp - "$tmp/out"
printf 'OPEN\nADD_PLAN|Fikcyjny  konspekt|fixture-single\n' | cmp - "$tmp/err"
for kind in exercises plans; do
    "$tmp/tui" remove "$kind" fixture --confirm >"$tmp/out" 2>"$tmp/err"
    printf 'true\n' | cmp - "$tmp/out"
    printf 'OPEN\nREMOVE|%s|fixture\n' "$kind" | cmp - "$tmp/err"
    status=0
    "$tmp/tui" remove "$kind" missing --confirm >"$tmp/out" 2>"$tmp/err" || status=$?
    test "$status" -eq 1
    printf 'false\n' | cmp - "$tmp/out"
    printf 'OPEN\nREMOVE|%s|missing\n' "$kind" | cmp - "$tmp/err"
done
echo '15 synthetic CLI cases passed'
