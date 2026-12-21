#!/usr/bin/env bash
# Run the real CLI against a recording fixture with and without a writable stdout.
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
[[ -c /dev/full ]] || { echo "SKIP: /dev/full unavailable"; exit 0; }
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
    Json add(const std::string&, const std::string&) {
        std::cerr << "ADD\n";
        return {"", "{}"};
    }
    Json add_plan(const std::string&, const std::vector<std::string>&) {
        std::cerr << "PLAN\n"; return {"", "{}"};
    }
    Json rename(const std::string&, const std::string&, const std::string& title) {
        std::cerr << "RENAME\n";
        if (title == "refused") throw std::runtime_error("Fikcyjna odmowa zapisu");
        return {"", "{}"};
    }
    bool remove(const std::string&, const std::string& id) {
        std::cerr << "REMOVE\n"; return id != "missing";
    }
};
}
CPP
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$tmp/tui.cpp" -o "$tmp/tui"

check(){
    local expected="$1" call="$2" payload="$3" message="$4" rc=0
    shift 4
    "$tmp/tui" "$@" >"$tmp/stdout" 2>"$tmp/stderr" || rc=$?
    [[ "$rc" -eq "$expected" ]]
    printf '%s\n' "$payload" | cmp - "$tmp/stdout"
    printf '%s\n' "$call" | cmp - "$tmp/stderr"
    rc=0
    "$tmp/tui" "$@" >/dev/full 2>"$tmp/stderr" || rc=$?
    if [[ "$rc" -ne 1 ]]; then
        printf 'Expected output failure for %s but got %s\n' "$1" "$rc" >&2
        exit 1
    fi
    printf '%s\n%s\n' "$call" "$message" | cmp - "$tmp/stderr"
}
changed='Biblioteka została zmieniona, ale nie udało się wypisać potwierdzenia. Sprawdź bibliotekę przed ponowieniem.'
unchanged='Nie usunięto rekordu i nie udało się wypisać wyniku.'
check 0 RENAME '{}' "$changed" rename exercises synthetic-id 'Fixture new name'
check 0 REMOVE true "$changed" remove plans synthetic-id --confirm
check 1 REMOVE false "$unchanged" remove plans missing --confirm
rc=0
"$tmp/tui" rename exercises synthetic-id refused >/dev/full 2>"$tmp/stderr" || rc=$?
[[ "$rc" -eq 1 ]]
printf 'RENAME\nFikcyjna odmowa zapisu\n' | cmp - "$tmp/stderr"
echo 'Verified rename, removal, non-removal, and a refused rename without retry.'
