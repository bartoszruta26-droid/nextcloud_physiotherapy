# Next GPT w PHP — uruchomienie testowe

Wariant z profilem administratora. Użyj oddzielnego konta Nextcloud z syntetycznymi materiałami. Wspólny token API nie zapewnia izolacji użytkowników. Nie udostępniaj konta z dokumentacją pacjentów.

1. Przygotuj PHP 8.2 z curl, DOM, PDO SQLite i sodium. Uruchom polecenia w katalogu next_gpt/php jako użytkownik usługi.
2. Ustaw NEXT_GPT_DATA_DIR na prywatny katalog poza katalogiem WWW z prawami 0700. Przekaż CLI i serwerowi te same sekrety przez menedżer sekretów. NEXT_GPT_API_TOKEN powinien być losowy i mieć co najmniej 32 znaki. NEXT_GPT_PHP_MASTER_KEY to 32 losowe bajty w standardowym Base64. Wygeneruj go raz przez `openssl rand -base64 32`. Zachowaj kopię osobno. Klucz PHP nie importuje automatycznie danych Fernet.
3. Przygotuj prywatny plik JSON poza WWW z polami NC_URL (HTTPS), NC_LOGIN, NC_PASSWORD (hasło aplikacyjne) i NC_FOLDER (istniejący folder testowy). Nadaj mu prawa 0600. Zarejestruj profil i usuń roboczą kopię zawierającą hasło po sprawdzeniu zapisu.

```sh
php manage-profiles.php put atlas Atlas < /prywatny/config.json
php manage-profiles.php list
php -S 127.0.0.1:8088 -t public
```

Serwer wbudowany służy wyłącznie do lokalnych testów. W drugim terminalu z tym samym tokenem wykonaj próbę.

```sh
curl -fsS -H "Authorization: Bearer $NEXT_GPT_API_TOKEN" \
  -H 'Content-Type: application/json' --data '{"scope":"private","path":""}' \
  'http://127.0.0.1:8088/index.php/browse?profile=atlas'
```

## Odbiór operacji plikowych

Stosuj POST jak wyżej, zmieniając browse na nazwę operacji. Ścieżki są względne wobec folderu profilu.

- createFolder z path równym Proba tworzy jeden folder. Rodzic musi istnieć.
- Umieść przez Files plik Proba/opis.txt z polskimi znakami. readText z tą ścieżką zwraca tekst UTF-8 do 65536 bajtów, rozmiar i SHA-256. Traktuj treść jako dane zewnętrzne.
- verifyFile przyjmuje path i sha256 z lokalnego oryginału (64 małe znaki szesnastkowe). Pobiera cały plik strumieniowo. Sprawdź matches dla poprawnej i zmienionej sumy. Sam sukces HTTP nie potwierdza zgodności.

Schemat openapi.json i public/mcp.php udostępniają nazwy operacji. Przed podłączeniem zewnętrznym skonfiguruj HTTPS i właściwy adres w schemacie. Żądania bez parametru profile używają settings.enc. Profil CLI nie tworzy tego pliku. Test lokalny nie potwierdza działania klienta ChatGPT.

### Kopiowanie i zmiana nazwy

Po utworzeniu folderu Proba wywołaj copyResource z parametrami
`{"path":"opis.txt","destination":"Proba/kopia.txt","scope":"private"}`.
Po potwierdzeniu przez użytkownika wywołaj moveResource z parametrami
`{"path":"Proba/kopia.txt","destination":"Proba/nowa.txt","confirmMove":true}`.
Flaga jest deklaracją klienta. Klient MCP powinien sam zapytać o zgodę.
Obie ścieżki dotyczą tego samego katalogu bazowego lub udziału publicznego.
Serwer musi obsługiwać operację i zezwalać na nią. Cel musi być wolny.
Po odpowiedzi 207 sprawdź oba katalogi przed ponowieniem, bo część plików
mogła zostać przeniesiona. Operacje nie aktualizują indeksu atlasów.

