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
