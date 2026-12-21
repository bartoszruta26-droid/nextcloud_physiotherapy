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
    Library() { if (std::getenv("PHYSIO_TEST_FAIL_OPEN")) throw std::runtime_error("Fikcyjny błąd otwarcia biblioteki"); }
    Json query(const std::string& kind = "exercises", const std::string& term = "") {
        std::cerr << "QUERY " << kind << " | " << term << "\n"; return {};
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

# A failed startup is not an empty list or a usable interactive session.
check_open_failure() {
  local rc=0
  printf '1\n0\n' | PHYSIO_TEST_FAIL_OPEN=1 "$tmp/tui" "$@" \
    >"$tmp/stdout" 2>"$tmp/stderr" || rc=$?
  test "$rc" = 1
  test ! -s "$tmp/stdout"
  printf '%s\n' 'Fikcyjny błąd otwarcia biblioteki' | cmp - "$tmp/stderr"
}
check_open_failure
check_open_failure list exercises
check_open_failure show plans fixture

# Independent invocation with an available synthetic library still works.
"$tmp/tui" list plans >"$tmp/stdout" 2>"$tmp/stderr"
printf '{}\n' | cmp - "$tmp/stdout"
printf '%s\n' 'QUERY plans | ' | cmp - "$tmp/stderr"
echo 'Three startup failures and a fresh successful read verified.'

# End of input is a normal exit; an underlying read error is not.
"$tmp/tui" </dev/null >"$tmp/stdout" 2>"$tmp/stderr"
test ! -s "$tmp/stderr"
test "$(grep -c 'Szczegóły rekordu' "$tmp/stdout")" = 1

# On the Linux runner Bash can open a directory descriptor, but C++ cannot
# read text lines from it. All data and the failing descriptor are synthetic.
rc=0
"$tmp/tui" <"$tmp" >"$tmp/stdout" 2>"$tmp/stderr" || rc=$?
test "$rc" = 1
test "$(grep -c 'Szczegóły rekordu' "$tmp/stdout")" = 1
printf '%s\n' 'Nie udało się odczytać wejścia terminala.' | cmp - "$tmp/stderr"
echo 'Clean EOF and a stdin read error have distinct results.'
