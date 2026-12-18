# Szablony sekcji konspektu — sesja edytora

Szablony są lokalnym schowkiem **otwartej strony Physiotherapy**, nie rekordami na serwerze i nie danymi w localStorage. Odświeżenie lub zamknięcie strony kończy sesję szablonów. Zapisany konspekt pozostaje odrębnym rekordem prywatnym.

1. W edytorze wybierz „Skopiuj sekcję do schowka” przy pierwszym ćwiczeniu sekcji.
2. Rozwiń „Szablony sekcji — bieżąca sesja”; sprawdź liczbę ćwiczeń oraz podgląd.
3. Wpisz nazwę i wybierz „Zapisz szablon”. Z listy wybierz istniejący szablon, aby go wczytać, zmienić nazwę lub usunąć.
4. „Wczytaj do schowka” nie modyfikuje konspektu. „Wklej sekcję” dodaje kopię na końcu bieżącego edytora. Nie zapisuje i nie publikuje konspektu.
5. „Usuń wszystkie” wymaga potwierdzenia i czyści również schowek. „Wyczyść schowek” nie usuwa zapisanych szablonów sesji.

Limit: 20 szablonów, 100 ćwiczeń w konspekcie, nazwa 1–100 jednostek UTF‑16 po usunięciu skrajnych spacji. Litera „ą” zajmuje jedną jednostkę, a emoji „🟢” dwie, więc zmieści się 100 takich liter albo 50 takich emoji. Jeśli nazwa nie mieści się w polu, skróć ją. Nazwy są porównywane po normalizacji NFKC i bez rozróżnienia wielkości liter; kolizja nie nadpisuje szablonu. Kopie zawierają nazwę i identyfikator ćwiczenia, sekcję, uwagi i dawki. Nie zachowują indeksu źródłowej migawki ani dodatkowych pól. Po wklejeniu zapis nowej pozycji nadal przechodzi zwykłe sprawdzanie katalogu na serwerze; nie jest to gwarancja zachowania dawnej wersji instrukcji. Niedostępne ćwiczenia lub przekroczenie limitu blokują wklejenie. Nie umieszczaj danych identyfikujących pacjentów w szablonach ani konspektach.

Weryfikacja: `node --test tests/plan-section-templates.test.js`. Testy obejmują kopie, limity, kolizje, zmianę nazw, usuwanie i atrapę DOM. W rzeczywistym Nextcloud pozostaje sprawdzić klawiaturę, dostępność kontrolek i zapis prywatnego konspektu po wklejeniu. Szablony trwałe na serwerze oraz programy wielodniowe są oddzielnymi zadaniami.
