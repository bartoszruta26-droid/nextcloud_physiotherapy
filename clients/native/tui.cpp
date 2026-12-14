#include "library.hpp"
#include <iostream>
int main(int argc,char** argv){
    try{
        physio::Library lib;
        if(argc>1){
            std::string cmd=argv[1];
            if(cmd=="list"&&(argc==3||argc==4)){std::cout<<lib.query(argv[2],argc==4?argv[3]:"").dump()<<'\n';return 0;}
            if(cmd=="add"&&argc==4){std::cout<<lib.add(argv[2],argv[3]).dump()<<'\n';return 0;}
            std::cerr<<"Usage: physio-tui [list exercises|plans [term] | add title category]\n";return 2;
        }
        for(std::string cmd;;){
            std::cout<<"\n1. Ćwiczenia  2. Konspekty  3. Szukaj  4. Dodaj  0. Wyjście\n> ";
            if(!std::getline(std::cin,cmd)||cmd=="0")break;
            try{
                if(cmd=="4"){std::string title,cat;std::cout<<"Nazwa: ";if(!std::getline(std::cin,title))break;std::cout<<"Kategoria (gymnastics/fitness/rehabilitation): ";if(!std::getline(std::cin,cat))break;lib.add(title,cat);continue;}
                if(cmd!="1"&&cmd!="2"&&cmd!="3")continue;
                std::string term;if(cmd=="3"){std::cout<<"Szukaj: ";if(!std::getline(std::cin,term))break;}
                for(auto& row:lib.query(cmd=="2"?"plans":"exercises",term))std::cout<<row["title"].get<std::string>()<<" | "<<row.value("category","")<<'\n';
            }catch(const std::exception& e){std::cerr<<e.what()<<'\n';}
        }
    }catch(const std::exception& e){std::cerr<<e.what()<<'\n';return 1;}
}
