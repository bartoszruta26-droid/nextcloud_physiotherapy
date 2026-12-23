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
#include <utility>
#include <vector>
using std::size_t;
struct GtkWidget {
    std::string label;
    GtkWidget* parent=nullptr;
    std::vector<GtkWidget*> children;
    float align=1;
    unsigned shown=0;
};
struct GList {void* data;GList* next;};
static GList* gtk_container_get_children(GtkWidget* list){
    GList* head=nullptr;
    for(auto it=list->children.rbegin();it!=list->children.rend();++it)head=new GList{*it,head};
    return head;
}
static void gtk_widget_destroy(GtkWidget* child){
    auto& rows=child->parent->children;
    rows.erase(std::find(rows.begin(),rows.end(),child));delete child;
}
static void g_list_free(GList* head){
    while(head){auto next=head->next;delete head;head=next;}
}
static GtkWidget* gtk_label_new(const char* label){auto* w=new GtkWidget;w->label=label;return w;}
static void gtk_label_set_xalign(GtkWidget* w,float align){w->align=align;}
static void gtk_container_add(GtkWidget* list,GtkWidget* child){child->parent=list;list->children.push_back(child);}
static void gtk_widget_show_all(GtkWidget* list){++list->shown;}
#define GTK_CONTAINER(x) (x)
#define GTK_WIDGET(x) static_cast<GtkWidget*>(x)
#define GTK_LABEL(x) (x)
struct Draft {GtkWidget* choice;GtkWidget* list;std::vector<std::pair<std::string,std::string>> items;};
CPP
sed -n '/^static void render_draft(/,/^}/p' "$root/clients/native/gui.cpp" >> "$work/test.cpp"
cat >> "$work/test.cpp" <<'CPP'
static void verify(const GtkWidget& list,const std::vector<std::string>& expected){
    assert(list.children.size()==expected.size());
    for(size_t i=0;i<expected.size();++i){
        assert(list.children[i]->label==expected[i]);
        assert(list.children[i]->align==0.0f);
    }
}
int main(){
    GtkWidget list;
    Draft d{nullptr,&list,{{"shared","Próba <A>"},{"shared","Próba & B"},{"other","Trzeci"}}};
    render_draft(&d);
    verify(list,{"1. Próba <A>","2. Próba & B","3. Trzeci"});
    d.items.erase(d.items.begin());
    render_draft(&d);
    verify(list,{"1. Próba & B","2. Trzeci"});
    d.items.clear();
    render_draft(&d);
    verify(list,{});
    assert(list.shown==3);
}
CPP
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$work/test.cpp" -o "$work/test"
(cd -- "$work" && ulimit -c 0 && ./test)
printf '%s\n' 'Literal labels, duplicate occurrences, renumbering and clearing verified.'

