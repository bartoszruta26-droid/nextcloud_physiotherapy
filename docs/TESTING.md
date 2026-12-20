# Weryfikacja
Statyczne testy: php -l dla plików PHP, php tests/ExerciseDataTest.php, node --check js/catalogue.js.
To nie jest test integracji z Nextcloud. Przed wydaniem sprawdzić w odizolowanych instancjach 27.1.11 oraz 28–35: instalacja, migracja, menu, CRUD, filtrowanie, udostępnianie i odebranie uprawnień, użytkownik obcy, CSRF, dane z HTML jako tekst, aktualizacja, baza SQLite/PostgreSQL/MariaDB oraz kopie zapasowe. Do testów wyłącznie fikcyjne dane. Nextcloud 27 jest niewspierany standardowo; zalecana aktualizacja przed publicznym udostępnieniem.

0.4: CMake/CTest, test trwałości JSON i odbudowy SQLite w RAM, walidacji, wyszukiwania i blokady zapisu. CI buduje również GTK3, sprawdza składnię PHP/JS i brak plików .py. Testy interaktywne GUI, Android i instalacja NC27 pozostają oddzielnymi bramkami.

0.5: Patients — walidacja danych, dwa konta i grupa, brak dostępu admina technicznego bez grupy, konflikt rewizji, audyt, CSRF, brak publicznych linków; tylko dane syntetyczne. DICOM — pliki syntetyczne/zanonimizowane, testy limitów, błędnych plików, odmowy dostępu, geometrii i porównania renderingu z uznanym viewerem. Test integracji trzech aplikacji na NC27.1.11 i aktualnych wspieranych wersjach; brak danych pacjentów w testach i CI.

## Odbiór GTK3 i DICOM (testy interaktywne do wykonania)
- Linux GUI: utworzyć konspekt A/B/A, zmienić kolejność, usunąć jedną pozycję, zapisać i ponownie uruchomić; sprawdzić migawki po zmianie nazwy ćwiczenia, anulowanie okna i usuwanie z potwierdzeniem.
- DICOM: syntetyczne serie osiowe i ukośne, odwrócone InstanceNumber, nieregularne odstępy, brak IOP/IPP, odmienny Frame of Reference i powtórzone położenia. Sprawdzić opis metody kolejności. Nie uznawać jej za walidację MPR.
- Nawigacja: 0/1/wiele plików, pierwszy/ostatni, suwak, szybkie zmiany serii, kółko, Shift+kółko, wyczyszczenie w trakcie odczytu. Nie wyświetlać poprzedniego obrazu jako nowego po błędzie odczytu.

- GTK3: niepoprawna nazwa lub pusty konspekt nie zamyka kreatora i nie usuwa wybranych pozycji; po korekcie zapis działa. Szczegóły zapisanej migawki pokazują kolejność, instrukcje, uwagi i dawki bez modyfikacji danych.

- Edycja parametrów zapisanej pozycji: zmiana serii, powtórzeń, czasu i przerwy nie modyfikuje innych pozycji ani migawki nazwy; test wartości poza zakresem, brakującej pozycji i równoległej zmiany konspektu (odmowa nadpisania). Interaktywnie sprawdzić anulowanie obu okien.

- Odtwarzanie techniczne DICOM: 0/1/wiele plików, koniec serii, powtarzanie, błąd dekodowania, przerwanie podczas odczytu, zmiana serii, ukrycie karty; potwierdzić brak dalszych odczytów po zatrzymaniu. Tempo nie stanowi odtworzenia czasu akwizycji.

- Edycja kolejności zapisanych pozycji: zmiana A/B na B/A, usunięcie jednej pozycji bez zmiany migawki, odmowa pustego konspektu i powtórzonego indeksu, odmowa nadpisania nowszego rekordu. Interaktywnie sprawdzić anulowanie.

## Priorytet: 1–4 widoki i linie odniesienia
- Syntetyczne serie osiowa/czołowa/strzałkowa/ukośna: otworzyć 1–4 okna, przydzielić serie, kliknąć drugie okno, zmienić klatkę kółkiem i klawiaturą; inne indeksy nie zmieniają się. Linie na nieaktywnych oknach podążają za aktywną płaszczyzną.
- Zmiana aktywnego okna i serii, zmiana rozmiaru, układ 4→1→4, czyszczenie w trakcie odczytu, nieobsługiwany obraz, różne FrameOfReferenceUID, brak geometrii, równoległe płaszczyzny i przecięcie poza kadrem: żadnych nieaktualnych linii. Porównać położenie z fantomem i niezależnym viewerem. Testy przeglądarkowe i walidacja kliniczna pozostają otwarte.

