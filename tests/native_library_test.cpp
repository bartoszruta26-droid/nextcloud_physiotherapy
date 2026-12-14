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
        for(auto& entry:fs::directory_iterator(path))require(entry.path().filename()=="library.json"||entry.path().filename()=="library.json.lock");
        std::ofstream(p)<<"invalid";rejected=false;try{c.query();}catch(const std::exception&){rejected=true;}require(rejected);
        fs::remove_all(path);std::cout<<"Native library OK\n";return 0;
    }catch(const std::exception& e){fs::remove_all(path);std::cerr<<e.what()<<'\n';return 1;}
}
