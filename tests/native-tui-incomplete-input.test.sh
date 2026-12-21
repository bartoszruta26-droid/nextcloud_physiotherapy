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
    bool has_record = false;
    bool empty() const { return !has_record; }
    const Json* begin() const { return this; }
    const Json* end() const { return this + (has_record ? 1 : 0); }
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
        if (term == "fixture-read-failure") throw std::runtime_error("Fikcyjny błąd odczytu");
        return {kind == "exercises" && term.empty() && std::getenv("PHYSIO_TEST_HAS_EXERCISES") != nullptr};
    }
    Json add(const std::string& title, const std::string& category) {
        std::cout<<"WRITE "<<title<<" "<<category<<"\n"; return {};
    }
    Json add_plan(const std::string& title, const std::vector<std::string>& ids) {
        std::cout<<"WRITE PLAN "<<title;
        for(const auto& id:ids)std::cout<<" | "<<id;
        std::cout<<"\n"; return {};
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
printf '4\nPróba\n' | "$tmp/tui" > "$tmp/partial-exercise"
printf '5\nPróba konspektu\n' | PHYSIO_TEST_HAS_EXERCISES=1 "$tmp/tui" > "$tmp/partial-plan"
printf '4\nPróba\nfitness\n0\n' | "$tmp/tui" > "$tmp/complete"
grep -Fq 'Kategoria (' "$tmp/partial-exercise"
grep -Fq 'Identyfikatory ćwiczeń' "$tmp/partial-plan"
if grep -Fq 'WRITE' "$tmp/partial-exercise" "$tmp/partial-plan"; then
    echo 'Incomplete interactive input reached a write' >&2
    exit 1
fi
grep -Eq 'WRITE Próba fitness$' "$tmp/complete"
echo 'End-of-input before a required field leaves the recording library unchanged.'

# Keep the command-line confirmation separate from any actual data operation.
if "$tmp/tui" remove plans fixture --confirm-extra > "$tmp/remove-typo" 2>&1; then
    echo 'An inexact confirmation was accepted' >&2
    exit 1
fi
grep -Fq 'Usage: physio-tui' "$tmp/remove-typo"
if grep -Fq 'REMOVE ' "$tmp/remove-typo"; then exit 1; fi
if "$tmp/tui" remove plans fixture > "$tmp/remove-unconfirmed" 2>&1; then
    echo 'Missing confirmation was accepted' >&2
    exit 1
fi
if grep -Fq 'REMOVE ' "$tmp/remove-unconfirmed"; then exit 1; fi
"$tmp/tui" remove plans fixture --confirm > "$tmp/remove-confirmed" 2> "$tmp/remove-call"
grep -Fxq 'true' "$tmp/remove-confirmed"
grep -Fxq 'REMOVE plans fixture' "$tmp/remove-call"
if "$tmp/tui" remove plans missing --confirm > "$tmp/remove-absent" 2> "$tmp/remove-absent-call"; then
    echo 'Missing fixture was reported as removed' >&2
    exit 1
fi
grep -Fxq 'false' "$tmp/remove-absent"
grep -Fxq 'REMOVE plans missing' "$tmp/remove-absent-call"
echo 'Exact confirmation and absent-record status checked with a recording stub.'

# Unknown choices must not fall through to a read or a write.
printf '99\n6\nFikcyjna fraza\n0\n' | "$tmp/tui" > "$tmp/menu-recovery" 2> "$tmp/menu-recovery-calls"
grep -Fxq 'Nieznana opcja. Wybierz numer z menu.' "$tmp/menu-recovery-calls"
test "$(grep -c '^QUERY ' "$tmp/menu-recovery-calls")" = 1
grep -Fxq 'QUERY plans | Fikcyjna fraza' "$tmp/menu-recovery-calls"
grep -Fq 'Brak wyników.' "$tmp/menu-recovery"
if grep -Eq 'WRITE|REMOVE' "$tmp/menu-recovery" "$tmp/menu-recovery-calls"; then exit 1; fi

# An interrupted search is not an implicit request to list all records.
for choice in 3 6; do
    printf '%s\n' "$choice" | "$tmp/tui" > "$tmp/search-eof" 2> "$tmp/search-eof-calls"
    test ! -s "$tmp/search-eof-calls"
    if grep -Fq 'Brak wyników.' "$tmp/search-eof"; then exit 1; fi
done
echo 'Unknown choice recovery and interrupted search checked with a recording stub.'

# Help is available even when the underlying library cannot be opened.
for flag in --help -h; do
    PHYSIO_TEST_FAIL_OPEN=1 "$tmp/tui" "$flag" > "$tmp/help" 2> "$tmp/help-errors"
    grep -Fq 'Usage: physio-tui' "$tmp/help"
    test ! -s "$tmp/help-errors"
done
if PHYSIO_TEST_FAIL_OPEN=1 "$tmp/tui" list exercises > "$tmp/open-failure" 2>&1; then
    echo 'Recording stub failed to simulate unavailable library' >&2
    exit 1
fi
grep -Fq 'unexpected library open' "$tmp/open-failure"
echo 'Help remains available without opening the local library.'

# Syntax errors must be reported before a recording library could be opened.
check_usage(){
    local rc=0
    PHYSIO_TEST_FAIL_OPEN=1 "$tmp/tui" "$@" > "$tmp/invalid-cli" 2>&1 || rc=$?
    [[ "$rc" == 2 ]]
    grep -Fq 'Usage: physio-tui' "$tmp/invalid-cli"
    if grep -Fq 'unexpected library open' "$tmp/invalid-cli"; then exit 1; fi
}
check_usage unknown
check_usage list
check_usage show exercises
check_usage add title
check_usage add-plan title
check_usage rename plans fixture
check_usage remove plans fixture
check_usage remove plans fixture --confirm-extra
check_usage --help extra
check_usage list unknown
check_usage show unknown fixture
check_usage rename unknown fixture "Fikcyjny tytuł"
check_usage remove unknown fixture --confirm
echo 'Thirteen malformed CLI invocations do not open local data.'

# Runtime failure is distinct from an empty result and does not strand menu mode.
printf '6\nfixture-read-failure\n3\nDruga fikcyjna fraza\n0\n' |
    "$tmp/tui" > "$tmp/runtime-recovery" 2> "$tmp/runtime-recovery-errors"
grep -Fxq 'Fikcyjny błąd odczytu' "$tmp/runtime-recovery-errors"
grep -Fxq 'QUERY plans | fixture-read-failure' "$tmp/runtime-recovery-errors"
grep -Fxq 'QUERY exercises | Druga fikcyjna fraza' "$tmp/runtime-recovery-errors"
test "$(grep -c '^QUERY ' "$tmp/runtime-recovery-errors")" = 2
test "$(grep -Fc 'Brak wyników.' "$tmp/runtime-recovery")" = 1

rc=0
"$tmp/tui" list plans fixture-read-failure > "$tmp/runtime-cli" 2> "$tmp/runtime-cli-errors" || rc=$?
test "$rc" = 1
test ! -s "$tmp/runtime-cli"
grep -Fxq 'Fikcyjny błąd odczytu' "$tmp/runtime-cli-errors"
echo 'Menu recovers after a simulated query failure; CLI reports failure without an empty result.'

# Empty exercise lists return directly to the menu, without consuming the next choice.
printf '5\n6\nFikcyjna fraza\n0\n' |
    "$tmp/tui" > "$tmp/no-exercises" 2> "$tmp/no-exercises-calls"
grep -Fq 'Brak ćwiczeń. Dodaj ćwiczenie, zanim utworzysz konspekt.' "$tmp/no-exercises"
grep -Fxq 'QUERY plans | Fikcyjna fraza' "$tmp/no-exercises-calls"
test "$(grep -c '^QUERY ' "$tmp/no-exercises-calls")" = 2
if grep -Eq 'Nazwa konspektu|Identyfikatory ćwiczeń|WRITE' "$tmp/no-exercises"; then exit 1; fi
echo 'An empty exercise library returns to the menu without starting a plan draft.'

# Invalid ID counts keep the draft title and do not enter the library's write method.
{
    printf '5\nFikcyjny konspekt\n \t \n'
    for i in {1..101}; do printf 'ex%s ' "$i"; done
    printf '\nex2 ex1 ex2\n0\n'
} | PHYSIO_TEST_HAS_EXERCISES=1 "$tmp/tui" > "$tmp/retry-plan" 2> "$tmp/retry-plan-errors"
test "$(grep -Fc 'Podaj od 1 do 100 identyfikatorów ćwiczeń.' "$tmp/retry-plan-errors")" = 2
test "$(grep -oF 'Nazwa konspektu:' "$tmp/retry-plan" | wc -l)" = 1
test "$(grep -oF 'Identyfikatory ćwiczeń' "$tmp/retry-plan" | wc -l)" = 3
test "$(grep -c 'WRITE PLAN' "$tmp/retry-plan")" = 1
grep -Fq 'WRITE PLAN Fikcyjny konspekt | ex2 | ex1 | ex2' "$tmp/retry-plan"
printf '5\nFikcyjny konspekt\n \n' |
    PHYSIO_TEST_HAS_EXERCISES=1 "$tmp/tui" > "$tmp/eof-retry" 2> "$tmp/eof-retry-errors"
grep -Fxq 'Podaj od 1 do 100 identyfikatorów ćwiczeń.' "$tmp/eof-retry-errors"
if grep -Fq 'WRITE PLAN' "$tmp/eof-retry"; then exit 1; fi
echo 'An invalid exercise count re-prompts without losing the title or writing an incomplete draft.'
