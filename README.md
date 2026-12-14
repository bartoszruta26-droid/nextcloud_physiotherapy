# Nextcloud Physiotherapy – katalog ćwiczeń i konspektów

**Wersja szkieletu: 0.4.0.** Natywna aplikacja Nextcloud, której celem jest tworzenie, porządkowanie, edytowanie i udostępnianie materiałów z gimnastyki, fitnessu, rehabilitacji ruchowej i edukacji zdrowotnej.

## 1. Zakres i granice
- Biblioteka ćwiczeń, materiałów instruktażowych i konspektów zajęć.
- Konspekt to uporządkowany zestaw ćwiczeń wraz z dawkowaniem, przerwami, kolejnością, instrukcją i czasem trwania; może być ogólny lub przekazany konkretnemu odbiorcy bez wpisywania jego danych do treści.
- **Nie tworzymy dokumentacji medycznej pacjentów:** bez kartotek, rozpoznań, historii chorób, wyników badań, opisów wizyt, PESEL, recept, ocen stanu zdrowia ani dzienników wykonywania ćwiczeń powiązanych z pacjentem. Nazwa „pacjent” oznacza tryb odbiorcy materiałów, nie encję w bazie.
- Brak automatycznej diagnozy, doboru terapii lub zastępowania konsultacji specjalisty. Materiały tworzy i zatwierdza człowiek.

## 2. Zgodność i instalacja
- Wymagany cel podstawowy: **Nextcloud Server 27.1.11**. Następne wersje główne 28–35 są celem macierzy kompatybilności, nie deklaracją zaliczonych testów. Każda kolejna wersja wymaga ponownego testu i aktualizacji metadanych.
- PHP od 8.1, publiczne interfejsy OCP, migracje AppFramework, brak zależności od prywatnych klas OC na serwerze.
- Bazy danych: SQLite, MariaDB/MySQL, PostgreSQL – do testów integracyjnych.
- Instalacja: katalog aplikacji musi nazywać się nextcloud_physiotherapy; umieścić w dozwolonym katalogu apps lub custom_apps, następnie z katalogu Nextcloud uruchomić `sudo -u www-data php occ app:enable nextcloud_physiotherapy`.
- Nextcloud 27 utracił standardowe wsparcie bezpieczeństwa. Testy można wykonywać lokalnie; przed publicznym udostępnianiem należy przejść na wspierany serwer.
- Licencja MIT istniejącego repozytorium pozostaje zachowana; żadnego kopiowania kodu bez przeglądu licencji.

## 3. Biblioteka ćwiczeń
Karta obejmuje: nazwę, kategorię (gimnastyka/fitness/rehabilitacja), opis, technikę, środki ostrożności, obszar ciała, sprzęt, poziom trudności, serie, powtórzenia, czas wysiłku, czas przerwy oraz odniesienie do materiału. W przyszłości: tagi, płaszczyzna ruchu, pozycja wyjściowa, warianty i progresje, autor i licencja materiału, miniatura, zdjęcia oraz film. Wyszukiwanie i filtrowanie, duplikowanie, archiwizacja i eksport. Domyślna prywatność; edycja przez właściciela, udostępnienie tylko do odczytu wskazanemu użytkownikowi oraz cofnięcie dostępu.

## 4. Konspekty i programy zajęć (kolejny etap)
- Tworzenie, edycja, kopiowanie i archiwizacja konspektu; tytuł, cel edukacyjny, opis, poziom, przewidywany czas, sprzęt i ogólne środki ostrożności.
- Sekcje: rozgrzewka, część główna, wyciszenie oraz sekcje własne. W każdej dowolna kolejność ćwiczeń, przypisane serie, powtórzenia, czas, przerwy i komentarz do wykonania.
- Drag-and-drop oraz alternatywa klawiaturowa; suma czasu, podgląd, wydruk i eksport PDF/JSON. Możliwość przygotowania programów wielodniowych.
- Konspekt opublikowany jako wersjonowana migawka, aby późniejsza zmiana katalogu nie zmieniła niejawnie zaleceń już przekazanych odbiorcy.
- Udostępnianie użytkownikom Nextcloud i **linkiem publicznym bez logowania**, domyślnie wyłączone. Oddzielny link dla każdego udostępnienia, losowy token o wysokiej entropii, w bazie tylko jego skrót; data wygaśnięcia, cofnięcie, możliwość hasła, ograniczenie liczby prób, HTTPS i brak indeksowania. Link prezentuje wyłącznie wybraną migawkę, bez katalogu, nazw kont, danych osobowych i prywatnych plików. Nie wolno umieszczać w konspekcie danych identyfikujących odbiorcę. Nie stosować stałych przewidywalnych identyfikatorów jako klucza dostępu.
- Link nie nadaje uprawnień do plików Nextcloud. Multimedia tylko po odrębnym, świadomym udostępnieniu materiału i sprawdzeniu praw dostępu. Domyślnie brak osadzania zewnętrznych usług śledzących.