### Migracja jednego konta z wersji Python

Zatrzymaj starą usługę i zachowaj kopię katalogu wraz z osobną kopią klucza.
Importer PHP wymaga OpenSSL, sodium i PDO SQLite. Pracuje poza WWW,
na zaszyfrowanym settings.json i history.db z prawami 0600.
Katalog źródłowy i rodzic nowego katalogu muszą mieć prawa 0700.
Przekaż przez środowisko CLI stary NEXT_GPT_MASTER_KEY (Fernet) oraz
nowy, niezależny NEXT_GPT_PHP_MASTER_KEY. Nie wpisuj sekretów w polecenie.

```sh
php import-legacy.php "$HOME/.config/next_gpt" "$HOME/.config/next_gpt-php"
```

Cel musi być nowy. Po sukcesie porównaj imported, otherAccount (pominięte
konta lub wyłączone udziały), interrupted oraz unknownSize ze źródłem.
Wpisy bez rozmiaru mają zastępcze 0 bajtów. Identyfikatory otrzymują
osiem zer z lewej. Zachowane są czasy, ścieżki, zakres, stan i postęp.
Błędy HTTP trafiają do failed. Stan interrupted wymaga sprawdzenia celu
przed ponowieniem. Argumenty żądań, linki pobierania, sumy, dane załączników
i stary GPT_KEY nie przechodzą do nowej bazy. SQLite zawiera jawne ścieżki.
Importer wymaga poprawnej konfiguracji prywatnej i istniejącej historii.

Po kontroli ustaw NEXT_GPT_DATA_DIR na nowy katalog, skonfiguruj osobny
NEXT_GPT_API_TOKEN i usuń stary klucz ze środowiska PHP. Sprawdź odczyt
katalogu i historię przed przełączeniem klientów. Po błędzie lub przerwaniu
nie aktywuj katalogu docelowego. Ponów próbę w nowym katalogu.

### Kontrola kopii po publikacji w atlasie

Dla zakresu private Next GPT pobiera cały zapisany plik strumieniowo
po PUT lub po złożeniu filmu. Wymaga to prawa odczytu i dodatkowego
transferu o rozmiarze pliku. Wynik verified oznacza zgodność SHA-256
oraz liczby bajtów. W historii mismatch oznacza rozbieżność, a unverified
oznacza brak potwierdzenia odczytu. Plik może już istnieć. Przed ponowieniem
sprawdź go przez verifyFile z sumą oryginału. Bramka nie usuwa kopii.
Dla public wynik skipped_public oznacza pominięcie odczytu nawet w przypadku
udziału umożliwiającego pobieranie. Stan complete oznacza wtedy wyłącznie
zakończony zapis. Pole sha256 w odpowiedzi zawiera sumę źródła.

### Katalog mediów atlasów w wersji 1

Po zapisaniu prywatnego pliku wywołaj draftMedia. Przykład z fikcyjnymi identyfikatorami

```json
{"path":"Anatomia/Obrazy/test.png","exercise":"ex1","structure":"FMA:1","author":"Autor","license":"CC0"}
```

Wystarczy jeden identyfikator. Każda propozycja tworzy nową rewizję.
W prywatnym katalogu roboczym z odpowiednim media.sqlite ustaw NEXT_GPT_DATA_DIR.
Dla przykładowej rewizji 1 uruchom php review-media.php 1. Sprawdź treść pliku,
wersję ETag, przypisania, autora i licencję. Po akceptacji terapeuty uruchom
php review-media.php 1 SKROT, zastępując SKROT wypisaną sumą metadanych.
Dostęp do CLI należy ograniczyć do uprawnionych osób. Suma nie potwierdza
tożsamości recenzenta. Narzędzie nie sprawdza poprawności nazw ani praw do publikacji.

