# Analiza projektów zewnętrznych (GitHub i GitLab)
| Projekt | Licencja / zakres | Zastosowanie |
|---|---|---|
| https://github.com/yuhonas/free-exercise-db | JSON: Unlicense; zdjęcia mają nieustalone prawa | Adapter lokalnego importu JSON; bez obrazów |
| https://github.com/lneugebauer/nextcloud-cookbook | MIT | Wzorzec klienta Android i autoryzacji |
| https://github.com/wger-project/wger | AGPL-3.0+; dane na licencjach CC zależnie od pozycji | Niezależne API po audycie licencji danych; wzorzec katalogu |
| https://gitlab.com/enjoyingfoss/feeel | AGPL-3.0+ | Wzorzec odtwarzacza, minutnika, nie kopiujemy kodu |
| https://gitlab.com/DuarteSantos8/opengym | AGPL-3.0 | Wzorzec edytora planów i filtrów anatomii |
| https://github.com/apnatvar/open-workout | Wymaga audytu kodu i mediów | Wzorzec eksportu, podglądu i linków |
| https://github.com/bcarlson/pwf | Do audytu licencji i specyfikacji | Wymiana programów |
| https://github.com/NateEaton/my-pt-pwa | GPL-3.0+ | Wzorzec trybu rehabilitacji offline |
| https://github.com/vinayaka-112006/physiopath | Do audytu | Wzorzec QR i instrukcji głosowych |
| https://github.com/LibreFitOrg/LibreFit | Do audytu | Wzorzec mobilnego katalogu |
 
Projekt pozostaje MIT. Implementacje w tym repozytorium są własne; nie skopiowano kodu GPL/AGPL. Importer wykorzystuje udokumentowany format Free Exercise DB, nie pobiera obrazów ani nie kontaktuje się z usługą zewnętrzną. Instrukcje z importu wymagają oceny autora przed przekazaniem odbiorcy. Importowane ćwiczenia nie są automatycznie klasyfikowane jako rehabilitacja. Przed przejęciem kodu MIT zachować informacje copyright i licencję; przed użyciem innych licencji oddzielnie zweryfikować obowiązki dystrybucyjne, dane i multimedia. Nie przejmować żadnej dokumentacji medycznej ani historii pacjentów.

## Własne repozytoria — kandydaci do ponownego użycia
- https://github.com/bartoszruta26-droid/mObywatel-2.0 — JSON, Android, Nextcloud, synchronizacja, ustawienia.
- https://github.com/bartoszruta26-droid/biofeedback — Linux/Raspberry Pi, GUI, lokalne dane i dystrybucja.
- https://github.com/bartoszruta26-droid/OfficeCLI — TUI/CLI, eksport.
- https://github.com/bartoszruta26-droid/book-parserX — dokumenty i formaty.
- https://github.com/bartoszruta26-droid/Magic_moodle_course_maker — struktury materiałów edukacyjnych.
Nazwy repozytoriów potwierdzone na liście właściciela. Konkretne pliki i licencje jeszcze do audytu. Rejestr jest trwałą pamięcią projektową: dla każdej integracji dopisać URL, commit/tag, plik, licencję, funkcję i modyfikacje. Nie przenosić sekretów ani danych pacjentów.
