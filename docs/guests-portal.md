# Portal gościa na Nextcloud 27.1.11

Wdróż razem Physiotherapy, Patients i oba atlasy. W ustawieniach Guests (2.5.2) dodaj do dozwolonych aplikacji nextcloud_physiotherapy, nextcloud_exercise_atlas i nextcloud_anatomy_atlas. Wyklucz nextcloud_patients. Zmiana listy obejmuje wszystkich gości instancji. Kod nie zmienia ustawień administratora.

Zaproś użytkownika przez Guests. Po aktywacji konta podaj jego UID przy udostępnianiu konspektu w Physiotherapy. Przekaż link wygenerowany w formularzu lub adres strony /index.php/apps/nextcloud_physiotherapy/. Gość po zalogowaniu może przeglądać oba atlasy i odtwarzać otrzymane programy. Obowiązują dotychczasowe ograniczenia widoczności materiałów. Wygaśnięcie przydziału nie wyłącza dostępu do atlasów. Aby odebrać cały dostęp, wyłącz konto.

Blokada dotyczy kont obsługiwanych przez OCA\Guests\UserBackend. Zwykłe konto Nextcloud nazwane „gość” nie wystarcza. Nie udostępniaj dokumentacji przez Pliki ani foldery grupowe. Blokada kontrolerów Patients nie odwołuje niezależnych udziałów plikowych.

## Odbiór na danych fikcyjnych

1. Jako gość otwórz oba atlasy, wyszukaj ćwiczenie, wyświetl model i uruchom przydzielony program.
2. Zweryfikuj odmowę dostępu do strony i API Patients, tras /api/v1/patients w Physiotherapy, edycji ćwiczeń oraz cudzego przydziału.
3. Cofnij przydział. Ponowne otwarcie programu ma się nie udać. Sprawdź dostęp terapeuty do kartoteki.