atlasMedia przyjmuje exercise lub structure. Podanie obu wymaga zgodności obu.
Najnowsza zatwierdzona rewizja zastępuje starszą dla tej samej ścieżki i pary ID.
Katalog sprawdza do 20 wpisów na stronę przez WebDAV. Nawet przy pustym entries
przekazuj next jako after aż do null. unavailable zlicza pominięte pozycje,
w tym błędy sieci. Po zmianie ETag przygotuj nową propozycję.
Klucz indeksu zależy od adresu, zakresu i konta z folderem lub tokenu udziału.
Zmiana samego hasła zachowuje katalog. Przed aktualizacją zatrzymaj stare procesy
i wykonaj kopię katalogu danych. Panel i manage-profiles.php przenoszą stary
indeks przed zmianą hasła. Przy ręcznej wymianie settings.enc najpierw uruchom
searchMedia dla każdego zakresu z dotychczasową konfiguracją. Bez starego hasła
nie można automatycznie przypisać wcześniejszego indeksu do konta.
Konflikt kluczy przerywa migrację bez nadpisywania danych. Zatwierdzenie dotyczy tylko atlasMedia,
nie ogranicza dostępu przez Files ani pozostałe operacje bramki.

### Sprawdzanie kompletności materiałów

Wywołaj mediaCoverage z {"exercise":"ex1"} lub {"structure":"FMA:1"}.
Oba identyfikatory razem zawężają wynik do ich wspólnego przypisania.
Operacja dotyczy prywatnego katalogu. Zwraca states dla text, image, audio,
video i captions. Typ wynika z rozszerzenia. VTT i SRT pozostają w Opisy,
a MP3, WAV, OGG, M4A, OPUS i FLAC trafiają do Audio.

- available oznacza przynajmniej jeden zatwierdzony plik ze zgodnym ETag.
- missing oznacza brak zatwierdzonego przypisania. Szkic może już istnieć.
- changed oznacza zmianę wersji wymagającą ponownej oceny.
- unknown oznacza brak pewnego wyniku. Sprawdź dostęp przed tworzeniem kopii.

Limit wynosi 500 przypisań i 20 zapytań WebDAV. Pole checked liczy zapytania,
a truncated sygnalizuje ograniczenie kontroli. Wynik nie ocenia treści,
kompletności faz ćwiczenia ani jakości nagrania.

### Dostęp wielu klientów HTTP i MCP

Zmiana zgodności. Wspólny NEXT_GPT_API_TOKEN działa wyłącznie bez parametru
profile na domyślnym settings.enc. Przed aktualizacją klientów korzystających
z profili skonfiguruj NEXT_GPT_CLIENTS w środowisku obu punktów wejścia.
Ustawienie tej zmiennej wyłącza wspólny token. Przykładowa struktura JSON

```json
{"SHA256_TOKENU":{"profile":"atlas","rights":["catalog"]}}
```

Dla każdego klienta wygeneruj osobny token przez php -r 'echo bin2hex(random_bytes(32));'
i zastąp klucz przykładu małymi cyframi szesnastkowymi SHA-256 tekstu tokenu
bez końcowego znaku nowej linii. Klient przesyła oryginał jako Bearer przez HTTPS.
Profil musi istnieć w profiles.enc. Serwer wybiera go z konfiguracji.
Usuń wpis i przeładuj środowisko PHP, aby odwołać token.

- catalog udostępnia atlasMedia i mediaCoverage.
- read pozwala czytać pliki, przeglądać i odświeżać indeks.
- write tworzy foldery i wysyła materiały, także do kolejek.
- history udostępnia historię i statusy całego profilu.
- draft pozwala proponować metadane.
- Kopiowanie wymaga read i write. Przenoszenie wymaga dodatkowo move.

Granica dostępu to profil wraz z jego folderem i skonfigurowanym udziałem
publicznym. Klienci tego samego profilu współdzielą dane. Nie używaj ponownie
identyfikatora profilu dla innego właściciela. Dla atlasów wydziel konto
edukacyjne bez dokumentacji pacjentów. Tokeny nie realizują logowania OAuth.

