# Android: wyszukiwanie konspektu po zachowanej nazwie ćwiczenia

W trybie `recipient` wyszukiwanie konspektów obejmuje nazwę konspektu
i zapisane nazwy jego pozycji. Późniejsza zmiana nazwy ćwiczenia w
katalogu nie powinna zmienić wyszukiwania po zapisanej migawce.

## Próba odbiorowa na odizolowanym emulatorze

Załaduj przez zestaw testowy bibliotekę zawierającą jedno ćwiczenie
katalogowe o nazwie „Obręcz bursztynowa” i konspekt „Próba srebrna”.
W konspekcie zachowaj migawkę tego samego ID ćwiczenia z poprzednią
nazwą „Piłka zielona”. Używaj tylko fikcyjnych danych.

| Wybór listy i fraza | Oczekiwany wynik |
| --- | --- |
| Konspekty, `PILKA ZIELONA` | „Próba srebrna”, wskaźnik „Wyniki: 1”. |
| Konspekty, `OBRECZ` | „Brak wyników wyszukiwania.” |
| Ćwiczenia, `OBRECZ` | „Obręcz bursztynowa”; widoczna nazwa zachowuje polskie znaki. |
| Ćwiczenia, `PILKA` | „Brak wyników wyszukiwania.” |
| Po wyczyszczeniu frazy na liście konspektów | Ponownie „Próba srebrna”. |

Próby wykonaj osobno dla obu list. Oczekiwania wynikają z
[`LocalLibrary.searchKey` i `query`](app/src/main/kotlin/org/physiotherapy/LocalLibrary.kt)
oraz [normalizacji wyszukiwania](app/src/main/kotlin/org/physiotherapy/LibrarySearch.kt).
Lokalnie sprawdzono zapytanie odtworzone z kodu na fikcyjnych kluczach w
SQLite w pamięci. To nie jest uruchomienie aplikacji ani emulatora.
