# Android: szkic ćwiczenia podczas przeglądania biblioteki

C-05 · Lokalny wariant administratora (`admin`). Użyj świeżego, odizolowanego profilu testowego, bez konta i bez sieci. Ten scenariusz dotyczy szkicu w aktualnie otwartym ekranie, nie jego odzyskiwania po restarcie lub obrocie urządzenia.

| Krok | Oczekiwany wynik |
| --- | --- |
| W sekcji „Ćwiczenia” wyczyść wyszukiwanie i zanotuj aktualną liczbę wpisów. Wpisz w polu nowej nazwy `PRÓBA SZKIC 01`; ustaw kategorię `fitness`. Nie wciskaj „Dodaj ćwiczenie”. | Wpis jest tylko szkicem. Tytuł nie pojawia się na liście, liczba wpisów nie rośnie i nie pojawia się nowy komunikat „Zapisano”. |
| Wyszukaj `NIE MA TEJ FRAZY`, przełącz na „Konspekty”, wróć do „Ćwiczeń” i wybierz „Wyczyść wyszukiwanie”. | Lista reaguje na filtr i sekcję niezależnie od szkicu. W polu wpisywania pozostaje pełny tytuł, a kategoria nadal jest ustawiona na `fitness`. Przy pustym filtrze lista wraca do poprzedniej liczby wpisów. |
| Dopiero teraz wybierz „Dodaj ćwiczenie” jeden raz. | Pojawia się „Zapisano”, pole tytułu jest puste, a liczba wpisów wzrasta o jeden. Otwórz nowy wiersz, by sprawdzić jego tytuł. |

Kontrola źródła: `MainActivity.refresh()` aktualizuje listę, licznik i przycisk czyszczenia wyszukiwarki, a nie pole nazwy i listę kategorii edytora. Jedynym wywołaniem `library.add()` w tym ekranie jest obsługa „Dodaj ćwiczenie”.

**Stan:** sprawdzono kod. Próby na emulatorze, urządzeniu ani z TalkBack nie uruchamiano. Nie sprawdzano synchronizacji.