## 5. Tryby użytkownika i Android
Jedna aplikacja Android, dwa tryby interfejsu oraz możliwość utworzenia dwóch wariantów dystrybucyjnych z jednej bazy kodu:
- **Administrator/terapeuta/instruktor:** logowanie do serwera Nextcloud, biblioteka, edycja ćwiczeń, tworzenie i publikowanie konspektów, zarządzanie linkami, podgląd jak u odbiorcy. Zarządzanie globalnymi ustawieniami tylko dla administratora Nextcloud; zwykły autor zarządza własnymi materiałami. Nie ma automatycznego dostępu do prywatnych materiałów innych autorów.
- **Pacjent/odbiorca:** otwarcie przekazanego linku lub zalogowanie na własne konto; lista przekazanych materiałów, instrukcje krok po kroku, film, lokalny minutnik, przejście do następnego ćwiczenia, możliwość zapisania ogólnego materiału offline po uzyskaniu zgody. Brak uprawnień do edycji oryginału, listy cudzych materiałów i zarządzania linkami. Brak śledzenia wykonywania ćwiczeń przez serwer.
- Android: Kotlin, Jetpack Compose, architektura warstwowa, osobne moduły modelu, sieci, katalogu, konspektów i odtwarzacza. MinSdk 26 jako założenie; do potwierdzenia. Logowanie przez Nextcloud Login Flow v2, przechowywanie tokenów w Android Keystore (szyfrowane), HTTPS, API OCS wersjonowane v1, bez zapisywania głównego hasła. Linki otwierane w aplikacji po weryfikacji domeny lub przeglądarce. Tryb offline nie gwarantuje natychmiastowego cofnięcia zapisanej kopii; treść publicznego linku nie jest domyślnie utrwalana.
- Dostępność: duże napisy, kontrast, TalkBack, polski i angielski, obsługa pionowa/pozioma, responsywny widok WWW bez obowiązku instalowania aplikacji.
- APK administratora i pacjenta mogą mieć wspólne komponenty, ale **uprawnienia są zawsze egzekwowane na serwerze**, a nie poprzez ukrycie przycisków.

## 6. Architektura danych
Aktualnie: physio_exercises (id, właściciel, treść, czas aktualizacji) i physio_shares (ćwiczenie, odbiorca). Projektowane: physio_plans (właściciel, metadane), physio_plan_items (sekcja, kolejność, parametry), physio_plan_versions (migawki), physio_plan_links (hash tokenu, wersja, ważność, unieważnienie), physio_plan_shares (odbiorca i rola), physio_media (odnośniki do plików, uprawnienia). **Nie ma tabeli patients ani dokumentacji medycznej.** Dane logowania zarządza Nextcloud. Minimalizować logi i dane odbiorców; nie logować tokenów ani adresów linków; uwzględnić, że serwer/proxy może zapisywać adresy URL i wymaga konfiguracji.
API webowe: /apps/nextcloud_physiotherapy/api/v1/exercises (GET/POST/PUT/DELETE), /shares (nadanie/cofnięcie). Planowane: /plans, /plans/{id}/versions, /plans/{id}/links, publiczny podgląd migawki, OCS API dla Androida i funkcja capabilities. Uprawnienia i walidacja w serwisach współdzielonych przez kontrolery; testy z co najmniej dwoma użytkownikami. Publiczne endpointy wyłącznie do odczytu.

