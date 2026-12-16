#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Compare complete, empty, and missing search terms at end of input.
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
for selection in 3 6; do
    if [[ "$selection" == 3 ]]; then
        kind=exercises
        label='Fikcyjne ćwiczenie'
    else
        kind=plans
        label='Fikcyjny konspekt'
    fi

    # A supplied term without a final newline is still a complete search.
    printf '%s\n%s' "$selection" "$term" | "$tmp/tui" >"$tmp/final.out" 2>"$tmp/final.calls"
    printf 'QUERY %s [%s]\n' "$kind" "$term" | cmp - "$tmp/final.calls"
    grep -Fq "$label" "$tmp/final.out"

    # An explicit blank line is a query; EOF before that line is not.
    printf '%s\n\n' "$selection" | "$tmp/tui" >"$tmp/blank.out" 2>"$tmp/blank.calls"
    printf 'QUERY %s []\n' "$kind" | cmp - "$tmp/blank.calls"
    printf '%s\n' "$selection" | "$tmp/tui" >"$tmp/missing.out" 2>"$tmp/missing.calls"
    test ! -s "$tmp/missing.calls"
    if grep -Fq "$label" "$tmp/missing.out"; then exit 1; fi
done
echo 'Both search modes distinguish a final term, an empty line and missing input.'
