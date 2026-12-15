# C-05: odbiór Androida z nieczytelną biblioteką lokalną

Próba dotyczy komunikatu startowego, nie synchronizacji ani odzyskiwania danych produkcyjnych. Użyj wyłącznie wariantu debug w odizolowanym emulatorze lub w zestawie instrumentalnym bez sieci. Przed każdą próbą odtwórz czysty stan emulatora. Biblioteka ma w tym teście postać sztucznego pliku, nie rzeczywistych danych.

Poprawny przykład kontrolny:

```json
{"schemaVersion":1,"exercises":[],"plans":[]}
```

Dwa osobne przypadki nieczytelnej biblioteki:

- B01: `{"schemaVersion":2,"exercises":[],"plans":[]}` (czytelny JSON, nieobsługiwana wersja formatu).
- B02: `{"schemaVersion":1,"exercises":[` (przerwany dokument).

1. Najpierw uruchom wariant administratora bez pliku biblioteki i bez plików `.new` i `.bak`. Aplikacja powinna pokazać pustą bibliotekę zamiast komunikatu błędu. Powtórz z poprawnym przykładem jako osobną próbę.
2. Oddzielnie podstaw B01 i B02 w prywatnym miejscu danych wyłącznie tej instalacji testowej, przy zamkniętej aplikacji. Zapisz SHA-256 przed uruchomieniem. Nie dołączaj pliku `.bak`: prawidłowe odzyskanie kopii to inny scenariusz.
3. Każda z tych prób powinna pokazać „Nie można otworzyć biblioteki” i przycisk „Zamknij”, bez przejścia do pustej listy i bez przycisku „Dodaj ćwiczenie”. Po zamknięciu sprawdź, że SHA-256 sztucznego pliku jest bez zmian.
4. W niezależnej próbie umieść znów wersję poprawną i otwórz aplikację. Powinien wrócić ekran biblioteki. Nie używaj do tego pliku z innej instalacji ani żadnego mechanizmu odzyskiwania kont.

Odczyt źródła i sprawdzenie składni plików nie zaliczają odbioru na Androidzie. Wynik w emulatorze, wersję wariantu, identyfikator commitu i skróty plików zapisz osobno.
