# Architektura wieloplatformowa
Nextcloud 27.1.x (27.1.11) i nowsze. JSON schemaVersion 1 przechowuje exercises i plans. Lokalny JSON jest źródłem trwałym; indeks SQLite :memory: jest odbudowywalny. Blokada flock między zapisującymi procesami, odczyt aktualnego JSON przed modyfikacją, plik tymczasowy w tym samym katalogu, fsync i rename. Nie używać lokalnej bazy SQLite na dysku. Online plugin korzysta z OCP IDBConnection. Docelowa synchronizacja: stabilne identyfikatory, revision/ETag, operacje idempotentne, kolejka offline, tombstones, osobna przestrzeń konta i ręczne rozstrzyganie konfliktu; bez ślepego last-write-wins. JSON WebDAV jako kopia/transfer, nie obejście ACL pluginu.
 
## Interfejsy
- Nextcloud: aplikacja, autoryzacja sesyjna, katalog, konspekty i docelowo udostępnianie migawkami.
- TUI i Linux GUI: wspólny rdzeń C++17 (SQLite C API, nlohmann/json), TUI/CLI i GTK3 GUI; WebUI istnieje wyłącznie jako natywny interfejs Nextcloud. Bez Pythona.
- Android: osobne warianty administrator/odbiorca, JSON w prywatnym katalogu aplikacji, SQLite w RAM; logowanie Nextcloud Login Flow v2, app password w Keystore; serwer sprawdza uprawnienia.
- Odbiorca może odczytywać udostępnione materiały, nie edytować katalogu autora. Bez historii ćwiczeń i kartotek.
## Następne etapy
Atlas anatomii, tagi, import/eksport, odtwarzacz interwałowy, multimedia Nextcloud Files, linki odwoływalne, synchronizacja, pakiety Linux i APK. Zgodność potwierdzić na izolowanej instalacji NC27.1.11; starszy serwer nie powinien być udostępniany publicznie bez oceny ryzyka.

## Budowanie
CMake, C++17, SQLite, nlohmann/json i opcjonalnie GTK3; skrypty Bash. Android Kotlin/Gradle; serwer Nextcloud PHP 8.1+. Nie wprowadzać zależności wykonawczych ani testowych od Pythona.

## Trzy aplikacje
Physiotherapy zachowuje obecny identyfikator i ścieżki; Patients i DICOM Plus mają własne katalogi pod apps/. Każda ma niezależne cykle migracji i włączania, nie uzyskuje automatycznie dostępu do danych pozostałych. Dane lokalne JSON/SQLite dotyczą tylko biblioteki ćwiczeń. Patients: grupa physio-clinicians i właściciel, opt-in, audyt, brak publicznych API i cache offline. DICOM: grupa physio-imaging dla dostępu do aplikacji; docelowo każdorazowe ACL pliku Nextcloud i uprawnienia do badania. Nie wysyłać obrazów na zewnętrzne CDN. Nie łączyć automatycznie DICOM PatientID z kartoteką. Przyszłe powiązania mają wymagać jawnej akcji, weryfikacji tożsamości i uprawnień obu modułów. 