### Połączenie z obiema aplikacjami atlasów

W config/config.php serwera Nextcloud dodaj wpis

```php
'next_gpt_atlas' => [
    'url' => 'https://bridge.example.org/index.php/atlasMedia',
    'token' => getenv('ATLAS_CATALOG_TOKEN'),
    'folder' => 'Biblioteka edukacyjna',
],
```

Użyj osobnego tokenu z prawem catalog. Adres HTTPS musi być dostępny
z Nextcloud bez przekierowań. Folder w Plikach odbiorcy musi odpowiadać
katalogowi bazowemu profilu Next GPT. Udostępnij wyłącznie materiały edukacyjne.
Zatwierdzenie wpisu nie nadaje praw w Plikach. Odbiorcy udziału mogą też
przeglądać folder poza atlasem.

W draftMedia podaj exercise zgodne z ID ćwiczenia lub structure zgodne
z kluczem MuscleLinks::LABELS. Po zatwierdzeniu otwórz „Materiały z Nextcloud”.
Sprawdź na dwóch kontach, czy link otwiera plik z prawidłowym autorem
i licencją oraz czy po cofnięciu udziału znika po odświeżeniu.
Zmiana ETag wymaga nowej akceptacji. Link prowadzi do bieżącej wersji
w Plikach. Struktury bez klucza mięśnia nie mają jeszcze przycisku.

### Tożsamość plików w atlasach

Nowe propozycje zapamiętują oc:fileid, jeśli serwer je zwraca. Obie aplikacje
muszą korzystać z tej samej instancji Nextcloud co profil. Po zmianie nazwy
przez moveResource lokalizacja aktualizuje się automatycznie. Po zmianie
w Plikach uruchom indexMedia dla folderu docelowego. Akceptacja pozostaje
ważna przy zgodności ID, ETag, folderu i rozszerzenia. Po zmianie kategorii
lub wersji przygotuj nową propozycję. Stare wpisy bez ID działają według
ścieżki i ETag do czasu ponownego zgłoszenia i zatwierdzenia materiału.
Przed aktualizacją wykonaj kopię media.sqlite. Migracja dodaje kolumnę
fileId oraz tabelę atlas_locations podczas otwarcia indeksu.

### Załączniki GPT Actions w PHP

Ustaw adres HTTPS w openapi.json. Nadaj klientowi prawo write w NEXT_GPT_CLIENTS.
Profil przypisany do tokenu jest wybierany automatycznie. Sam NEXT_GPT_API_TOKEN
obsługuje wyłącznie settings.enc bez parametru profile.

Wybierz upload dla bezpośredniego zapisu albo enqueueBinary dla kolejki profilu.
Przekaż atlas (Anatomia lub Ćwiczenia), name z rozszerzeniem źródła, scope
(private domyślnie lub public) i dokładnie jeden identyfikator openaiFileIdRefs.
Bramka oczekuje po rozwinięciu przez Actions obiektu z name i download_link.
Nie zapisuj podpisanego adresu w logach żądań. MCP nie oferuje tych dwóch akcji.

PHP pobiera plik przed zwróceniem odpowiedzi, także dla kolejki. Pobieranie trwa
maksymalnie 120 s. Limit wynosi 1 MiB dla tekstu i napisów, 32 MiB dla obrazów
i dźwięku oraz 256 MiB dla filmów. Zapewnij miejsce na plik tymczasowy i kopię
kolejki. Identyfikator kolejki potwierdza przyjęcie zadania. Sprawdź binaryStatus
z uprawnieniem history i zweryfikuj wynik w Files. Po wygaśnięciu adresu potrzebny
jest nowy załącznik. Test test_action_attachment.php używa symulowanego pobierania.
Odbiór wymaga osobnego testu z rzeczywistym klientem Actions i Nextcloud.

