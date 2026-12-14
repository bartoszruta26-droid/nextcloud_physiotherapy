#include "library.hpp"
#include <filesystem>
#include <fstream>
#include <iostream>
#include <stdexcept>
#include <unistd.h>
#include <cstdlib>
namespace fs=std::filesystem;
void require_at(bool b,const char* expression,int line){if(!b)throw std::runtime_error(std::string("Test assertion failed at line ")+std::to_string(line)+": "+expression);}
#define require(expr) require_at((expr),#expr,__LINE__)
int main(){
    char path[]="/tmp/physio-native-test-XXXXXX";if(!mkdtemp(path))return 1;
    auto p=fs::path(path)/"library.json";
    try{
        physio::Library a(p),b(p);require(a.memory_only());require(a.query().empty());a.add("Ruch","rehabilitation");b.add("Marsz","fitness");
        require(a.query().size()==2);require(a.query("exercises","ruch").size()==1);require(fs::exists(p));
        physio::Library c(p);require(c.query().size()==2);require(c.memory_only());require(c.query("plans").empty());
        bool rejected=false;try{c.add("","fitness");}catch(const std::invalid_argument&){rejected=true;}require(rejected);
        const auto ex=c.query("exercises","ruch").at(0);
        const auto eid=ex["id"].get<std::string>();
        const auto plan=c.add_plan("Plan A",{eid,eid});
        const auto pid=plan["id"].get<std::string>();
        require(plan["items"].size()==2);
        require(plan["items"][0]["title"]=="Ruch");
        c.rename("exercises",eid,"Nowy ruch");
        require(c.query("plans").at(0)["items"][0]["title"]=="Ruch");
        require(c.remove("exercises",eid));
        require(!c.remove("exercises",eid));
        require(c.query("plans").size()==1);
        c.rename("plans",pid,"Plan B");
        require(a.query("plans","Plan B").size()==1);
        rejected=false;try{c.add_plan("Niepoprawny",{eid});}catch(const std::invalid_argument&){rejected=true;}require(rejected);
        require(c.query("plans").size()==1);
        physio::Library d(p);require(d.query("plans").at(0)["items"].size()==2);
        require(d.remove("plans",pid));
        require(c.query("plans").empty());
        for(auto& entry:fs::directory_iterator(path))require(entry.path().filename()=="library.json"||entry.path().filename()=="library.json.lock");
        std::ofstream(p)<<"invalid";rejected=false;try{c.query();}catch(const std::exception&){rejected=true;}require(rejected);
        fs::remove_all(path);std::cout<<"Native library OK\n";return 0;
    }catch(const std::exception& e){fs::remove_all(path);std::cerr<<e.what()<<'\n';return 1;}
}
