#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
cat > "$work/test.cpp" <<'CPP'
#include <cassert>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

struct GtkWidget {};
using gpointer=void*;
constexpr int GTK_DIALOG_MODAL=1, GTK_MESSAGE_WARNING=2, GTK_BUTTONS_YES_NO=3;
constexpr int GTK_RESPONSE_NO=4, GTK_RESPONSE_YES=5;
#define GTK_WINDOW(x) (x)
#define GTK_DIALOG(x) (x)

struct Library {
    int result;
    std::vector<std::pair<std::string,std::string>> writes;
    bool remove(const std::string& kind,const std::string& id) {
        writes.emplace_back(kind,id);
        if(result==3)throw std::runtime_error("Nie zapisano zmiany w próbie");
        return result==1;
    }
};
struct Ui {GtkWidget* win;Library lib;std::string id,category,message;int refreshes=0;};
static Ui* active;
static int response;
static int destroys;
static GtkWidget widget;
static std::string selected(Ui* u){return u->id;}
static std::string kind(Ui* u){return u->category;}
static void refresh(Ui* u){++u->refreshes;u->message="Odświeżono próbę";}
static void status(Ui* u,const char* text){u->message=text;}
static GtkWidget* gtk_message_dialog_new(GtkWidget*,int,int,int,const char*,...){return &widget;}
static int gtk_dialog_run(GtkWidget*){
    active->id="other-row";
    active->category="exercises";
    return response;
}
static void gtk_widget_destroy(GtkWidget*){++destroys;}
CPP
sed -n '/^static void delete_record(/,/^}/p' "$root/clients/native/gui.cpp" >> "$work/test.cpp"
cat >> "$work/test.cpp" <<'CPP'
int main(){
    for(const int scenario:{0,1,2,3}){
        Ui u{&widget,{scenario,{}}, "selected-plan", "plans", "Początek próby", 0};
        active=&u;
        response=scenario==0?GTK_RESPONSE_NO:GTK_RESPONSE_YES;
        destroys=0;
        delete_record(nullptr,&u);
        assert(destroys==1);
        assert(u.lib.writes.size()==static_cast<unsigned>(scenario!=0));
        if(scenario!=0)
            assert(u.lib.writes.front()==std::make_pair(std::string("plans"),std::string("selected-plan")));
        assert(u.refreshes==(scenario==1?1:0));
        if(scenario==0)assert(u.message=="Początek próby");
        if(scenario==1)assert(u.message=="Odświeżono próbę");
        if(scenario==2)assert(u.message=="Nie usunięto: rekordu nie ma już w bibliotece.");
        if(scenario==3)assert(u.message=="Nie zapisano zmiany w próbie");
    }
}
CPP
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$work/test.cpp" -o "$work/test"
(cd -- "$work" && ulimit -c 0 && ./test)
printf '%s\n' 'Four isolated native GUI deletion outcomes passed.'
