# Sprawdzanie odnośników Files

POST /apps/nextcloud_physiotherapy/api/v1/files/resolve

Klient używa sesji Nextcloud i nagłówka requesttoken. Wysyła wyłącznie identyfikatory plików z bieżącej instancji. Przykładowe żądanie JSON

    {"ids":["12","19","12"]}

Serwer przyjmuje od 1 do 50 dodatnich identyfikatorów w zapisie dziesiętnym jako ciągi znaków. Wynik zawiera apiVersion równy 1 oraz items, po jednym obiekcie na unikalny identyfikator w kolejności pierwszego wystąpienia.

Każdy obiekt zawiera id i status. Dla available zwracane są też name, location (SHA-256 ścieżki względnej użytkownika) i version (SHA-256 ETag). Różnice ścieżek mogą zależeć od konta. ETag nie potwierdza integralności zawartości. Status unavailable obejmuje m.in. brak odczytu, brak pliku i niejednoznaczne montowanie. Nie usuwaj automatycznie odnośnika.

Błędy walidacji mają kod HTTP 400, brak sesji w kontrolerze 403, awaria magazynu 503. Warstwa Nextcloud może wcześniej odmówić dostępu. Klient odrzuca odpowiedź z obcymi, brakującymi lub powtórzonymi ID.

API nie tworzy udziałów ani kopii. Uprawnienie do kartoteki nie daje dostępu do plików. Powiązania pozostają w module źródłowym. Patients zachowuje sprawdzanie pojedynczych odnośników również bez głównej aplikacji.

## Prywatny rejestr odnośników

POST /apps/nextcloud_physiotherapy/api/v1/files/registry używa tych samych zabezpieczeń sesji i CSRF. Grupa module przyjmuje physiotherapy, patients, exercise, anatomy, dicom lub next_gpt. Jest etykietą użytkownika, nie dowodem pochodzenia ani uprawnieniem do kartoteki.

- {"module":"patients","operation":"remember","id":"12"} zapisuje albo zastępuje dwa znaczniki po sprawdzeniu dostępu.
- {"module":"patients","operation":"list","after":""} zwraca items oraz next (kolejne after albo null). Strony zawierają do 25 odniesień według rosnących ID. Dostępne pliki mają locationChanged i versionChanged.
- {"module":"patients","operation":"forget","id":"12"} usuwa wyłącznie powiązanie, również po utracie dostępu do pliku.

Każdy wpis ma osobny klucz preferencji Nextcloud. Lista wymaga odczytu kluczy konta, dlatego ten wariant jest przeznaczony do ręcznego katalogowania. Oba atlasy umożliwiają dodanie zestawu po przeglądzie zatwierdzonych materiałów. Użytkownik uruchamia import przyciskiem. Zmiana wersji lub zestawu identyfikatorów podczas ponownego odczytu przerywa operację przed zapisem.

Przykład żądania do registry

    {"module":"anatomy","operation":"include","ids":["12","19"]}

Do 50 ID na żądanie. Pole items zawiera id i status added, unchanged, changed albo unavailable. Kolejne importy zachowują poprzednie znaczniki. Zaktualizuj je w panelu rejestru po sprawdzeniu zmian. Import nie jest transakcją. Przerwanie nie cofa wcześniejszych zapisów. Brak pliku w kolejnym zestawie nie powoduje automatycznego usunięcia odnośnika.
