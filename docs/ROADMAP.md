# Szczegółowa lista zadań — Physiotherapy Suite 0.5.0

P0 = wymagane przed użyciem modułu z danymi rzeczywistymi; P1 = podstawowa funkcjonalność; P2 = rozwój zaawansowany. Wszystkie niepotwierdzone zadania pozostają otwarte. Nie utożsamiać deklaracji funkcji upstream z implementacją. Bez Pythona i oddzielnego WebUI. NC27.1.11 jako cel kompatybilności, nie potwierdzenie bezpieczeństwa. Testy wyłącznie syntetyczne lub właściwie zanonimizowane.

## Physiotherapy

| ID | Priorytet | Zadanie | Kryterium odbioru |
|---|---|---|---|
| P-01 | P0 | Zgodność NC27.1.11 | Instalacja, migracje, sesje i CSRF. |
| P-02 | P0 | Izolacja autorów i odbiorców | Testy dwóch kont i odmowa dostępu do obcych ćwiczeń. |
| P-03 | P0 | Migawki konspektów | Zmiana ćwiczenia nie zmienia opublikowanej migawki. |
| P-04 | P0 | Publiczne linki konspektów | Losowy token, wygaśnięcie, odwołanie, brak danych pacjentów. |
| P-05 | P1 | Atlas anatomiczny SVG | Filtry mięśni, stawów, okolic i płaszczyzn ruchu. |
| P-06 | P1 | Multimedia Nextcloud Files | ACL każdego pliku przed wyświetleniem. |
| P-07 | P1 | Import i deduplikacja | JSON Free Exercise DB, CSV; pochodzenie i licencja per rekord. |
| P-08 | P1 | Odtwarzacz konspektu | Sekwencja, czas wysiłku, odpoczynek, pauza. |
| P-09 | P1 | TTS i dostępność | Instrukcje głosowe, klawiatura, TalkBack. |
| P-10 | P2 | Eksport i programy | PDF, JSON, wielodniowe programy i szablony. |

## Patients

| ID | Priorytet | Zadanie | Kryterium odbioru |
|---|---|---|---|
| PT-01 | P0 | Minimalny model demograficzny | Walidacja imienia, nazwiska, opcjonalnej daty urodzenia i kontaktów. |
| PT-02 | P0 | Kontrola dostępu | Grupa kliniczna, właściciel, testy 403 oraz izolacji kont. |
| PT-03 | P0 | Migracje i indeksy | SQLite/MariaDB/PostgreSQL oraz aktualizacja bez utraty rekordów. |
| PT-04 | P0 | Audyt odczytu i zapisu | Zdarzenia bez treści osobowych; kontrola dostępu do logów i retencja. |
| PT-05 | P0 | Konflikty rewizji | Dwie równoległe edycje: jedna zatwierdzona, druga 409. |
| PT-06 | P0 | Bezpieczeństwo wdrożenia | Analiza ryzyka, szyfrowanie kopii, odtwarzanie, upoważnienia i retencja. |
| PT-07 | P1 | Wyszukiwanie i stronicowanie | Wyszukiwanie serwerowe wyłącznie w dozwolonych rekordach. |
| PT-08 | P1 | Widok kartoteki | Szczegóły, edycja, archiwizacja i jawna procedura przywracania. |
| PT-09 | P1 | Wykrywanie duplikatów | Propozycje na podstawie minimalnych danych; scalanie po akceptacji. |
| PT-10 | P1 | Uprawnienia zespołowe | Jawny przydział opiekuna, role i cofnięcie dostępu, audyt. |
| PT-11 | P2 | Eksport kontrolowany | Eksport dla uprawnionego użytkownika, rejestr operacji, bez publicznych linków. |
| PT-12 | P2 | Powiązanie z DICOM | Jawna weryfikacja osoby i badania, bez automatycznego łączenia po nazwisku. |
| PT-13 | P2 | Powiązanie z konspektem | Wewnętrzne powiązanie z migawką; publiczna treść bez danych osobowych. |
| PT-14 | P1 | Functional Assessment — badanie funkcjonalne | Wywiad, cele, ROM czynny i bierny, strona ciała, jednostki, siła MRC i dynamometria; porównanie wizyt. |
| PT-15 | P1 | Functional Assessment — testy ortopedyczne | Wersjonowane protokoły, wynik, ograniczenia, źródła i zatwierdzenie przez terapeutę. |
| PT-16 | P1 | Medical Scales — silnik skal | VAS, NRS, ODI, DASH, Barthel, Tinetti, Berg i skale neurologiczne; licencje, wersje, brakujące odpowiedzi, testy punktacji. |
| PT-17 | P1 | Body Map — mapa kliniczna | SVG przód/tył/boki, ból, urazy, blizny, obszary terapii, strona i natężenie; historia i dostępność. |
| PT-18 | P1 | Posture Analysis | Punkty anatomiczne, asymetrie, ustawienie segmentów, kalibracja zdjęć i porównanie; ręczna korekta. |
| PT-19 | P1 | Motion Analysis | Nagrania, kąty, analiza chodu, opcjonalne lokalne OpenCV/MediaPipe; kalibracja, niepewność, walidacja i ręczna korekta. |
| PT-20 | P1 | Neurology | Odruchy, czucie, dermatomy, miotomy, siła i koordynacja; ustrukturyzowane wyniki i historia. |
| PT-21 | P2 | Laboratory | Wyniki, jednostki UCUM, zakresy referencyjne laboratorium, daty, trendy i pochodzenie; bez automatycznej diagnozy. |
| PT-22 | P1 | Medical Interoperability — HL7 FHIR | Profil R4 jako punkt wyjścia; Patient, Encounter, Observation, Condition, QuestionnaireResponse, DiagnosticReport, CarePlan; walidacja i kontrolowany import/eksport. |
| PT-23 | P1 | Medical Interoperability — ICD-10 i ICD-11 | Wersjonowane słowniki, wyszukiwanie, kod i system, licencje oraz jawne mapowania bez automatycznego rozpoznania. |
| PT-24 | P1 | Medical Interoperability — ICF | Kategorie funkcjonowania i kwalifikatory, wersja klasyfikacji, powiązanie z celami i oceną funkcjonalną. |
| PT-25 | P1 | Medical Interoperability — DICOMweb | Adapter do DICOM Plus/PACS, powiązanie zweryfikowanego pacjenta i badania; współpraca z D-29/D-30 bez duplikacji viewer'a. |
| PT-26 | P0 | Bezpieczeństwo rozszerzeń klinicznych | ACL per kartoteka i zasób, audyt, zgody i podstawy przetwarzania, retencja, testy syntetyczne, walidacja kliniczna przed użyciem; Files i publiczne API Nextcloud zamiast duplikacji. |

