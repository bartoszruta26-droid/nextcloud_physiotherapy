#!/usr/bin/env bash
# In the record prompt, a numeric identifier is not a menu command.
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
    std::string kind;
    std::string text;
    const Json& at(const char* field) const {
        if (std::string(field) == "id") {
            static const Json id{"", "0"};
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
    Rows query(const std::string& kind = "exercises", const std::string& = "") {
        std::cerr << "QUERY " << kind << '\n';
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


# Input "0" selects the fixture in the record prompt. Only the later "0"
# at the menu closes the program; the intervening list still executes.
printf '7\nplans\n0\n1\n0\n' | "$tmp/tui" >"$tmp/out" 2>"$tmp/calls"
printf 'QUERY plans\nQUERY exercises\n' | cmp - "$tmp/calls"
grep -Fxq 'Rodzaj (exercises/plans): 0 | Fikcyjny konspekt' <(sed 's/^> //' "$tmp/out")
grep -Fxq 'ID rekordu (bez cudzysłowów): Fikcyjny konspekt' "$tmp/out"
grep -Fq 'Fikcyjne ćwiczenie | exercises | 0' "$tmp/out"

# The same literal value works through direct CLI dispatch.
"$tmp/tui" show exercises 0 >"$tmp/direct" 2>"$tmp/direct-calls"
printf 'Fikcyjne ćwiczenie\n' | cmp - "$tmp/direct"
printf 'QUERY exercises\n' | cmp - "$tmp/direct-calls"

# Do not silently coerce a similar-looking ID, and keep the menu usable.
printf '7\nplans\n 0\n1\n0\n' | "$tmp/tui" >"$tmp/retry" 2>"$tmp/retry-calls"
printf 'QUERY plans\nNie znaleziono rekordu\nQUERY exercises\n' | cmp - "$tmp/retry-calls"
grep -Fq 'Fikcyjne ćwiczenie | exercises | 0' "$tmp/retry"
if grep -Fxq 'ID rekordu (bez cudzysłowów): Fikcyjny konspekt' "$tmp/retry"; then
    echo 'The TUI opened a record after an inexact ID' >&2
    exit 1
fi
printf '%s\n' 'Numeric record ID: 3 isolated scenarios passed.'
