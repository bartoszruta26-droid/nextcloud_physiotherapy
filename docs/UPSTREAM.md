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

## Moduły Patients i DICOM Plus — źródła 0.5
- https://github.com/nextcloud/health — prywatny dziennik zdrowia; model izolacji konta i wersjonowane API (README main, blob a1fea11c027a0fc38acce093c4da91799db8f3e0); nie przenosić kodu bez audytu, wersja v3 nie jest założeniem zgodności NC27.
- https://docs.gnuhealth.org/his/features.html — model demografii i kartoteki; GPLv3+; tylko wzorzec, bez zależności wykonawczej.
- https://github.com/ayselafsar/dicomviewer/tree/v1.2.5 — AGPLv3+, wydanie dla NC27, appinfo/info.xml blob 8cf15299741cea03626687e2ef358fb702217682; przyszły fork lub adapter, zachować prawa i odpowiadające źródła.
- https://github.com/cornerstonejs/cornerstone3D — MIT, docelowy silnik 2D/3D; dobrać wersję i sprawdzić kodeki.
- https://github.com/OHIF/Viewers — referencja funkcji DICOMweb, MPR, układów; audyt wersji i zależności.
- https://github.com/cornerstonejs/dicomParser — parser DICOM Part 10; pin wersji i zachowanie LICENSE.
- https://www.radiantviewer.com/dicom-viewer-manual/radiant_dicom_viewer_features.html — wyłącznie wymagania funkcjonalne, produkt zamknięty.
- https://github.com/bartoszruta26-droid/biofeedback/blob/main/README.md (blob 76317cdf4100840eecaa5b79d108c173443643c2) — C++17/Qt5/Raspberry Pi, licencja nieokreślona wg README.
- https://github.com/bartoszruta26-droid/mObywatel-2.0/blob/main/README.md (blob 622bf7ecd7308a5bd7f6c93388a565ae528c8bc9) — EUPL-1.2; nie przenosić bez oceny zgodności.
Nowy kod własny MIT; brak bezpośrednio skopiowanego kodu GPL/AGPL/EUPL. Odrębne moduły i dokumentacja licencji przed ewentualnym forkiem.

### Dodatkowe źródło wskazane przez właściciela
- https://github.com/harsh1d/Radiant-Dicom-viewer — niezależny projekt o nazwie RadiAnt DICOM Viewer, README blob 69c2b06cb274198d4aed7464952a3959d48acc4a, LICENSE MIT blob 40971c566a73f59ff182ba4bfcf944d3e7c353b3. Wymaga Pythona 3.8+ według README. Zakres deklarowany: okna, ROI, kąty, synchronizacja, rekonstrukcje, fuzja i eksport. Nie potwierdzono tożsamości z oficjalnym produktem Medixant ani kompletności implementacji. Referencja funkcji; kod może być analizowany i portowany do dozwolonych języków po audycie plików i licencji; nie przenosić Pythona, znaków towarowych ani danych.
- https://www.radiantviewer.com/products/dicom-viewer-manual/radiant_dicom_viewer_features.html — oficjalny opis funkcji RadiAnt, punkt odniesienia do macierzy akceptacji; nie źródło kodu.
- https://www.npmjs.com/package/dicom-parser — lokalna zależność 1.8.21, zachować LICENSE przy pakowaniu.

### QR konspektów
Bezpośrednio włączony plik `js/qrcode-vendor.js`: https://github.com/kazuhikoarase/qrcode-generator/blob/83b7e8fe3fddd3b0368dbafd6ce56995bd25e3c8/js/dist/qrcode.js (blob df13f829bf41f36b82f0ed85751ed3b4c39cfeb8). Licencja MIT z tego samego commitu, zachowana w `js/qrcode-LICENSE.txt` (blob 150770c0fc2994865ccdbef6662735cc083e780d). Lokalny wrapper nie wysyła adresów do zewnętrznego serwisu. Test matrycy nie jest testem odczytu aparatem.

### Biofeedback — statystyki ROI
Źródło: https://github.com/bartoszruta26-droid/biofeedback/blob/3af2bc9b1893cfc99618b2a9071700add1985e3a/src/formulas.cpp (blob 80e2a88db39a8094aca34c1a68a5ebc46d43d070), metoda calculateStdDev. Adaptacja C++ → JS w `apps/nextcloud_dicomplus/js/roi-statistics.js`, nie bezpośrednia kopia całego modułu. Wersja źródłowa Apache-2.0; zachowano tekst licencji z tego commitu (blob 261eeb9e9f8b2b4b0d119366dda99c6fd7d35c64) obok adaptacji. Zmieniono odchylenie próbki N-1 na populacji N i dodano selekcję środków pikseli, kontrolę zakresu i kompensowane sumowanie. Brak przypisania jednostki HU.

### Free Exercise DB — weryfikacja formatu
Odczytano README (blob b91d40e841161a73e9afd3031cf71d805e04ddb0), LICENSE Unlicense (blob fdddb29aa445bf3d6a5d843d6dd77e10a9f99657) i przykładowy `exercises/Pushups.json` (blob abfb08c00bc3a3135b46e008eebe3128e29da628) z https://github.com/yuhonas/free-exercise-db . Ulepszono własny adapter importu; nie kopiowano zdjęć ani przykładowej instrukcji do repozytorium. README wyraźnie rozdziela prawa do JSON i obrazów.