## DICOM Plus

| ID | Priorytet | Zadanie | Kryterium odbioru |
|---|---|---|---|
| D-01 | P0 | Weryfikacja upstream | DICOM Viewer 1.2.5: kod, kompatybilność NC27, AGPL, strategia adaptera lub forka; zachowanie autorstwa. |
| D-02 | P0 | Referencja RadiAnt | Macierz oficjalnych funkcji Medixant i repo harsh1d; audyt MIT, port tylko do JS/C++. |
| D-03 | P0 | Dystrybucja parsera | Lokalny pin, lockfile, LICENSE, brak CDN i test offline. |
| D-04 | P0 | Odczyt Part 10 | Testy syntetycznych plików, odmowa nieobsługiwanych formatów, limity pamięci. |
| D-05 | P0 | Integracja Files | Każdy dostęp do pliku po sprawdzeniu ACL; brak publicznego endpointu. |
| D-06 | P0 | Import folderu/DICOMDIR | Wieloplikowy wybór, bezpieczne sortowanie, limity rozmiaru. |
| D-07 | P0 | Indeks badań i serii | StudyInstanceUID/SeriesInstanceUID/SOPInstanceUID; spójna geometria. |
| D-08 | P0 | Silnik renderowania | Cornerstone3D lub zweryfikowany komponent, test referencyjny renderingu. |
| D-09 | P0 | Transfer syntax i kodeki | Implicit/Explicit LE, Big Endian według wsparcia, RLE, JPEG, JPEG-LS, JPEG2000; brak cichej degradacji. |
| D-10 | P0 | Multi-frame i kolor | RGB/YBR, palety, fotometria, VOI LUT, rescale, padding i orientacja. |
| D-11 | P1 | Zoom i panoramowanie | Przesuwanie, zoom kursora, dopasowanie i reset. |
| D-12 | P1 | Window/level | Presety CT, ręczna regulacja, MONOCHROME1/2, porównanie wartości referencyjnych. |
| D-13 | P1 | Obrót i odbicie | 90/180/270 stopni, H/V; kontrola oznaczeń orientacji. |
| D-14 | P1 | Nawigacja po stosie | Kółko myszy, klawiatura, suwak, sortowanie po geometrii. |
| D-15 | P1 | CINE | Wieloklatkowe sekwencje, pauza, FPS, zgodność czasu klatki. |
| D-16 | P1 | Układy porównawcze | 1×1, 1×2, 2×2; niezależne viewporty. |
| D-17 | P1 | Synchronizacja serii | Jawny wybór synchronizacji; linie referencyjne na podstawie geometrii. |
| D-18 | P1 | Metadane i nakładki | Tagi, filtrowanie, orientacja, maskowanie danych identyfikujących. |
| D-19 | P1 | Pomiar długości | Wyłącznie po poprawnej kalibracji PixelSpacing; test fantomu i jednostek. |
| D-20 | P1 | Kąty i Cobb | Walidacja geometrii, punkty kontrolne, edycja i usuwanie. |
| D-21 | P1 | ROI | Elipsa, prostokąt, wielokąt; pole i statystyki przy właściwej kalibracji. |
| D-22 | P1 | Adnotacje | Warstwa oddzielna od oryginału, autoryzacja, jawne zapisywanie i reset. |
| D-23 | P1 | Eksport 2D i wydruk | PNG/JPEG, wydruk, ostrzeżenie o danych w obrazie; oryginał bez zmian. |
| D-24 | P2 | MPR 2D/3D | Osiowa, czołowa, strzałkowa i ukośna; testy geometrii i interpolacji. |
| D-25 | P2 | MIP/MinIP/Avg | Grubość slab, porównanie z referencyjnym rendererem. |
| D-26 | P2 | Volume Rendering | GPU, presety, clipping, limity pamięci, testy obciążenia. |
| D-27 | P2 | Fuzja PET/CT i MR | Weryfikacja FrameOfReference i rejestracji, jawne przesunięcie. |
| D-28 | P2 | SUV i TIC | Dopiero po walidacji danych ilościowych, jednostek i protokołów; brak wyniku przy niepełnych danych. |
| D-29 | P2 | DICOMweb | QIDO-RS/WADO-RS, STOW-RS po analizie uprawnień, konfiguracja zaufanego hosta. |
| D-30 | P2 | PACS | Opcjonalny adapter do Orthanc/DCMTK, kontrola hostów, TLS i audyt. |
| D-31 | P2 | Anonimizacja | Profil DICOM PS3.15, prywatne tagi, UID, dane wypalone w pikselach; potwierdzona walidacja. |
| D-32 | P2 | Eksport serii | Kontrolowane archiwa i film, jawny wybór zakresu i metadanych. |
| D-33 | P0 | Walidacja bezpieczeństwa i kliniczna | Nieufne pliki, limity i izolacja kodeków; porównanie fantomów i niezależna walidacja przed użyciem klinicznym. |

