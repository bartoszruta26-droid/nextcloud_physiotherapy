# Lokalny import katalogu CSV

Obok JSON Free Exercise DB można wczytać własny plik CSV. Format aplikacji nie jest deklaracją licencji źródłowej.

- UTF-8, opcjonalny BOM, separator przecinek, LF/CRLF, pola w cudzysłowach z podwojonym cudzysłowem.
- Wymagane nagłówki: `title,category`. Opcjonalne: `description,instructions,precautions,equipment,bodyRegion,difficulty`.
- Kategorie: `gymnastics`, `fitness`, `rehabilitation`. Poziomy: `beginner`, `intermediate`, `advanced`.
- Limit pliku 10 MB i 5000 rekordów, podgląd i ręczne zatwierdzenie maksymalnie 100 ćwiczeń jednorazowo.
- Import nie przenosi dawkowania, mediów, właściciela ani danych kartotek. Nie interpretuje tekstu jako formuł.
- Weryfikuj źródło, licencję, instrukcje i ewentualne przeciwwskazania przed użyciem. Nie importuj danych osobowych lub medycznych pacjentów.
- Przykład wyłącznie syntetyczny:

```csv
title,category,description
"Próba A",fitness,"Syntetyczny rekord testowy"
```

Test jednostkowy: `node tests/exercise-import.test.js`. Odbiór przeglądarkowy i instalacja Nextcloud pozostają odrębnymi etapami.
