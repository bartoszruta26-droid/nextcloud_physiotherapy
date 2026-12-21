#include "library.hpp"
#include <iostream>
#include <sstream>
#include <algorithm>
#include <stdexcept>
static bool read_input_line(std::string& line){
    if (!std::getline(std::cin,line)) return false;
    if (!line.empty() && line.back()=='\r') line.pop_back();
    return true;
}
template<class Rows>
static physio::Json record_details(const Rows& rows,const std::string& id){
    const auto it=std::find_if(rows.begin(),rows.end(),[&](const auto& row){return row.at("id")==id;});
    if(it==rows.end())throw std::runtime_error("Nie znaleziono rekordu");
    return *it;
}
int main(int argc,char** argv){
    if(argc==2&&(std::string(argv[1])=="--help"||std::string(argv[1])=="-h")){
        std::cout<<"Usage: physio-tui [list exercises|plans [term] | show exercises|plans id | add title category | add-plan title exercise-id ... | rename kind id title | remove kind id --confirm]\n";
        std::cout<<"Bez argumentów: menu tekstowe.\n"
                 <<"list exercises | list plans: wyświetl listę i identyfikatory (opcjonalnie z frazą).\n"
                 <<"show KIND ID: użyj identyfikatora z właściwej listy, nie tytułu.\n"
                 <<"add-plan TITLE EXERCISE_ID ...: zachowuje kolejność i powtórzenia identyfikatorów.\n"
                 <<"Ujmij frazę lub tytuł zawierający spacje w cudzysłów.\n";
        return 0;
    }
    const std::string cmd=argc>1?argv[1]:"";
    const std::string kind=argc>2?argv[2]:"";
    const bool validKind=kind=="exercises"||kind=="plans";
    // Reject malformed invocations before opening the local library.
    if(argc>1&&!((cmd=="show"&&argc==4&&validKind)||(cmd=="list"&&(argc==3||argc==4)&&validKind)||
        (cmd=="add"&&argc==4)||(cmd=="add-plan"&&argc>=4)||(cmd=="rename"&&argc==5&&validKind)||
        (cmd=="remove"&&argc==5&&validKind&&std::string(argv[4])=="--confirm"))){
        std::cerr<<"Usage: physio-tui [list exercises|plans [term] | show exercises|plans id | add title category | add-plan title exercise-id ... | rename kind id title | remove kind id --confirm]\n";return 2;
    }
    try{
        physio::Library lib;
        if(argc>1){
            if(cmd=="show"&&argc==4){std::cout<<record_details(lib.query(argv[2]),argv[3]).dump(2)<<'\n';return 0;}
            if(cmd=="list"&&(argc==3||argc==4)){std::cout<<lib.query(argv[2],argc==4?argv[3]:"").dump()<<'\n';return 0;}
            if(cmd=="add"&&argc==4){std::cout<<lib.add(argv[2],argv[3]).dump()<<'\n';return 0;}
            if(cmd=="add-plan"&&argc>=4){std::vector<std::string> ids(argv+3,argv+argc);std::cout<<lib.add_plan(argv[2],ids).dump()<<'\n';return 0;}
            if(cmd=="rename"&&argc==5){std::cout<<lib.rename(argv[2],argv[3],argv[4]).dump()<<'\n';return 0;}
            if(cmd=="remove"&&argc==5&&std::string(argv[4])=="--confirm"){bool removed=lib.remove(argv[2],argv[3]);std::cout<<(removed?"true":"false")<<'\n';return removed?0:1;}
            std::cerr<<"Usage: physio-tui [list exercises|plans [term] | show exercises|plans id | add title category | add-plan title exercise-id ... | rename kind id title | remove kind id --confirm]\n";return 2;
        }
        for(std::string cmd;;){
            std::cout<<"\n1. Ćwiczenia  2. Konspekty  3. Szukaj ćwiczeń  4. Dodaj  5. Utwórz konspekt  6. Szukaj konspektów  7. Szczegóły rekordu  0. Wyjście\n> ";
            if(!read_input_line(cmd))break;
            if(cmd=="0")break;
            try{
                if(cmd=="7"){
                    std::string kind,id;std::cout<<"Rodzaj (exercises/plans): ";if(!read_input_line(kind))break;
                    if(kind!="exercises"&&kind!="plans")throw std::invalid_argument("Nieznany rodzaj rekordu");
                    const auto candidates=lib.query(kind);
                    if(candidates.empty()){std::cout<<"Brak rekordów tego rodzaju.\n";continue;}
                    for(const auto& row:candidates)std::cout<<row.at("id").get<std::string>()<<" | "<<row.at("title").get<std::string>()<<'\n';
                    std::cout<<"ID rekordu (bez cudzysłowów): ";if(!read_input_line(id))break;
                    // Use the same snapshot that was shown before the ID prompt.
                    std::cout<<record_details(candidates,id).dump(2)<<'\n';continue;
                }
                if(cmd=="4"){std::string title,cat;std::cout<<"Nazwa: ";if(!read_input_line(title))break;std::cout<<"Kategoria (gymnastics/fitness/rehabilitation): ";if(!read_input_line(cat))break;lib.add(title,cat);std::cout<<"Dodano ćwiczenie.\n";continue;}
                if(cmd=="5"){
                    const auto exercises=lib.query();
                    if(exercises.empty()){
                        std::cout<<"Brak ćwiczeń. Dodaj ćwiczenie, zanim utworzysz konspekt.\n";
                        continue;
                    }
                    for(const auto& row:exercises)std::cout<<row["id"].get<std::string>()<<" | "<<row["title"].get<std::string>()<<'\n';
                    std::string title,line;std::cout<<"Nazwa konspektu: ";if(!read_input_line(title))break;
                    std::cout<<"Identyfikatory ćwiczeń w kolejności (oddziel spacjami): ";if(!read_input_line(line))break;
                    std::istringstream input(line);std::vector<std::string> ids;std::string eid;while(input>>eid)ids.push_back(eid);
                    std::cout<<lib.add_plan(title,ids).dump(2)<<'\n';continue;
                }
                if(cmd!="1"&&cmd!="2"&&cmd!="3"&&cmd!="6"){
                    std::cerr<<"Nieznana opcja. Wybierz numer z menu.\n";
                    continue;
                }
                std::string term;if(cmd=="3"||cmd=="6"){std::cout<<(cmd=="6"?"Szukaj konspektów: ":"Szukaj ćwiczeń: ");if(!read_input_line(term))break;}
                const auto rows=lib.query(cmd=="2"||cmd=="6"?"plans":"exercises",term);
                if(rows.empty())std::cout<<"Brak wyników.\n";
                for(const auto& row:rows)std::cout<<row["title"].get<std::string>()<<" | "<<row.value("category","")<<" | "<<row["id"].get<std::string>()<<'\n';
            }catch(const std::exception& e){std::cerr<<e.what()<<'\n';}
        }
    }catch(const std::exception& e){std::cerr<<e.what()<<'\n';return 1;}
}
