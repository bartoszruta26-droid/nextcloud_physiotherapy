#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Exercise move and remove together with a recording list in place of GTK.
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
cat > "$work/test.cpp" <<'CPP'
#include <algorithm>
#include <cassert>
#include <cstddef>
#include <string>
#include <utility>
#include <vector>
struct List {int count, selected, rebuilds;};
struct GtkWidget {int delta;};
using gpointer=void*;
using std::size_t;
using Entry=std::pair<std::string,std::string>;
struct Draft {List* list;std::vector<Entry> items;};
static int draft_index(Draft* d){return d->list->selected;}
static void render_draft(Draft* d){
    d->list->count=static_cast<int>(d->items.size());
    d->list->selected=-1;
    ++d->list->rebuilds;
}
#define G_OBJECT(x) (x)
#define GPOINTER_TO_INT(x) (x)
#define GTK_LIST_BOX(x) (x)
static int g_object_get_data(GtkWidget* button,const std::string& key){
    assert(key=="delta"); return button->delta;
}
static int gtk_list_box_get_row_at_index(List* list,int index){
    assert(index>=0&&index<list->count);return index;
}
static void gtk_list_box_select_row(List* list,int row){list->selected=row;}
CPP
sed -n '/^static void draft_remove(/,/^}/p; /^static void draft_move(/,/^}/p' "$root/clients/native/gui.cpp" >> "$work/test.cpp"
cat >> "$work/test.cpp" <<'CPP'
int main(){
    const Entry first{"shared","Pierwsza migawka"}, second{"shared","Druga migawka"},
                third{"other","Osobna migawka"};
    List list{3,1,0};
    Draft draft{&list,{first,second,third}};
    GtkWidget down{1};
    draft_move(&down,&draft);
    assert((draft.items==std::vector<Entry>{first,third,second}));
    assert(list.selected==2);
    draft_remove(nullptr,&draft);
    assert((draft.items==std::vector<Entry>{first,third}));
    assert(list.selected==1);
    draft_remove(nullptr,&draft);
    assert((draft.items==std::vector<Entry>{first}));
    assert(list.selected==0&&list.rebuilds==3);
}
CPP
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$work/test.cpp" -o "$work/test"
(cd -- "$work" && ulimit -c 0 && ./test)
printf '%s\n' 'Moving then removing one duplicate occurrence preserves the other snapshot.'
