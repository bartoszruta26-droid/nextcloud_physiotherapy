# Android C-06: dosłowne wyszukiwanie znaków % i _

Próba odbiorowa w odizolowanym wariancie odbiorcy. Znaki procentu i podkreślenia w nazwie są częścią tekstu, a nie poleceniem dopasowania dowolnego ciągu.

Wgraj poniższą fikcyjną bibliotekę przez zestaw testowy. Prototyp nie ma przycisku importu konspektów. Nie łącz się z Nextcloud i nie używaj żadnych rzeczywistych danych.

```json
{
  "schemaVersion": 1,
  "exercises": [],
  "plans": [
    {"id":"11111111111111111111111111111111","title":"Próba A%_B","updatedAt":1,"items":[]},
    {"id":"22222222222222222222222222222222","title":"Próba AX_B","updatedAt":1,"items":[]},
    {"id":"33333333333333333333333333333333","title":"Próba A%XB","updatedAt":1,"items":[]},
    {"id":"44444444444444444444444444444444","title":"Próba AXYB","updatedAt":1,"items":[]}
  ]
}
```

W sekcji **Konspekty** porównaj widoczne tytuły i licznik:

| Fraza | Wiersze | Licznik |
| --- | --- | --- |
| `a%_b` | Tylko „Próba A%_B”. | Wyniki: 1 |
| `%` | „Próba A%_B” i „Próba A%XB”. | Wyniki: 2 |
| `_` | „Próba A%_B” i „Próba AX_B”. | Wyniki: 2 |
| `% _` | Tylko „Próba A%_B”; oba oddzielne znaki muszą pasować. | Wyniki: 1 |

Otwórz wynik dla ostatniej frazy i zanotuj, czy okno zachowuje oryginalny tytuł. Po zamknięciu szczegółów sprawdź obecność tej samej frazy i tego samego jednego wiersza.

**Stan:** walidacja schematu i cztery przypadki w odizolowanym modelu SQLite z predykatem `instr` zaliczone. Sprawdzono źródło zapytania i testy jednostkowe formowania frazy. Nie uruchamiano klienta, emulatora ani TalkBack; nie kompilowano APK.
