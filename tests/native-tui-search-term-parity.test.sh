#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Exercise the real Linux TUI parser with an isolated recording library.
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
tmp="$(mktemp -d)"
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
    std::string kind;
    std::string text;
    const Json& at(const char* field) const {
        if (std::string(field) == "id") {
            static const Json id{"", "fixture-shared"};
            return id;
        }
        return *this;
    }
    const Json& operator[](const char* field) const { return at(field); }
    bool operator==(const std::string& value) const { return text == value; }
    template<class T> T get() const { return text; }
    std::string value(const char*, const char*) const { return kind; }
    std::string dump(int = 0) const { return text; }
};

struct Rows : std::vector<Json> {
    using std::vector<Json>::vector;
    std::string dump() const { return "[]"; }
};

struct Library {
    Rows query(const std::string& kind = "exercises", const std::string& term = "") {
        std::cerr << "QUERY " << kind << " [" << term << "]\n";
        if (kind == "exercises") return {{kind, "Fikcyjne ćwiczenie"}};
        if (kind == "plans") {
            if (std::getenv("PHYSIO_TEST_EMPTY_PLANS")) return {};
            return {{kind, "Fikcyjny konspekt"}};
        }
        throw std::invalid_argument("Unknown fixture kind");
    }
    Json add(const std::string&, const std::string&) { throw std::logic_error("unexpected write"); }
    Json add_plan(const std::string&, const std::vector<std::string>&) {
        throw std::logic_error("unexpected write");
    }
    Json rename(const std::string&, const std::string&, const std::string&) {
        throw std::logic_error("unexpected write");
    }
    bool remove(const std::string&, const std::string&) { throw std::logic_error("unexpected write"); }
};
}
CPP
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$tmp/tui.cpp" -o "$tmp/tui"

term='  Żółta próba  %_  '
"$tmp/tui" list exercises "$term" >"$tmp/exercises.out" 2>"$tmp/exercises.calls"
"$tmp/tui" list plans "$term" >"$tmp/plans.out" 2>"$tmp/plans.calls"
printf 'QUERY exercises [%s]\n' "$term" | cmp - "$tmp/exercises.calls"
printf 'QUERY plans [%s]\n' "$term" | cmp - "$tmp/plans.calls"

printf '3\r\n%s\r\n6\r\n%s\r\n6\r\n\r\n0\r\n' "$term" "$term" |
  "$tmp/tui" >"$tmp/menu.out" 2>"$tmp/menu.calls"
{
  printf 'QUERY exercises [%s]\n' "$term"
  printf 'QUERY plans [%s]\n' "$term"
  printf 'QUERY plans []\n'
} | cmp - "$tmp/menu.calls"
grep -Fq 'Fikcyjne ćwiczenie' "$tmp/menu.out"
grep -Fq 'Fikcyjny konspekt' "$tmp/menu.out"
echo 'CLI and interactive search forward the same term; an explicit blank term stays in its own menu action.'
