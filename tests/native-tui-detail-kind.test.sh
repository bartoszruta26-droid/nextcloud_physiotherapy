#!/usr/bin/env bash
# Verify dispatch in the actual TUI with an in-memory recording fixture.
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


# A machine-readable read must not claim success if stdout rejects its output.
# /dev/full supplies a real ENOSPC at flush without touching any record.
if [[ -c /dev/full ]]; then
    check_output_failure(){
        local rc=0
        "$tmp/tui" "$@" >/dev/full 2>"$tmp/output-error" || rc=$?
        if [[ "$rc" -ne 1 ]]; then
            printf 'Expected a write failure exit for %s but got %s\n' "$1" "$rc" >&2
            exit 1
        fi
        printf 'QUERY %s\nNie udało się wypisać wyniku odczytu.\n' "$2" |
            cmp - "$tmp/output-error"
    }
    check_output_failure list plans
    check_output_failure show exercises fixture-shared
    "$tmp/tui" list plans >"$tmp/list" 2>"$tmp/list-calls"
    printf '[]\n' | cmp - "$tmp/list"
    printf 'QUERY plans\n' | cmp - "$tmp/list-calls"
    echo 'Read-only CLI reports an output failure without retrying the library query.'
fi

for kind in exercises plans; do
    if [[ "$kind" == exercises ]]; then label='Fikcyjne ćwiczenie'; else label='Fikcyjny konspekt'; fi
    "$tmp/tui" show "$kind" fixture-shared > "$tmp/detail" 2> "$tmp/calls"
    printf '%s\n' "$label" | cmp - "$tmp/detail"
    printf 'QUERY %s\n' "$kind" | cmp - "$tmp/calls"
    if "$tmp/tui" show "$kind" fixture-missing > "$tmp/miss" 2> "$tmp/calls"; then
        echo 'A missing record was presented as found' >&2
        exit 1
    fi
    test ! -s "$tmp/miss"
    printf 'QUERY %s\nNie znaleziono rekordu\n' "$kind" | cmp - "$tmp/calls"
done

printf '7\r\nplans\r\nfixture-shared\r\n0\r\n' | "$tmp/tui" > "$tmp/menu" 2> "$tmp/menu.calls"
printf 'QUERY plans\n' | cmp - "$tmp/menu.calls"
grep -Fq 'fixture-shared | Fikcyjny konspekt' "$tmp/menu"
grep -Fq 'ID rekordu (bez cudzysłowów): Fikcyjny konspekt' "$tmp/menu"
if grep -Fq 'Fikcyjne ćwiczenie' "$tmp/menu"; then exit 1; fi
echo 'The TUI uses the requested library kind before matching an ID.'

# A bad kind does not query a catalogue. An empty kind does not swallow
# the next menu selection as a record ID.
printf '7\ninvalid\n7\nplans\n2\n1\n0\n' |
    PHYSIO_TEST_EMPTY_PLANS=1 "$tmp/tui" > "$tmp/empty-menu" 2> "$tmp/empty-calls"
printf 'Nieznany rodzaj rekordu\nQUERY plans\nQUERY plans\nQUERY exercises\n' |
    cmp - "$tmp/empty-calls"
grep -Fq 'Brak rekordów tego rodzaju.' "$tmp/empty-menu"
grep -Fq 'Fikcyjne ćwiczenie' "$tmp/empty-menu"
if grep -Fq 'ID rekordu (bez cudzysłowów)' "$tmp/empty-menu"; then
    echo 'Empty result incorrectly asks for a record ID' >&2
    exit 1
fi
echo 'An invalid kind and empty collection return cleanly to the interactive menu.'

# A missing ID in a nonempty collection fails only that request. A second
# choice can open a different kind with the same fixture ID.
printf '7\nplans\nfixture-missing\n7\nexercises\nfixture-shared\n0\n' |
    "$tmp/tui" > "$tmp/retry-menu" 2> "$tmp/retry-calls"
printf 'QUERY plans\nNie znaleziono rekordu\nQUERY exercises\n' |
    cmp - "$tmp/retry-calls"
grep -Fq 'fixture-shared | Fikcyjny konspekt' "$tmp/retry-menu"
grep -Fq 'ID rekordu (bez cudzysłowów): Fikcyjne ćwiczenie' "$tmp/retry-menu"
if grep -Fq 'ID rekordu (bez cudzysłowów): Fikcyjny konspekt' "$tmp/retry-menu"; then
    echo 'The missing ID opened a different record' >&2
    exit 1
fi
echo 'The interactive menu recovers from an unknown record ID.'
