#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
# Exercise the exact label initialization with a recording widget, no display or data store.
awk '/u\.status=gtk_label_new\(/{block=1} block{print} block && /gtk_box_pack_start\(GTK_BOX\(box\),u\.status/{exit}' "$root/clients/native/gui.cpp" > "$work/status.inc"
cat > "$work/test.cpp" <<'CPP'
#include <cassert>
#include <string>
struct Label {
    std::string text;
    bool wrap=false;
    int mode=0;
    float align=0.5f;
};
struct Ui {Label* status=nullptr;};
struct Box {Label* child=nullptr;};
constexpr bool TRUE=true,FALSE=false;
constexpr int PANGO_WRAP_WORD_CHAR=2;
#define GTK_LABEL(x) (x)
#define GTK_BOX(x) (x)
static Label widget;
static Label* gtk_label_new(const char* text){widget.text=text;return &widget;}
[[maybe_unused]] static void gtk_label_set_line_wrap(Label* label,bool wrap){label->wrap=wrap;}
[[maybe_unused]] static void gtk_label_set_line_wrap_mode(Label* label,int mode){label->mode=mode;}
[[maybe_unused]] static void gtk_label_set_xalign(Label* label,float align){label->align=align;}
static void gtk_box_pack_start(Box* box,Label* label,bool expand,bool fill,int padding){
    assert(!expand&&!fill&&padding==0);
    box->child=label;
}
int main(){
    Ui u;Box root;auto box=&root;
    #include "status.inc"
    assert(u.status==&widget&&root.child==u.status&&u.status->text.empty());
    assert(u.status->wrap&&u.status->mode==PANGO_WRAP_WORD_CHAR);
    assert(u.status->align==0.0f);
}
CPP
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$work/test.cpp" -o "$work/test"
(cd -- "$work" && ulimit -c 0 && ./test)
printf '%s\n' 'The status label requests wrapping at words, with a fallback for long words.'