## Klienci i wydania

| ID | Priorytet | Zadanie | Kryterium odbioru |
|---|---|---|---|
| C-01 | P0 | Wspólny JSON/SQLite | Biblioteka ćwiczeń: trwały JSON, SQLite RAM, zgodność schemaVersion. |
| C-02 | P0 | Synchronizacja Nextcloud | Rewizje, ETag, idempotencja, konflikty i kolejka offline. |
| C-03 | P1 | TUI C++ | CRUD ćwiczeń i konspektów, nawigacja klawiaturą. |
| C-04 | P1 | Linux GUI C++ | GTK3 obecnie; ocenić Qt5 z biofeedback po audycie licencji. |
| C-05 | P1 | Android administrator | Kotlin, Login Flow v2, Keystore, katalog i konspekty. |
| C-06 | P1 | Android odbiorca | Tylko udostępnione konspekty, odtwarzacz i lokalny minutnik. |
| C-07 | P0 | Oddzielne pakiety | Pięć oddzielnych archiwów: Physiotherapy, Patients, DICOM Plus, Atlas Anatomii i Atlas Ćwiczeń. Sprawdzone identyfikatory aplikacji oraz brak lokalnego WebUI. |
| C-08 | P0 | Macierz zgodności | NC27.1.11 i nowsze; PHP, bazy, ARM64/x86_64; bez Pythona. |
| C-09 | P0 | Weryfikacja źródeł | Manifest wersji, licencji, plików i zmian. |
| C-10 | P0 | Bramka wydania | Testy integracyjne, audyt prywatności, instrukcje aktualizacji i rollback. |

Najpierw P0 integracja i izolacja danych; równolegle Patients i DICOM. Funkcje obrazowania 2D przed pomiarami, pomiary przed MPR/3D. Nie publikować klinicznie niewalidowanego viewer'a jako narzędzia diagnostycznego.
