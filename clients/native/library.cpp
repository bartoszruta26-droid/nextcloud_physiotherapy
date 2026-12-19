#include "library.hpp"
#include <algorithm>
#include <array>
#include <chrono>
#include <cstdlib>
#include <fstream>
#include <memory>
#include <random>
#include <regex>
#include <set>
#include <stdexcept>
#include <system_error>
#include <cerrno>
#include <fcntl.h>
#include <sys/file.h>
#include <sys/stat.h>
#include <unistd.h>
namespace fs=std::filesystem;
namespace physio {
namespace {
struct Fd {
    int value;
    explicit Fd(int fd):value(fd){if(fd<0)throw std::system_error(errno,std::generic_category(),"open");}
    ~Fd(){if(value>=0)::close(value);}
    Fd(const Fd&)=delete;
};
using Statement=std::unique_ptr<sqlite3_stmt,decltype(&sqlite3_finalize)>;
void check(int rc,sqlite3* db){if(rc!=SQLITE_OK)throw std::runtime_error(sqlite3_errmsg(db));}
Statement prepare(sqlite3* db,const char* sql){sqlite3_stmt* s=nullptr;check(sqlite3_prepare_v2(db,sql,-1,&s,nullptr),db);return Statement(s,sqlite3_finalize);}
void exec(sqlite3* db,const char* sql){check(sqlite3_exec(db,sql,nullptr,nullptr,nullptr),db);}
void bind_text(sqlite3* db,sqlite3_stmt* s,int index,const std::string& v){check(sqlite3_bind_text(s,index,v.c_str(),static_cast<int>(v.size()),SQLITE_TRANSIENT),db);}
bool category(const std::string& s){return s=="gymnastics"||s=="fitness"||s=="rehabilitation";}
bool title_ok(const std::string& s){
    if(s.empty()||s.size()>640||s.find_first_not_of(" \t\r\n")==std::string::npos||s.find('\0')!=std::string::npos)return false;
    // The existing JSON serializer strictly validates UTF-8 before counting Unicode code points.
    try{(void)Json(s).dump();}catch(const Json::exception&){return false;}
    return true;
}
// Legacy libraries accepted up to 640 UTF-8 bytes. Keep them readable and editable;
// the 160-code-point limit applies only to newly entered titles.
bool new_title_ok(const std::string& s){
    if(!title_ok(s))return false;
    const auto count=std::count_if(s.begin(),s.end(),[](unsigned char c){return (c&0xc0)!=0x80;});
    return count<=160;
}
long long timestamp(){return std::chrono::duration_cast<std::chrono::seconds>(std::chrono::system_clock::now().time_since_epoch()).count();}
void check_kind(const std::string& kind){if(kind!="exercises"&&kind!="plans")throw std::invalid_argument("Invalid kind");}
std::string id(){
    std::random_device rnd; const char* hex="0123456789abcdef";std::string s;
    for(int i=0;i<32;++i)s+=hex[rnd()%16];
    return s;
}
Json blank(){return {{"schemaVersion",1},{"exercises",Json::array()},{"plans",Json::array()}};}
void validate(const Json& d){
    if(!d.is_object()||d.size()!=3||!d.contains("schemaVersion")||!d["schemaVersion"].is_number_integer()||d["schemaVersion"]!=1)throw std::invalid_argument("Invalid library version");
    const std::set<std::string> fields={"id","title","updatedAt","category","description","instructions","precautions","equipment","bodyRegion","difficulty","sets","repetitions","durationSeconds","restSeconds","mediaReference","items"};
    const std::set<std::string> itemFields={"exerciseId","section","notes","title","instructions","precautions","equipment","sets","repetitions","durationSeconds","restSeconds"};
    for(auto kind:{"exercises","plans"}){
        if(!d.contains(kind)||!d[kind].is_array())throw std::invalid_argument("Invalid record list");
        std::set<std::string> seen;
        for(const auto& r:d[kind]){
            if(!r.is_object()||!r.contains("id")||!r["id"].is_string()||!std::regex_match(r["id"].get<std::string>(),std::regex("[a-f0-9]{32}"))||!seen.insert(r["id"].get<std::string>()).second||!r.contains("title")||!r["title"].is_string()||!title_ok(r["title"].get<std::string>())||!r.contains("updatedAt")||!r["updatedAt"].is_number_integer()||r["updatedAt"]<0)throw std::invalid_argument("Invalid record");
            for(auto it=r.begin();it!=r.end();++it)if(!fields.count(it.key()))throw std::invalid_argument("Unexpected record field");
            if(std::string(kind)=="exercises"&&(!r.contains("category")||!r["category"].is_string()||!category(r["category"].get<std::string>())))throw std::invalid_argument("Invalid category");
            if(r.contains("items")){
                if(!r["items"].is_array()||r["items"].size()>100)throw std::invalid_argument("Invalid plan items");
                for(const auto& item:r["items"]){if(!item.is_object())throw std::invalid_argument("Invalid item");for(auto it=item.begin();it!=item.end();++it)if(!itemFields.count(it.key()))throw std::invalid_argument("Unexpected item field");}
            }
        }
    }
}
}
fs::path data_path(){
    if(auto p=std::getenv("PHYSIO_DATA");p&&*p)return p;
    // XDG base directories must be absolute; ignore a relative value rather
    // than making the default library change with the working directory.
    if(auto p=std::getenv("XDG_DATA_HOME");p&&*p&&fs::path(p).is_absolute())
        return fs::path(p)/"nextcloud-physiotherapy/library.json";
    if(auto p=std::getenv("HOME");p&&*p&&fs::path(p).is_absolute())
        return fs::path(p)/".local/share/nextcloud-physiotherapy/library.json";
    throw std::runtime_error("No data directory configured");
}
Library::Library(fs::path p):path_(fs::absolute(p)){
    if(sqlite3_open(":memory:",&db_)!=SQLITE_OK){if(db_)sqlite3_close(db_);throw std::runtime_error("SQLite initialization failed");}
    try{exec(db_,"CREATE TABLE records(kind TEXT,id TEXT,title TEXT,body TEXT,PRIMARY KEY(kind,id))");reload();}catch(...){sqlite3_close(db_);throw;}
}
Library::~Library(){sqlite3_close(db_);}
void Library::reload(){
    constexpr std::size_t limit=50u*1024u*1024u;
    if(fs::exists(path_)){
        if(fs::file_size(path_)>limit)throw std::runtime_error("Library exceeds 50 MiB");
        std::ifstream in(path_,std::ios::binary);
        if(!in)throw std::runtime_error("Cannot read JSON");
        std::string bytes;
        std::array<char,8192> chunk{};
        while(in){
            in.read(chunk.data(),static_cast<std::streamsize>(chunk.size()));
            const auto count=static_cast<std::size_t>(in.gcount());
            if(count>limit-bytes.size())throw std::runtime_error("Library exceeds 50 MiB");
            bytes.append(chunk.data(),count);
        }
        if(in.bad()||!in.eof())throw std::runtime_error("Cannot read complete JSON");
        doc_=Json::parse(bytes);
    }
    else doc_=blank();
    validate(doc_);reindex();
}
void Library::reindex(){
    exec(db_,"BEGIN");
    try{
        exec(db_,"DELETE FROM records");
        auto s=prepare(db_,"INSERT INTO records VALUES (?,?,?,?)");
        for(auto kind:{"exercises","plans"})for(auto& r:doc_[kind]){
            bind_text(db_,s.get(),1,kind);bind_text(db_,s.get(),2,r["id"].get<std::string>());bind_text(db_,s.get(),3,r["title"].get<std::string>());bind_text(db_,s.get(),4,r.dump());
            if(sqlite3_step(s.get())!=SQLITE_DONE)throw std::runtime_error(sqlite3_errmsg(db_));
            check(sqlite3_reset(s.get()),db_);check(sqlite3_clear_bindings(s.get()),db_);
        }
        exec(db_,"COMMIT");
    }catch(...){sqlite3_exec(db_,"ROLLBACK",nullptr,nullptr,nullptr);throw;}
}
Json Library::query(const std::string& kind,const std::string& term){
    check_kind(kind);
    reload();auto s=prepare(db_,"SELECT body FROM records WHERE kind=? AND instr(lower(title),lower(?))>0 ORDER BY title,id");bind_text(db_,s.get(),1,kind);bind_text(db_,s.get(),2,term);
    Json out=Json::array();int rc;
    while((rc=sqlite3_step(s.get()))==SQLITE_ROW)out.push_back(Json::parse(reinterpret_cast<const char*>(sqlite3_column_text(s.get(),0))));
    if(rc!=SQLITE_DONE)throw std::runtime_error(sqlite3_errmsg(db_));
    return out;
}
void Library::persist(const Json& next){
    validate(next);std::string bytes=next.dump(2)+"\n";
    if(bytes.size()>50*1024*1024)throw std::runtime_error("Library exceeds 50 MB");
    std::string tmp=(path_.parent_path()/".library-XXXXXX").string();
    Fd fd(mkstemp(tmp.data()));
    try{
        size_t pos=0;while(pos<bytes.size()){auto n=::write(fd.value,bytes.data()+pos,bytes.size()-pos);if(n<0&&errno==EINTR)continue;if(n<=0)throw std::system_error(errno,std::generic_category(),"write");pos+=static_cast<size_t>(n);}
        if(fsync(fd.value)!=0)throw std::system_error(errno,std::generic_category(),"fsync");
        if(::rename(tmp.c_str(),path_.c_str())!=0)throw std::system_error(errno,std::generic_category(),"rename");
        Fd dir(::open(path_.parent_path().c_str(),O_RDONLY|O_DIRECTORY));if(fsync(dir.value)!=0)throw std::system_error(errno,std::generic_category(),"directory fsync");
    }catch(...){unlink(tmp.c_str());throw;}
    doc_=next;reindex();
}
Json Library::mutate(const std::function<Json(Json&)>& operation){
    fs::create_directories(path_.parent_path());
    Fd lock(::open((path_.string()+".lock").c_str(),O_CREAT|O_RDWR|O_CLOEXEC|O_NOFOLLOW,0600));
    while(flock(lock.value,LOCK_EX)!=0){if(errno!=EINTR)throw std::system_error(errno,std::generic_category(),"lock");}
    reload(); auto next=doc_;
    auto result=operation(next);
    if(next!=doc_)persist(next);
    return result;
}
Json Library::add(const std::string& title,const std::string& cat){
    if(!new_title_ok(title)||!category(cat))throw std::invalid_argument("Invalid title or category");
    return mutate([&](Json& next){
        Json row={{"id",id()},{"title",title},{"category",cat},{"updatedAt",timestamp()}};
        next["exercises"].push_back(row);return row;
    });
}
Json Library::add_plan(const std::string& title,const std::vector<std::string>& ids){
    if(!new_title_ok(title)||ids.empty()||ids.size()>100)throw std::invalid_argument("Expected title and 1-100 exercises");
    return mutate([&](Json& next){
        Json items=Json::array();
        for(const auto& eid:ids){
            const auto& catalogue=next["exercises"];
            auto found=std::find_if(catalogue.begin(),catalogue.end(),[&](const Json& row){return row["id"]==eid;});
            if(found==catalogue.end())throw std::invalid_argument("Exercise unavailable");
            Json item={{"exerciseId",eid},{"title",found->at("title")},{"section","Część główna"},{"notes",""}};
            for(auto k:{"instructions","precautions","equipment"}){
                auto v=found->value(k,std::string{});item[k]=v;
            }
            for(const auto& limit:std::array<std::pair<const char*,int>,4>{{{"sets",100},{"repetitions",1000},{"durationSeconds",86400},{"restSeconds",3600}}}){
                const auto v=found->value(limit.first,Json(0));
                if(!v.is_number_integer()||v<0||v>limit.second)throw std::invalid_argument("Invalid exercise dose");
                item[limit.first]=v;
            }
            items.push_back(item);
        }
        Json row={{"id",id()},{"title",title},{"description",""},{"updatedAt",timestamp()},{"items",items}};
        if(row.dump().size()>500000)throw std::invalid_argument("Plan exceeds size limit");
        next["plans"].push_back(row);return row;
    });
}
Json Library::reorder_plan(const Json& expected,const std::vector<std::size_t>& positions){
    if(!expected.is_object()||!expected.contains("id")||!expected["id"].is_string()||positions.empty()||positions.size()>100)
        throw std::invalid_argument("Invalid plan order");
    return mutate([&](Json& next){
        for(auto& row:next["plans"]){
            if(row["id"]!=expected["id"])continue;
            if(row!=expected)throw std::runtime_error("Plan changed; reload before editing");
            if(!row.contains("items")||!row["items"].is_array())throw std::invalid_argument("Invalid plan items");
            Json items=Json::array();std::set<std::size_t> seen;
            for(auto index:positions){
                if(index>=row["items"].size()||!seen.insert(index).second)throw std::invalid_argument("Invalid or repeated item index");
                items.push_back(row["items"][index]);
            }
            row["items"]=items;row["updatedAt"]=timestamp();
            return row;
        }
        throw std::invalid_argument("Plan unavailable");
    });
}
Json Library::update_plan_dose(const Json& expected,std::size_t item_index,const Json& dose){
    if(!expected.is_object()||!expected.contains("id")||!expected["id"].is_string()||!dose.is_object()||dose.size()!=4)
        throw std::invalid_argument("Invalid plan update");
    for(const auto& limit:std::array<std::pair<const char*,int>,4>{{{"sets",100},{"repetitions",1000},{"durationSeconds",86400},{"restSeconds",3600}}}){
        if(!dose.contains(limit.first)||!dose[limit.first].is_number_integer()||dose[limit.first]<0||dose[limit.first]>limit.second)
            throw std::invalid_argument("Invalid dose");
    }
    return mutate([&](Json& next){
        for(auto& row:next["plans"]){
            if(row["id"]!=expected["id"])continue;
            if(row!=expected)throw std::runtime_error("Plan changed; reload before editing");
            if(!row.contains("items")||!row["items"].is_array()||item_index>=row["items"].size())
                throw std::invalid_argument("Invalid item index");
            for(auto it=dose.begin();it!=dose.end();++it)row["items"][item_index][it.key()]=it.value();
            row["updatedAt"]=timestamp();
            if(row.dump().size()>500000)throw std::invalid_argument("Plan exceeds size limit");
            return row;
        }
        throw std::invalid_argument("Plan unavailable");
    });
}
Json Library::rename(const std::string& kind,const std::string& record_id,const std::string& title){
    check_kind(kind);if(!new_title_ok(title))throw std::invalid_argument("Invalid title");
    return mutate([&](Json& next){
        for(auto& row:next[kind]){
            if(row["id"]==record_id){row["title"]=title;row["updatedAt"]=timestamp();return row;}
        }
        throw std::invalid_argument("Record unavailable");
    });
}
bool Library::remove(const std::string& kind,const std::string& record_id){
    check_kind(kind);
    return mutate([&](Json& next)->Json{
        auto& rows=next[kind];
        for(auto it=rows.begin();it!=rows.end();++it){if((*it)["id"]==record_id){rows.erase(it);return true;}}
        return false;
    }).get<bool>();
}
bool Library::memory_only() const {const char* p=sqlite3_db_filename(db_,"main");return p==nullptr||!*p;}
}
