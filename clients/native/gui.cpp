#include "library.hpp"
#include <gtk/gtk.h>
#include <iostream>
#include <vector>
#include <algorithm>
#include <memory>
struct Ui {physio::Library lib; GtkWidget *win,*kind,*search,*title,*category,*status,*view;GtkListStore* store;GtkWidget *rename,*remove,*preview,*dose,*order;std::string displayed_kind;};
static std::string kind(Ui* u){return gtk_combo_box_get_active(GTK_COMBO_BOX(u->kind))==1?"plans":"exercises";}
static void status(Ui* u,const std::string& value){gtk_label_set_text(GTK_LABEL(u->status),value.c_str());}
static void selection_changed(GtkTreeSelection* selection,gpointer p){
    auto u=static_cast<Ui*>(p);const bool has=gtk_tree_selection_get_selected(selection,nullptr,nullptr);
    for(auto b:{u->rename,u->remove,u->preview})gtk_widget_set_sensitive(b,has);
    for(auto b:{u->dose,u->order})gtk_widget_set_sensitive(b,has&&kind(u)=="plans");
}
static void refresh(Ui* u){
    try{
        const auto current=kind(u);auto selection=gtk_tree_view_get_selection(GTK_TREE_VIEW(u->view));
        std::string keep;GtkTreeIter old;GtkTreeModel* model=nullptr;
        if(current==u->displayed_kind&&gtk_tree_selection_get_selected(selection,&model,&old)){
            gchar* raw=nullptr;gtk_tree_model_get(model,&old,2,&raw,-1);
            if(raw){keep=raw;g_free(raw);}
        }
        auto rows=u->lib.query(current,gtk_entry_get_text(GTK_ENTRY(u->search)));
        gtk_list_store_clear(u->store);u->displayed_kind=current;
        for(auto& r:rows){
            GtkTreeIter iter;gtk_list_store_append(u->store,&iter);
            auto name=r["title"].get<std::string>(),cat=r.value("category",""),id=r["id"].get<std::string>();
            gtk_list_store_set(u->store,&iter,0,name.c_str(),1,cat.c_str(),2,id.c_str(),-1);
            if(!keep.empty()&&id==keep)gtk_tree_selection_select_iter(selection,&iter);
        }
        selection_changed(selection,u);status(u,"Rekordy lokalne: "+std::to_string(rows.size()));
    }catch(const std::exception& e){gtk_list_store_clear(u->store);u->displayed_kind.clear();selection_changed(gtk_tree_view_get_selection(GTK_TREE_VIEW(u->view)),u);status(u,e.what());}
}
static std::string selected(Ui* u){
    GtkTreeIter iter;GtkTreeModel* model=nullptr;
    if(!gtk_tree_selection_get_selected(gtk_tree_view_get_selection(GTK_TREE_VIEW(u->view)),&model,&iter))throw std::runtime_error("Zaznacz rekord");
    gchar* raw=nullptr;gtk_tree_model_get(model,&iter,2,&raw,-1);
    std::unique_ptr<gchar,decltype(&g_free)> holder(raw,g_free);
    return raw?raw:"";
}
static void changed(GtkWidget*,gpointer p){refresh(static_cast<Ui*>(p));}
static void add(GtkWidget*,gpointer p){
    auto u=static_cast<Ui*>(p);
    try{const char* cats[]={"gymnastics","fitness","rehabilitation"};int n=gtk_combo_box_get_active(GTK_COMBO_BOX(u->category));if(n<0||n>2)return;u->lib.add(gtk_entry_get_text(GTK_ENTRY(u->title)),cats[n]);gtk_entry_set_text(GTK_ENTRY(u->title),"");gtk_entry_set_text(GTK_ENTRY(u->search),"");gtk_combo_box_set_active(GTK_COMBO_BOX(u->kind),0);refresh(u);}
    catch(const std::exception& e){status(u,e.what());}
}
struct Draft {GtkWidget* choice;GtkWidget* list;std::vector<std::pair<std::string,std::string>> items;};
static void render_draft(Draft* d){
    GList* children=gtk_container_get_children(GTK_CONTAINER(d->list));
    for(GList* l=children;l;l=l->next)gtk_widget_destroy(GTK_WIDGET(l->data));
    g_list_free(children);
    for(size_t i=0;i<d->items.size();++i){
        auto text=std::to_string(i+1)+". "+d->items[i].second;
        auto label=gtk_label_new(text.c_str());gtk_label_set_xalign(GTK_LABEL(label),0);gtk_container_add(GTK_CONTAINER(d->list),label);
    }
    gtk_widget_show_all(d->list);
}
static void draft_add(GtkWidget*,gpointer p){
    auto d=static_cast<Draft*>(p);const gchar* id=gtk_combo_box_get_active_id(GTK_COMBO_BOX(d->choice));
    if(!id||d->items.size()>=100)return;
    gchar* raw=gtk_combo_box_text_get_active_text(GTK_COMBO_BOX_TEXT(d->choice));
    std::unique_ptr<gchar,decltype(&g_free)> label(raw,g_free);
    d->items.emplace_back(id,raw?raw:"");render_draft(d);
    // Select the appended occurrence by position, even for repeated exercises.
    const auto index=static_cast<int>(d->items.size()-1);
    auto list=GTK_LIST_BOX(d->list);
    gtk_list_box_select_row(list,gtk_list_box_get_row_at_index(list,index));
}
static int draft_index(Draft* d){
    auto row=gtk_list_box_get_selected_row(GTK_LIST_BOX(d->list));return row?gtk_list_box_row_get_index(row):-1;
}
static void draft_remove(GtkWidget*,gpointer p){
    auto d=static_cast<Draft*>(p);int i=draft_index(d);if(i<0||static_cast<size_t>(i)>=d->items.size())return;
    d->items.erase(d->items.begin()+i);render_draft(d);
    if(!d->items.empty()){
        const auto next=std::min(static_cast<size_t>(i),d->items.size()-1);
        gtk_list_box_select_row(GTK_LIST_BOX(d->list),gtk_list_box_get_row_at_index(GTK_LIST_BOX(d->list),static_cast<int>(next)));
    }
}
static void draft_move(GtkWidget* button,gpointer p){
    auto d=static_cast<Draft*>(p);int i=draft_index(d);
    int delta=GPOINTER_TO_INT(g_object_get_data(G_OBJECT(button),"delta"));int j=i+delta;
    if(i<0||j<0||static_cast<size_t>(i)>=d->items.size()||static_cast<size_t>(j)>=d->items.size())return;
    std::swap(d->items[i],d->items[j]);render_draft(d);
    gtk_list_box_select_row(GTK_LIST_BOX(d->list),gtk_list_box_get_row_at_index(GTK_LIST_BOX(d->list),j));
}
static void new_plan(GtkWidget*,gpointer p){
    auto u=static_cast<Ui*>(p);
    try{
        auto catalogue=u->lib.query();if(catalogue.empty())throw std::runtime_error("Najpierw dodaj ćwiczenia");
        auto dlg=gtk_dialog_new_with_buttons("Nowy konspekt",GTK_WINDOW(u->win),GTK_DIALOG_MODAL,"Anuluj",GTK_RESPONSE_CANCEL,"Zapisz",GTK_RESPONSE_ACCEPT,nullptr);
        gtk_window_set_default_size(GTK_WINDOW(dlg),520,480);
        auto box=gtk_dialog_get_content_area(GTK_DIALOG(dlg));
        auto title=gtk_entry_new();gtk_entry_set_placeholder_text(GTK_ENTRY(title),"Nazwa konspektu");gtk_box_pack_start(GTK_BOX(box),title,FALSE,FALSE,6);
        Draft d{gtk_combo_box_text_new(),gtk_list_box_new(),{}};
        for(auto& r:catalogue){auto id=r["id"].get<std::string>(),name=r["title"].get<std::string>();gtk_combo_box_text_append(GTK_COMBO_BOX_TEXT(d.choice),id.c_str(),name.c_str());}
        gtk_combo_box_set_active(GTK_COMBO_BOX(d.choice),0);gtk_box_pack_start(GTK_BOX(box),d.choice,FALSE,FALSE,6);
        auto toolbar=gtk_box_new(GTK_ORIENTATION_HORIZONTAL,4);gtk_box_pack_start(GTK_BOX(box),toolbar,FALSE,FALSE,4);
        auto add_btn=gtk_button_new_with_label("Dodaj");auto remove_btn=gtk_button_new_with_label("Usuń z listy");
        auto up=gtk_button_new_with_label("W górę");auto down=gtk_button_new_with_label("W dół");
        for(auto b:{add_btn,remove_btn,up,down})gtk_box_pack_start(GTK_BOX(toolbar),b,FALSE,FALSE,0);
        g_signal_connect(add_btn,"clicked",G_CALLBACK(draft_add),&d);g_signal_connect(remove_btn,"clicked",G_CALLBACK(draft_remove),&d);
        g_object_set_data(G_OBJECT(up),"delta",GINT_TO_POINTER(-1));g_object_set_data(G_OBJECT(down),"delta",GINT_TO_POINTER(1));
        g_signal_connect(up,"clicked",G_CALLBACK(draft_move),&d);g_signal_connect(down,"clicked",G_CALLBACK(draft_move),&d);
        auto scroll=gtk_scrolled_window_new(nullptr,nullptr);gtk_container_add(GTK_CONTAINER(scroll),d.list);gtk_box_pack_start(GTK_BOX(box),scroll,TRUE,TRUE,0);
        gtk_widget_show_all(box);
        auto error=gtk_label_new("");gtk_label_set_line_wrap(GTK_LABEL(error),TRUE);gtk_box_pack_start(GTK_BOX(box),error,FALSE,FALSE,4);gtk_widget_show(error);
        bool saved=false;
        while(gtk_dialog_run(GTK_DIALOG(dlg))==GTK_RESPONSE_ACCEPT){
            try{
                std::string name=gtk_entry_get_text(GTK_ENTRY(title));
                std::vector<std::string> ids;for(const auto& item:d.items)ids.push_back(item.first);
                u->lib.add_plan(name,ids);saved=true;break;
            }catch(const std::exception& e){gtk_label_set_text(GTK_LABEL(error),e.what());}
        }
        gtk_widget_destroy(dlg);
        if(saved){gtk_entry_set_text(GTK_ENTRY(u->search),"");gtk_combo_box_set_active(GTK_COMBO_BOX(u->kind),1);refresh(u);}
    }catch(const std::exception& e){status(u,e.what());}
}
static void details(GtkWidget*,gpointer p){
    auto u=static_cast<Ui*>(p);
    try{
        const auto id=selected(u);const auto k=kind(u);const auto rows=u->lib.query(k);
        const auto it=std::find_if(rows.begin(),rows.end(),[&](const physio::Json& row){return row["id"]==id;});
        if(it==rows.end())throw std::runtime_error("Rekord już nie istnieje");
        const auto& row=*it;
        std::string body=row["title"].get<std::string>()+"\n\n";
        auto append=[&](const physio::Json& obj,const char* key,const char* label){
            if(obj.contains(key)&&obj[key].is_string()&&!obj[key].get<std::string>().empty())body+=std::string(label)+obj[key].get<std::string>()+"\n";
        };
        auto dose=[&](const physio::Json& obj,const char* key,const char* label){
            if(obj.contains(key)&&obj[key].is_number_integer())body+=std::string(label)+obj[key].dump()+"\n";
        };
        append(row,"description","Opis: ");
        if(k=="plans"&&row.contains("items")&&row["items"].is_array()){
            size_t i=0;
            for(const auto& item:row["items"]){
                body+="\n"+std::to_string(++i)+". "+item.value("title",std::string("Ćwiczenie"))+"\n";
                append(item,"section","Sekcja: ");append(item,"instructions","Instrukcja: ");append(item,"precautions","Ostrożność: ");append(item,"equipment","Sprzęt: ");append(item,"notes","Uwagi: ");
                dose(item,"sets","Serie: ");dose(item,"repetitions","Powtórzenia: ");dose(item,"durationSeconds","Czas (s): ");dose(item,"restSeconds","Przerwa (s): ");
            }
        }else{
            append(row,"category","Kategoria: ");append(row,"instructions","Instrukcja: ");append(row,"precautions","Ostrożność: ");append(row,"equipment","Sprzęt: ");
        }
        auto dlg=gtk_dialog_new_with_buttons("Szczegóły rekordu",GTK_WINDOW(u->win),GTK_DIALOG_MODAL,"Zamknij",GTK_RESPONSE_CLOSE,nullptr);
        gtk_window_set_default_size(GTK_WINDOW(dlg),540,480);
        auto scroll=gtk_scrolled_window_new(nullptr,nullptr);auto view=gtk_text_view_new();
        gtk_text_view_set_editable(GTK_TEXT_VIEW(view),FALSE);gtk_text_view_set_wrap_mode(GTK_TEXT_VIEW(view),GTK_WRAP_WORD_CHAR);
        gtk_text_buffer_set_text(gtk_text_view_get_buffer(GTK_TEXT_VIEW(view)),body.c_str(),-1);
        gtk_container_add(GTK_CONTAINER(scroll),view);gtk_box_pack_start(GTK_BOX(gtk_dialog_get_content_area(GTK_DIALOG(dlg))),scroll,TRUE,TRUE,4);
        gtk_widget_show_all(scroll);gtk_dialog_run(GTK_DIALOG(dlg));gtk_widget_destroy(dlg);
    }catch(const std::exception& e){status(u,e.what());}
}
static void row_activated(GtkTreeView* view,GtkTreePath* path,GtkTreeViewColumn*,gpointer p){
    gtk_tree_selection_select_path(gtk_tree_view_get_selection(view),path);details(nullptr,p);
}
static void clear_search(GtkWidget*,gpointer p){auto u=static_cast<Ui*>(p);gtk_entry_set_text(GTK_ENTRY(u->search),"");gtk_widget_grab_focus(u->search);}
static void edit_order(GtkWidget*,gpointer p){
    auto u=static_cast<Ui*>(p);
    try{
        if(kind(u)!="plans")throw std::runtime_error("Wybierz zapisany konspekt");
        const auto id=selected(u);const auto rows=u->lib.query("plans");
        const auto it=std::find_if(rows.begin(),rows.end(),[&](const physio::Json& row){return row["id"]==id;});
        if(it==rows.end()||!it->contains("items")||!(*it)["items"].is_array()||(*it)["items"].empty())throw std::runtime_error("Brak pozycji konspektu");
        const auto expected=*it;
        auto dlg=gtk_dialog_new_with_buttons("Kolejność zapisanych pozycji",GTK_WINDOW(u->win),GTK_DIALOG_MODAL,"Anuluj",GTK_RESPONSE_CANCEL,"Zapisz",GTK_RESPONSE_ACCEPT,nullptr);
        gtk_window_set_default_size(GTK_WINDOW(dlg),520,420);
        auto box=gtk_dialog_get_content_area(GTK_DIALOG(dlg));
        Draft d{nullptr,gtk_list_box_new(),{}};
        for(size_t i=0;i<expected["items"].size();++i)d.items.emplace_back(std::to_string(i),expected["items"][i].value("title",std::string("Ćwiczenie")));
        auto toolbar=gtk_box_new(GTK_ORIENTATION_HORIZONTAL,4);gtk_box_pack_start(GTK_BOX(box),toolbar,FALSE,FALSE,4);
        auto up=gtk_button_new_with_label("W górę"),down=gtk_button_new_with_label("W dół"),remove=gtk_button_new_with_label("Usuń pozycję");
        for(auto b:{up,down,remove})gtk_box_pack_start(GTK_BOX(toolbar),b,FALSE,FALSE,0);
        g_object_set_data(G_OBJECT(up),"delta",GINT_TO_POINTER(-1));g_object_set_data(G_OBJECT(down),"delta",GINT_TO_POINTER(1));
        g_signal_connect(up,"clicked",G_CALLBACK(draft_move),&d);g_signal_connect(down,"clicked",G_CALLBACK(draft_move),&d);g_signal_connect(remove,"clicked",G_CALLBACK(draft_remove),&d);
        auto scroll=gtk_scrolled_window_new(nullptr,nullptr);gtk_container_add(GTK_CONTAINER(scroll),d.list);gtk_box_pack_start(GTK_BOX(box),scroll,TRUE,TRUE,0);
        auto error=gtk_label_new("");gtk_label_set_line_wrap(GTK_LABEL(error),TRUE);gtk_box_pack_start(GTK_BOX(box),error,FALSE,FALSE,4);
        render_draft(&d);gtk_widget_show_all(box);bool saved=false;
        while(gtk_dialog_run(GTK_DIALOG(dlg))==GTK_RESPONSE_ACCEPT){
            try{
                std::vector<std::size_t> positions;for(const auto& item:d.items)positions.push_back(static_cast<std::size_t>(std::stoul(item.first)));
                u->lib.reorder_plan(expected,positions);saved=true;break;
            }catch(const std::exception& e){gtk_label_set_text(GTK_LABEL(error),e.what());}
        }
        gtk_widget_destroy(dlg);if(saved){refresh(u);status(u,"Zapisano kolejność pozycji");}
    }catch(const std::exception& e){status(u,e.what());}
}
static void edit_dose(GtkWidget*,gpointer p){
    auto u=static_cast<Ui*>(p);
    try{
        if(kind(u)!="plans")throw std::runtime_error("Wybierz zapisany konspekt");
        const auto id=selected(u);const auto rows=u->lib.query("plans");
        const auto it=std::find_if(rows.begin(),rows.end(),[&](const physio::Json& row){return row["id"]==id;});
        if(it==rows.end()||!it->contains("items")||!(*it)["items"].is_array()||(*it)["items"].empty())throw std::runtime_error("Brak pozycji konspektu");
        const auto plan=*it;
        auto picker=gtk_dialog_new_with_buttons("Wybierz pozycję",GTK_WINDOW(u->win),GTK_DIALOG_MODAL,"Anuluj",GTK_RESPONSE_CANCEL,"Dalej",GTK_RESPONSE_ACCEPT,nullptr);
        auto choice=gtk_combo_box_text_new();
        for(size_t i=0;i<plan["items"].size();++i){
            auto label=std::to_string(i+1)+". "+plan["items"][i].value("title",std::string("Ćwiczenie"));
            gtk_combo_box_text_append_text(GTK_COMBO_BOX_TEXT(choice),label.c_str());
        }
        gtk_combo_box_set_active(GTK_COMBO_BOX(choice),0);
        gtk_container_add(GTK_CONTAINER(gtk_dialog_get_content_area(GTK_DIALOG(picker))),choice);gtk_widget_show(choice);
        const auto response=gtk_dialog_run(GTK_DIALOG(picker));const int index=gtk_combo_box_get_active(GTK_COMBO_BOX(choice));gtk_widget_destroy(picker);
        if(response!=GTK_RESPONSE_ACCEPT||index<0)return;
        const auto& item=plan["items"].at(static_cast<size_t>(index));
        const char* keys[]={"sets","repetitions","durationSeconds","restSeconds"};
        const char* labels[]={"Serie","Powtórzenia","Czas (s)","Odpoczynek (s)"};
        const int limits[]={100,1000,86400,3600};
        int values[4]={};
        for(int i=0;i<4;i++){auto v=item.value(keys[i],physio::Json(0));if(!v.is_number_integer()||v<0||v>limits[i])throw std::runtime_error("Nieprawidłowy zapis parametrów");values[i]=v.get<int>();}
        auto dlg=gtk_dialog_new_with_buttons("Parametry pozycji",GTK_WINDOW(u->win),GTK_DIALOG_MODAL,"Anuluj",GTK_RESPONSE_CANCEL,"Zapisz",GTK_RESPONSE_ACCEPT,nullptr);
        auto grid=gtk_grid_new();gtk_grid_set_row_spacing(GTK_GRID(grid),8);gtk_grid_set_column_spacing(GTK_GRID(grid),8);
        GtkWidget* inputs[4];
        for(int i=0;i<4;i++){
            gtk_grid_attach(GTK_GRID(grid),gtk_label_new(labels[i]),0,i,1,1);
            inputs[i]=gtk_spin_button_new_with_range(0,limits[i],1);gtk_spin_button_set_numeric(GTK_SPIN_BUTTON(inputs[i]),TRUE);
            gtk_spin_button_set_value(GTK_SPIN_BUTTON(inputs[i]),values[i]);gtk_grid_attach(GTK_GRID(grid),inputs[i],1,i,1,1);
        }
        gtk_container_add(GTK_CONTAINER(gtk_dialog_get_content_area(GTK_DIALOG(dlg))),grid);gtk_widget_show_all(grid);
        const auto answer=gtk_dialog_run(GTK_DIALOG(dlg));physio::Json dose=physio::Json::object();
        for(int i=0;i<4;i++)dose[keys[i]]=gtk_spin_button_get_value_as_int(GTK_SPIN_BUTTON(inputs[i]));
        gtk_widget_destroy(dlg);
        if(answer==GTK_RESPONSE_ACCEPT){u->lib.update_plan_dose(plan,static_cast<size_t>(index),dose);refresh(u);status(u,"Zapisano parametry pozycji");}
    }catch(const std::exception& e){status(u,e.what());}
}
static void rename_record(GtkWidget*,gpointer p){
    auto u=static_cast<Ui*>(p);
    try{
        auto id=selected(u),k=kind(u);auto dlg=gtk_dialog_new_with_buttons("Zmień nazwę",GTK_WINDOW(u->win),GTK_DIALOG_MODAL,"Anuluj",GTK_RESPONSE_CANCEL,"Zapisz",GTK_RESPONSE_ACCEPT,nullptr);
        auto entry=gtk_entry_new();gtk_container_add(GTK_CONTAINER(gtk_dialog_get_content_area(GTK_DIALOG(dlg))),entry);gtk_widget_show(entry);
        int response=gtk_dialog_run(GTK_DIALOG(dlg));std::string title=gtk_entry_get_text(GTK_ENTRY(entry));gtk_widget_destroy(dlg);
        if(response==GTK_RESPONSE_ACCEPT){u->lib.rename(k,id,title);refresh(u);}
    }catch(const std::exception& e){status(u,e.what());}
}
static void delete_record(GtkWidget*,gpointer p){
    auto u=static_cast<Ui*>(p);
    try{
        auto id=selected(u),k=kind(u);auto dlg=gtk_message_dialog_new(GTK_WINDOW(u->win),GTK_DIALOG_MODAL,GTK_MESSAGE_WARNING,GTK_BUTTONS_YES_NO,"%s","Usunąć zaznaczony rekord lokalny? Migawki ćwiczeń w konspektach pozostaną.");
        int response=gtk_dialog_run(GTK_DIALOG(dlg));gtk_widget_destroy(dlg);
        if(response==GTK_RESPONSE_YES){u->lib.remove(k,id);refresh(u);}
    }catch(const std::exception& e){status(u,e.what());}
}
int main(int argc,char** argv){
    if(!gtk_init_check(&argc,&argv)){std::cerr<<"No graphical display\n";return 1;}
    try{
        Ui u;auto win=gtk_window_new(GTK_WINDOW_TOPLEVEL);u.win=win;gtk_window_set_title(GTK_WINDOW(win),"Physiotherapy");gtk_window_set_default_size(GTK_WINDOW(win),760,540);
        auto box=gtk_box_new(GTK_ORIENTATION_VERTICAL,8);gtk_container_set_border_width(GTK_CONTAINER(box),12);gtk_container_add(GTK_CONTAINER(win),box);
        u.kind=gtk_combo_box_text_new();gtk_combo_box_text_append_text(GTK_COMBO_BOX_TEXT(u.kind),"Ćwiczenia");gtk_combo_box_text_append_text(GTK_COMBO_BOX_TEXT(u.kind),"Konspekty");gtk_combo_box_set_active(GTK_COMBO_BOX(u.kind),0);gtk_box_pack_start(GTK_BOX(box),u.kind,FALSE,FALSE,0);
        auto searchbar=gtk_box_new(GTK_ORIENTATION_HORIZONTAL,6);gtk_box_pack_start(GTK_BOX(box),searchbar,FALSE,FALSE,0);
        u.search=gtk_entry_new();gtk_entry_set_placeholder_text(GTK_ENTRY(u.search),"Szukaj");gtk_box_pack_start(GTK_BOX(searchbar),u.search,TRUE,TRUE,0);
        auto clear=gtk_button_new_with_label("Wyczyść");gtk_box_pack_start(GTK_BOX(searchbar),clear,FALSE,FALSE,0);g_signal_connect(clear,"clicked",G_CALLBACK(clear_search),&u);
        u.store=gtk_list_store_new(3,G_TYPE_STRING,G_TYPE_STRING,G_TYPE_STRING);u.view=gtk_tree_view_new_with_model(GTK_TREE_MODEL(u.store));g_object_unref(u.store);
        gtk_tree_view_insert_column_with_attributes(GTK_TREE_VIEW(u.view),-1,"Nazwa",gtk_cell_renderer_text_new(),"text",0,nullptr);
        gtk_tree_view_insert_column_with_attributes(GTK_TREE_VIEW(u.view),-1,"Kategoria",gtk_cell_renderer_text_new(),"text",1,nullptr);
        auto scroll=gtk_scrolled_window_new(nullptr,nullptr);gtk_container_add(GTK_CONTAINER(scroll),u.view);gtk_box_pack_start(GTK_BOX(box),scroll,TRUE,TRUE,0);
        u.title=gtk_entry_new();gtk_entry_set_placeholder_text(GTK_ENTRY(u.title),"Nazwa nowego ćwiczenia");gtk_box_pack_start(GTK_BOX(box),u.title,FALSE,FALSE,0);
        u.category=gtk_combo_box_text_new();for(auto s:{"Gimnastyka","Fitness","Rehabilitacja"})gtk_combo_box_text_append_text(GTK_COMBO_BOX_TEXT(u.category),s);gtk_combo_box_set_active(GTK_COMBO_BOX(u.category),0);gtk_box_pack_start(GTK_BOX(box),u.category,FALSE,FALSE,0);
        auto actions=gtk_box_new(GTK_ORIENTATION_HORIZONTAL,6);gtk_box_pack_start(GTK_BOX(box),actions,FALSE,FALSE,0);
        auto button=gtk_button_new_with_label("Dodaj ćwiczenie"),plan=gtk_button_new_with_label("Nowy konspekt"),rename=gtk_button_new_with_label("Zmień nazwę"),remove=gtk_button_new_with_label("Usuń"),preview=gtk_button_new_with_label("Szczegóły"),dose=gtk_button_new_with_label("Parametry"),order=gtk_button_new_with_label("Kolejność");
        u.rename=rename;u.remove=remove;u.preview=preview;u.dose=dose;u.order=order;
        for(auto b:{button,plan,rename,remove,preview,dose,order})gtk_box_pack_start(GTK_BOX(actions),b,FALSE,FALSE,0);
        auto selection=gtk_tree_view_get_selection(GTK_TREE_VIEW(u.view));gtk_tree_selection_set_mode(selection,GTK_SELECTION_SINGLE);
        g_signal_connect(selection,"changed",G_CALLBACK(selection_changed),&u);
        g_signal_connect(u.view,"row-activated",G_CALLBACK(row_activated),&u);
        u.status=gtk_label_new("");
        gtk_label_set_xalign(GTK_LABEL(u.status),0.0f);
        gtk_label_set_line_wrap(GTK_LABEL(u.status),TRUE);
        // Long, unbroken local names must not set the window's minimum width.
        gtk_label_set_line_wrap_mode(GTK_LABEL(u.status),PANGO_WRAP_WORD_CHAR);
        gtk_box_pack_start(GTK_BOX(box),u.status,FALSE,FALSE,0);
        g_signal_connect(win,"destroy",G_CALLBACK(gtk_main_quit),nullptr);g_signal_connect(u.kind,"changed",G_CALLBACK(changed),&u);g_signal_connect(u.search,"changed",G_CALLBACK(changed),&u);
        g_signal_connect(button,"clicked",G_CALLBACK(add),&u);g_signal_connect(plan,"clicked",G_CALLBACK(new_plan),&u);g_signal_connect(rename,"clicked",G_CALLBACK(rename_record),&u);g_signal_connect(remove,"clicked",G_CALLBACK(delete_record),&u);g_signal_connect(preview,"clicked",G_CALLBACK(details),&u);g_signal_connect(dose,"clicked",G_CALLBACK(edit_dose),&u);g_signal_connect(order,"clicked",G_CALLBACK(edit_order),&u);
        refresh(&u);gtk_widget_show_all(win);gtk_main();
    }catch(const std::exception& e){std::cerr<<e.what()<<'\n';return 1;}
}
