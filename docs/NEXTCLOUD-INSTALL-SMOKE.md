# Odbiór instalacyjny Nextcloud: odizolowana próba CLI

## Wymagania
- Osobny, zaufany lokalny host/runner testowy z Dockerem. Nie używać produkcyjnego serwera ani zdalnego kontekstu Docker.
- Zaufany, lokalnie dostępny obraz Nextcloud Apache o dokładnej wersji 27.1.11 (lub innej jawnie zadanej wersji). Skrypt nie pobiera obrazu i nie zastępuje testu bezpieczeństwa starszej wersji.
- Pięć archiwów z tego samego SHA kodu, wytworzone przez `scripts/package-nextcloud.sh` albo pobrane jako zweryfikowane artefakty CI. Nie przyjmować obcych archiwów.
- Do testów sterowania skryptem wystarczą Bash, tar i PHP CLI; nie potrzeba działającego Dockera.

## Odbiór artefaktu CI przed próbą instalacji

Wybierz udany przebieg „Nextcloud package candidates” dla interesującego Cię pełnego SHA. Pobierz z niego jeden zestaw `nextcloud-candidates-<SHA>`, nie składaj go z różnych przebiegów. Rozpakuj zewnętrzny artefakt CI do osobnego katalogu (poniżej `./dist`); nie rozpakowuj składowych archiwów aplikacji. Uruchom z katalogu repozytorium i wpisz pełny SHA odczytany niezależnie ze strony przebiegu:

```bash
expected_sha='WPISZ_PELNY_SHA_PRZEBIEGU'
(
  set -e
  [[ "$expected_sha" =~ ^[0-9a-f]{40}$ ]]
  cd ./dist
  test "$(cat SOURCE_SHA)" = "$expected_sha"
  sha256sum --strict -c SHA256SUMS
)
```

Dopiero po sukcesie wszystkich kontroli porównaj listę `SHA256SUMS` z oczekiwanym kompletem: `nextcloud_physiotherapy.tar.gz`, `nextcloud_patients.tar.gz`, `nextcloud_dicomplus.tar.gz`, `nextcloud_anatomy_atlas.tar.gz` i `nextcloud_exercise_atlas.tar.gz`. Potem sprawdź każdy plik przez `scripts/verify-nextcloud-package.sh ARCHIVE APP_ID` i odczytaj `BUILD_INFO.txt` dla wersji aplikacji. Błąd SHA lub sumy oznacza zatrzymanie odbioru i ponowne pobranie z właściwego przebiegu. Zgodne sumy sprawdzają integralność względem załączonej listy, nie zastępują zaufania do źródła i nie potwierdzają instalacji.

## Procedura
```bash
bash tests/smoke-nextcloud-install.test.sh
bash scripts/package-nextcloud.sh ./dist
bash scripts/smoke-nextcloud-install.sh ./dist nextcloud:27.1.11-apache 27.1.11
```

Skrypt nie uruchamia serwera HTTP, nie montuje katalogów hosta, nie publikuje portów, nie łączy się z siecią i nie używa istniejących danych. Tworzy jednorazową instancję SQLite, nowe fikcyjne konto, weryfikuje dokładną wersję, aktywuje pięć aplikacji, sprawdza ich obecność na liście aktywnych i powtarza cykl wyłączenia/włączenia. Usuwa wyłącznie swój kontener i jego anonimowy wolumen przy zakończeniu. W razie awarii sprzątania sprawdzić komunikat i kontener oznaczony etykietą org.physiotherapy.smoke=true.

## Wyniki i granice

| Próba | Kryterium |
|---|---|
| Kontrola argumentów | Brak argumentu lub niepełny numer wersji kończy próbę błędem |
| Brak obrazu | Brak pobierania lub uruchomienia kontenera |
| Weryfikacja archiwów | Wszystkie pięć przechodzi kontrolę zawartości przed startem kontenera; brak dowolnego atlasu zatrzymuje próbę |
| Instalacja | Polecenie occ maintenance:install kończy się powodzeniem |
| Wersja | Zgodność versionstring z żądaniem |
| Aktywacja | Pięć aplikacji jest aktywnych |
| Ponowna aktywacja | Pięć aplikacji jest aktywnych po cyklu wyłączenie/włączenie |
| Błąd aktywacji | Kod wyjścia różny od zera; brak komunikatu PASS |
| Błąd wersji | Kod wyjścia różny od zera; brak komunikatu PASS |
| Sprzątanie | Usunięcie własnego kontenera i wolumenu |

