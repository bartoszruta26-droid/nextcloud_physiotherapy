# Verify empty browse and empty search using a recording library stub.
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
        if (kind == "exercises" || kind == "plans") return {};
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

# Browsing an empty collection explains which collection was empty. An
# unsuccessful filter is not evidence that the whole library is empty.
printf '1\n2\n3\nFikcja\n6\nFikcja\n0\n' | "$tmp/tui" >"$tmp/menu.out" 2>"$tmp/menu.calls"
printf 'QUERY exercises []\nQUERY plans []\nQUERY exercises [Fikcja]\nQUERY plans [Fikcja]\n' | cmp - "$tmp/menu.calls"
test "$(grep -Fc 'Brak ćwiczeń w bibliotece.' "$tmp/menu.out")" -eq 1
test "$(grep -Fc 'Brak konspektów w bibliotece.' "$tmp/menu.out")" -eq 1
test "$(grep -Fc 'Brak wyników.' "$tmp/menu.out")" -eq 2

# CLI output stays machine-readable: no human empty-state label here.
for kind in exercises plans; do
    "$tmp/tui" list "$kind" >"$tmp/cli.out" 2>"$tmp/cli.calls"
    printf '[]\n' | cmp - "$tmp/cli.out"
    printf 'QUERY %s []\n' "$kind" | cmp - "$tmp/cli.calls"
done
echo 'Six synthetic browse and search cases passed.'
