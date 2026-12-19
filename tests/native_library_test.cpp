#include "library.hpp"
#include <filesystem>
#include <array>
#include <algorithm>
#include <fstream>
#include <iterator>
#include <iostream>
#include <stdexcept>
#include <unistd.h>
#include <cstdlib>
namespace fs=std::filesystem;
void require_at(bool b,const char* expression,int line){if(!b)throw std::runtime_error(std::string("Test assertion failed at line ")+std::to_string(line)+": "+expression);}
#define require(expr) require_at((expr),#expr,__LINE__)
static void test_data_path(){
    require(::setenv("HOME","/fixture/home",1)==0);
    require(::setenv("XDG_DATA_HOME","/fixture/xdg",1)==0);
    require(::setenv("PHYSIO_DATA","explicit-library.json",1)==0);
    require(physio::data_path()=="explicit-library.json");
    require(::unsetenv("PHYSIO_DATA")==0);
    require(physio::data_path()=="/fixture/xdg/nextcloud-physiotherapy/library.json");
    require(::setenv("XDG_DATA_HOME","relative-data",1)==0);
    require(physio::data_path()=="/fixture/home/.local/share/nextcloud-physiotherapy/library.json");
    require(::setenv("XDG_DATA_HOME","",1)==0);
    require(physio::data_path()=="/fixture/home/.local/share/nextcloud-physiotherapy/library.json");
    require(::unsetenv("XDG_DATA_HOME")==0);
    require(physio::data_path()=="/fixture/home/.local/share/nextcloud-physiotherapy/library.json");
    require(::setenv("HOME","relative-home",1)==0);
    bool rejected=false;
    try{(void)physio::data_path();}catch(const std::runtime_error&){rejected=true;}
    require(rejected);
}
int main(){
    char path[]="/tmp/physio-native-test-XXXXXX";if(!mkdtemp(path))return 1;
    auto p=fs::path(path)/"library.json";
    try{
        test_data_path();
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
        const auto expected=d.query("plans").at(0);
        const physio::Json dose={{"sets",2},{"repetitions",10},{"durationSeconds",30},{"restSeconds",15}};
        const auto updated=d.update_plan_dose(expected,1,dose);
        require(updated["items"][1]["sets"]==2);
        require(updated["items"][1]["restSeconds"]==15);
        require(updated["items"][0]==expected["items"][0]);
        require(updated["items"][1]["title"]==expected["items"][1]["title"]);
        require(c.query("plans").at(0)==updated);
        rejected=false;try{c.update_plan_dose(expected,0,dose);}catch(const std::runtime_error&){rejected=true;}require(rejected);
        auto bad=dose;bad["sets"]=-1;
        rejected=false;try{d.update_plan_dose(updated,0,bad);}catch(const std::invalid_argument&){rejected=true;}require(rejected);
        rejected=false;try{d.update_plan_dose(updated,2,dose);}catch(const std::invalid_argument&){rejected=true;}require(rejected);
        require(d.query("plans").at(0)==updated);
        const auto reordered=d.reorder_plan(updated,{1,0});
        require(reordered["items"][0]==updated["items"][1]);
        require(reordered["items"][1]==updated["items"][0]);
        rejected=false;try{c.reorder_plan(updated,{0});}catch(const std::runtime_error&){rejected=true;}require(rejected);
        rejected=false;try{d.reorder_plan(reordered,{0,0});}catch(const std::invalid_argument&){rejected=true;}require(rejected);
        rejected=false;try{d.reorder_plan(reordered,{});}catch(const std::invalid_argument&){rejected=true;}require(rejected);
        const auto shortened=d.reorder_plan(reordered,{0});
        require(shortened["items"].size()==1);
        require(shortened["items"][0]==updated["items"][1]);
        require(d.remove("plans",pid));
        require(c.query("plans").empty());
        for(auto& entry:fs::directory_iterator(path))require(entry.path().filename()=="library.json"||entry.path().filename()=="library.json.lock");
        // Synthetic on-disk fixtures: the reader must not silently rewrite invalid libraries.
        auto read_file=[&](){std::ifstream in(p);return std::string(std::istreambuf_iterator<char>(in),std::istreambuf_iterator<char>());};
        const auto good=read_file();
        const auto parsed=physio::Json::parse(good);
        const auto check_invalid=[&](const physio::Json& fixture){
            const auto bytes=fixture.dump();
            std::ofstream(p)<<bytes;
            bool failed=false;try{physio::Library invalid(p);}catch(const std::exception&){failed=true;}
            require(failed);require(read_file()==bytes);
        };
        auto invalid=parsed;invalid["schemaVersion"]=2;check_invalid(invalid);
        invalid=parsed;invalid.erase("plans");check_invalid(invalid);
        invalid=parsed;invalid["exercises"]=physio::Json::object();check_invalid(invalid);
        invalid=parsed;invalid["unexpected"]=true;check_invalid(invalid);
        invalid=parsed;invalid["exercises"].push_back(invalid["exercises"].at(0));check_invalid(invalid);
        invalid=parsed;invalid["exercises"][0]["category"]="unknown";check_invalid(invalid);
        invalid=parsed;invalid["exercises"][0]["updatedAt"]=-1;check_invalid(invalid);
        invalid=parsed;invalid["exercises"][0]["id"]="bad";check_invalid(invalid);
        invalid=parsed;invalid["exercises"][0]["title"]="   ";check_invalid(invalid);
        invalid=parsed;invalid["exercises"][0]["unexpected"]=true;check_invalid(invalid);
        std::ofstream(p)<<good;
        physio::Library recovered(p);require(recovered.query().size()==parsed["exercises"].size());
        require(read_file()==good);
        // Reject additional non-whitespace content; do not rewrite failed input.
        for(const auto& suffix:std::array<std::string,3>{{"{}","null","garbage"}}){
            const auto bytes=good+suffix;
            std::ofstream(p)<<bytes;
            bool failed=false;try{physio::Library invalidTrailing(p);}catch(const std::exception&){failed=true;}
            require(failed);require(read_file()==bytes);
        }
        const auto whitespace=good+" \t\r\n";
        std::ofstream(p)<<whitespace;
        physio::Library trailingWhitespace(p);
        require(trailingWhitespace.query().size()==parsed["exercises"].size());
        require(read_file()==whitespace);
        // Exercise titles use the same code-point limit for ASCII and multi-byte UTF-8.
        const auto title_before=read_file();
        const auto verify_bad_title=[&](const std::string& title){
            bool failed=false;try{c.add(title,"fitness");}catch(const std::invalid_argument&){failed=true;}
            require(failed);require(read_file()==title_before);
        };
        verify_bad_title(std::string(161,'a'));
        std::string polish;for(int i=0;i<160;++i)polish+=u8"ą";
        verify_bad_title(polish+u8"ą");
        verify_bad_title(std::string("bad\xC3\x28"));
        verify_bad_title(std::string("a\0b",3));
        const auto long_title=c.add(polish,"fitness");
        require(long_title["title"]==polish);
        require(c.query("exercises",polish).size()==1);
        require(c.remove("exercises",long_title["id"].get<std::string>()));
        // Existing libraries from the earlier byte-limit implementation stay readable.
        const auto pre_legacy=read_file();
        auto legacy=physio::Json::parse(pre_legacy);
        const auto legacy_id=legacy["exercises"][0]["id"].get<std::string>();
        const std::string legacy_title(200,'L');
        legacy["exercises"][0]["title"]=legacy_title;
        std::ofstream(p)<<legacy.dump();
        physio::Library legacy_library(p);
        require(legacy_library.query("exercises",legacy_title).size()==1);
        const auto another=legacy_library.add("Synthetic new entry","fitness");
        require(legacy_library.query("exercises",legacy_title).size()==1);
        require(legacy_library.remove("exercises",another["id"].get<std::string>()));
        const auto renamed=legacy_library.rename("exercises",legacy_id,"Shorter title");
        require(renamed["title"]=="Shorter title");
        std::ofstream(p)<<pre_legacy;
        // Oversized sparse fixtures are rejected without rewriting the existing file.
        const auto before_limit=read_file();
        fs::resize_file(p,50u*1024u*1024u+1);
        bool over_limit=false;try{physio::Library tooLarge(p);}catch(const std::exception&){over_limit=true;}
        require(over_limit);require(fs::file_size(p)==50u*1024u*1024u+1);
        std::ofstream(p)<<before_limit;
        physio::Library restored(p);
        require(restored.query().size()==parsed["exercises"].size());
        require(read_file()==before_limit);
        // Exact size boundary with trailing legal JSON whitespace.
        {
            std::ofstream padded(p,std::ios::binary|std::ios::trunc);
            padded<<before_limit;
            const std::string space(8192,' ');
            std::size_t remaining=50u*1024u*1024u-before_limit.size();
            while(remaining){
                const auto n=std::min(remaining,space.size());
                padded.write(space.data(),static_cast<std::streamsize>(n));
                remaining-=n;
            }
            require(static_cast<bool>(padded));
        }
        require(fs::file_size(p)==50u*1024u*1024u);
        physio::Library atLimit(p);
        require(atLimit.query().size()==parsed["exercises"].size());
        for(const auto& malformed:std::array<std::string,2>{{""," \t\r\n"}}){
            std::ofstream(p)<<malformed;
            bool failed=false;try{physio::Library noDocument(p);}catch(const std::exception&){failed=true;}
            require(failed);require(read_file()==malformed);
        }
        std::ofstream(p)<<before_limit;
        physio::Library finalRestored(p);
        require(finalRestored.query().size()==parsed["exercises"].size());
        std::ofstream(p)<<"invalid";rejected=false;try{c.query();}catch(const std::exception&){rejected=true;}require(rejected);
        fs::remove_all(path);std::cout<<"Native library OK\n";return 0;
    }catch(const std::exception& e){fs::remove_all(path);std::cerr<<e.what()<<'\n';return 1;}
}
