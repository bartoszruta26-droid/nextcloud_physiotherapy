#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
cat > "$work/test.cpp" <<'CPP'
#include <algorithm>
#include <cassert>
#include <cstddef>
#include <string>
#include <vector>
struct List {int count=0; int selected=-1; int rebuilds=0;};
struct GtkWidget {};
using gpointer=void*;
struct Draft {List* list;std::vector<std::string> items;};
using std::size_t;
static int draft_index(Draft* d){return d->list->selected;}
static void render_draft(Draft* d){
    d->list->count=static_cast<int>(d->items.size());
    d->list->selected=-1;
    ++d->list->rebuilds;
}
#define GTK_LIST_BOX(x) (x)
[[maybe_unused]] static int gtk_list_box_get_row_at_index(List* list,int index){
    assert(index>=0&&index<list->count);
    return index;
}
[[maybe_unused]] static void gtk_list_box_select_row(List* list,int row){list->selected=row;}
CPP
sed -n '/^static void draft_remove(/,/^}/p' "$root/clients/native/gui.cpp" >> "$work/test.cpp"
cat >> "$work/test.cpp" <<'CPP'
int main(){
    auto check=[](int selected,std::vector<std::string> input,int next,std::vector<std::string> expected,int rebuilds){
        List list{static_cast<int>(input.size()),selected,0};
        Draft draft{&list,input};
        draft_remove(nullptr,&draft);
        assert(draft.items==expected);
        assert(list.selected==next);
        assert(list.rebuilds==rebuilds);
    };
    check(0,{"A","B","C"},0,{"B","C"},1);
    check(1,{"A","B","C"},1,{"A","C"},1);
    check(2,{"A","B","C"},1,{"A","B"},1);
    check(1,{"A","B","A"},1,{"A","A"},1);
    check(0,{"A"},-1,{},1);
    check(-1,{"A"},-1,{"A"},0);
    check(4,{"A"},4,{"A"},0);
}
CPP
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$work/test.cpp" -o "$work/test"
(cd -- "$work" && ulimit -c 0 && ./test)
printf '%s\n' 'Seven isolated draft selection checks passed.'
