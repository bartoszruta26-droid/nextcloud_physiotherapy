#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
cat > "$work/test.cpp" <<'CPP'
#include <cassert>
#include <initializer_list>
#include <stdexcept>
#include <string>
#include <tuple>
#include <vector>

struct GtkWidget {};
using gpointer=void*;
constexpr int GTK_DIALOG_MODAL=1, GTK_RESPONSE_CANCEL=0, GTK_RESPONSE_ACCEPT=2;
#define GTK_WINDOW(x) (x)
#define GTK_DIALOG(x) (x)
#define GTK_ENTRY(x) (x)
#define GTK_CONTAINER(x) (x)

struct Library {
    bool fail=false;
    std::vector<std::tuple<std::string,std::string,std::string>> writes;
    void rename(const std::string& kind,const std::string& id,const std::string& title) {
        writes.emplace_back(kind,id,title);
        if(fail)throw std::runtime_error("Nie zapisano nazwy w próbie");
    }
};
struct Ui {GtkWidget* win;Library lib;std::string id,category,message;int refreshes=0;};
static Ui* active;
static int response;
static int destroys;
static GtkWidget widget;
static std::string selected(Ui* u){return u->id;}
static std::string kind(Ui* u){return u->category;}
static void refresh(Ui* u){++u->refreshes;}
static void status(Ui* u,const char* text){u->message=text;}
static GtkWidget* gtk_dialog_new_with_buttons(const char*,GtkWidget*,int,...){return &widget;}
static GtkWidget* gtk_entry_new(){return &widget;}
static GtkWidget* gtk_dialog_get_content_area(GtkWidget*){return &widget;}
static void gtk_container_add(GtkWidget*,GtkWidget*){}
static void gtk_widget_show(GtkWidget*){}
static int gtk_dialog_run(GtkWidget*){
    active->id="other-row";
    active->category="exercises";
    return response;
}
static const char* gtk_entry_get_text(GtkWidget*){return "Próba łagodna";}
static void gtk_widget_destroy(GtkWidget*){++destroys;}
CPP
sed -n '/^static void rename_record(/,/^}/p' "$root/clients/native/gui.cpp" >> "$work/test.cpp"
cat >> "$work/test.cpp" <<'CPP'
int main(){
    for(const int scenario:{0,1,2}){
        Ui u{&widget,{scenario==2,{}}, "selected-plan", "plans", "", 0};
        active=&u;
        response=scenario==0?GTK_RESPONSE_CANCEL:GTK_RESPONSE_ACCEPT;
        destroys=0;
        rename_record(nullptr,&u);
        assert(destroys==1);
        assert(u.lib.writes.size()==static_cast<unsigned>(scenario!=0));
        if(scenario!=0){
            assert(u.lib.writes.front()==std::make_tuple("plans","selected-plan","Próba łagodna"));
        }
        assert(u.refreshes==(scenario==1?1:0));
        assert(u.message==(scenario==2?"Nie zapisano nazwy w próbie":""));
    }
}
CPP
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$work/test.cpp" -o "$work/test"
(cd -- "$work" && ulimit -c 0 && ./test)
printf '%s\n' 'Three isolated GUI rename target and outcome checks passed.'
