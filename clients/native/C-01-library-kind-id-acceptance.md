# C-01 / C-03: dwa typy wpisów, jeden identyfikator

Ta próba offline dotyczy importu lokalnej biblioteki w formacie v1 i odczytu list na Linuksie. Oba fikcyjne rekordy mają taki sam identyfikator, ale należą do różnych zbiorów. Rekord ćwiczenia nie jest elementem konspektu; konsumenci nie powinni utożsamiać rekordów na podstawie samego identyfikatora.

```json
{
  "schemaVersion": 1,
  "exercises": [
    {"id":"0000000000000000000000000000007a","title":"Fikcyjny wpis A","updatedAt":0,"category":"gymnastics"}
  ],
  "plans": [
    {"id":"0000000000000000000000000000007a","title":"Fikcyjny konspekt B","updatedAt":0,"items":[]}
  ]
}
```

1. Zapisz JSON do nowego tymczasowego katalogu jako `library.json`. Użyj nowej, pustej biblioteki; nie zastępuj istniejącego pliku. Zapisz SHA-256 fixture przed próbą.
2. Otwórz ten plik w kliencie linuksowym. Lista ćwiczeń powinna zawierać dokładnie „Fikcyjny wpis A”, a lista konspektów dokładnie „Fikcyjny konspekt B”. Pusty konspekt pozostaje pusty. Sam odczyt nie zmienia skrótu pliku.
3. W osobnej kopii powiel wiersz A w `exercises`. Weryfikacja formatu strukturalnego nie wykrywa tej powtórki. Czytnik natywny powinien odrzucić plik, a nie usunąć rekord, nadpisać go lub zgłosić poprawny import.
4. W raporcie rozdziel walidację JSON Schema, test indeksu SQLite oraz próbę w uruchomionym kliencie. Bez uruchomienia programu nie zaznaczaj odbioru klienta.

W kodzie natywnym klucz SQLite to para `(kind,id)`, a odczyt jest filtrowany według `kind`. Kontrola negatywna może zasymulować indeks wyłącznie po `id` (drugi insert odrzucony) albo brak filtra rodzaju (obie listy zawierają oba wpisy).
