#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Ensure terminal details use the snapshot already shown to the reader.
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
    unsigned reads = 0;
    Rows query(const std::string& kind = "exercises", const std::string& = "") {
        const auto read = ++reads;
        std::cerr << "QUERY " << kind << '\n';
        if (kind == "exercises") return {{kind, read == 1 ? "Pierwsze ćwiczenie" : "Kolejne ćwiczenie"}};
        if (kind == "plans") {
            if (std::getenv("PHYSIO_TEST_EMPTY_PLANS")) return {};
            return {{kind, read == 1 ? "Pierwszy konspekt" : "Kolejny konspekt"}};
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

# A second explicit request may see new data, but selecting the listed
# record must not perform an extra read between the list and the detail.
for kind in plans exercises; do
    if [[ "$kind" == plans ]]; then
        first='Pierwszy konspekt'; second='Kolejny konspekt'
    else
        first='Pierwsze ćwiczenie'; second='Kolejne ćwiczenie'
    fi
    printf '7\n%s\nfixture-shared\n7\n%s\nfixture-shared\n0\n' "$kind" "$kind" |
        "$tmp/tui" >"$tmp/out" 2>"$tmp/calls"
    printf 'QUERY %s\nQUERY %s\n' "$kind" "$kind" | cmp - "$tmp/calls"
    grep -F 'fixture-shared | ' "$tmp/out" | sed 's/.*fixture-shared | //' >"$tmp/listed"
    grep -F 'ID rekordu (bez cudzysłowów): ' "$tmp/out" |
        sed 's/.*ID rekordu (bez cudzysłowów): //' >"$tmp/opened"
    printf '%s\n%s\n' "$first" "$second" | cmp - "$tmp/listed"
    cmp "$tmp/listed" "$tmp/opened"
done
echo 'Both record kinds keep each displayed snapshot until the next request.'
