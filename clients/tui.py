"""Minimal terminal client."""
from .core import Library
def main():
    lib=Library()
    try:
        while True:
            print("\n1. Ćwiczenia  2. Konspekty  3. Szukaj  4. Dodaj ćwiczenie  0. Wyjście")
            action=input("> ").strip()
            if action=="0":break
            if action=="4":
                try:lib.add_exercise(input("Nazwa: "),input("Kategoria (gymnastics/fitness/rehabilitation): "))
                except ValueError as e:print(e)
                continue
            if action not in ("1","2","3"):continue
            for row in lib.query("plans" if action=="2" else "exercises",input("Szukaj: ") if action=="3" else ""):
                print(row["title"],row.get("category",""),row["id"])
    finally:lib.close()
if __name__=="__main__":main()
