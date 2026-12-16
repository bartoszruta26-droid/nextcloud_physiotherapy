# Odtwarzacz konspektu
Wbudowany wyłącznie w Nextcloud Physiotherapy. Kolejka odzwierciedla zapisane parametry; przy sets=0 tworzy jeden krok, przy czasie=0 użytkownik kończy go ręcznie. Przerwa po serii, z wyjątkiem końcowego kroku całego konspektu. Minutnik oparty na performance.now(), pauza i wznowienie; po upływie czasu nie rozpoczyna automatycznie kolejnego ćwiczenia. Ukrycie karty przerywa odliczanie. Odtwarzanie nie zapisuje historii pacjenta i nie wysyła jej do serwera. Opcjonalny TTS używa tylko wykrytego lokalnego polskiego głosu przeglądarki; nie przesyła notatek. Testy: node tests/plan-player.test.js. Interaktywna weryfikacja w NC27 pozostaje otwarta.
Odtwarzacz: cofnięcie i powtórzenie kroku przywracają jego pełny czas i stan gotowości (wymagany ręczny Start). Pasek pokazuje przebyte kroki, a pozostałe odliczanie nie obejmuje czasu czynności ręcznych. Oddzielny komunikat TTS, ograniczenie powtórzeń komunikatu statusu i pauza przy ukryciu/opuszczeniu strony. Poprawiono kolejkę odpoczynku dla powtórzonych obiektów ćwiczeń. Brak zapisu wyników wykonania; nie jest to potwierdzenie realizacji ćwiczeń.

## Podgląd następnego kroku i dostępność
- Bieżące ćwiczenie pokazuje sprzęt, jeśli zapisano go jako tekst. Przerwa nie dziedziczy tej informacji.
- Podgląd następnego kroku uwzględnia odpoczynek oraz numer serii; ostatni krok jest oznaczony. Podgląd niczego nie uruchamia.
- Krok ręczny pokazuje „Bez odliczania”, zamiast zegara 0:00. Minutnik ma dostępnościową nazwę.
- Po zakończeniu odliczania zatrzymywana jest mowa; fokus przechodzi z przycisku Pauza na Dalej tylko wtedy, gdy właśnie Pauza była aktywna i dokument jest widoczny. Nie następuje automatyczne przejście do kolejnego kroku.
- Zamknięcie czyści tekst, odliczanie, status, podgląd kolejnego kroku i pasek postępu. To nie jest gwarancja usunięcia kopii danych z pamięci przeglądarki.
- Odbiór na Nextcloud: sprawdzić klawiaturą i czytnikiem ekranu przejście przez ćwiczenie czasowe, przerwę, krok ręczny oraz zamknięcie i ponowne otwarcie. Testy JS używają atrap DOM i zegara, nie prawdziwej przeglądarki.
