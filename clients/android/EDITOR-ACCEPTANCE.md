# Android: odbiór lokalnego edytora biblioteki

Zakres: debugowy wariant administratora (`admin`) i kontrola rozdzielenia od wariantu odbiorcy (`recipient`). To instrukcja do wykonania w odizolowanym emulatorze, nie wynik próby ani potwierdzenie działania synchronizacji.

## Przygotowanie

Użyj świeżego emulatora testowego, bez konta Nextcloud i bez połączenia z serwerem. Przygotuj oba warianty debug z tego samego commitu zgodnie z [instrukcją budowy](README.md). Używaj wyłącznie fikcyjnych tytułów; wystarczy np. `PRÓBA-A-001`. Nie podpisuj ani nie publikuj APK.

## Scenariusze

| ID | Próba | Oczekiwany wynik |
|---|---|---|
| E01 | Otwórz `admin`, wybierz „Ćwiczenia” i usuń tekst z wyszukiwarki. | Nagłówek „Biblioteka — administrator”, pole nazwy, wybór kategorii i przycisk „Dodaj ćwiczenie” są dostępne. |
| E02 | Wpisz `  PRÓBA-A-001  `, wybierz `fitness`, dodaj. | Komunikat „Zapisano”, pole nazwy puste, lista odświeżona; szczegóły pokazują tytuł bez spacji zewnętrznych. |
| E03 | Dodaj pusty tytuł, a następnie samą spację. | „Nie zapisano — sprawdź nazwę i kategorię”; nie przybywa rekordów. |
| E04 | Na osobnych próbach użyj 160 i 161 powtórzeń litery ASCII. | 160 znaków akceptowane; 161 odrzucone bez utraty wpisanego szkicu. |
| E05 | Ustaw filtr niewystępujący w nowym tytule. Dodaj fikcyjne ćwiczenie, potem usuń filtr. | Zapis ma własny komunikat nawet gdy filtr ukrywa wiersz; po usunięciu filtra nowy wpis staje się widoczny. |
| E06 | Zamknij aplikację i ponownie uruchom ją bez czyszczenia danych. | Dodany poprawnie rekord wciąż jest widoczny w „Ćwiczeniach” przy pustym filtrze. |
| E07 | Otwórz `recipient` z tym samym obrazem emulatora. | Nagłówek „Biblioteka — odbiorca”, brak pól dodawania. Nie oczekuj widoczności prywatnej biblioteki wariantu `admin`. |

Zapisz wynik każdego kroku, SHA i wersję systemu emulatora. Kontrola źródła wskazuje osobne identyfikatory wariantów, warunek `CAN_EDIT`, walidację nazwy i zapis lokalny przez `AtomicFile`; nie zastępuje tych prób. Scenariusze nie obejmują edycji istniejących rekordów, tworzenia konspektów ani dostępu do konta na serwerze.