## 7. Inspiracje i integracje
- [Cookbook](https://apps.nextcloud.com/apps/cookbook): katalog, szczegóły karty, wyszukiwanie i format wymiany.
- [Library](https://apps.nextcloud.com/apps/library): kolekcje i porządkowanie materiałów.
- [Folder Video Player](https://apps.nextcloud.com/apps/folder_video_player): wygodny odtwarzacz i kolejki filmów.
- [Tables](https://apps.nextcloud.com/apps/tables): filtrowanie, kolumny, widoki i późniejsza wymiana CSV.
- [Nextcloud Files](https://docs.nextcloud.com/server/27/developer_manual/): przechowywanie zdjęć, wideo i plików bez obchodzenia ACL. Żaden z czterech dodatków nie jest wymogiem uruchomienia. Integracje opcjonalne, wykrywane po wersji i z zastosowaniem ich publicznego API; zgodność licencji przed ponownym użyciem kodu.

## 8. Plan rozwoju – dwa tory po 10 zadań
| Nr | Tor A – serwer | Tor B – interfejs i Android |
|---|---|---|
| 1 | Metadane, przestrzeń nazw, routing | Układ katalogu, responsywność |
| 2 | Migracje i model ćwiczenia | Formularz dodawania i edycji |
| 3 | Walidacja i CRUD | Filtry i wyszukiwanie |
| 4 | ACL i udostępnienia wewnętrzne | Karta i operacje udostępniania |
| 5 | Model konspektów i pozycji | Edytor sekcji i kolejności |
| 6 | Migawki i wersjonowanie | Podgląd i wydruk konspektu |
| 7 | Tokeny, wygaśnięcie, odwołanie | Publiczny widok odbiorcy |
| 8 | ACL multimediów, OCS v1 | Android: moduły i logowanie |
| 9 | Testy integracyjne 27.1.11–35 | Android: administrator i pacjent |
| 10 | Pakowanie i instalacja, wydanie | Testy Android, APK i dostępność |

## 9. Stan implementacji
W 0.2.0: katalog WWW, CRUD, walidacja, podstawowe udostępnianie ćwiczeń użytkownikom, prywatne konspekty zapisane na serwerze (migawki własnych ćwiczeń), kolejność, sekcje, dawki, kopiowanie do edytora, JSON, wydruk przez przeglądarkę oraz lokalny minutnik start/pauza/reset. Import z lokalnego JSON Free Exercise DB z podglądem i zaznaczaniem rekordów, bez zdjęć. Nie pobiera danych automatycznie. Konspekty są prywatne; publiczne linki, pełne wersjonowanie publikacji, OCS, integracja plików i APK pozostają do implementacji. Testy integracyjne nadal wymagane.

## 10. Analiza GitHub i GitLab
Zobacz [docs/UPSTREAM.md](docs/UPSTREAM.md). Kod własny MIT inspirowany funkcjami projektów, import na podstawie udokumentowanego formatu danych. Dane treningowe nie są automatycznym zaleceniem rehabilitacyjnym. Nie importujemy multimediów o niezweryfikowanych prawach. Pobrać wybraną wersję exercises.json ze strony wydań Free Exercise DB i wskazać lokalny plik w panelu importu. Do 100 zaznaczonych rekordów na operację; import nie deduplikuje jeszcze biblioteki globalnie.


## 11. Pięć interfejsów, trzy warstwy danych (0.4.0)
**Nextcloud 27.1.x (27.1.11), PHP 8.1+, kompatybilność nowszych wersji sprawdzana osobno.**
Projekt nie używa Pythona: brak skryptów, zależności wykonawczych, testów i narzędzi budowania w tym języku. Stos: C++17/C, Kotlin, PHP, HTML/CSS/JavaScript, SQL, Bash, CMake/Gradle.
- Plugin Nextcloud: PHP, OCP, istniejący katalog i prywatne konspekty.
- Rdzeń Linux: C++17, nlohmann/json (MIT), SQLite C API (public domain); wspólny dla TUI, GUI i lokalnego WebUI przez CLI.
- TUI: menu terminalowe i CLI, przeglądanie, wyszukiwanie i dodawanie ćwiczeń.
- Linux GUI: GTK3 z C++, lista ćwiczeń i konspektów, wyszukiwanie, dodawanie.
- Lokalne WebUI: PHP/HTML/CSS, odczyt przez lokalny CLI C++, tylko 127.0.0.1. Nie udostępniać serwera deweloperskiego w sieci.
- Android: Kotlin, dwa warianty Gradle administrator/odbiorca, JSON i SQLite w RAM; docelowo Jetpack Compose.
- Trwały JSON v1, pamięciowy SQLite :memory:, online Nextcloud. Zapis atomowy z blokadą między procesami; indeks odtwarzany. PHYSIO_DATA wskazuje plik (domyślnie ~/.local/share/nextcloud-physiotherapy/library.json; obsługuje XDG_DATA_HOME). Nie przechowywać sekretów w JSON. Synchronizacja per rekord z rewizją, konfliktami, kolejką offline i tombstone pozostaje do wdrożenia.
- Nie tworzyć dokumentacji medycznej pacjenta.

### Linux / Raspberry Pi (Debian, Ubuntu)
```bash
sudo apt install build-essential cmake pkg-config libsqlite3-dev nlohmann-json3-dev libgtk-3-dev php-cli
cmake -S . -B build
cmake --build build --parallel
ctest --test-dir build --output-on-failure
./build/physio-tui
./build/physio-gui
bash scripts/webui.sh
```
WebUI: http://127.0.0.1:8765. CLI: `./build/physio-tui list exercises`, `./build/physio-tui add "Nazwa" gymnastics`. GUI opcjonalne: `-DPHYSIO_GUI=OFF` dla instalacji bez grafiki.
 
### Status
Rdzeń, lokalne TUI/CLI, GUI i WebUI mają własne implementacje. Android ma dwa warianty Gradle. Publiczne linki, pełna synchronizacja, role serwerowe oraz rzeczywista integracja NC27 nadal wymagają pracy i testów. 
[Architektura](docs/ARCHITECTURE.md) · [Źródła](docs/UPSTREAM.md) · [Kontrakt JSON](shared/library.schema.json) · [Android](clients/android/README.md).
