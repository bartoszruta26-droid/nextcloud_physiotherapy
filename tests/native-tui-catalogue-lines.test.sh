#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Compile the real interactive client against a fictional local library.
set -euo pipefail
root="$(cd -- "$(dirname -- "$0")/.." && pwd -P)"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
cat > "$tmp/library.hpp" <<'CPP'
#pragma once
#include <string>
#include <vector>
namespace physio {
struct Json {
    std::string id,title,category;
    struct Cell {
        std::string text;
        template<class T> T get() const{return text;}
        bool operator==(const std::string& value) const{return text==value;}
    };
    Cell at(const char* key) const{return (*this)[key];}
    Cell operator[](const char* key) const{return {std::string(key)=="id"?id:title};}
    std::string value(const char*,const char*) const{return category;}
    std::string dump(int=0) const{return "{}";}
};
struct Rows : std::vector<Json> {
    using std::vector<Json>::vector;
    std::string dump() const{return R"([{"id":"fixture-plan"}])";}
};
struct Library {
    Rows query(const std::string& kind="exercises",const std::string& term=""){
        if(kind=="plans")return {{"fixture-plan",term.empty()?"Próba konspektu":"Wyszukany konspekt",""}};
        return {{"fixture-exercise","Próba ćwiczenia","fitness"}};
    }
    Json add(const std::string&,const std::string&){return {};}
    Json add_plan(const std::string&,const std::vector<std::string>&){return {};}
    Json rename(const std::string&,const std::string&,const std::string&){return {};}
    bool remove(const std::string&,const std::string&){return false;}
};
}
CPP
cp "$root/clients/native/tui.cpp" "$tmp/tui.cpp"
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$tmp/tui.cpp" -o "$tmp/tui"

printf '1\n2\n6\npróba\n0\n' | "$tmp/tui" >"$tmp/stdout" 2>"$tmp/stderr"
grep -Fq 'Próba ćwiczenia | fitness | fixture-exercise' "$tmp/stdout"
grep -Fq 'Próba konspektu | fixture-plan' "$tmp/stdout"
grep -Fq 'Wyszukany konspekt | fixture-plan' "$tmp/stdout"
! grep -Fq ' |  | ' "$tmp/stdout"
[[ ! -s "$tmp/stderr" ]]
[[ "$("$tmp/tui" list plans)" == '[{"id":"fixture-plan"}]' ]]
echo 'Interactive plan lists omit the category column; exercise lists and scripted JSON remain unchanged.'
