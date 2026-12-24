#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
set -euo pipefail
root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
cat >"$tmp/test.cpp" <<'CPP'
#include <cassert>
#include <string>
#include <stdexcept>
struct Widget{std::string text;int active=0;};
using GtkWidget=Widget;
using gpointer=void*;
#define GTK_ENTRY(x) (x)
#define GTK_COMBO_BOX(x) (x)
int gtk_combo_box_get_active(Widget* w){return w->active;}
void gtk_combo_box_set_active(Widget* w,int i){w->active=i;}
const char* gtk_entry_get_text(Widget* w){return w->text.c_str();}
void gtk_entry_set_text(Widget* w,const char* v){w->text=v;}
struct Library {
    bool fail=false;
    int calls=0;
    void add(const char* value,const char* category){
        ++calls;
        assert(std::string(value)=="Proba" && std::string(category)=="fitness");
        if(fail)throw std::runtime_error("Nie zapisano");
    }
};
struct Ui{Library lib;Widget *category,*title,*search,*kind;std::string message;int refreshes=0;};
void status(Ui* u,const char* msg){u->message=msg;}
void refresh(Ui* u){++u->refreshes;}
CPP
sed -n '/^static void add(GtkWidget\*/,/^struct Draft /{ /^struct Draft /!p; }' "$root/clients/native/gui.cpp" >> "$tmp/test.cpp"
cat >>"$tmp/test.cpp" <<'CPP'
int main(){
    for(const int invalid:{-1,3}){
        Widget category{"",invalid},title{"Proba"},search{"Stary filtr"},kind{"",1};
        Ui u{{false,0},&category,&title,&search,&kind,"",0};
        add(nullptr,&u);
        assert(u.message=="Wybierz kategorię ćwiczenia.");
        assert(u.lib.calls==0 && u.refreshes==0);
        assert(title.text=="Proba" && search.text=="Stary filtr" && kind.active==1);
        category.active=1;
        add(nullptr,&u);
        assert(u.lib.calls==1 && u.refreshes==1);
        assert(title.text.empty() && search.text.empty() && kind.active==0);
    }
    for(bool failure:{false,true}){
        Widget category{"",1},title{"Proba"},search{"Stary filtr"},kind{"",1};
        Ui u{{failure,0},&category,&title,&search,&kind,"",0};
        add(nullptr,&u);
        assert(u.lib.calls==1);
        if(failure){
            assert(u.message=="Nie zapisano" && u.refreshes==0);
            assert(title.text=="Proba" && search.text=="Stary filtr" && kind.active==1);
        }else{
            assert(u.message.empty() && u.refreshes==1);
            assert(title.text.empty() && search.text.empty() && kind.active==0);
        }
    }
}
CPP
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$tmp/test.cpp" -o "$tmp/test"
"$tmp/test"
