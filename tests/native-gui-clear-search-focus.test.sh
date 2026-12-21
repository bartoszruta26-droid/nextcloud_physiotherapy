#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Exercise the exact client handlers, with recording substitutes for GTK.
set -euo pipefail

root=$(cd -- "$(dirname -- "$0")/.." && pwd)
source_file="$root/clients/native/gui.cpp"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

grep -Fq 'g_signal_connect(clear,"clicked",G_CALLBACK(clear_search),&u);' "$source_file"
grep -Fq 'g_signal_connect(u.search,"changed",G_CALLBACK(changed),&u);' "$source_file"
{
cat <<'CPP'
#include <cassert>
#include <string>
#include <vector>
struct GtkWidget { std::string text; bool focused = false; };
using gpointer = void*;
struct Ui { GtkWidget* search; };
std::vector<std::string> calls;
Ui* active = nullptr;
void changed(GtkWidget*,gpointer);
GtkWidget* GTK_ENTRY(GtkWidget* widget) { return widget; }
void gtk_entry_set_text(GtkWidget* widget, const char* text) {
    calls.push_back("set");
    if (widget->text != text) {
        widget->text = text;
        changed(widget,active);
    }
}
void gtk_widget_grab_focus(GtkWidget* widget) {
    calls.push_back("focus");
    widget->focused = true;
}
void refresh(Ui* ui) {
    assert(ui == active);
    calls.push_back("refresh:" + ui->search->text);
}
CPP
sed -n '/^static void changed(GtkWidget\*/,/^static void add(GtkWidget\*/{ /^static void add(GtkWidget\*/!p; }' "$source_file" |
  sed 's/^static void changed/void changed/'
sed -n '/^static void clear_search(GtkWidget\*/,/^static void edit_order(GtkWidget\*/{ /^static void edit_order(GtkWidget\*/!p; }' "$source_file"
cat <<'CPP'
int main() {
    GtkWidget search{"Fikcyjna fraza"};
    GtkWidget clear{"Wyczyść"};
    Ui ui{&search};
    active = &ui;
    clear_search(&clear,&ui);
    assert(search.text.empty() && search.focused && !clear.focused);
    assert((calls == std::vector<std::string>{"set","refresh:","focus"}));
    calls.clear();
    search.focused = false;
    clear_search(&clear,&ui);
    assert(search.text.empty() && search.focused && !clear.focused);
    assert((calls == std::vector<std::string>{"set","focus"}));
}
CPP
} >"$work/check.cpp"
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$work/check.cpp" -o "$work/check"
"$work/check"
echo "GTK fixture: clearing a populated or empty search returns keyboard focus"
