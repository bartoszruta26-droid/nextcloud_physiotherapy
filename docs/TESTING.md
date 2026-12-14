# Weryfikacja
Statyczne testy: php -l dla plików PHP, php tests/ExerciseDataTest.php, node --check js/catalogue.js.
To nie jest test integracji z Nextcloud. Przed wydaniem sprawdzić w odizolowanych instancjach 27.1.11 oraz 28–35: instalacja, migracja, menu, CRUD, filtrowanie, udostępnianie i odebranie uprawnień, użytkownik obcy, CSRF, dane z HTML jako tekst, aktualizacja, baza SQLite/PostgreSQL/MariaDB oraz kopie zapasowe. Do testów wyłącznie fikcyjne dane. Nextcloud 27 jest niewspierany standardowo; zalecana aktualizacja przed publicznym udostępnieniem.
