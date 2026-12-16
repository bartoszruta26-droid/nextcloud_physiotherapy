# Odtwarzacz konspektu
Wbudowany wyłącznie w Nextcloud Physiotherapy. Kolejka odzwierciedla zapisane parametry; przy sets=0 tworzy jeden krok, przy czasie=0 użytkownik kończy go ręcznie. Przerwa po serii, z wyjątkiem końcowego kroku całego konspektu. Minutnik oparty na performance.now(), pauza i wznowienie; po upływie czasu nie rozpoczyna automatycznie kolejnego ćwiczenia. Ukrycie karty przerywa odliczanie. Odtwarzanie nie zapisuje historii pacjenta i nie wysyła jej do serwera. Opcjonalny TTS używa tylko wykrytego lokalnego polskiego głosu przeglądarki; nie przesyła notatek. Testy: node tests/plan-player.test.js. Interaktywna weryfikacja w NC27 pozostaje otwarta.
Odtwarzacz: cofnięcie i powtórzenie kroku przywracają jego pełny czas i stan gotowości (wymagany ręczny Start). Pasek pokazuje przebyte kroki, a pozostałe odliczanie nie obejmuje czasu czynności ręcznych. Oddzielny komunikat TTS, ograniczenie powtórzeń komunikatu statusu i pauza przy ukryciu/opuszczeniu strony. Poprawiono kolejkę odpoczynku dla powtórzonych obiektów ćwiczeń. Brak zapisu wyników wykonania; nie jest to potwierdzenie realizacji ćwiczeń.

Po włączeniu odczytu przycisk „Powtórz nazwę głosem” czyta wyłącznie nazwę bieżącego kroku bez zmiany odliczania. Wymaga widocznej karty i lokalnego polskiego głosu. Upływ czasu przerywa odczyt.

## Podgląd następnego kroku i dostępność
- Bieżące ćwiczenie pokazuje sprzęt, jeśli zapisano go jako tekst. Przerwa nie dziedziczy tej informacji.
- Podgląd następnego kroku uwzględnia odpoczynek oraz numer serii; ostatni krok jest oznaczony. Podgląd niczego nie uruchamia.
- Krok ręczny pokazuje „Bez odliczania”, zamiast zegara 0:00. Minutnik ma dostępnościową nazwę.
- Po zakończeniu odliczania zatrzymywana jest mowa; fokus przechodzi z przycisku Pauza na Dalej tylko wtedy, gdy właśnie Pauza była aktywna i dokument jest widoczny. Nie następuje automatyczne przejście do kolejnego kroku.
- Zamknięcie czyści tekst, odliczanie, status, podgląd kolejnego kroku i pasek postępu. To nie jest gwarancja usunięcia kopii danych z pamięci przeglądarki.
- Odbiór na Nextcloud: sprawdzić klawiaturą i czytnikiem ekranu przejście przez ćwiczenie czasowe, przerwę, krok ręczny oraz zamknięcie i ponowne otwarcie. Testy JS używają atrap DOM i zegara, nie prawdziwej przeglądarki.

## Instrukcje głosowe
Po zaznaczeniu opcji lokalnego głosu nazwa ćwiczenia nadal jest odczytywana tylko przy rozpoczęciu gotowego kroku. Przycisk **Odczytaj instrukcję** odczytuje na wyraźne żądanie zapisaną instrukcję i środki ostrożności. Nie odczytuje notatek, sprzętu ani innych pól, nie zmienia dawkowania i nie uruchamia minutnika. Przerwy oraz kroki bez instrukcji i środków ostrożności nie mają aktywnego przycisku.
- Tempo: 0,75 / 1 / 1,25; domyślnie normalne. Ustawienie pozostaje w otwartej stronie, nie jest zapisywane.
- Wymagany głos polski z `localService === true`. Brak takiego głosu wyłącza ręczny odczyt; aplikacja nie używa własnej usługi zdalnej ani nie przełącza na głos zdalny. Oznaczenie lokalności pochodzi z przeglądarki, nie jest niezależnym audytem platformy.
- Zatrzymanie głosu nie zatrzymuje odliczania. Zmiana kroku, zamknięcie, ukrycie karty, pauza i upłynięcie czasu zatrzymują odczyt; spóźnione zdarzenia poprzedniej wypowiedzi nie nadpisują bieżącego komunikatu. Jeśli wywołanie anulowania zgłosi błąd, nie rozpoczyna się następna wypowiedź.
- Materiał ma być przygotowany przez człowieka i nie może zawierać danych identyfikujących odbiorcę. Odczyt nie jest potwierdzeniem wykonania ćwiczenia.
- Testy z atrapą API mowy: `node --test tests/plan-player.test.js`. Odbiór rzeczywistej mowy wymaga przeglądarki z lokalnym polskim głosem (także przypadek braku głosu), odsłuchu wszystkich trzech temp, sprawdzenia środków ostrożności oraz nawigacji klawiaturą i czytnikiem ekranu.
