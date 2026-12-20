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
        std::cerr << "QUERY " << kind << " | " << term << "\n";
        if (term == "Błąd próbny") throw std::runtime_error("Nie odczytano próbnej biblioteki.");
        return {};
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

# Use one session to expose accidental reuse of either search term.
printf '3\nPierwsza próba\n1\n6\nDruga próba\n2\n0\n' |
    "$tmp/tui" > "$tmp/menu" 2> "$tmp/calls"
printf '%s\n' \
    'QUERY exercises | Pierwsza próba' \
    'QUERY exercises | ' \
    'QUERY plans | Druga próba' \
    'QUERY plans | ' | cmp - "$tmp/calls"
grep -Fq 'Szukaj ćwiczeń:' "$tmp/menu"
grep -Fq 'Szukaj konspektów:' "$tmp/menu"
if grep -Eq 'WRITE|REMOVE' "$tmp/menu" "$tmp/calls"; then exit 1; fi
echo 'Exercise and plan searches do not leak terms into unfiltered lists.'

# A failed lookup is not an empty result. A following query can still succeed.
printf '3\nBłąd próbny\n6\nBrak dopasowania\n0\n' |
    "$tmp/tui" > "$tmp/retry" 2> "$tmp/retry.calls"
printf '%s\n' \
    'QUERY exercises | Błąd próbny' \
    'Nie odczytano próbnej biblioteki.' \
    'QUERY plans | Brak dopasowania' | cmp - "$tmp/retry.calls"
test "$(grep -Fc 'Brak wyników.' "$tmp/retry")" -eq 1
if grep -Eq 'WRITE|REMOVE' "$tmp/retry" "$tmp/retry.calls"; then exit 1; fi
echo 'A read failure stays distinct from a later successful empty search.'
