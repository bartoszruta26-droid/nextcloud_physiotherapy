# Sprawdzanie odnośników Files

POST /apps/nextcloud_physiotherapy/api/v1/files/resolve

Klient używa sesji Nextcloud i nagłówka requesttoken. Wysyła wyłącznie identyfikatory plików z bieżącej instancji. Przykładowe żądanie JSON

    {"ids":["12","19","12"]}

Serwer przyjmuje od 1 do 50 dodatnich identyfikatorów w zapisie dziesiętnym jako ciągi znaków. Wynik zawiera apiVersion równy 1 oraz items, po jednym obiekcie na unikalny identyfikator w kolejności pierwszego wystąpienia.

Każdy obiekt zawiera id i status. Dla available zwracane są też name, location (SHA-256 ścieżki względnej użytkownika) i version (SHA-256 ETag). Różnice ścieżek mogą zależeć od konta. ETag nie potwierdza integralności zawartości. Status unavailable obejmuje m.in. brak odczytu, brak pliku i niejednoznaczne montowanie. Nie usuwaj automatycznie odnośnika.

Błędy walidacji mają kod HTTP 400, brak sesji w kontrolerze 403, awaria magazynu 503. Warstwa Nextcloud może wcześniej odmówić dostępu. Klient odrzuca odpowiedź z obcymi, brakującymi lub powtórzonymi ID.

API nie tworzy udziałów ani kopii. Uprawnienie do kartoteki nie daje dostępu do plików. Powiązania pozostają w module źródłowym. Patients zachowuje sprawdzanie pojedynczych odnośników również bez głównej aplikacji.
