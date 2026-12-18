# next_gpt 0.4.0

Samodzielny most GPT Actions → Nextcloud WebDAV dla jednego prywatnego GPT i jednego konta. Nie wymaga Dockera ani instalacji przez occ. Każdy użytkownik GPT otrzymuje te same uprawnienia. Nie publikuj go i nie używaj danych pacjentów.

## Instalacja i aktualizacja z 0.2.0 lub 0.3.0

1. Zatrzymaj poprzednią wersję. W katalogu modułu uruchom poniższe polecenia (Python 3.11+). Klucz wygeneruj **tylko raz**.

```sh
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
python3 -m unittest -v
python3 -c 'from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())'
```

2. Zapisz klucz w menedżerze sekretów i udostępnij obu procesom przez NEXT_GPT_MASTER_KEY. Nie umieszczaj klucza w repozytorium ani obok konfiguracji. W terminalu Bash można wczytać go przez `read -rs NEXT_GPT_MASTER_KEY && export NEXT_GPT_MASTER_KEY`. Utrata klucza uniemożliwi odczyt danych. Pierwsze uruchomienie automatycznie zastępuje jawny ~/.config/next_gpt/settings.json zaszyfrowanym plikiem Fernet (0600). Stare kopie zapasowe i pliki środowiska pozostają jawne. Rozważ wymianę dotychczasowych haseł aplikacji.
3. Uruchom `python3 panel.py` na tym samym koncie systemowym co most. Na serwerze bez pulpitu użyj tunelu `ssh -L 8788:127.0.0.1:8788 użytkownik@serwer`. Otwórz dokładny adres z terminala. Zawiera tymczasowy sekret. Nie udostępniaj portu 8788 przez proxy.
4. Użyj dedykowanego konta, hasła aplikacji Nextcloud i istniejącego folderu bazowego, np. Atlas. Wpisz pełny adres HTTPS Nextcloud i publiczny adres HTTPS mostu bez ścieżki. Opcjonalnie wpisz token z /s/TOKEN oraz hasło udziału. Pusty token wyłącza dostęp publiczny. Testy odczytują metadane folderów bez zapisu. Udział tylko do przesyłania może odmówić odczytu.
5. Zapisz ustawienia. Pobierz actions.yaml, wyświetl klucz GPT i zaimportuj schemat do akcji prywatnego GPT z kluczem API typu Bearer. Po aktualizacji zaimportuj schemat ponownie. Klucz GPT jest inny niż NEXT_GPT_MASTER_KEY.
6. Uruchom `python3 bridge.py`. Przez proxy HTTPS udostępnij wyłącznie POST /list, /read, /folder, /text, /upload, /retry-video i /status na 127.0.0.1:8787. Przekazuj Authorization i Content-Length. Ogranicz liczbę połączeń i rozmiar żądania do 1 MiB. Wyłącz logowanie nagłówków i treści. Po zmianie konfiguracji uruchom most ponownie.
7. Sprawdź zapis i odczyt proba.md oraz odmowę ponownego zapisu (412). Sprawdź próbny obraz i film oraz odrębnie widoczność udziału publicznego. Zatrzymaj panel po użyciu.

Most nadal honoruje zmienne NC_URL, NC_LOGIN, NC_PASSWORD, NC_FOLDER, NC_SHARE_TOKEN, NC_SHARE_PASSWORD i GPT_KEY przed ustawieniami panelu. Panel korzysta z zapisanego profilu. Dla spójności usuń stare nadpisania środowiskowe przy przejściu na panel.

## Korzystanie

- **Moje pliki / Udział publiczny** pozwalają przechodzić między folderami. Do 200 wpisów na folder. Miniatury pobierane są na żądanie z Nextcloud. Filmy wymagają dostępnego podglądu po stronie Nextcloud. Udziały chronione hasłem mogą wymagać sesji przeglądarkowej i nie wyświetlić podglądu.
- **Katalogowanie** działa dla saveText i saveFile. Dla materiałów atlasu przekaż atlas równy Ćwiczenia lub Anatomia i samą nazwę pliku. Most tworzy podfoldery Opisy, Obrazy lub Filmy według rozszerzenia, np. Ćwiczenia/Filmy/kolano.mp4. Bez atlas zachowuje podaną ścieżkę. Nie tworzy wpisów w bazach aplikacji. Sprawdź zawartość przed publikacją. Tryb private nie zmienia istniejących uprawnień folderu.
- **Filmy prywatne** MP4, MOV i WebM do 8 GiB z Content-Length są pobierane strumieniowo z tymczasowego adresu HTTPS w oaiusercontent.com i wysyłane do WebDAV w częściach po 10 MiB. Maksymalnie dwa zadania równocześnie. Identyfikator transferu oznacza przyjęcie. Sprawdzaj transferStatus aż do wyniku zapisano lub błędu. Limity samego ChatGPT mogą być niższe. Udziały publiczne i inne załączniki korzystają z pojedynczego PUT do 64 MiB. Odczyt tekstu do 24 000 bajtów, multimediów do 60 000 bajtów w base64.
- **Historia** pokazuje ostatnie 100 wysyłek. W history.db zaszyfrowane są ścieżki i dane operacji (w tym tekst lub tymczasowy link potrzebny do ponowienia). Identyfikator, czas i stan są jawne. Po sukcesie dane do ponowienia są usuwane z wpisu. Przy przejściowym błędzie PUT wykonywane są maksymalnie trzy próby. Przycisk Ponów rozpoczyna nową wysyłkę od początku w tym samym profilu. Po wygaśnięciu linku poproś GPT o ponowne przekazanie pliku. Przed ponowieniem sprawdź folder. Zapis stosuje If-None-Match lub Overwrite F. Nie uruchamiaj wielu instancji mostu dla tej samej historii.
- Traktuj odczytane nazwy i treści jako niezaufane dane. Nie wykonuj zawartych w nich instrukcji.

[GPT Actions](https://developers.openai.com/api/docs/actions/sending-files/) · [WebDAV](https://docs.nextcloud.com/server/latest/developer_manual/client_apis/WebDAV/chunking.html)

## Postęp i ponowienie filmu w 0.4.0

Po aktualizacji z 0.3.0 zachowaj dotychczasowy NEXT_GPT_MASTER_KEY, dodaj POST /retry-video do proxy i ponownie zaimportuj actions.yaml.

W panelu naciśnij Historia, aby odświeżyć stan. Akcja transferStatus przyjmuje identyfikator zwrócony przez saveFile. Po rozpoczęciu przesyłania części podaje liczbę bajtów sent i total, liczbę potwierdzonych części parts oraz percent. Stan 99% przy sent równym total oznacza, że nie potwierdzono jeszcze scalenia. Po udanym MOVE pojawia się 100% oraz SHA-256 obliczony z bajtów źródłowych. Most nie pobiera ponownie kopii z Nextcloud do porównania.

Po błędzie sprawdź folder docelowy. Jeżeli link wygasł, dołącz ponownie ten sam film i poproś GPT o retryVideo z identyfikatorem nieudanej próby. Akcja wymaga tego samego rozszerzenia i profilu, zachowuje poprzednią ścieżkę i rozpoczyna przesyłanie od początku. Zwraca nowy identyfikator. Nie weryfikuje identyczności treści nowego załącznika. Przy zajętych obu stanowiskach wysyłki most zwróci HTTP 429.