- Eksperymentalny wolumen: syntetyczny fantom 3D z jednoznacznymi wartościami pikseli, trzy przekroje i położenie linii; odrzucenie nieregularnej/pochylonej siatki, niezgodnych wymiarów, zmiany modalności i przekroczenia limitu pamięci. Przeglądarkowo sprawdzić budowanie, zmianę układu, czyszczenie w trakcie budowania i brak opóźnionych obrazów. Porównanie z klinicznym rendererem nadal wymagane.

- Nawigacja przestrzenna: Shift+klik w nieaktywnym oknie ma zmieniać tylko indeks aktywnego stosu, aktualizować linie, nie przenosić aktywacji; odmowa dla punktu poza zakresem, innych badań/układów i nieparallelnej serii. Sprawdzić wyłączanie linii, powiększenie aktywnego okna i powrót bez utraty indeksów. Testy fantomu jednostkowe, interaktywny odbiór nadal wymagany.

- Wielookienkowe narzędzia obrazu: ustawić ręczne WC/WW i negatyw w oknie A; przewinąć serię i potwierdzić zachowanie wartości oraz brak zmian w B/C/D. Przy zmianie serii ustawienia wracają do domyślnych. Sprawdzić zoom, przesuwanie i dopasowanie, położenie SVG względem pikseli oraz Shift+klik po zmianie skali i przesunięcia. Sprawdzić błędne wartości i szybkie przełączanie okien podczas odczytu.

- Sprawdzić oznaczenia kierunków na fantomie osiowym, strzałkowym, czołowym i ukośnym oraz ich zachowanie przy powiększeniu. Włączyć ograniczenie linii do wspólnego pola, porównać wynik z pełną linią, także dla przesuniętych i nieprzecinających się prostokątów. Brak zgodnej geometrii ma usuwać oznaczenia i linię; zweryfikować przypadek AnatomicalOrientationType=QUADRUPED. Testy jednostkowe nie zastępują odbioru przeglądarkowego.

- Przeciąganie linii: chwycić żółtą linię w nieaktywnym oknie, przesunąć przez kilka warstw, puścić; potwierdzić zmianę wyłącznie indeksu aktywnego stosu. Sprawdzić ruch poza obrazem, różną skalę/pan, wyłączenie linii, zmianę układu oraz anulowanie wskaźnika. Test odległości od odcinka jest jednostkowy; gest wymaga testu przeglądarkowego.

- Synchronizacja punktu: włącz tryb, Ctrl+klik w aktywnym oknie, sprawdź najbliższe warstwy, niezmienioną aktywację i odległość rzutu. Sprawdź różne układy odniesienia, niezgodne i niewidoczne serie, pozycje poza zakresem, powiększenie, zwykłe niezależne przewijanie oraz usuwanie punktu. Test projekcji jest jednostkowy; gest wymaga testu przeglądarkowego.

- Patients: archiwizować syntetyczny rekord, odmówić zapisu wpisu, przywrócić bieżącą rewizją, potwierdzić zachowanie historii i możliwość dodania wpisu. Powtórzyć przywracanie ze starą rewizją (409), jako inne konto i poza grupą. Audyt: tylko własny rekord, 50 operacji na stronę, brak treści medycznej, odczyt audytu rejestrowany. Sprawdzić zamknięcie kartoteki w trakcie odczytu. To scenariusze odbioru integracyjnego, nie wykonane testy instancji.

- Pomiary DICOM: syntetyczny obraz CT/MR o różnym rozstawie wierszy i kolumn, odległość 3-4-5, kąt prosty, punkt poza obrazem, zdegenerowany kąt, brak geometrii i inna modalność. Przeglądarkowo sprawdzić aktywację, zoom/pan, usuwanie i brak przeniesienia pomiaru na kolejną klatkę. Walidacja fantomu i kliniczna pozostaje otwarta.

- ROI: prostokąt 30 × 40 mm (1200 mm²) i elipsa o tej samej obwiedni (300π mm²), odwrócone narożniki, zerowa szerokość, punkt poza obrazem, inna modalność. Interaktywnie potwierdzić nakładkę, zoom, zmianę warstwy i niezależność okien. Brak pomiaru intensywności i walidacji klinicznej.