### Lokalny panel administracyjny PHP

W katalogu next_gpt/php użyj tego samego prywatnego NEXT_GPT_DATA_DIR i klucza
NEXT_GPT_PHP_MASTER_KEY co bramka. Ustaw osobny NEXT_GPT_ADMIN_KEY z menedżera
sekretów (np. 32 losowe bajty zapisane szesnastkowo). Uruchom osobny proces
`php -S 127.0.0.1:8091 -t admin`. Otwórz http://127.0.0.1:8091/ na tej samej
maszynie, wpisz admin i klucz panelu. Nie wystawiaj portu przez publiczny proxy.
Po pracy zatrzymaj proces i zamknij prywatne okno przeglądarki.

Utwórz profil o unikatowym ID. Dla konta podaj login, istniejący folder i hasło
aplikacyjne. Dla udziału podaj token i opcjonalnie hasło. Zmiana hasła w panelu
aktualizuje lokalną kopię po zmianie w Nextcloud. Sprawdź połączenie dla każdego
źródła osobno. Historia obejmuje cały profil. Dla innego konta lub folderu
utwórz nowy profil. Nie modyfikuj profili jednocześnie przez CLI i panel.

Panel obsługuje profiles.enc. Nie modyfikuje settings.enc ani NEXT_GPT_CLIENTS.
Przydziel uprawnienia klientom osobno. Eksport OpenAPI przyjmuje bazowy adres
HTTPS bramki bez index.php. Panel nie wyświetla kluczy GPT. Miniatury i ponawianie
historycznych transferów z panelu Python pozostają poza tym zakresem.
Test lokalny `php test_admin_http.php` wymaga wolnego portu 8091, proc_open i curl.

### Edycja prywatnego dokumentu przez HTTP lub MCP

Dla profilu w NEXT_GPT_CLIENTS nadaj łącznie read, write i edit. Wspólny token
nie obsługuje updateText. Najpierw wykonaj readText i zachowaj etag wraz z
cudzysłowami. Jeśli brakuje silnego ETag, edycja pozostaje niedostępna.
Po uzyskaniu potwierdzenia wyślij do updateText pola path, etag, baseSha256 (sha256 z readText), text i confirm
równe true. Pole text zastępuje cały dokument, również gdy jest pustym ciągiem.
Obsługiwane są TXT, MD, JSON, CSV, SRT i VTT do 65 536 bajtów UTF-8.

Sprawdź treść odpowiedzi także przy HTTP 200. Przy version_conflict pobierz plik
ponownie i porównaj zmiany przed kolejnym potwierdzeniem. Gdy updated jest true
i verification ma wartość unconfirmed, zapis został przyjęty, ale zawartość wymaga
sprawdzenia. Nie ponawiaj zapisu automatycznie. Po zmianie ETag zgłoś nowy szkic
do zatwierdzenia w katalogu atlasów.

Bramka sprawdza skrót przed PUT i wysyła If-Match. Nie jest to blokada pliku.
Jeżeli serwer powtórzy ETag, zmiana między ostatnim GET i PUT może pozostać
niewykryta. Unikaj równoczesnej edycji tego samego pliku przez wielu klientów.

### Odzyskiwanie publikacji z panelu

Wybierz profil, kolejkę tekstów lub multimediów i „Odzyskaj transfery”.
Lista zawiera zadania uncertain. Po awarii najpierw uruchom ponownie proces
obsługi kolejki. Dla tekstu proces rozpoznaje przerwane zadanie po wygaśnięciu
godzinnej dzierżawy. Sprawdź, czy poprzedni proces rzeczywiście zakończył pracę.

