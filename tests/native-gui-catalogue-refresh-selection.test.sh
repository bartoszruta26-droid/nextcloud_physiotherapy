#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Exercise GTK list refresh selection with a recording stub.
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
dir=$(mktemp -d)
trap 'rm -rf -- "$dir"' EXIT
cat > "$dir/probe.cpp" <<'CPP'
#include <cassert>
#include <cstdlib>
#include <cstring>
#include <stdexcept>
#include <string>
#include <vector>
struct GtkWidget { bool sensitive=false; int active=0; std::string text; };
struct GtkTreeIter { int row=-1; };
struct GtkListStore { std::vector<std::string> ids; int selected=-1; };
using GtkTreeSelection=GtkListStore;
using GtkTreeModel=GtkListStore;
using gpointer=void*;
using gchar=char;
#define GTK_COMBO_BOX(w) (w)
#define GTK_TREE_VIEW(w) (w)
#define GTK_ENTRY(w) (w)
#define GTK_LABEL(w) (w)
struct Cell { std::string text; template<class T> T get() const { return text; } };
struct Row {
    std::string id;
    Cell operator[](const char* key) { return {std::string(key)=="id" ? id : "synthetic"}; }
    std::string value(const char*,const char*) { return ""; }
};
struct Library {
    std::vector<Row> records;
    bool fail=false;
    std::vector<Row> query(const std::string&,const char*) {
        if(fail) throw std::runtime_error("Fikcyjny błąd odczytu");
        return records;
    }
};
GtkListStore* current=nullptr;
GtkTreeSelection* gtk_tree_view_get_selection(GtkWidget*) { return current; }
int gtk_combo_box_get_active(GtkWidget* w) { return w->active; }
const char* gtk_entry_get_text(GtkWidget* w) { return w->text.c_str(); }
void gtk_label_set_text(GtkWidget* w,const char* s) { w->text=s; }
void gtk_widget_set_sensitive(GtkWidget* w,bool flag) { w->sensitive=flag; }
bool gtk_tree_selection_get_selected(GtkTreeSelection* s,GtkTreeModel** m,GtkTreeIter* i) {
    if(s->selected<0)return false;
    if(m)*m=s;
    if(i)i->row=s->selected;
    return true;
}
void gtk_tree_model_get(GtkTreeModel* m,GtkTreeIter* i,int col,gchar** s,int sentinel) {
    assert(col==2&&sentinel==-1);
    *s=strdup(m->ids.at(i->row).c_str());
}
void g_free(gchar* s) { std::free(s); }
void gtk_list_store_clear(GtkListStore* s) { s->ids.clear(); s->selected=-1; }
void gtk_list_store_append(GtkListStore* s,GtkTreeIter* i) {
    i->row=static_cast<int>(s->ids.size()); s->ids.emplace_back();
}
void gtk_list_store_set(GtkListStore* s,GtkTreeIter* i,int,const char*,int,const char*,int,const char* id,int) {
    s->ids.at(i->row)=id;
}
void gtk_tree_selection_select_iter(GtkTreeSelection* s,GtkTreeIter* i) {s->selected=i->row;}
struct Ui {
    Library lib; GtkWidget *kind,*search,*status,*view;
    GtkListStore* store; GtkWidget *rename,*remove,*preview,*dose,*order;
    std::string displayed_kind;
};
CPP
sed -n '/^static std::string kind(/,/^static std::string selected(/{ /^static std::string selected(/d; p; }' "$root/clients/native/gui.cpp" >> "$dir/probe.cpp"
cat >> "$dir/probe.cpp" <<'CPP'
int main() {
    GtkWidget kind{},search{},label{},view{},rename{},remove{},preview{},dose{},order{};
    GtkListStore store{{"same","second"},0};
    current=&store;
    Ui ui{{{{"second"},{"same"}},false},&kind,&search,&label,&view,&store,
          &rename,&remove,&preview,&dose,&order,"exercises"};
    refresh(&ui);
    assert(store.selected==1 && store.ids.at(1)=="same");
    assert(rename.sensitive && remove.sensitive && preview.sensitive && !dose.sensitive && !order.sensitive);
    kind.active=1;
    refresh(&ui);
    assert(store.selected==-1 && ui.displayed_kind=="plans");
    assert(!rename.sensitive && !remove.sensitive && !preview.sensitive && !dose.sensitive && !order.sensitive);
    store.selected=1;
    ui.lib.fail=true;
    refresh(&ui);
    assert(store.ids.empty() && store.selected==-1 && ui.displayed_kind.empty());
    assert(!rename.sensitive && !remove.sensitive && !preview.sensitive && !dose.sensitive && !order.sensitive);
    assert(label.text=="Fikcyjny błąd odczytu");
}
CPP
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$dir/probe.cpp" -o "$dir/probe"
(cd "$dir" && ulimit -c 0 && ./probe)
echo 'Refreshed selection, kind switch and read failure passed.'
