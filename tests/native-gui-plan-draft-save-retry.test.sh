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
#include <utility>
#include <vector>

constexpr int GTK_RESPONSE_ACCEPT=1;
constexpr int GTK_RESPONSE_CANCEL=0;
#define GTK_DIALOG(x) (x)
#define GTK_ENTRY(x) (x)
#define GTK_LABEL(x) (x)
#define GTK_COMBO_BOX(x) (x)
struct Widget {std::string text;int active=0;};
struct Dialog {
    std::vector<int> answers;
    size_t read=0;
    bool closed=false;
};
struct Draft {std::vector<std::pair<std::string,std::string>> items;};
struct Library {
    int calls=0;
    void add_plan(const std::string& title,const std::vector<std::string>& ids) {
        assert(title=="Plan próbny");
        assert((ids==std::vector<std::string>{"A","B","A"}));
        if(++calls==1)throw std::runtime_error("Nie zapisano próbki");
    }
};
struct Ui {Widget* search;Widget* kind;Library lib;int refreshes=0;};
static int gtk_dialog_run(Dialog* d){return d->answers.at(d->read++);}
static void gtk_widget_destroy(Dialog* d){assert(!d->closed);d->closed=true;}
static const char* gtk_entry_get_text(Widget* w){return w->text.c_str();}
static void gtk_label_set_text(Widget* w,const char* s){w->text=s;}
static void gtk_entry_set_text(Widget* w,const char* s){w->text=s;}
static void gtk_combo_box_set_active(Widget* w,int active){w->active=active;}
static void refresh(Ui* u){++u->refreshes;}

static void save_loop(Ui* u,Dialog* dlg,Widget* title,Widget* error,const Draft& d){
CPP
awk '
  /^static void new_plan\(/ {plan=1}
  plan && /^[[:space:]]+bool saved=false;/ {emit=1}
  emit && /^[[:space:]]*}[[:space:]]*catch/ && /status\(u,e.what\(\)\)/ {exit}
  emit {print}
' "$root/clients/native/gui.cpp" >> "$work/test.cpp"
cat >> "$work/test.cpp" <<'CPP'
}

int main(){
    for(const bool retry:{false,true}){
        Widget title{"Plan próbny"},error{},search{"filtr"},kind{"",0};
        Ui u{&search,&kind,{},0};
        Dialog dlg{{GTK_RESPONSE_ACCEPT,retry?GTK_RESPONSE_ACCEPT:GTK_RESPONSE_CANCEL}};
        const Draft d{{{"A","a"},{"B","b"},{"A","a"}}};
        save_loop(&u,&dlg,&title,&error,d);
        assert(dlg.closed && dlg.read==2);
        assert(error.text=="Nie zapisano próbki");
        assert(u.lib.calls==(retry?2:1));
        assert(search.text==(retry?"":"filtr"));
        assert(kind.active==(retry?1:0));
        assert(u.refreshes==(retry?1:0));
    }
}
CPP
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$work/test.cpp" -o "$work/test"
(cd -- "$work" && ulimit -c 0 && ./test)
printf '%s\n' 'Both isolated GTK plan save failure scenarios passed.'