Lokalnie zaliczono składnię Bash, trzy próby odrzucenia błędnego wejścia oraz cztery scenariusze z symulowanym Dockerem (sukces, zła wersja, błąd aktywacji, brak obrazu). **Nie wykonano rzeczywistej instalacji Nextcloud**: środowisko sprawdzające nie miało Dockera. Symulacja nie potwierdza zgodności poleceń z rzeczywistym obrazem.

Właściwy odbiór wymaga zapisania pełnego SHA źródła, sum archiwów, identyfikatora obrazu, rzeczywistej wersji serwera/PHP i wyniku próby. Nadal osobno sprawdzić HTTP/API, izolację kont, migracje z poprzednich wersji, UI i dostępność. Nie używać do walidacji klinicznej ani nie przetwarzać danych pacjentów.

Dokumentacja referencyjna: https://docs.nextcloud.com/server/stable/admin_manual/installation/command_line_installation.html ; https://github.com/nextcloud/docker . Aktualne instrukcje nie stanowią dowodu działania w wersji 27.1.11.


## Rzeczywista próba na runnerze GitHub Actions

Przebieg **Nextcloud real installation smoke** buduje pięć archiwów z jednego commitu, sprawdza ich sumy SHA-256, pobiera oficjalny obraz `docker.io/library/nextcloud:27.1.11-apache` i zapisuje jego identyfikator oraz digest. Obraz pobiera wyłącznie odizolowany runner CI; skrypt instalacyjny nadal działa z `--pull=never` i `--network none`, bez montowania katalogów hosta ani publikowania portów.

Próba wymaga rzeczywistej instalacji SQLite, aktywacji i ponownej aktywacji aplikacji oraz udanego sprzątania. Wynik należy odczytać z konkretnego zakończonego przebiegu, nie z samej obecności konfiguracji CI. Po integracji workflow z gałęzią domyślną można uruchamiać go ręcznie. Brak obrazu lub błąd instalacji zatrzymuje przebieg. Nie oznacza to odbioru HTTP/API, zgodności wszystkich wersji serwera ani gotowości do użycia klinicznego.

Wyniki historyczne poniżej, które wymieniają trzy aplikacje, nie obejmują atlasów. Włączenie obu atlasów do skryptu nie jest dowodem ich uruchomienia; wymagany jest nowy rzeczywisty wynik dla wszystkich pięciu aplikacji. Uwierzytelniony odbiór interfejsu atlasów pozostaje osobną próbą.

## Potwierdzony odbiór 27.1.11 i próba usług

Przebieg [49531224596](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49531224596) potwierdził instalację i ponowną aktywację Physiotherapy 0.6.0, Patients 0.3.0 i DICOM Plus 0.1.0, a także 28 asercji operacji na syntetycznych rekordach. Sprawdzono PHP 8.2.22, SQLite, tworzenie/edycję/archiwizację/przywracanie kartotek, wpisy, katalog, konspekty oraz udostępnienia. Nie jest to dowód zgodności innych wersji ani odbioru klinicznego.

Aby wykonać rozszerzoną próbę lokalnie na odizolowanym runnerze:

```bash
PHYSIO_REAL_DB_TEST=1 bash scripts/smoke-nextcloud-install.sh ./dist nextcloud:27.1.11-apache 27.1.11
```

Wymagany jest dokładny znacznik `PASS disposable full database lifecycle`, końcowe `PASS: fresh SQLite installation` i kod wyjścia 0. Sam status zielonego CI bez potwierdzenia wykonania operacji nie wystarcza. Przed odbiorem produkcyjnym oddzielnie zweryfikować HTTP/API, uprawnienia kont, aktualizację istniejących instancji, działanie UI i dostępność. Starsze wydania serwera testujemy wyłącznie w izolacji; pozytywny wynik nie oznacza wsparcia bezpieczeństwa przez producenta.

## Potwierdzona macierz 27–29

Przebieg [49532613690](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49532613690) zakończył się sukcesem we wszystkich trzech zadaniach. Każde wykonało 28 asercji oraz końcowy znacznik pełnego cyklu bazy.

