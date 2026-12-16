# Próba odtworzenia przed wydaniem Nextcloud (C-10)

**Status: procedura odbioru, nie wykonana próba odtworzenia.** Zaliczone
[próby instalacji i restartu](NEXTCLOUD-INSTALL-SMOKE.md) nie zastępują tego
testu. Pakiety instalacyjne i ich sumy nie są kopią danych.

## Dane potrzebne do rozpoczęcia

- Dwie jednorazowe instancje testowe, bez połączenia z serwerem użytkownika
  i synchronizującymi klientami. Wyłącznie fikcyjne konta i dane.
- Bazowy zestaw trzech aplikacji: pełny SHA źródła, identyfikator artefaktu,
  sumy SHA-256 wszystkich trzech archiwów i wersje aplikacji. Oddzielnie
  zapisz SHA kandydata. Zanotuj dokładną wersję serwera, PHP i silnika bazy.
- Z jednego punktu w czasie zapisz w spójnej kopii bazę, konfigurację i dane
  Nextcloud, używany motyw oraz używane aplikacje niestandardowe.
  Oznacz czas punktu przywracania (UTC) i sprawdź kompletność kopii przed
  zmianą wersji. Brak wymaganego składnika blokuje próbę.
  Szczegóły: [kopie Nextcloud](https://docs.nextcloud.com/server/stable/admin_manual/maintenance/backup.html).

## Jak przeprowadzić próbę

1. Na instancji bazowej zapisz identyfikatory i rewizje fikcyjnych ćwiczeń,
   konspektu z ćwiczeniem powtórzonym w dwóch pozycjach oraz kartoteki z
   wpisem audytowym. Zapisz listę aplikacji i wersji, stan udostępnienia
   dokonanego na testowe konto i wyniki bazowego odczytu.
2. Po zabezpieczeniu spójnej kopii wykonaj próbę aktualizacji na instancji
   testowej. Zapisz wynik aktualizacji osobno, nawet gdy się powiedzie.
   Dodaj odrębny fikcyjny wpis po wykonaniu kopii, aby móc sprawdzić granicę
   punktu przywracania.
3. Przywróć kopię na drugą, czystą instancję pasującą do wersji bazowej.
   Użyj instrukcji [odtwarzania Nextcloud](https://docs.nextcloud.com/server/stable/admin_manual/maintenance/restore.html)
   właściwych dla testowanej wersji i bazy. Nie nakładaj wcześniejszych
   plików aplikacji na bazę po migracji. Nie cofaj wersji serwera w miejscu
   ([ostrzeżenie Nextcloud o cofaniu wersji](https://docs.nextcloud.com/server/stable/admin_manual/maintenance/update.html)).
4. Porównaj wersje wszystkich trzech aplikacji, rewizje, kolejność ćwiczeń,
   historię audytu i udostępnienie. Wpis zapisany **po** punkcie kopii powinien
   być nieobecny. Na odtworzonej instancji wykonaj nowy zapis i niezależny
   odczyt zwrotny. Uruchom ponownie i potwierdź, że nowy zapis przetrwał.
5. Zapisz czas od rozpoznania potrzeby odtworzenia do potwierdzonego odczytu
   po restarcie oraz zakres zmian po punkcie kopii, których odtworzenie nie
   obejmuje. Do dowodów dodawaj tylko identyfikatory syntetyczne i wyniki,
   bez konfiguracji, treści kopii, tokenów ani poświadczeń.

## Decyzja o odbiorze

Zaliczenie wymaga kompletnej kopii, dwóch osobno odnotowanych wyników
(aktualizacja oraz odtworzenie), odtworzenia punktu kopii i udanego nowego
zapisu. Brak kroku oznacz jako **NIE WYKONANO**; wykonany krok niespełniający
warunków jako **NIE ZALICZONO**. Odtworzenie z SQLite potwierdza tylko ten
scenariusz, nie inne silniki bazy ani środowisko produkcyjne.