- Statystyki ROI: fantom 2×2 [1,2,3,4], średnia 2,5, SD populacji sqrt(1,25), pojedynczy piksel, elipsa, pusty ROI i NaN. Przeglądarkowo sprawdzić wynik po zmianie warstwy w trakcie odczytu, niezależność od okna jasności i brak przeniesienia wartości do innych widoków. Nie jest to walidacja kliniczna.

- MIP/MinIP: syntetyczny wolumen 3×2×3, wszystkie trzy osie, maksimum i minimum, ograniczenie przy brzegu, nieprawidłowy promień i indeks. Przeglądarkowo sprawdzić niezależny tryb okien, przewijanie, brak linii/pomiarów na projekcjach, powrót do pojedynczej warstwy oraz pamięć. Test nie jest walidacją kliniczną.

## Odbiór pakietów przed próbą instalacji (C-07, C-09, P-01)

Buduj z czystego drzewa na zapisanym SHA, w odizolowanym środowisku roboczym.
Użyj pustego katalogu wyjściowego: `bash scripts/package-nextcloud.sh "$out"`. Katalog o dosłownej nazwie `-` podaj jako `./-` (np. `bash scripts/package-nextcloud.sh ./-`) lub jako ścieżkę bezwzględną. Sam argument `-` wybiera poprzedni katalog w poleceniu `cd`, zamiast wskazać katalog wyjściowy. Po nieudanym pakowaniu ponów próbę z pustym katalogiem i zweryfikuj komplet archiwów.
Pakowanie używa npm do pobrania biblioteki DICOM; jeśli nie udało się pobrać i skopiować właściwej biblioteki oraz jej licencji, nie traktuj paczki jako gotowej.
Nie uruchamiaj prób na serwerze użytkownika.

| Nazwa archiwum | Oczekiwany katalog i identyfikator w `appinfo/info.xml` |
|---|---|
| `nextcloud_physiotherapy.tar.gz` | `nextcloud_physiotherapy` |
| `nextcloud_patients.tar.gz` | `nextcloud_patients` |
| `nextcloud_dicomplus.tar.gz` | `nextcloud_dicomplus` |
| `nextcloud_anatomy_atlas.tar.gz` | `nextcloud_anatomy_atlas` |
| `nextcloud_exercise_atlas.tar.gz` | `nextcloud_exercise_atlas` |

1. Sprawdź zawartość przez `tar -tzf`, bez wypakowywania na serwer. Każde archiwum ma dokładnie jeden właściwy katalog, własne `appinfo/info.xml`, routing, kod aplikacji i `LICENSE`. Nie może zawierać `node_modules`, źródeł innych aplikacji ani lokalnych klientów. W DICOM Plus potwierdź obecność `js/vendor/dicomParser.min.js` i `js/vendor/dicom-parser.LICENSE`. Wersje aplikacji odczytaj z pięciu manifestów oddzielnie, a wersję biblioteki DICOM z manifestu zależności; nie kopiuj numeru z nagłówka README.
2. W świeżym katalogu wyjściowym sprawdź, czy są dokładnie archiwa z tabeli, a potem wygeneruj plik `SHA256SUMS` poleceniem `sha256sum ./*.tar.gz > SHA256SUMS` i sprawdź go przez `sha256sum -c SHA256SUMS`. Zachowaj sumy z pełnym SHA źródła, pięcioma wersjami aplikacji i wynikiem kontroli zawartości. Sumy wykrywają zmianę względem zapisanego zestawu, ale nie są podpisem ani dowodem pochodzenia.
3. Dopiero wtedy wykonaj oddzielny odbiór integracyjny na odtwarzalnej instancji **27.1.11** z fikcyjnymi kontami i danymi. Zapisz osobno wersję serwera i PHP, silnik bazy, architekturę, SHA pięciu paczek i wyniki instalacji, migracji, niezależnej nawigacji oraz podstawowych funkcji. Oddzielnie odnotuj, czy po zalogowaniu otwierają się oba atlasy na fikcyjnych danych; aktywacja modułu ani ekran logowania nie potwierdzają tego kroku. Zanotuj też wynik aktualizacji i odtworzenia migawki tej instancji. Dla każdej kolejnej wersji powtórz odbiór i zapisz osobny wynik.

`min-version="27"` i `max-version="35"` to metadane manifestu, nie wyniki testów. Oddzielaj **sprawdzenie archiwum**, **testy lokalne/CI na danych syntetycznych** i **test uruchomienia na konkretnej instancji**. Brak wyniku oznacz jako „nie uruchomiono”; zaliczone pakowanie nie potwierdza zgodności serwera ani walidacji klinicznej.
