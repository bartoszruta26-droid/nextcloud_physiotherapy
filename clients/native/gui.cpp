#include "library.hpp"
#include <gtk/gtk.h>
#include <iostream>
struct Ui {physio::Library lib; GtkWidget *kind,*search,*title,*category,*status;GtkListStore* store;};
static void refresh(Ui* u){
    try{
        const int selected=gtk_combo_box_get_active(GTK_COMBO_BOX(u->kind));
        auto rows=u->lib.query(selected==1?"plans":"exercises",gtk_entry_get_text(GTK_ENTRY(u->search)));
        gtk_list_store_clear(u->store);
        for(auto& r:rows){GtkTreeIter iter;gtk_list_store_append(u->store,&iter);auto name=r["title"].get<std::string>();auto cat=r.value("category","");gtk_list_store_set(u->store,&iter,0,name.c_str(),1,cat.c_str(),-1);}
        gtk_label_set_text(GTK_LABEL(u->status),"Biblioteka lokalna");
    }catch(const std::exception& e){gtk_label_set_text(GTK_LABEL(u->status),e.what());}
}
static void changed(GtkWidget*,gpointer p){refresh(static_cast<Ui*>(p));}
static void add(GtkWidget*,gpointer p){
    auto u=static_cast<Ui*>(p);
    try{const char* cats[]={"gymnastics","fitness","rehabilitation"};int n=gtk_combo_box_get_active(GTK_COMBO_BOX(u->category));if(n<0||n>2)return;u->lib.add(gtk_entry_get_text(GTK_ENTRY(u->title)),cats[n]);gtk_entry_set_text(GTK_ENTRY(u->title),"");refresh(u);}
    catch(const std::exception& e){gtk_label_set_text(GTK_LABEL(u->status),e.what());}
}
int main(int argc,char** argv){
    if(!gtk_init_check(&argc,&argv)){std::cerr<<"No graphical display\n";return 1;}
    try{
        Ui u{};auto win=gtk_window_new(GTK_WINDOW_TOPLEVEL);gtk_window_set_title(GTK_WINDOW(win),"Physiotherapy");gtk_window_set_default_size(GTK_WINDOW(win),760,500);
        auto box=gtk_box_new(GTK_ORIENTATION_VERTICAL,8);gtk_container_set_border_width(GTK_CONTAINER(box),12);gtk_container_add(GTK_CONTAINER(win),box);
        u.kind=gtk_combo_box_text_new();gtk_combo_box_text_append_text(GTK_COMBO_BOX_TEXT(u.kind),"Ćwiczenia");gtk_combo_box_text_append_text(GTK_COMBO_BOX_TEXT(u.kind),"Konspekty");gtk_combo_box_set_active(GTK_COMBO_BOX(u.kind),0);gtk_box_pack_start(GTK_BOX(box),u.kind,FALSE,FALSE,0);
        u.search=gtk_entry_new();gtk_entry_set_placeholder_text(GTK_ENTRY(u.search),"Szukaj");gtk_box_pack_start(GTK_BOX(box),u.search,FALSE,FALSE,0);
        u.store=gtk_list_store_new(2,G_TYPE_STRING,G_TYPE_STRING);auto view=gtk_tree_view_new_with_model(GTK_TREE_MODEL(u.store));g_object_unref(u.store);
        gtk_tree_view_insert_column_with_attributes(GTK_TREE_VIEW(view),-1,"Nazwa",gtk_cell_renderer_text_new(),"text",0,nullptr);
        gtk_tree_view_insert_column_with_attributes(GTK_TREE_VIEW(view),-1,"Kategoria",gtk_cell_renderer_text_new(),"text",1,nullptr);
        auto scroll=gtk_scrolled_window_new(nullptr,nullptr);gtk_container_add(GTK_CONTAINER(scroll),view);gtk_box_pack_start(GTK_BOX(box),scroll,TRUE,TRUE,0);
        u.title=gtk_entry_new();gtk_entry_set_placeholder_text(GTK_ENTRY(u.title),"Nazwa nowego ćwiczenia");gtk_box_pack_start(GTK_BOX(box),u.title,FALSE,FALSE,0);
        u.category=gtk_combo_box_text_new();for(auto s:{"Gimnastyka","Fitness","Rehabilitacja"})gtk_combo_box_text_append_text(GTK_COMBO_BOX_TEXT(u.category),s);gtk_combo_box_set_active(GTK_COMBO_BOX(u.category),0);gtk_box_pack_start(GTK_BOX(box),u.category,FALSE,FALSE,0);
        auto button=gtk_button_new_with_label("Dodaj ćwiczenie");gtk_box_pack_start(GTK_BOX(box),button,FALSE,FALSE,0);u.status=gtk_label_new("");gtk_box_pack_start(GTK_BOX(box),u.status,FALSE,FALSE,0);
        g_signal_connect(win,"destroy",G_CALLBACK(gtk_main_quit),nullptr);g_signal_connect(u.kind,"changed",G_CALLBACK(changed),&u);g_signal_connect(u.search,"changed",G_CALLBACK(changed),&u);g_signal_connect(button,"clicked",G_CALLBACK(add),&u);refresh(&u);gtk_widget_show_all(win);gtk_main();
    }catch(const std::exception& e){std::cerr<<e.what()<<'\n';return 1;}
}
