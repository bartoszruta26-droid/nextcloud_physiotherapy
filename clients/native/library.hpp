#pragma once
#include <filesystem>
#include <string>
#include <vector>
#include <functional>
#include <nlohmann/json.hpp>
#include <sqlite3.h>
namespace physio {
using Json = nlohmann::json;
std::filesystem::path data_path();
class Library {
    std::filesystem::path path_;
    sqlite3* db_ = nullptr;
    Json doc_;
    void reload();
    void reindex();
    void persist(const Json& next);
    Json mutate(const std::function<Json(Json&)>& operation);
public:
    explicit Library(std::filesystem::path path = data_path());
    ~Library();
    Library(const Library&) = delete;
    Library& operator=(const Library&) = delete;
    Json query(const std::string& kind="exercises", const std::string& term="");
    Json add(const std::string& title,const std::string& category);
    Json add_plan(const std::string& title,const std::vector<std::string>& exercise_ids);
    Json reorder_plan(const Json& expected,const std::vector<std::size_t>& positions);
    Json update_plan_dose(const Json& expected,std::size_t item_index,const Json& dose);
    Json rename(const std::string& kind,const std::string& record_id,const std::string& title);
    bool remove(const std::string& kind,const std::string& record_id);
    bool memory_only() const;
};
}