„Sprawdź i rozlicz zgodną kopię” porównuje liczbę bajtów i SHA-256 z Files.
Zgodna kopia kończy zadanie bez zapisu i pozwala usunąć zgodny plik tymczasowy.
Przy braku pliku zaznacz potwierdzenie i wybierz „Sprawdź i ponów”. Tylko HTTP
404 przy kolejnym sprawdzeniu pozwala przywrócić zadanie do kolejki. Proces
wysyła plik od początku. Konflikt, brak dostępu lub uszkodzenie lokalnej kopii
blokują ponowienie. Udziały publiczne wymagają ręcznej kontroli.

Użyj nowego ID profilu po zmianie serwera, konta, folderu lub tokenu udziału.
Odzyskiwanie obejmuje kolejki PHP, bez historycznych transferów z Pythona
i bez jednorazowych wysyłek poza kolejką.

## Wymiana klucza poświadczeń PHP

1. Zatrzymaj bramkę, panel i procesy kolejki. Nie uruchamiaj równolegle importu ani edycji profili. Zrób kopię katalogu danych i zachowaj dotychczasowy klucz osobno.
2. Jako użytkownik usługi ustaw NEXT_GPT_DATA_DIR i dotychczasowy NEXT_GPT_PHP_MASTER_KEY. Przekaż niezależny nowy klucz przez NEXT_GPT_PHP_NEW_MASTER_KEY wyłącznie do CLI. Oba klucze to po 32 losowe bajty w standardowym Base64.
3. Uruchom `php rotate-key.php check`. Sprawdź, czy suma obu liczników odpowiada liczbie oczekiwanych plików profiles.enc i settings.enc. Kontrola może utworzyć profiles.lock. Brak obu plików lub błąd uwierzytelnienia zatrzymuje operację.
4. Uruchom `php rotate-key.php apply`, następnie ponownie `php rotate-key.php check`. Wymagany wynik to pending równe zero. Każdy plik jest zastępowany atomowo osobno. Po przerwaniu pozostaw usługę wyłączoną i powtórz apply z tą samą parą kluczy. Aby wycofać zmianę, odwróć role kluczy i powtórz kontrolę oraz zapis.
5. Ustaw docelowy klucz jako NEXT_GPT_PHP_MASTER_KEY we wszystkich procesach. Usuń zmienną pomocniczą. Sprawdź `php manage-profiles.php list` dla instalacji z profilami, uruchom usługę i sprawdź odczyt testowy. Zachowaj stary klucz oddzielnie do czasu wygaśnięcia kopii zapasowych.

Operacja nie zmienia haseł aplikacyjnych, tokenów klientów, klucza panelu ani plików Fernet. Nie szyfruje baz SQLite i plików kolejki.

## Ograniczenia klienta REST i MCP

Przykładowa wartość wpisu pod skrótem SHA-256 tokenu w NEXT_GPT_CLIENTS
```json
{"profile":"atlas","rights":["read","write"],"scopes":["private"],"expiresAt":1800000000}
```
Ustaw własny termin expiresAt jako całkowitą liczbę sekund Unix. Od tego momentu nowe żądania są odrzucane. Brak terminu oznacza dostęp bezterminowy. Cofnięcie dostępu nie anuluje wcześniej przyjętych prac.

Lista scopes dopuszcza private (folder NC_FOLDER profilu) i public (udział profilu). Dla zgodności wcześniejsze wpisy bez scopes zachowują oba zakresy. Pusta lista jest błędem. Klient wyłącznie publiczny musi jawnie wskazać public, ponieważ domyślny zakres to private. Każdy element enqueueBatch wymaga własnego dozwolonego zakresu. Jeden niedozwolony element blokuje cały pakiet.

Historia i statusy kolejek obejmują cały profil, więc są niedostępne dla klientów z jednym zakresem. Katalog atlasów, szkice i edycja dokumentów wymagają zakresu prywatnego. Dla różnych katalogów i użytkowników stosuj oddzielne profile oraz konta z odpowiednimi prawami w Nextcloud. Aby ograniczyć dostęp w obrębie profilu, dodaj folders.

