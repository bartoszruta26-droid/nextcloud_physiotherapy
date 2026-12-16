# Android C-06: czyszczenie wyszukiwania bez zmiany sekcji

To próba odbiorowa dla lokalnego wariantu odbiorcy. Ma wychwycić regresję, w której wyczyszczenie wyszukiwania przywraca ćwiczenia zamiast konspektów, nie odświeża listy lub zostawia komunikat „Brak wyników wyszukiwania.”.

## Dane próby

Załaduj plik `library.json` zestawem testowym na odizolowanym emulatorze. Prototyp nie ma przycisku importu konspektów. Użyj wyłącznie tej fikcyjnej biblioteki:

```json
{
  "schemaVersion": 1,
  "exercises": [
    {"id":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","title":"Ćwiczenie rubinowe","updatedAt":1}
  ],
  "plans": [
    {"id":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb","title":"Konspekt bursztynowy","updatedAt":1,"items":[]},
    {"id":"cccccccccccccccccccccccccccccccc","title":"Konspekt srebrny","updatedAt":2,"items":[]}
  ]
}
```

## Kroki i wyniki oczekiwane

| Krok | Wynik oczekiwany |
|---|---|
| Wybierz **Konspekty**, wpisz `nieobecny`. | Brak wierszy; „Brak wyników wyszukiwania.”; przycisk **Wyczyść wyszukiwanie** jest aktywny. |
| Naciśnij **Wyczyść wyszukiwanie**. | Pole wyszukiwania jest puste, sekcja nadal to **Konspekty**, na liście są oba konspekty i nie ma ćwiczenia. Etykieta zmienia się na „Wyniki: 2”, przycisk czyszczenia staje się nieaktywny. |
| Z otwartej listy wybierz „Konspekt srebrny”. | Tytuł okna szczegółów odpowiada wybranemu wierszowi. |
| Zamknij szczegóły, wybierz **Ćwiczenia**. | Wyszukiwanie nadal puste; jest tylko „Ćwiczenie rubinowe” i etykieta „Wyniki: 1”. |

Powtórz z TalkBack: zapisz, czy komunikat po czyszczeniu odpowiada nowej liczbie wyników. Kolejność zapowiedzi i działanie fokusu wymagają sprawdzenia na emulatorze; nie wynikają z odczytu kodu.

**Stan:** sprawdzono źródło i kolejność zwracania zestawów w odizolowanym modelu zapytania SQLite. Nie uruchamiano Androida, emulatora ani TalkBack; nie wykonywano kompilacji.
