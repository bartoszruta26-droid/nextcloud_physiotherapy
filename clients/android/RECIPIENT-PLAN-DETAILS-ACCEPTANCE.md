# Android: odbiór szczegółów konspektu w trybie odbiorcy

Próba dotyczy tylko lokalnego wariantu `recipient`. Ma wykryć dwa błędy prezentacji: zastępowanie jawnego zera brakiem wartości i podstawianie bieżącej nazwy ćwiczenia do zapisanej pozycji. Nie sprawdza odtwarzacza ani połączenia z Nextcloud.

Na odizolowanym obrazie emulatora użyj poniższego pliku jako biblioteki lokalnej za pośrednictwem zestawu testowego. Prototyp nie ma przycisku importu konspektów. Nie używaj żadnych prawdziwych danych.

```json
{
  "schemaVersion": 1,
  "exercises": [
    {"id": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "title": "Pozycja katalogowa po zmianie", "updatedAt": 2}
  ],
  "plans": [
    {"id": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb", "title": "PRÓBA — migawka",
     "updatedAt": 1, "items": [
       {"exerciseId": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "title": "Zapisana nazwa pozycji",
        "restSeconds": 0, "notes": "Etykieta fikcyjna"}
     ]},
    {"id": "cccccccccccccccccccccccccccccccc", "title": "PRÓBA — pusty konspekt",
     "updatedAt": 1, "items": []}
  ]
}
```

| Co sprawdzić | Oczekiwany wynik |
| --- | --- |
| Otwórz szczegóły „PRÓBA — migawka”. | Wiersz „1. Zapisana nazwa pozycji” i „Uwagi: Etykieta fikcyjna”. Nie pojawia się nazwa z aktualnego katalogu. |
| W tym samym oknie porównaj przerwę z czasem. | „Przerwa (s): 0” jest widoczna. Brak zapisanego czasu nie tworzy wiersza „Czas (s)” ani zastępczego zera. |
| Otwórz szczegóły „PRÓBA — pusty konspekt”. | „Brak zapisanych pozycji konspektu.”, bez ponumerowanych pozycji. |
| Zamknij szczegóły przyciskiem „OK”. | Wracasz do listy konspektów; otwarcie szczegółów nie zmienia biblioteki. |

Zapisz osobno obserwacje z emulatora i wnioski z kontroli źródła. Wartości z przykładu służą wyłącznie sprawdzeniu wyświetlania.
