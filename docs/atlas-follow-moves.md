# Zmiana nazwy lub katalogu materiału

W ustawieniu systemowym Nextcloud `next_gpt_atlas` dodaj do istniejącej tablicy klucz `'follow_moves' => true`. Zachowaj bieżące wartości folderu, adresu i tokenu. Pominięcie klucza lub wartość false pozostawia wyszukiwanie po ścieżce.

Oba atlasy korzystają z identyfikatora fileId przekazanego przez katalog jako tekst dziesiętny. Gdy stara ścieżka zniknęła lub wskazuje inny plik, aplikacja sprawdza identyfikator w obrębie folderu biblioteki zalogowanego użytkownika. Wynik musi być jednoznaczny, dostępny do odczytu i zgodny z zatwierdzonym ETag. Odmowa uprawnień przy odczycie starej ścieżki kończy wyszukiwanie.

Zmiana ETag, przeniesienie między magazynami ze zmianą ID lub brak wpisu w odpowiedzi Next GPT wymagają aktualizacji katalogu i ponownej weryfikacji. Mechanizm nie zapisuje ścieżek w Next GPT. Nie używaj folderu dokumentacji pacjentów jako biblioteki edukacyjnej.

Na instalacji testowej sprawdź materiał z zatwierdzonym ID, zmień nazwę wewnątrz folderu i odśwież listę. Następnie przenieś go poza bibliotekę i potwierdź brak odsyłacza. Powtórz z kontem bez odczytu.
