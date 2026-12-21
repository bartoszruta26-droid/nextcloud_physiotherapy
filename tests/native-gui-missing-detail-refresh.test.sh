#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
set -euo pipefail
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
cat > "$work/test.cpp" <<'CPP'
#include <algorithm>
#include <cassert>
#include <stdexcept>
#include <string>
#include <vector>

using gpointer=void*;
struct GtkWidget {};
#define GTK_WINDOW(x) (x)
#define GTK_DIALOG(x) (x)
#define GTK_TEXT_VIEW(x) (x)
#define GTK_CONTAINER(x) (x)
#define GTK_BOX(x) (x)
constexpr int GTK_DIALOG_MODAL=1,GTK_RESPONSE_CLOSE=2,GTK_WRAP_WORD_CHAR=3,FALSE=0,TRUE=1;

namespace physio {
struct Json {
    std::string text;
    Json operator[](const char*) const {return *this;}
    bool operator==(const std::string& value) const {return text==value;}
    template<class T> T get() const {return T(text);}
    template<class T> T value(const char*,T fallback) const {return fallback;}
    bool contains(const char*) const {return false;}
    bool is_string() const {return true;}
    bool is_number_integer() const {return false;}
    bool is_array() const {return false;}
    const Json* begin() const {return nullptr;}
    const Json* end() const {return nullptr;}
    std::string dump() const {return text;}
};
}
struct Library {
    std::vector<physio::Json> rows;
    std::string checkedKind;
    std::vector<physio::Json> query(const std::string& type){checkedKind=type;return rows;}
};
struct Ui {Library lib; GtkWidget* win=nullptr; int refreshes=0; std::string message;};
std::string selected(Ui*){return "fixture-id";}
std::string kind(Ui*){return "plans";}
void status(Ui* u,const std::string& text){u->message=text;}
void refresh(Ui* u){++u->refreshes;status(u,"Rekordy lokalne");}
GtkWidget widget;
std::string rendered;
int dialogs=0;
GtkWidget* gtk_dialog_new_with_buttons(const char*,GtkWidget*,int,...){++dialogs;return &widget;}
void gtk_window_set_default_size(GtkWidget*,int,int){}
GtkWidget* gtk_scrolled_window_new(void*,void*){return &widget;}
GtkWidget* gtk_text_view_new(){return &widget;}
void gtk_text_view_set_editable(GtkWidget*,int){}
void gtk_text_view_set_wrap_mode(GtkWidget*,int){}
GtkWidget* gtk_text_view_get_buffer(GtkWidget*){return &widget;}
void gtk_text_buffer_set_text(GtkWidget*,const char* text,int){rendered=text;}
void gtk_container_add(GtkWidget*,GtkWidget*){}
GtkWidget* gtk_dialog_get_content_area(GtkWidget*){return &widget;}
void gtk_box_pack_start(GtkWidget*,GtkWidget*,int,int,int){}
void gtk_widget_show_all(GtkWidget*){}
int gtk_dialog_run(GtkWidget*){return GTK_RESPONSE_CLOSE;}
void gtk_widget_destroy(GtkWidget*){}
CPP
sed -n '/^static void details(/,/^}/p' "$root/clients/native/gui.cpp" >> "$work/test.cpp"
cat >> "$work/test.cpp" <<'CPP'
int main(){
    Ui u;
    u.lib.rows={{"different-fixture"}};
    details(nullptr,&u);
    assert(u.lib.checkedKind=="plans");
    assert(u.refreshes==1&&dialogs==0&&rendered.empty());
    assert(u.message=="Rekord już nie istnieje.");
    u.lib.rows={{"fixture-id"}};
    details(nullptr,&u);
    assert(u.refreshes==1&&dialogs==1);
    assert(rendered=="fixture-id\n\n");
}
CPP
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$work/test.cpp" -o "$work/test"
(cd -- "$work" && ulimit -c 0 && ./test)
printf '%s\n' 'A vanished detail target refreshes the list without opening a dialog.'
