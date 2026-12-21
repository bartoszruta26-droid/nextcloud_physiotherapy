#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
set -euo pipefail
root=$(cd -- "$(dirname -- "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

cat > "$tmp/test.cpp" <<'CPP'
#include <cassert>
#include <initializer_list>
#include <string>
struct GtkWidget { bool sensitive = true; int value = 0; };
struct GtkTreeSelection { int row = -1; };
struct GtkTreeView { GtkTreeSelection selection; };
struct GtkTreePath { int index; };
struct GtkTreeViewColumn {};
using gpointer = void*;
struct Ui {
    GtkWidget kindWidget, removeWidget, previewWidget, renameWidget, doseWidget, orderWidget;
    GtkWidget *kind = &kindWidget, *remove = &removeWidget, *preview = &previewWidget,
              *rename = &renameWidget, *dose = &doseWidget, *order = &orderWidget;
    GtkTreeView view;
    int previewed = -1, opened = 0;
};
GtkWidget* GTK_COMBO_BOX(GtkWidget* widget) { return widget; }
int gtk_combo_box_get_active(GtkWidget* widget) { return widget->value; }
bool gtk_tree_selection_get_selected(GtkTreeSelection* selection, void*, void*) {
    return selection->row >= 0;
}
void gtk_widget_set_sensitive(GtkWidget* widget, bool value) { widget->sensitive = value; }
GtkTreeSelection* gtk_tree_view_get_selection(GtkTreeView* view) { return &view->selection; }
void gtk_tree_selection_select_path(GtkTreeSelection* selection, GtkTreePath* path) {
    selection->row = path->index;
}
void details(GtkWidget*, gpointer p) {
    auto u = static_cast<Ui*>(p);
    u->previewed = u->view.selection.row;
    ++u->opened;
}
CPP
awk '/^static std::string kind\(/ { print }
     /^static void (selection_changed|row_activated)\(/ { emit = 1 }
     emit { print }
     emit && /^}/ { emit = 0 }' "$root/clients/native/gui.cpp" >> "$tmp/test.cpp"
cat >> "$tmp/test.cpp" <<'CPP'
int main() {
    Ui u;
    auto expect = [&](int category, int row, bool general, bool plans) {
        u.kind->value = category;
        u.view.selection.row = row;
        selection_changed(&u.view.selection, &u);
        for (auto action : {u.rename, u.remove, u.preview}) assert(action->sensitive == general);
        for (auto action : {u.dose, u.order}) assert(action->sensitive == plans);
    };
    expect(0, -1, false, false);
    expect(0, 4, true, false);
    expect(1, -1, false, false);
    expect(1, 0, true, true);
    GtkTreePath activated{3};
    row_activated(&u.view, &activated, nullptr, &u);
    assert(u.view.selection.row == 3 && u.previewed == 3 && u.opened == 1);
    expect(0, -1, false, false);
}
CPP
"${CXX:-c++}" -std=c++17 -Wall -Wextra -Werror "$tmp/test.cpp" -o "$tmp/test"
"$tmp/test"
printf '%s\n' 'GTK-stub selection and row-activation checks passed'
