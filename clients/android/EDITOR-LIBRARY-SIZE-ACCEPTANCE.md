# Android: limit rozmiaru przy zapisie lokalnej biblioteki

Scenariusz C-05 dla wariantu `admin`. Limit dotyczy całego dokumentu JSON po
zakodowaniu w UTF-8: 50 MiB (52 428 800 bajtów). Liczba znaków tytułu nie
zastępuje kontroli rozmiaru pliku. To osobna kontrola od limitu odczytu.

## Próba do wykonania w emulatorze

1. Na odizolowanym emulatorze, bez konta, przygotuj dwie kopie fikcyjnej
   biblioteki o tej samej strukturze. Dobierz wypełnienie tak, by dokument
   **po dodaniu ćwiczenia** miał odpowiednio 52 428 800 i 52 428 801 bajtów
   w formacie zapisywanym przez aplikację. Użyj krótkiego tytułu z polskimi
   znakami lub emoji. Każdą próbę zacznij od osobnej kopii bibliotek.
2. Przy równym limicie oczekuj „Zapisano”. Po ponownym otwarciu nowy wpis
   i poprzednie rekordy powinny być dostępne.
3. Przy przekroczeniu o bajt oczekuj „Nie zapisano — sprawdź nazwę i kategorię”.
   Szkic nazwy ma zostać w formularzu. Poprzedni plik, istniejące ćwiczenia
   i konspekty mają pozostać bez zmian; nowy wpis nie może pojawić się na liście.
4. Odnotuj rozmiar końcowej serializacji, skrót pliku przed i po oraz wersję
   emulatora. Nie wykorzystuj biblioteki z urządzenia użytkownika.

## Sprawdzone lokalnie

Kod zapisujący sprawdza liczbę bajtów po serializacji i przed rozpoczęciem
zapisu `AtomicFile`. W odrębnym modelu z fikcyjnym JSON porównano trzy
rozmiary: limit minus jeden bajt, dokładny limit i limit plus jeden bajt.
Dwie pierwsze próby zapisały nowy dokument, trzecia zachowała poprzednie
bajty pliku. Kontrpróba wykryła liczenie znaków zamiast bajtów. Nie
uruchamiano Androida ani jego implementacji `AtomicFile`.