| Nextcloud | PHP CLI | Asercje |
|---|---|---|
| 27.1.11 | 8.2.22 | 28/28 |
| 28.0.14 | 8.2.27 | 28/28 |
| 29.0.16 | 8.2.29 | 28/28 |

Niezależny przebieg [49532621356](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49532621356) potwierdził 38/38 asercji na 27.1.11, w tym odrzucanie nieaktualnych rewizji, niedopuszczalnych zmian archiwum oraz ponownego cofnięcia nieistniejącego udostępnienia. Wyniki dotyczą konkretnych commitów przebiegów, nie wszystkich przyszłych zmian. Zgodność wersji 30–35 wymaga odrębnego potwierdzenia. Nadal nie potwierdzono HTTP/API, aktualizacji istniejących wdrożeń ani przydatności klinicznej.

## Potwierdzona macierz 27–32 i historia korekt

Przebieg [49534330183](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49534330183) potwierdził 38 asercji na każdej z sześciu wersji: 27.1.11 (PHP 8.2.22), 28.0.14 (8.2.27), 29.0.16 (8.2.29), 30.0.17 (8.3.28), 31.0.14 (8.3.30), 32.0.15 (8.3.37). Łącznie 228 asercji.

Przebieg [49534336634](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49534336634) potwierdził po 48 asercji na 27.1.11, 28.0.14 i 29.0.16 (144 asercje), w tym zachowanie wpisu pierwotnego po korekcie i historię audytu. To wyniki dla konkretnych commitów. Nie zastępują odbioru HTTP, aktualizacji istniejącej instalacji, kontroli dostępu ani oceny klinicznej.

## Kryteria końcowego odbioru

Przed wydaniem oddzielnie odnotować: pełny SHA kodu, macierz wersji i wynik instalacji, znacznik pełnego cyklu usług, test HTTP na odizolowanym runnerze, próby migracji ze starszej wersji aplikacji, ręczną kontrolę interfejsu oraz integralność pięciu artefaktów. Każdy punkt oznaczać jako zaliczony dopiero po uzyskaniu odpowiedniego dowodu; brak wykonania nie jest wynikiem pozytywnym. Nie utożsamiać instalacji z przydatnością kliniczną. Nie używać rzeczywistych danych medycznych w środowisku testowym.


## Próby 27–35 i rozszerzone scenariusze

Przebieg [49536682886](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49536682886) potwierdził 48 asercji na każdej z wersji 27.1.11, 28.0.14, 29.0.16, 30.0.17, 31.0.14, 32.0.15 i 33.0.12. Na 34.0.7 i 35.0.4 instalacja, aktywacja i ponowna aktywacja wszystkich trzech aplikacji powiodły się, lecz próba usług zatrzymała się na usuniętej metodzie `OC\\Server::getConfig()`. Nie jest to zaliczenie pełnego cyklu dla tych dwóch wersji.

Przebiegi [49536687116](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49536687116) i [49536693728](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49536693728) zaliczyły po sześć zadań na wersjach 27–32. Pierwszy rozszerza próbę o pomiary i korekty, drugi o trwałość migawek konspektów i niezależne cofanie udostępnień. Każdy zestaw zawiera 58 asercji na wersję; nie należy sumy powtórzonych asercji utożsamiać z liczbą odrębnych funkcji. Wszystkie dane były syntetyczne. Nadal wymagane są oddzielne próby HTTP/UI i migracji istniejących wdrożeń.

## Pełna macierz po poprawce inicjalizacji

Przebieg [49537597420](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49537597420) potwierdził 68/68 asercji na każdej z dziewięciu wersji Nextcloud 27.1.11, 28.0.14, 29.0.16, 30.0.17, 31.0.14, 32.0.15, 33.0.12, 34.0.7 i 35.0.4. Każde zadanie zakończyło się pełnym znacznikiem cyklu usług oraz usunięciem kontenera. Zastosowanie publicznego `OCP\\Server::get()` zastąpiło przestarzałe metody inicjalizacji; wcześniejszy błąd 34–35 nie wystąpił ponownie. Wynik dotyczy izolowanej instalacji SQLite i usług PHP, nie gotowości produkcyjnej ani walidacji klinicznej.

## Pierwszy potwierdzony odbiór HTTP

