# Weryfikacja
Statyczne testy: php -l dla plików PHP, php tests/ExerciseDataTest.php, node --check js/catalogue.js.
To nie jest test integracji z Nextcloud. Przed wydaniem sprawdzić w odizolowanych instancjach 27.1.11 oraz 28–35: instalacja, migracja, menu, CRUD, filtrowanie, udostępnianie i odebranie uprawnień, użytkownik obcy, CSRF, dane z HTML jako tekst, aktualizacja, baza SQLite/PostgreSQL/MariaDB oraz kopie zapasowe. Do testów wyłącznie fikcyjne dane. Nextcloud 27 jest niewspierany standardowo; zalecana aktualizacja przed publicznym udostępnieniem.

0.4: CMake/CTest, test trwałości JSON i odbudowy SQLite w RAM, walidacji, wyszukiwania i blokady zapisu. CI buduje również GTK3, sprawdza składnię PHP/JS i brak plików .py. Testy interaktywne GUI, Android i instalacja NC27 pozostają oddzielnymi bramkami.

0.5: Patients — walidacja danych, dwa konta i grupa, brak dostępu admina technicznego bez grupy, konflikt rewizji, audyt, CSRF, brak publicznych linków; tylko dane syntetyczne. DICOM — pliki syntetyczne/zanonimizowane, testy limitów, błędnych plików, odmowy dostępu, geometrii i porównania renderingu z uznanym viewerem. Test integracji trzech aplikacji na NC27.1.11 i aktualnych wspieranych wersjach; brak danych pacjentów w testach i CI.
