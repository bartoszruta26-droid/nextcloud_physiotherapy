# C-05: dopisanie ćwiczenia zachowuje dotychczasową bibliotekę

Próba do wykonania w izolowanym emulatorze w wariancie `admin`, bez konta,
sieci i danych użytkownika. Nie trzeba importować plików do Nextcloud.

1. Przygotuj lokalną fikcyjną bibliotekę ze `schemaVersion: 1`: jedno
   ćwiczenie, jeden konspekt zawierający dwa wpisy w ustalonej kolejności
   oraz próbne pole tekstowe `fixtureMarker` na poziomie całego dokumentu.
   Zachowaj kopię JSON do porównania.
2. W sekcji „Ćwiczenia” dodaj `PRÓBA-NOWE-09` z kategorią `fitness`.
   Oczekuj jednego nowego rekordu i zachowania poprzedniego ćwiczenia.
3. Przejdź do „Konspektów”, otwórz szczegóły, następnie ponownie uruchom
   aplikację bez czyszczenia danych. Konspekt i kolejność jego wpisów
   powinny pozostać takie jak przed zapisem ćwiczenia.
4. Porównaj fikcyjny JSON przed zapisem i po nim jako strukturę, nie
   według odstępów czy kolejności kluczy. Sprawdź, czy schemat, konspekt,
   wcześniejsze ćwiczenie i znacznik są bez zmian, a do tablicy ćwiczeń
   dopisano dokładnie jeden rekord.

## Dowód lokalny i granice

W źródle tworzenie zapisu kopiuje cały dokument i dopisuje tylko do
`exercises`, a indeks pozostaje wtórny wobec pliku. Osobny model JSON
z fikcyjną biblioteką potwierdził zachowanie schematu, znacznika, starych
rekordów i kolejności. Kontrpróba, w której nowy dokument zawierał tylko
ćwiczenia, nie przeszła. Nie uruchamiano systemu Android, `AtomicFile`
ani synchronizacji; powyższe kroki nadal wymagają odbioru w emulatorze.
