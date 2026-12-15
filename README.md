# Nextcloud Physiotherapy Suite – trzy aplikacje Nextcloud

**Wersja aplikacji Physiotherapy:** zobacz pole `version` w [manifeście aplikacji](appinfo/info.xml). Natywna aplikacja Nextcloud, której celem jest tworzenie, porządkowanie, edytowanie i udostępnianie materiałów z gimnastyki, fitnessu, rehabilitacji ruchowej i edukacji zdrowotnej.

## 1. Zakres i granice
- Biblioteka ćwiczeń, materiałów instruktażowych i konspektów zajęć.
- Konspekt to uporządkowany zestaw ćwiczeń wraz z dawkowaniem, przerwami, kolejnością, instrukcją i czasem trwania; może być ogólny lub przekazany konkretnemu odbiorcy bez wpisywania jego danych do treści.
- **W aplikacji Physiotherapy nie tworzymy dokumentacji medycznej pacjentów:** bez kartotek, rozpoznań, historii chorób, wyników badań, opisów wizyt, PESEL, recept, ocen stanu zdrowia ani dzienników wykonywania ćwiczeń powiązanych z pacjentem. Nazwa „pacjent” oznacza tryb odbiorcy materiałów, nie encję w bazie.
- Brak automatycznej diagnozy, doboru terapii lub zastępowania konsultacji specjalisty. Materiały tworzy i zatwierdza człowiek.

