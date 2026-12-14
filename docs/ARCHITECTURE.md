# Architektura wieloplatformowa
Nextcloud 27.1.x (27.1.11) i nowsze. JSON schemaVersion 1 przechowuje exercises i plans. Lokalny JSON jest źródłem trwałym; indeks SQLite :memory: jest odbudowywalny. Jedyny proces zapisujący, plik tymczasowy w tym samym katalogu, fsync i os.replace. Nie używać lokalnej bazy SQLite na dysku. Online plugin korzysta z OCP IDBConnection. Docelowa synchronizacja: stabilne identyfikatory, revision/ETag, operacje idempotentne, kolejka offline, tombstones, osobna przestrzeń konta i ręczne rozstrzyganie konfliktu; bez ślepego last-write-wins. JSON WebDAV jako kopia/transfer, nie obejście ACL pluginu.
 
## Interfejsy
- Nextcloud: aplikacja, autoryzacja sesyjna, katalog, konspekty i docelowo udostępnianie migawkami.
- TUI, Linux GUI, lokalne WebUI: wspólny Python core; WebUI lokalne tylko odczyt.
- Android: osobne warianty administrator/odbiorca, JSON w prywatnym katalogu aplikacji, SQLite w RAM; logowanie Nextcloud Login Flow v2, app password w Keystore; serwer sprawdza uprawnienia.
- Odbiorca może odczytywać udostępnione materiały, nie edytować katalogu autora. Bez historii ćwiczeń i kartotek.
## Następne etapy
Atlas anatomii, tagi, import/eksport, odtwarzacz interwałowy, multimedia Nextcloud Files, linki odwoływalne, synchronizacja, pakiety Linux i APK. Zgodność potwierdzić na izolowanej instalacji NC27.1.11; starszy serwer nie powinien być udostępniany publicznie bez oceny ryzyka.
