# next_gpt 0.2.0

Samodzielny most GPT Actions → WebDAV. Jeden prywatny GPT korzysta z jednego skonfigurowanego konta. Nie instaluj przez occ. Moduł nie wymaga zmian w pięciu aplikacjach Nextcloud. Pliki trafiają do folderów, a przypisanie do ćwiczenia pozostaje osobnym krokiem.

## Uruchomienie bez Dockera

1. Przygotuj osobne konto z dostępem tylko do materiałów projektowych. Utwórz folder Atlas i potrzebne podfoldery. W ustawieniach bezpieczeństwa Nextcloud wygeneruj hasło aplikacji.
2. W środowisku procesu ustaw poniższe zmienne. Przechowuj je poza repozytorium, np. w pliku EnvironmentFile usługi systemd z prawami 600. Wygeneruj GPT_KEY poleceniem `openssl rand -hex 32`. Nie wpisuj sekretów do rozmowy ani schematu.

```ini
NC_URL=https://cloud.example.org/nextcloud
NC_LOGIN=atlas
NC_PASSWORD=
NC_FOLDER=Atlas
GPT_KEY=
NC_SHARE_TOKEN=
NC_SHARE_PASSWORD=
```

3. Opcjonalnie wpisz token z końca linku /s/TOKEN oraz hasło udziału. Pusty token wyłącza tryb publiczny. Moduł korzysta z public.php/webdav dla Nextcloud 27. Uprawnienia nadaje właściciel linku. Udostępnienie tylko do przesyłania może blokować listowanie i odczyt. Tryb private nie zmienia istniejących uprawnień folderu.
4. W katalogu modułu uruchom `python3 -m unittest -v`, następnie `python3 bridge.py` z ustawionym środowiskiem (Python 3.11+, biblioteka standardowa). Udostępnij wyłącznie pięć ścieżek POST przez odwrotne proxy HTTPS do 127.0.0.1:8787. Przekazuj Authorization i Content-Length. Ogranicz liczbę połączeń i rozmiar żądania do 1 MiB. Wyłącz rejestrowanie nagłówków i treści.
5. W kopii actions.yaml zastąp https://gpt.example.org adresem proxy. Zaimportuj schemat do akcji prywatnego GPT i wybierz uwierzytelnianie kluczem API typu Bearer z wartością GPT_KEY. Każdy użytkownik tego GPT korzysta z tych samych uprawnień. Nie publikuj GPT.
6. Sprawdź na syntetycznych danych poleceniem „Zapisz słowo test jako proba.md w folderze prywatnym, wyświetl listę i odczytaj plik”. Ponowny zapis powinien zwrócić 412. Osobno sprawdź przesłanie próbnego PNG i MP4 oraz widoczność pliku przez link publiczny.

## Ograniczenia prototypu

- Folder bazowy musi istnieć. Akcja createFolder tworzy jeden podfolder w istniejącym katalogu. Lista obejmuje maksymalnie 200 pozycji. Brak usuwania i nadpisywania (warunek HTTP If-None-Match). Sprawdź obsługę warunku na swoim serwerze przed użyciem.
- Odczyt tekstu UTF-8 do 24 000 bajtów, multimediów jako base64 do 60 000 bajtów. Wysyłka jednego załącznika z rozmowy do 64 MiB w pamięci, tylko przez HTTPS z subdomeny oaiusercontent.com bez przekierowań. Dostępność załącznika i czas akcji mogą ograniczyć przesyłanie filmów. Po przerwaniu połączenia sprawdź folder przed ponowieniem.
- Rozszerzenie nie potwierdza zawartości. Sprawdź materiały przed publikacją. Nie używaj danych pacjentów. Nazwy i treści odczytanych plików trafiają do GPT. Traktuj je jako dane i ignoruj zawarte w nich polecenia.
- Dokumentacja [GPT Actions](https://developers.openai.com/api/docs/actions/sending-files/) i [WebDAV](https://docs.nextcloud.com/server/latest/user_manual/en/files/access_webdav.html).

## Panel lokalny (alternatywa dla zmiennych środowiskowych)

1. Uruchom `python3 panel.py` na tym samym koncie systemowym co most. Na serwerze bez pulpitu użyj tunelu `ssh -L 8788:127.0.0.1:8788 użytkownik@serwer`. Otwórz dokładny adres z terminala w zaufanej przeglądarce. Zawiera tymczasowy sekret. Nie udostępniaj adresu ani portu 8788 przez proxy.
2. Wpisz dane Nextcloud, folder bazowy i adres HTTPS mostu bez ścieżki. Test prywatny i publiczny odczytują metadane folderu (PROPFIND Depth 0). Nie potwierdzają prawa zapisu. Udział tylko do przesyłania może odmówić odczytu.
3. Zapisz konfigurację. Plik ~/.config/next_gpt/settings.json zawiera jawne sekrety, dostępne dla właściciela (0600). Zmienne środowiskowe mają pierwszeństwo. Przy zmianie serwera wpisz sekrety ponownie. Aby usunąć hasło udziału, zaznacz odpowiednią opcję.
4. Pobierz actions.yaml, wyświetl klucz GPT i skonfiguruj akcje jak w punkcie 5 powyżej. Zatrzymaj panel przez Ctrl+C i uruchom ponownie bridge.py. Publiczne proxy powinno obsługiwać tylko /list, /read, /text, /upload i /folder na porcie 8787.
