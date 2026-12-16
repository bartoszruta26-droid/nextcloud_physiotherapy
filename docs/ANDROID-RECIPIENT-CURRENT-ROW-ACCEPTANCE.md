# Android: szczegóły odpowiadają bieżącej liście odbiorcy

C-06. Próba ręczna dla lokalnego wariantu `recipient`. Cel: po zmianie filtra lub sekcji kliknięcie pierwszego wiersza ma otworzyć aktualny rekord, nie rekord z tej samej pozycji na poprzedniej liście. Użyj odizolowanego profilu testowego i biblioteki fikcyjnej podanej przez zestaw testowy. Aplikacja nie ma przycisku importu tej biblioteki.

```json
{
  "schemaVersion": 1,
  "exercises": [
    {"id":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","title":"A - próbka","description":"Fikcyjny opis A","updatedAt":1},
    {"id":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","title":"B - próbka","description":"Fikcyjny opis B","updatedAt":2}
  ],
  "plans": [
    {"id":"cccccccccccccccccccccccccccccccc","title":"B - próbka","description":"Fikcyjny opis konspektu","updatedAt":3,"items":[]}
  ]
}
```

| Krok | Oczekiwany wynik |
| --- | --- |
| W sekcji „Ćwiczenia” otwórz pierwszy wiersz bez filtra. | Tytuł „A - próbka”; w treści „Opis: Fikcyjny opis A”. |
| Zamknij okno, wpisz `B - próbka` i otwórz jedyny wiersz. | Tytuł „B - próbka”; „Opis: Fikcyjny opis B”, bez opisu A i bez treści konspektu. |
| Zamknij okno, pozostaw zapytanie i przełącz na „Konspekty”. Otwórz jedyny wiersz. | Tytuł pozostaje „B - próbka”, ale pojawiają się „Opis: Fikcyjny opis konspektu” oraz „Brak zapisanych pozycji konspektu.” |
| Wróć do „Ćwiczeń”, zastąp filtr ciągiem `bez dopasowania`. Następnie wyczyść filtr i otwórz pierwszy wiersz. | Bez dopasowania nie ma wiersza ani możliwości otwarcia poprzedniego rekordu. Po wyczyszczeniu wraca rekord A, a nie poprzedni rekord B. |

Kontrola źródła: `MainActivity.refresh()` pobiera właściwą sekcję i filtr, po czym z tego samego `result` tworzy adapter i odczytuje kliknięty rekord. Do `LibraryDetails.describe()` przekazuje także rodzaj sekcji. `LocalLibrary.query()` porządkuje wyniki po tytule i ID.

**Stan odbioru:** źródło oraz składnia danych sprawdzone. Emulator, TalkBack i urządzenie fizyczne nieuruchomione. Nie sprawdzano synchronizacji ani połączeń z serwerem.