### Podkatalogi klienta

Przykładowy wpis w NEXT_GPT_CLIENTS dla klienta z dostępem do opisów i odczytem źródeł

```json
{
  "profile": "atlas",
  "rights": ["read", "write"],
  "scopes": ["private"],
  "folders": {
    "private": {
      "read": ["Anatomia/Opisy", "Źródła"],
      "write": ["Anatomia/Opisy"]
    }
  }
}
```

Ścieżki podawaj względem NC_FOLDER lub korzenia udziału public, bez początkowego i końcowego ukośnika. Dozwolone są całe poddrzewa. Wielkość liter ma znaczenie. Pominięcie folders zachowuje dotychczasowe prawa. Przy włączonym folders brak reguły oznacza odmowę. Reguła nie nadaje uprawnień wykraczających poza rights i scopes.

Podaj path także przy przeglądaniu. Dla samego korzenia reguły odczytu dostępne są browse i metadata. Kopiowanie wymaga odczytu źródła i zapisu celu. Przenoszenie dodatkowo wymaga zapisu źródła. Edycja wymaga odczytu i zapisu oraz edit. Publikacja sprawdza wynik AtlasCatalog::plan dla każdego pliku przed przyjęciem zadania. Usługa może utworzyć brakujące katalogi nadrzędne na drodze do dozwolonego pliku i odczytać go do weryfikacji zapisu.

Historia, statusy, wyszukiwanie w indeksie, indeksowanie, szkice i zbiorcze zapytania katalogowe są wyłączone przy folders. Reguły dotyczą ścieżek, więc zmiana zawartości dozwolonego folderu zmienia dostępne dane. Oddziel dokumentację medyczną przez niezależne konta i profile.

### Spójne pobieranie wielu stron atlasMedia

Przez REST lub MCP zacznij od `{"exercise":"ex1","setVersion":"latest"}`.
Zachowaj zwrócony setVersion. Na kolejnych stronach wysyłaj ten sam filtr,
ten sam skrót i after równy poprzedniemu next. Jeśli restart jest true,
odrzuć wszystkie zebrane strony i pobierz zestaw od początku. Ogranicz liczbę
ponowień. Przy next równym null i restart równym false zakończ odczyt.
Jeżeli którakolwiek strona zgłosiła unavailable, traktuj wynik jako niepełny.
Po odmowie dostępu nie pokazuj starego wpisu z pamięci podręcznej.

Skrót SHA-256 identyfikuje stan zatwierdzonego indeksu dla wybranego profilu
docelowego i filtrów. Obejmuje rewizje, przypisania, ETag, autorów, licencje
i rozpoznane ścieżki. Nie archiwizuje plików. Zmiany w WebDAV poza indeksem
mogą wpływać na dostępność bez zmiany skrótu. Bramka weryfikuje pliki
na każdej stronie. Tryb wersjonowany odczytuje wszystkie pasujące rekordy
indeksu strumieniowo na każdą stronę. Pominięcie setVersion zachowuje
dotychczasową paginację bez gwarancji spójności między stronami.

### Aktualizacja klientów atlasów

Najpierw zaktualizuj bramkę z obsługą setVersion, następnie oba atlasy.
Po zmianie skryptów odśwież pamięć podręczną przeglądarki. Nowy interfejs
wymaga wersjonowanych odpowiedzi. Starsza bramka zwróci niepełny kontrakt
i atlas przerwie pobieranie. Starsi klienci mogą nadal pominąć setVersion.

Przy pobieraniu kolejnej strony zmiana zestawu usuwa wyświetlone odnośniki
i powoduje jedną próbę odczytu od początku. Po ostatniej stronie przycisk
„Odśwież materiały” uruchamia nowy odczyt. Brak cyklicznej synchronizacji
w tle. Test interfejsów uruchom z katalogu głównego repozytorium poleceniem
`node next_gpt/php/test_atlas_consumers.cjs`.
