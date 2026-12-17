# 🏥 Nextcloud Physiotherapy Suite

![License MIT](https://img.shields.io/badge/license-MIT-blue)
![PHP](https://img.shields.io/badge/PHP-8.1%2B-777BB4)
![Nextcloud](https://img.shields.io/badge/Nextcloud-27–35-0082C9)
![Status](https://img.shields.io/badge/status-prototype-orange)
[![GitHub Actions](https://img.shields.io/badge/CI-GitHub%20Actions-2088FF)](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions)

**Pięć niezależnie pakowanych aplikacji Nextcloud oraz klienci Android i Linux.** Biblioteka rehabilitacji, prywatna kartoteka, techniczna przeglądarka obrazów, atlas anatomii i atlas ćwiczeń.

> ⚠️ Projekt rozwojowy, bez walidacji klinicznej. Nie używaj rzeczywistych danych medycznych przed odbiorem bezpieczeństwa i ochrony danych.

## 📑 Spis treści

- [Aplikacje](#-aplikacje)
- [Architektura](#-architektura)
- [Instalacja](#-instalacja)
- [Awaryjna deinstalacja](#24-awaria-ręczne-wyłączenie-i-odinstalowanie-z-zachowaniem-danych)
- [Klienci i rozwój](#-klienci-i-rozwój)

## 🧩 Aplikacje

| Moduł | Wersja | Zakres |
|---|---|---|
| 🏃 Physiotherapy | [0.7.0](appinfo/info.xml) | Katalog ćwiczeń, konspekty, migawki, przydziały dla zalogowanych odbiorców |
| 🗂️ Patients | [0.4.0](apps/nextcloud_patients/appinfo/info.xml) | Kartoteki, wpisy, sprostowania, pomiary, audyt |
| 🩻 DICOM Viewer Plus | [0.1.0](apps/nextcloud_dicomplus/appinfo/info.xml) | Techniczny podgląd obrazów i serii, narzędzia obrazowania |
| 🧭 Anatomy Atlas | [0.1.0](apps/nextcloud_anatomy_atlas/appinfo/info.xml) | Samodzielny atlas anatomii SVG i glTF |
| 📚 Exercise Atlas | [0.1.0](apps/nextcloud_exercise_atlas/appinfo/info.xml) | Samodzielny katalog ćwiczeń |

Numery wersji odnoszą się do manifestów na etapie redakcji. Aktualne wartości sprawdzaj w manifestach. Anonimowe linki, pełne zespoły terapeutyczne i diagnostyczna walidacja pozostają zadaniami rozwojowymi.

## 🏗️ Architektura

```mermaid
flowchart TD
    U[Użytkownik] --> N[Nextcloud]
    N --> P[Physiotherapy]
    N --> R[Patients]
    N --> D[DICOM Plus]
    N --> AA[Anatomy Atlas]
    N --> EA[Exercise Atlas]
    P --> C[(Katalog i konspekty)]
    R --> M[(Prywatna dokumentacja)]
    D --> V[Techniczny podgląd obrazów]
    A[Android i Linux] -. rozwijana integracja .-> P
```

Physiotherapy nie przechowuje kartotek. Patients wymaga odrębnych uprawnień; DICOM nie zastępuje zwalidowanego stanowiska diagnostycznego.

## 📦 Instalacja

PHP 8.1 lub nowszy zgodny z serwerem; deklarowany zakres Nextcloud 27–35. Nextcloud 27 nie ma standardowego wsparcia bezpieczeństwa. Zakres manifestu nie jest gwarancją kompatybilności. SQLite objęto próbami instalacyjnymi; MariaDB i PostgreSQL wymagają osobnego potwierdzenia.

```mermaid
flowchart TD
    A[Pobierz zweryfikowany pakiet] --> B[Sprawdź wersję i apps_paths]
    B --> C[Wykonaj spójną kopię]
    C --> D[Rozpakuj poza WWW]
    D --> E[Skopiuj do właściwego katalogu aplikacji]
    E --> F[Aktywuj przez OCC]
    F --> G{Test poprawny?}
    G -->|Tak| H[Przywróć ruch]
    G -->|Nie| I[Wyłącz lub przenieś kod do kwarantanny]
```

### 2.1. Ręczna instalacja wybranych aplikacji (bez App Store)

Każdy dodatek instaluje się niezależnie. Nie kopiuj całego monorepo ani archiwum kodu źródłowego do katalogu aplikacji Nextcloud: DICOM Plus wymaga przygotowanych zasobów JavaScript.

| Aplikacja | Gotowe archiwum | Identyfikator i nazwa katalogu |
|---|---|---|
| Physiotherapy | `nextcloud_physiotherapy.tar.gz` | `nextcloud_physiotherapy` |
| Patients | `nextcloud_patients.tar.gz` | `nextcloud_patients` |
| DICOM Viewer Plus | `nextcloud_dicomplus.tar.gz` | `nextcloud_dicomplus` |
| Anatomy Atlas | `nextcloud_anatomy_atlas.tar.gz` | `nextcloud_anatomy_atlas` |
| Exercise Atlas | `nextcloud_exercise_atlas.tar.gz` | `nextcloud_exercise_atlas` |

**1. Pobranie pakietów.** Otwórz [listę przebiegów Actions](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions), wybierz zakończony sukcesem przebieg dla żądanego SHA na `main` i pobierz artefakt `nextcloud-candidates-<SHA>`. GitHub może wymagać zalogowania; artefakty wygasają. Rozpakuj zewnętrzne archiwum ZIP do osobnego katalogu roboczego. Alternatywnie z zaufanej kopii repozytorium (na komputerze budującym, z Bash, tar i Node/npm):

```bash
bash scripts/package-nextcloud.sh
ls -l dist/*.tar.gz
```

Przenieś wybrane archiwa na serwer np. przez SFTP. Sprawdź SHA źródeł i sumy kontrolne, jeśli zostały opublikowane; jeżeli paczka pochodzi z własnej kompilacji, zachowaj jej SHA oraz własne sumy `sha256sum dist/*.tar.gz`. Nie instaluj paczek z nieznanych źródeł. Nie używaj opcji wymuszających zgodność wersji.

**2. Rozpoznanie instalacji.** Przykład poniżej dotyczy Debian/Ubuntu, katalogu `/var/www/nextcloud` i użytkownika PHP `www-data`. Zastąp ścieżki, użytkownika i polecenie PHP rzeczywistymi wartościami (np. `/var/www/html` w kontenerze). Używaj wersji PHP właściwej dla serwera, nie wyłącznie minimalnego wymagania aplikacji. Polecenia powłoki wykonuj w tej samej sesji; gdy polecenie zwróci błąd, przerwij i wyjaśnij przyczynę.

```bash
NC=/var/www/nextcloud
HTTP_USER=www-data
PHP=php
occ() { sudo -u "$HTTP_USER" "$PHP" "$NC/occ" "$@"; }
occ status
occ app:list
occ config:system:get apps_paths
```

Jeśli `apps_paths` nie jest jawnie skonfigurowane, typowym katalogiem jest `$NC/apps`. Jeśli istnieje `custom_apps`, sprawdź, czy rzeczywiście znajduje się w `apps_paths`. Nie zmieniaj ścieżek aplikacji systemowych. Dla każdej aplikacji sprawdź, czy nie ma już jej kopii w innym katalogu aplikacji (na nowszych wersjach pomaga `occ app:getpath IDENTYFIKATOR`). W razie duplikatu najpierw ustal aktywną kopię. Do nowej instalacji wybierz istniejący, skonfigurowany katalog aplikacji, najlepiej dedykowany `custom_apps`.

**3. Kopia zapasowa.** Zaplanuj przerwę serwisową, wstrzymaj zadania zapisujące dane (cron, kolejki i inne procesy) i wykonaj spójną kopię bazy danych, katalogu danych, `config`, aplikacji dodatkowych oraz motywów zgodnie z [instrukcją Nextcloud](https://docs.nextcloud.com/server/stable/admin_manual/maintenance/backup.html). W razie potrzeby użyj `occ maintenance:mode --on`, a po ukończeniu kopii i prac `occ maintenance:mode --off`. Kopię trzymaj poza katalogiem WWW, z ograniczonym dostępem i sprawdzoną możliwością odtworzenia. Nie kopiuj aktywnej bazy SQLite zwykłym `cp` bez zapewnienia spójności. Dane Patients i audyt mogą znajdować się w bazie, nie w katalogu kodu.

**4. Rozpakowanie jednej aplikacji.** Przykład dla Physiotherapy; dla każdego kolejnego wybranego modułu użyj identyfikatora z tabeli i powtórz krok osobno. `PKG` oznacza rzeczywisty katalog z pobranymi plikami, a `APPS` – rzeczywisty katalog z kroku 2. Nie nadpisuj istniejącego katalogu. Zaufane archiwum rozpakuj jako użytkownik nieuprzywilejowany do tymczasowego katalogu, a nie bezpośrednio do WWW.

```bash
PKG="$HOME/nc-packages"
APPS="$NC/custom_apps"  # albo rzeczywisty skonfigurowany katalog apps
APP=nextcloud_physiotherapy
tar -tzf "$PKG/$APP.tar.gz"
STAGE=$(mktemp -d)
tar --no-same-owner --no-same-permissions -xzf "$PKG/$APP.tar.gz" -C "$STAGE"
test -f "$STAGE/$APP/appinfo/info.xml"
grep '<id>' "$STAGE/$APP/appinfo/info.xml"
```

Sprawdź, czy lista archiwum zawiera wyłącznie oczekiwane drzewo `$APP/`, bez ścieżek bezwzględnych, `..` oraz nieoczekiwanych dowiązań; identyfikator w manifeście musi odpowiadać nazwie. Przed następnym krokiem upewnij się, że `APPS` istnieje i jest prawidłowy. W typowej samodzielnej instalacji administracyjnej kod może należeć do root, a serwer musi mieć uprawnienia odczytu i przechodzenia po katalogach; dostosuj właściciela do polityki swojego wdrożenia (w instalacjach zarządzanych przez WWW może to być użytkownik PHP). Nigdy nie ustawiaj `chmod 777` ani nie zmieniaj rekurencyjnie właściciela całego Nextcloud.

```bash
test -d "$APPS" && test ! -e "$APPS/$APP" && test ! -L "$APPS/$APP" &&
  sudo cp -a -- "$STAGE/$APP" "$APPS/$APP"
# Dopiero po sukcesie kopiowania:
sudo chown -R root:root "$APPS/$APP"
sudo find "$APPS/$APP" -type d -exec chmod 755 {} +
sudo find "$APPS/$APP" -type f -exec chmod 644 {} +
sudo -u "$HTTP_USER" test -r "$APPS/$APP/appinfo/info.xml"
```

**5. Aktywacja.** Przy utrzymanym ograniczeniu dostępu użytkowników wyłącz tryb konserwacji, jeśli był włączony, aby umożliwić ładowanie aplikacji przez `occ`. Włącz tylko wybrane dodatki; każdą komendę sprawdź osobno. Alternatywnie w panelu administratora wybierz Aplikacje → Wyłączone → Włącz.

```bash
occ app:enable nextcloud_physiotherapy
occ app:enable nextcloud_patients
occ app:enable nextcloud_dicomplus
# Tylko jeśli wybrano odpowiedni atlas:
occ app:enable nextcloud_anatomy_atlas
occ app:enable nextcloud_exercise_atlas
occ app:list
```

Aktywacja może utworzyć tabele i wykonać migracje. Nie przerywaj jej i nie powtarzaj w ciemno po błędzie. W panelu użytkowników administratora utwórz, jeżeli potrzeba, grupy `physio-clinicians` oraz `physio-imaging`, przypisując tylko upoważnione osoby. Możesz użyć `occ group:add physio-clinicians` oraz `occ group:add physio-imaging`, jeśli grupy nie istnieją; dodaj konkretne konta przez panel użytkowników. Sama aktywacja nie nadaje prawa do cudzych kartotek. Zweryfikuj menu, otwieranie aplikacji, działanie na fikcyjnych danych i odmowę dostępu dla nieupoważnionego konta. Nie wprowadzaj rzeczywistych danych medycznych przed odrębnym odbiorem ochrony danych i walidacją.

### 2.2. Docker, NAS, Snap i instalacja przez panel plików

- Docker/Compose: ustal nazwę usługi i trwałe wolumeny (`docker compose ps`, `docker inspect`); typowy oficjalny obraz ma katalog `/var/www/html`. Polecenie OCC: `docker compose exec -u www-data -w /var/www/html app php occ status` (zastąp `app` nazwą usługi). Pozostałe polecenia OCC analogicznie. Rozpakowany katalog przenieś do rzeczywiście zamontowanego `custom_apps` lub innej skonfigurowanej ścieżki, z zachowaniem właściciela/UID kontenera. Zmiany tylko w warstwie nietrwałej kontenera mogą zniknąć po jego odtworzeniu. Nie usuwaj wolumenów.
- NAS/hosting/SFTP: przesyłaj kompletny rozpakowany katalog do właściwego katalogu aplikacji, nie do przestrzeni plików użytkownika Nextcloud. Użyj panelu administracyjnego do aktywacji; jeśli nie masz dostępu do OCC, kopii bazy lub katalogów serwera, zapewnij pomoc administratora przed instalacją.
- Snap: użyj `sudo nextcloud.occ status` oraz odpowiednich poleceń `sudo nextcloud.occ app:enable` / `app:disable`. Sprawdź rzeczywiste `apps_paths` przez `sudo nextcloud.occ config:system:get apps_paths` i ograniczenia Snap; nie modyfikuj katalogów tylko do odczytu. Inne obrazy/NAS mogą mieć inne ścieżki i użytkownika.

### 2.3. Ręczna aktualizacja i powrót do poprzedniej wersji

1. Pobierz pakiet o zgodnej, nowszej wersji i zweryfikuj go jak w 2.1. Sprawdź informację o migracjach. Zrób spójną kopię kodu, bazy i danych; odnotuj aktualny SHA i wersję.
2. Zablokuj dostęp użytkowników i zadania zapisujące dane na czas prac. Wyłącz aktualizowaną aplikację przez `occ app:disable IDENTYFIKATOR`. Upewnij się, że nie ma aktywnych procesów używających starego kodu.
3. Przenieś stary katalog poza wszystkie `apps_paths` i poza WWW, do zabezpieczonego katalogu kopii (przykład w 2.4). Rozpakuj nowy pakiet do pustej lokalizacji według 2.1. Nie nakładaj plików nowej wersji na stare.
4. Ponownie aktywuj aplikację. Jeżeli Nextcloud zgłasza konieczność aktualizacji, po sprawdzeniu kopii i planu migracji wykonaj `occ upgrade` (może dotyczyć również innych oczekujących aktualizacji serwera). Skontroluj `occ status`, `occ app:list`, logi i działanie. Dopiero wtedy przywróć ruch oraz cron; nie pozostawiaj trybu konserwacji bez potrzeby.
5. Jeżeli migracja zmieniła schemat lub dane, samo przywrócenie starego katalogu nie jest bezpiecznym cofnięciem wersji. Odtwórz spójny zestaw kopii sprzed aktualizacji zgodnie z [instrukcją przywracania Nextcloud](https://docs.nextcloud.com/server/stable/admin_manual/maintenance/restore.html), uwzględniając utratę zmian po wykonaniu kopii. Nie zmieniaj ręcznie `installed_version` ani tabel migracji.

### 2.4. Awaria: ręczne wyłączenie i odinstalowanie z zachowaniem danych

**Wariant A – działa OCC, nawet jeśli WWW pokazuje błąd.** Najpierw wyłącz jedynie podejrzaną aplikację. Poniżej trzy polecenia do wyboru (nie trzeba wykonywać wszystkich):

```bash
occ app:disable nextcloud_physiotherapy
occ app:disable nextcloud_patients
occ app:disable nextcloud_dicomplus
occ app:list
occ status
```

Wyłączenie jest odwracalne i nie jest poleceniem kasowania kartotek. Po naprawie użyj `occ app:enable IDENTYFIKATOR`. Jeśli chcesz usunąć sam kod, po wyłączeniu i wykonaniu kopii użyj wariantu B (bez kasowania danych). W nowszych wersjach Nextcloud `occ app:remove --keep-data IDENTYFIKATOR` jest opcją, ale najpierw sprawdź `occ help app:remove`; nie zakładaj dostępności tej flagi na starszych serwerach. Nie uruchamiaj `app:remove` bez niej, gdy dane mają być zachowane.

**Wariant B – aplikacja powoduje awarię również OCC albo trzeba ręcznie usunąć jej kod.** Zabezpiecz dostęp administracyjny, wykonaj spójną kopię, wstrzymaj ruch WWW i cron/workery. Jeżeli OCC nie działa, tryb konserwacji można włączyć edytując istniejący wpis `'maintenance' => true` w `config/config.php` po wykonaniu kopii konfiguracji; sprawdź składnię `php -l config/config.php`. Nie dodawaj powielonego klucza. Jeśli usługa PHP nie może się uruchomić, ogranicz ruch na poziomie serwera WWW/proxy.

Przenieś tylko katalog podejrzanego dodatku poza WWW, wszystkie `apps_paths` i katalog danych użytkowników. W przykładzie `APPS`, `NC`, `HTTP_USER` oraz funkcja `occ` są zdefiniowane w 2.1; dopasuj lokalizację po sprawdzeniu instalacji. Nie usuwaj katalogu rdzenia `apps` ani innych aplikacji.

```bash
APP=nextcloud_patients   # albo jeden z dwóch pozostałych identyfikatorów
sudo install -d -m 0700 /var/backups/nextcloud-quarantine
Q=$(sudo mktemp -d /var/backups/nextcloud-quarantine/incident-XXXXXXXX)
test -f "$APPS/$APP/appinfo/info.xml" && sudo mv -- "$APPS/$APP" "$Q/$APP"
sudo ls -ld "$Q/$APP"
```

Zapisz ścieżkę `Q`. Nie zmieniaj nazw katalogu aplikacji w obrębie `apps` lub `custom_apps`: Nextcloud nadal może wykryć jego manifest. Uruchom ponownie właściwe procesy PHP/serwer WWW w odizolowanym oknie serwisowym, jeśli używany jest cache kodu. Sprawdź `occ status`, spróbuj `occ app:disable "$APP"` i `occ app:list`. Brak plików może spowodować błąd dezaktywacji: nie wymuszaj wtedy kasowania ustawień ani tabel. Jeśli trzeba, przywróć zgodny, nieuszkodzony kod lub odtwórz kopię, a następnie wyłącz aplikację normalnie. Jeżeli błąd nadal blokuje OCC, pozostaw dostęp publiczny wstrzymany i zleć naprawę administratorowi Nextcloud z dostępem do kopii oraz logów. Samo przeniesienie katalogu nie gwarantuje zmiany stanu aktywacji w bazie.

Jeżeli sprawdzono prawidłowe działanie serwera, przywróć ustawienia konserwacji do stanu sprzed prac (zwykle `occ maintenance:mode --off`, albo po naprawie ręcznie `'maintenance' => false`), włącz ruch WWW i zadania cykliczne. Zweryfikuj logowanie oraz pozostałe aplikacje. Zabezpieczony katalog można później przywrócić, gdy wersja kodu odpowiada stanowi bazy. Nie przywracaj kodu nad innym istniejącym katalogiem.

**Wariant C – trwałe usunięcie danych.** To odrębna, nieodwracalna operacja, nie metoda awaryjnego odzyskiwania. Nie kasuj ręcznie tabel `oc_*`, wpisów `appconfig`, kartotek, audytu, katalogu danych, wolumenów ani całej bazy. Prefiks tabel może być inny niż `oc_`. Przed trwałym usuwaniem ustal zakres danych, podstawę retencji, wymagania prawne i zatwierdzenie administratora danych; przećwicz przywrócenie kopii. Zwykła deinstalacja kodu nie stanowi gwarancji usunięcia danych ze wszystkich kopii i logów.

### 2.5. Diagnostyka po instalacji i awarii

```bash
occ status
occ app:list
occ config:system:get datadirectory
occ config:system:get logfile
```

Sprawdź log Nextcloud (domyślnie `nextcloud.log` w katalogu danych przy logowaniu do pliku), log PHP i serwera WWW lub `docker compose logs --tail=100 app`. Ścieżki i sposób logowania zależą od wdrożenia. Sprawdź wersję PHP, manifest, uprawnienia odczytu, wolne miejsce i stan bazy. Nie publikuj logów zawierających tokeny, dane osobowe, identyfikatory pacjentów lub hasła; do zgłoszenia błędu dołącz zanonimizowany komunikat, wersję serwera i aplikacji, pełny SHA pakietu oraz etap awarii.

Dokumentacja odniesienia: [zarządzanie aplikacjami](https://docs.nextcloud.com/server/stable/admin_manual/apps_management.html), [polecenia OCC](https://docs.nextcloud.com/server/stable/admin_manual/occ_command.html), [polecenia aplikacji](https://docs.nextcloud.com/server/stable/admin_manual/occ_apps.html), [kopie zapasowe](https://docs.nextcloud.com/server/stable/admin_manual/maintenance/backup.html). Sprawdź dokumentację swojej wersji serwera. Projekt ma próby instalacji, dezaktywacji i ponownej aktywacji w izolowanym Nextcloud z SQLite; niniejsza instrukcja nie oznacza przetestowania wszystkich wariantów hostingu, odtwarzania kopii ani walidacji klinicznej.


## 💻 Klienci i rozwój

[Architektura](docs/ARCHITECTURE.md) · [Plan rozwoju](docs/ROADMAP.md) · [Testy](docs/TESTING.md) · [GitHub Issues](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/issues)

Poniżej szczegółowy opis funkcji, historii implementacji i założeń rozwojowych. Starsze opisy wersji mają charakter historyczny.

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



## 11. Monorepo: pięć niezależnie pakowanych aplikacji
**Nextcloud 27.1.11 jest podstawowym celem testów; PHP 8.1+.** WebUI jest wyłącznie w Nextcloud; nie ma oddzielnego lokalnego serwera WWW. Bez Pythona.
| App ID | Lokalizacja źródeł | Zakres |
|---|---|---|
| nextcloud_physiotherapy | appinfo, lib, templates, js, css, img w katalogu głównym | Biblioteka ćwiczeń i konspektów, publikacja tylko materiałów bez danych osobowych |
| nextcloud_patients | apps/nextcloud_patients | Podstawowa kartoteka, kontakty, archiwizacja, audyt, niezależne uprawnienia |
| nextcloud_dicomplus | apps/nextcloud_dicomplus | Rozszerzenie funkcjonalne DICOM Viewer, odczyt i narzędzia obrazowania |
| nextcloud_anatomy_atlas | apps/nextcloud_anatomy_atlas | Atlas anatomii SVG i glTF |
| nextcloud_exercise_atlas | apps/nextcloud_exercise_atlas | Atlas ćwiczeń |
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
`bash scripts/package-nextcloud.sh` (Node/npm, Bash i tar) tworzy pięć niezależnych archiwów. Opis odbioru archiwów i osobnej próby instalacyjnej: [docs/TESTING.md](docs/TESTING.md). Każde rozpakować do właściwego katalogu custom_apps; włączyć oddzielnie przez occ app:enable APP_ID. Dla Patients utworzyć grupę physio-clinicians, dla DICOM Plus physio-imaging. Udzielać dostępu świadomie. DICOM Plus ma techniczny podgląd lokalnych plików; nie zastępuje istniejącej wtyczki dicomviewer. Wskazane repo https://github.com/harsh1d/Radiant-Dicom-viewer ma licencję MIT, lecz jest napisane w Pythonie, dlatego stanowi źródło odniesienia do portowania, nie zależność. Oficjalny RadiAnt: https://www.radiantviewer.com/. Lista 66 zadań z kryteriami odbioru: [ROADMAP.md](docs/ROADMAP.md) i [ROADMAP.json](docs/ROADMAP.json).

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
