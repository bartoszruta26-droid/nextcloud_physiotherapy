#pragma once
#include <filesystem>
#include <string>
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
public:
    explicit Library(std::filesystem::path path = data_path());
    ~Library();
    Library(const Library&) = delete;
    Library& operator=(const Library&) = delete;
    Json query(const std::string& kind="exercises", const std::string& term="");
    Json add(const std::string& title,const std::string& category);
    bool memory_only() const;
};
}