Przebieg [49538517150](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49538517150) potwierdził na 27.1.11 znaczniki `PASS local HTTP status` i `PASS local HTTP login page`, pełny cykl bazodanowy oraz sprzątanie. Apache uruchomiono jedynie w jednorazowym kontenerze bez dostępu do sieci zewnętrznej i bez publikowania portów. Lokalny test można włączyć dodatkowo ustawieniem `PHYSIO_REAL_HTTP_TEST=1`. Nie potwierdzono jeszcze uwierzytelnionych tras aplikacji ani odbioru przeglądarkowego. Przebieg [49538521603](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49538521603) potwierdził również pięć dodatkowych asercji wycofania nieudanej korekty na 27–32. Wyniki dotyczą konkretnych commitów.


## Izolowany odbiór macierzy 27–35: przebieg 49538793450

[Przebieg CI](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49538793450) z 15 grudnia 2026 r. zakończył się sukcesem w dziewięciu zadaniach. Wszystkie użyły commitu testowego `a4b214f69752ebf1a8cd8ec903acdc707f1650dd`, z rodzicami `c0c9ccbdda15c93e5c029e5db113339d03d9dfa0` (main) oraz `4b4c6f7885a5f699b8866273b1febe213df011d2` (PR #1). Nie jest to wynik dla późniejszych commitów.

| Nextcloud | PHP CLI | Pojedyncze kontrole usług | Log CI |
|---|---|---:|---|
| 27.1.11 | 8.2.22 | 78/78 | [Zadanie](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49538793450/job/152522115556) |
| 28.0.14 | 8.2.27 | 78/78 | [Zadanie](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49538793450/job/152522115532) |
| 29.0.16 | 8.2.29 | 78/78 | [Zadanie](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49538793450/job/152522115720) |
| 30.0.17 | 8.3.28 | 78/78 | [Zadanie](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49538793450/job/152522115034) |
| 31.0.14 | 8.3.30 | 78/78 | [Zadanie](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49538793450/job/152522115622) |
| 32.0.15 | 8.3.37 | 78/78 | [Zadanie](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49538793450/job/152522115315) |
| 33.0.12 | 8.4.28 | 78/78 | [Zadanie](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49538793450/job/152522115451) |
| 34.0.7 | 8.5.13 | 78/78 | [Zadanie](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49538793450/job/152522115505) |
| 35.0.4 | 8.5.13 | 78/78 | [Zadanie](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49538793450/job/152522115784) |

W każdej próbie potwierdzono świeżą instalację SQLite, włączenie i ponowne włączenie trzech aplikacji oraz oba końcowe znaczniki cyklu bazy. Liczba 78 obejmuje pojedyncze komunikaty PASS, nie znaczniki zbiorcze ani oddzielne funkcje. Dane były syntetyczne. Ta macierz nie obejmuje PostgreSQL/MariaDB, migracji z istniejących wdrożeń, HTTP/UI ani ARM64; nie jest potwierdzeniem gotowości produkcyjnej ani walidacją kliniczną.

## Pełna macierz HTTP

Przebieg [49545337532](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49545337532) zaliczył po 80 asercji na każdej z dziewięciu wersji Nextcloud 27–35 (78 kontroli usług oraz dwie próby HTTP). Potwierdzono dokładne znaczniki zakończenia usług, odpowiedź status.php, stronę logowania i sprzątanie. Nie jest to odbiór uwierzytelnionych tras API, aktualizacji istniejącego wdrożenia ani ocena kliniczna.

## Odbiór aktualizacji istniejącej instalacji (jeszcze niewykonany)

Próba aktualizacji wymaga wskazania konkretnego poprzedniego wydania i jego pełnego SHA. Na jednorazowej instancji SQLite należy zainstalować poprzednie pakiety, utworzyć fikcyjne kartoteki, ćwiczenia i konspekty, zapisać ich identyfikatory oraz rewizje, a następnie przeprowadzić aktualizację trzema pakietami z jednego nowego SHA. Po aktualizacji sprawdzić wersje aplikacji, zachowanie danych, historię wpisów, udostępnienia oraz możliwość wykonania kolejnego prawidłowego zapisu. Oddzielnie odnotować wyniki każdej migracji. Ponowna aktywacja tej samej wersji nie jest próbą aktualizacji. Nie korzystać z produkcyjnej bazy danych ani z rzeczywistych danych medycznych. Bez zaliczonej próby nie oznaczać aktualizacji jako zweryfikowanej.

## Odbiór pobranego artefaktu CI

Pobierz artefakt `nextcloud-candidates-<SHA>` z konkretnego zakończonego przebiegu pakietowania. Po rozpakowaniu zestawu do osobnego katalogu sprawdź, czy `SOURCE_SHA` odpowiada wybranemu commitowi (w przebiegach PR może to być commit testowego scalenia), a `BUILD_INFO.txt` zawiera oczekiwane wersje. Z katalogu zestawu uruchom `sha256sum --strict -c SHA256SUMS`; z katalogu repozytorium wykonaj weryfikację każdego z pięciu archiwów skryptem `scripts/verify-nextcloud-package.sh` z właściwym identyfikatorem aplikacji. Nie mieszaj archiwów z różnych przebiegów. Sumy kontrolne wykrywają uszkodzenia względem manifestu, nie zastępują potwierdzenia pochodzenia ani podpisu cyfrowego. Odbiór pakietu nie zastępuje testu instalacji ani migracji.

## Potwierdzona trwałość po restarcie

Przebieg [49552881930](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49552881930) zaliczył dziewięć zadań instalacyjnych. W zadaniu Nextcloud 27.1.11 dodatkowo potwierdzono 12 asercji trwałości, znaczniki `PASS restart fixture seeded` i `PASS restart fixture verified` oraz usunięcie kontenera. Po restarcie odczytano syntetyczną kartotekę z rewizją, wpis medyczny, ćwiczenie, konspekt i oba rodzaje udostępnień. Kolejny wpis medyczny zapisano i odczytano. Test wykorzystuje ten sam jednorazowy kontener i jego istniejącą bazę SQLite; nie dowodzi odtworzenia po utracie wolumenu, migracji między wersjami ani odbioru klinicznego. Pozostałe osiem wersji nie wykonywało dodatkowej próby restartu.

## Próba trwałości lokalnej – sposób odtworzenia

Po zbudowaniu pięciu pakietów z jednego commitu i uzyskaniu zaufanego lokalnego obrazu uruchom `PHYSIO_REAL_RESTART_TEST=1 PHYSIO_REAL_DB_TEST=1 PHYSIO_REAL_HTTP_TEST=1 bash scripts/smoke-nextcloud-install.sh ./dist nextcloud:27.1.11-apache 27.1.11`. Wymagaj obu dokładnych znaczników `PASS restart fixture seeded` i `PASS restart fixture verified`, znacznika pełnego cyklu usług, obu prób HTTP oraz końcowego sukcesu sprzątania. Brak któregokolwiek oznacza niepełny odbiór. Dla innych wersji podstaw zgodny tag obrazu i dokładny numer serwera. Restart kontenera z zachowaną bazą nie jest testem przywrócenia kopii zapasowej, usunięcia kontenera ani migracji aplikacji. Używaj wyłącznie danych syntetycznych.

## Potwierdzona macierz restartu 27–35

Przebieg [49563085084](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49563085084) zaliczył po 12 asercji trwałości w każdym z dziewięciu zadań (łącznie 108). Dla wersji 27.1.11, 28.0.14, 29.0.16, 30.0.17, 31.0.14, 32.0.15, 33.0.12, 34.0.7 i 35.0.4 zweryfikowano oba znaczniki zakończenia próby restartu oraz końcowy sukces instalatora. Zastosowano wyłącznie syntetyczne dane SQLite i jednorazowe kontenery. Wynik nie obejmuje aktualizacji wersji aplikacji, przywracania kopii zapasowej ani oceny klinicznej.

## Potwierdzony audyt po restarcie

Przebieg [49581667303](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49581667303) zakończył się sukcesem we wszystkich dziewięciu zadaniach. W dodatkowej próbie restartu na 27.1.11 sprawdzono cztery asercje audytu: zachowanie liczby i rodzaju operacji zapisanych przed restartem, rejestrację odczytu dokumentacji po restarcie oraz dokładnie jeden nowy wpis `medical_read`. Poprzedni przebieg 49563103803 błędnie oczekiwał dwóch operacji już po odczycie dokumentacji, który sam dopisuje zdarzenie audytu. Naprawiono kolejność testu, nie zmieniono działania audytu. Nie należy utożsamiać tego wyniku z pełnym audytem systemowym ani oceną kliniczną.
