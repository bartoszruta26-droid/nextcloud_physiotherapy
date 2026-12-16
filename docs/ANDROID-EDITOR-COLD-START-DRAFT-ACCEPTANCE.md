# C-05: odróżnij zapisane ćwiczenie od szkicu po ponownym uruchomieniu

Próba odbiorowa dla izolowanego emulatora i lokalnego wariantu `admin`.
Bez konta, serwera ani danych użytkownika. Nie obejmuje obrotu ekranu,
wznawiania z tła ani awarii w trakcie zapisu.

1. W świeżej bibliotece zapisz ćwiczenie `PRÓBA-ZAPIS-01`. Zaczekaj na
   „Zapisano” i sprawdź, czy widać dokładnie jeden taki wpis.
2. Wpisz `PRÓBA-SZKIC-02`, ale nie używaj „Dodaj ćwiczenie”. Nie powinien
   pojawić się drugi rekord. Zamknij proces aplikacji w emulatorze bez
   czyszczenia jej danych i uruchom go ponownie.
3. Przy pustym filtrze oczekuj jednego zapisanego ćwiczenia i braku szkicu
   w bibliotece. Na świeżo zbudowanym ekranie pole nazwy ma być puste.
   Odnotuj osobno wynik dla pola i dla zapisanej listy: utrata zapisanego
   ćwiczenia to nie to samo co nieprzywrócenie niezapisanego szkicu.
4. Wpisz nowy tytuł i zapisz go jawnie. Sprawdź, czy liczba wpisów wzrosła
   o jeden. Zanotuj wersję emulatora, SHA i wynik wszystkich kroków.

## Sprawdzone lokalnie

Kontrola źródła: jedyne wywołanie `library.add` na ekranie należy do
przycisku zapisu; zmiana tekstu wyszukiwarki wywołuje tylko odświeżenie.
Przy ponownym tworzeniu widoku `LocalLibrary` odczytuje plik i odtwarza
indeks, a świeżo tworzony formularz nie wczytuje osobnego szkicu.
Kontrpróba wykryła dodatkowe wywołanie zapisu z nasłuchu wyszukiwarki.
Nie uruchamiano Androida, nie symulowano zakończenia procesu i nie
testowano rzeczywistego zapisu przez `AtomicFile`.
