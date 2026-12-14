# Weryfikacja
Statyczne testy: php -l dla plików PHP, php tests/ExerciseDataTest.php, node --check js/catalogue.js.
To nie jest test integracji z Nextcloud. Przed wydaniem sprawdzić w odizolowanych instancjach 27.1.11 oraz 28–35: instalacja, migracja, menu, CRUD, filtrowanie, udostępnianie i odebranie uprawnień, użytkownik obcy, CSRF, dane z HTML jako tekst, aktualizacja, baza SQLite/PostgreSQL/MariaDB oraz kopie zapasowe. Do testów wyłącznie fikcyjne dane. Nextcloud 27 jest niewspierany standardowo; zalecana aktualizacja przed publicznym udostępnieniem.

0.3: Python 3.10+, python -m unittest discover -s tests -p 'test_*.py'; test odtworzenia SQLite z JSON, walidacji, zapisu atomowego i wyszukiwania. GUI interaktywne i Android pozostają do testów. Nextcloud 27.1.11 to podstawowy cel integracji.
