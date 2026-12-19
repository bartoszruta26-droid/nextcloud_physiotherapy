#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
cat > "$work/test.cpp" <<'CPP'
#include <cassert>
#include <cstdlib>
#include <cstring>
#include <memory>
#include <string>
#include <utility>
#include <vector>
struct GtkWidget {const char* id=nullptr;const char* label=nullptr;int selected=-1;int count=0;};
using gchar=char;
using gpointer=void*;
struct Draft {GtkWidget* choice;GtkWidget* list;std::vector<std::pair<std::string,std::string>> items;};
#define GTK_COMBO_BOX(x) (x)
#define GTK_COMBO_BOX_TEXT(x) (x)
#define GTK_LIST_BOX(x) (x)
const char* gtk_combo_box_get_active_id(GtkWidget* choice){return choice->id;}
gchar* gtk_combo_box_text_get_active_text(GtkWidget* choice){return choice->label?::strdup(choice->label):nullptr;}
void g_free(gchar* value){std::free(value);}
void render_draft(Draft* d){d->list->count=static_cast<int>(d->items.size());d->list->selected=-1;}
[[maybe_unused]] static int gtk_list_box_get_row_at_index(GtkWidget* list,int index){
    assert(index>=0&&index<list->count);return index;
}
[[maybe_unused]] static void gtk_list_box_select_row(GtkWidget* list,int index){list->selected=index;}
CPP
sed -n '/^static void draft_add(/,/^}/p' "$root/clients/native/gui.cpp" >> "$work/test.cpp"
cat >> "$work/test.cpp" <<'CPP'
int main(){
    GtkWidget choice{"fixture-a","Próba A"},list;
    Draft d{&choice,&list,{}};
    draft_add(nullptr,&d);
    assert(list.selected==0&&d.items.size()==1);
    draft_add(nullptr,&d);
    assert(list.selected==1&&d.items.size()==2&&d.items[0]==d.items[1]);
    choice.id=nullptr;
    draft_add(nullptr,&d);
    assert(list.selected==1&&d.items.size()==2);
    choice.id="fixture-b";
    while(d.items.size()<100)draft_add(nullptr,&d);
    assert(list.selected==99);
    draft_add(nullptr,&d);
    assert(list.selected==99&&d.items.size()==100);
}
CPP
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$work/test.cpp" -o "$work/test"
(cd -- "$work" && ulimit -c 0 && ./test)
printf '%s\n' 'Draft selection after append, duplicates, no selection and full list verified.'