## 2. Zgodność i instalacja
- Wymagany cel podstawowy: **Nextcloud Server 27.1.11**. Następne wersje główne 28–35 są celem macierzy kompatybilności, nie deklaracją zaliczonych testów. Każda kolejna wersja wymaga ponownego testu i aktualizacji metadanych.
- PHP od 8.1, publiczne interfejsy OCP, migracje AppFramework, brak zależności od prywatnych klas OC na serwerze.
- Wersje pozostałych aplikacji mają własne numery w manifestach: [Patients](apps/nextcloud_patients/appinfo/info.xml) i [DICOM Plus](apps/nextcloud_dicomplus/appinfo/info.xml). Nie stosuj numeru jednej aplikacji do wszystkich trzech.
- Zakres `min-version`–`max-version` w sekcji `dependencies` manifestu to deklaracja zgodności na użytek Nextcloud, a nie wynik testów. Skrócona próba na atrapach sprawdza przebieg aktywacji; nie potwierdza działania na żadnej rzeczywistej wersji serwera. Dla każdej testowanej wersji osobno zapisz wersję serwera i PHP, pełny SHA kodu oraz wynik [izolowanej próby instalacji](docs/NEXTCLOUD-INSTALL-SMOKE.md). Zobacz także [dokumentację metadanych Nextcloud](https://docs.nextcloud.com/server/stable/developer_manual/app_development/info.html).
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
Aktualnie: physio_exercises (id, właściciel, treść, czas aktualizacji) i physio_shares (ćwiczenie, odbiorca). Projektowane: physio_plans (właściciel, metadane), physio_plan_items (sekcja, kolejność, parametry), physio_plan_versions (migawki), physio_plan_links (hash tokenu, wersja, ważność, unieważnienie), physio_plan_shares (odbiorca i rola), physio_media (odnośniki do plików, uprawnienia). **W aplikacji Physiotherapy nie ma tabeli patients ani dokumentacji medycznej.** Oddzielny moduł Patients ma własne tabele i uprawnienia. Dane logowania zarządza Nextcloud. Minimalizować logi i dane odbiorców; nie logować tokenów ani adresów linków; uwzględnić, że serwer/proxy może zapisywać adresy URL i wymaga konfiguracji.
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



## 11. Monorepo: trzy niezależne aplikacje (0.5.0)
**Nextcloud 27.1.11 jest podstawowym celem testów; PHP 8.1+.** WebUI jest wyłącznie w Nextcloud; nie ma oddzielnego lokalnego serwera WWW. Bez Pythona.
| App ID | Lokalizacja źródeł | Zakres |
|---|---|---|
| nextcloud_physiotherapy | appinfo, lib, templates, js, css, img w katalogu głównym | Biblioteka ćwiczeń i konspektów, publikacja tylko materiałów bez danych osobowych |
| nextcloud_patients | apps/nextcloud_patients | Podstawowa kartoteka, kontakty, archiwizacja, audyt, niezależne uprawnienia |
| nextcloud_dicomplus | apps/nextcloud_dicomplus | Rozszerzenie funkcjonalne DICOM Viewer, odczyt i narzędzia obrazowania |
Każda aplikacja ma własny appinfo, namespace, routing i menu. Nie zastępuje ani nie modyfikuje zainstalowanych Health i dicomviewer. DICOM Viewer v1.2.5 dla NC27 pozostaje referencją AGPL; plan właściwej integracji/forka wymaga audytu licencji. RadiAnt jest wyłącznie wzorcem funkcjonalnym. GNU Health (GPLv3+) jest wzorcem organizacji danych, a nie zależnością.
 
### Patients
Podstawowa kartoteka: identyfikator wewnętrzny, imię i nazwisko, opcjonalna data urodzenia, telefon, e-mail, stan aktywny/archiwalny, rewizja, czas zmian. Domyślnie brak dostępu. Wyłącznie konta w grupie physio-clinicians oraz właściciel rekordu; administrator techniczny nie uzyskuje automatycznie dostępu przez aplikację. Nie jest to kompletna dokumentacja medyczna. Brak PESEL, rozpoznań, terapii, recept, zgód na leczenie czy integracji z publicznymi linkami. Wymaga oceny ochrony danych i testów bezpieczeństwa przed wprowadzeniem rzeczywistych danych. Dane online w bazie Nextcloud, brak eksportu/synchronizacji do klientów w MVP. Audyt operacji bez nazwisk i danych kontaktowych, także odczyt listy. 
### DICOM Plus
Osobne WebUI w Nextcloud, lokalne przetwarzanie pliku, bez wysyłania do zewnętrznych usług. Docelowo integracja Nextcloud Files, DICOMweb, serie, pomiary, okna, CINE, MPR, MIP, 3D i eksport. Nie zastępuje zwalidowanego stanowiska diagnostycznego. Nie implementować własnych kodeków obrazowych bez walidacji.
### Klienci
C++17/C, SQLite :memory:, JSON, GTK3, Bash, CMake; Kotlin Android admin/recipient. Lokalny JSON dotyczy katalogu ćwiczeń i konspektów, nie danych pacjentów i DICOM. WebUI nie jest osobnym klientem. 
```bash
sudo apt install build-essential cmake pkg-config libsqlite3-dev nlohmann-json3-dev libgtk-3-dev
cmake -S . -B build
cmake --build build --parallel
ctest --test-dir build --output-on-failure
./build/physio-tui
./build/physio-gui
```
Zobacz [szczegółowy backlog](docs/ROADMAP.md), [architekturę](docs/ARCHITECTURE.md), [rejestr źródeł](docs/UPSTREAM.md) i [testy](docs/TESTING.md). 

### Pakowanie i instalacja testowa
`bash scripts/package-nextcloud.sh` (Node/npm, Bash i tar) tworzy trzy niezależne archiwa. Każde rozpakować do właściwego katalogu custom_apps; włączyć oddzielnie przez occ app:enable APP_ID. Dla Patients utworzyć grupę physio-clinicians, dla DICOM Plus physio-imaging. Udzielać dostępu świadomie. DICOM Plus ma techniczny podgląd lokalnych plików; nie zastępuje istniejącej wtyczki dicomviewer. Wskazane repo https://github.com/harsh1d/Radiant-Dicom-viewer ma licencję MIT, lecz jest napisane w Pythonie, dlatego stanowi źródło odniesienia do portowania, nie zależność. Oficjalny RadiAnt: https://www.radiantviewer.com/. Lista 66 zadań z kryteriami odbioru: [ROADMAP.md](docs/ROADMAP.md) i [ROADMAP.json](docs/ROADMAP.json).

### Rozwój odtwarzacza, DICOM i kartoteki
Odtwarzacz konspektu: [docs/PLAYER.md](docs/PLAYER.md); kroki, serie, przerwy, pauza, ręczne potwierdzanie kolejnego kroku, opcjonalny lokalny polski TTS. DICOM Plus: techniczny podgląd z odbiciami, obrotem, dopasowaniem, przewijaniem powiększonego obrazu i klawiaturą; nie jest to walidowane obrazowanie diagnostyczne. Patients: dodatkowa walidacja UTF-8 i dat oraz filtrowanie aktywnych/archiwalnych rekordów na aktualnej stronie. Testy jednostkowe nie zastępują integracji NC27.1.11.

### Lokalny katalog C++ — konspekty
CLI: `physio-tui add-plan "Nazwa" ID_CWICZENIA ...`, `physio-tui rename plans ID "Nowa nazwa"`, `physio-tui remove plans ID --confirm`. TUI oferuje tworzenie konspektu w kolejności podanych identyfikatorów. Migawki zachowują nazwę i parametry ćwiczenia niezależnie od późniejszej zmiany lub usunięcia rekordu. Operacje odbywają się pod blokadą z ponownym odczytem JSON; synchronizacja online i edycja dawek pozostają do wdrożenia. Usunięcie lokalne nie jest jeszcze synchronizowane.

DICOM Plus: indeksowanie lokalnych badań/serii wg UID, raport duplikatów i odrzuconych plików, wybór serii oraz porządkowanie techniczne wg InstanceNumber (bez gwarancji kolejności geometrycznej). Nie jest to jeszcze MPR ani pełne renderowanie diagnostyczne.

Linux GUI (GTK3): tworzenie konspektów przez wybór ćwiczeń, powtórne dodawanie pozycji, usuwanie i zmiana kolejności przed zapisem. Zmiana nazwy i usuwanie zaznaczonych rekordów z potwierdzeniem. Dane wyłącznie w lokalnej bibliotece JSON; edycja zapisanych pozycji i dawkowania nadal planowana.

DICOM Plus: techniczna kolejność przestrzenna zgodnych pojedynczych warstw na podstawie IOP/IPP, wspólnego układu odniesienia i zgodnej macierzy; sprawdzanie odstępów, przesunięcia w płaszczyźnie i powtórzonych położeń. Nie oznacza walidacji MPR ani gotowości diagnostycznej.

Linux GUI: edycja serii, powtórzeń, czasu, odpoczynku i kolejności zapisanych pozycji; usuwanie pozycji z zachowaniem innych migawek i kontrolą konfliktów. DICOM Plus: techniczne odtwarzanie kolejnych plików z ograniczonym tempem i wyborem okien z metadanych, bez walidacji klinicznego CINE i bez diagnostycznych presetów CT.

DICOM Plus — priorytet użytkownika: 1–4 niezależne okna z istniejącymi płaszczyznami, przewijanie aktywnego okna kółkiem/klawiaturą, linie odniesienia w pozostałych oknach w zgodnych układach przestrzennych. Generowanie MPR z pojedynczej serii nadal do wdrożenia. Podgląd techniczny, nie narzędzie diagnostyczne.

DICOM Plus: opcjonalny techniczny wolumen z regularnej serii CT/MR, trzy prostopadłe przekroje siatki bez interpolacji i wspólne linie odniesienia. Pełny MPR z walidacją i obsługą kodeków nadal otwarty.

Physiotherapy 0.5.1: serwerowe rewizje konspektów i odmowa zapisu nieaktualnej wersji (HTTP 409), zachowanie dotychczasowych migawek przy edycji nawet po usunięciu ćwiczenia, duplikowanie konspektu po stronie serwera. PUT wymaga aktualnego pola revision. Dane publiczne i dokumentacja medyczna nadal oddzielone; migracja i testy dwóch kont na NC27 pozostają wymagane.

Patients 0.2.0: osobny, prototypowy moduł chronologicznych wpisów medycznych i sprostowań z audytem, kontrolą rewizji, odczytem stron i ograniczeniem do właściciela kartoteki. Nie jest to jeszcze zwalidowana dokumentacja medyczna; nie udostępnia wpisów publicznie ani przez lokalny JSON.

Import konspektu JSON v1: podgląd i jawne potwierdzenie, ścisła walidacja pól i parametrów, tworzenie nowej prywatnej migawki bez zmiany katalogu. Identyfikator ćwiczenia w importowanym pliku nie przyznaje dostępu do rekordu źródłowego. Nie importować danych pacjenta w polach tekstowych. Publiczne linki oraz automatyczna synchronizacja pozostają odrębnymi zadaniami.

Physiotherapy 0.6.0: wygasające linki do prywatnych migawek konspektów przypisane do konkretnego konta Nextcloud (1–30 dni), zarządzanie i cofanie przez właściciela, tylko odczyt i odtwarzanie przez zalogowanego odbiorcę. Usunięcie źródła uniemożliwia dalszy odczyt. Nie są to linki anonimowe; celowo nie włączono dostępu publicznego na starszym serwerze. Odbiorca może zachować wcześniej otrzymaną treść; cofnięcie nie usuwa już pobranych danych. Migracja, integracja dwóch kont i testy izolacji pozostają wymagane. Nie umieszczać danych identyfikujących pacjenta.

Odbiorca może otworzyć otrzymane konspekty bez kopiowania linku: prywatna skrzynka, 50 rekordów na stronę, wyłącznie aktywne przydziały dla konta sesji. API listy zwraca tytuł, liczbę pozycji, rewizję i termin ważności, nie całą treść. Odczyt konkretnego konspektu nadal sprawdza uprawnienie i ważność. Brak publicznego dostępu. Test dwóch kont i wygasania na NC27 pozostaje otwarty.

Katalog ćwiczeń: wyszukiwanie wielowyrazowe bez rozróżnienia polskich znaków diakrytycznych, filtry kategorii, obszaru, poziomu i źródła, filtr pustego pola sprzętu, sortowanie i 25 wyników na stronę. Filtr sprzętu nie oznacza potwierdzenia, że ćwiczenie nie wymaga sprzętu. Stronicowanie dotyczy pobranej listy, nie serwera.

Schemat SVG obszarów ciała: siedem grup i dostępne przyciski klawiaturowe, połączone z filtrami katalogu. Dopasowanie opiera się wyłącznie na jawnej liście polskich/angielskich nazw pola bodyRegion (nie na diagnozie lub analizie instrukcji). Nieznane nazwy można nadal wyszukiwać bez filtra schematu. Schemat autorski, nie atlas kliniczny.

Kody QR linków do konspektów generowane lokalnie przez qrcode-generator (MIT). Kod zawiera tylko adres przydziału, nie treść konspektu; ważność i konto odbiorcy są nadal sprawdzane przez serwer. Test skanowania aparatem i logowania odbiorcy pozostaje otwarty.

Importer Free Exercise DB: stronicowany podgląd po 25 pozycji, wyszukiwanie i wybór do 100 pozycji, wykrywanie prawdopodobnych duplikatów według nazwy/kategorii/obszaru/sprzętu i ponowne sprawdzenie katalogu przed zapisem. Blokada równoległego zapisu w interfejsie i zachowanie potwierdzonych wyników. Jest to heurystyka klienta, nie unikalny klucz bazy; równoległe sesje mogą nadal utworzyć duplikat. Nie importuje zdjęć ani automatycznych zaleceń.
