# Szkielet rozwoju — 20 obszarów

Status: projekt kontraktów, nie gotowa implementacja. Rozszerzenie ROADMAP i #317, bez powielania istniejących funkcji. Nazwy usług i pól są propozycjami; przed implementacją dopasować do istniejących klas, migracji i tras. Nie rejestrować nieukończonych endpointów ani migracji. PHP 8.1+, publiczne OCP, syntetyczne dane. Domyślna odmowa dostępu. Każdy etap: audyt istniejącego kodu → test regresji → implementacja → test integracyjny → przegląd.

## Physiotherapy

Docelowy obszar kodu: `lib/Service`.

### P-TEMPLATE — Szablony programów rehabilitacyjnych

- Priorytet: Wysoki.
- Kontrakt: `ProgramTemplateService`.
- Model/stany: `template, template_version, day, item`.
- Operacje: `list/create/revise/instantiate`.
- Projekt: Wersjonowane prywatne szablony; instancja kopiuje migawkę; bez automatycznego doboru terapii.
- Kryterium odbioru: Zmiana szablonu nie zmienia instancji; obcy autor nie ma dostępu.
- [ ] Audyt istniejącej implementacji i zależności.
- [ ] Testy jednostkowe i integracyjne.
- [ ] Implementacja oraz interfejs użytkownika lub procedura operatora.
- [ ] Weryfikacja uprawnień, regresji i dokumentacji.

### P-PLAYER — Odtwarzacz ćwiczeń

- Priorytet: Wysoki.
- Kontrakt: `PlayerState`.
- Model/stany: `step, repetition, phase, remainingMs`.
- Operacje: `local start/pause/resume/skip/reset`.
- Projekt: Maszyna stanów ready/work/rest/paused/finished; zegar monotoniczny; brak zapisu aktywności pacjenta na serwerze.
- Kryterium odbioru: Pauza nie nalicza czasu; przejścia i zero czasu deterministyczne.
- [ ] Audyt istniejącej implementacji i zależności.
- [ ] Testy jednostkowe i integracyjne.
- [ ] Implementacja oraz interfejs użytkownika lub procedura operatora.
- [ ] Weryfikacja uprawnień, regresji i dokumentacji.

### P-TTS — Instrukcje głosowe

- Priorytet: Średni.
- Kontrakt: `SpeechAdapter`.
- Model/stany: `locale, rate, enabled`.
- Operacje: `local speak/cancel`.
- Projekt: Synteza lokalna jeśli dostępna; bez wysyłania tekstu do usług zewnętrznych; fallback tekstowy.
- Kryterium odbioru: Anulowanie przy zmianie kroku; brak głosu nie blokuje odtwarzacza.
- [ ] Audyt istniejącej implementacji i zależności.
- [ ] Testy jednostkowe i integracyjne.
- [ ] Implementacja oraz interfejs użytkownika lub procedura operatora.
- [ ] Weryfikacja uprawnień, regresji i dokumentacji.

### P-PDF — Eksport PDF

- Priorytet: Średni.
- Kontrakt: `PlanPdfService`.
- Model/stany: `snapshot, locale, layout`.
- Operacje: `export authorized snapshot`.
- Projekt: Renderowanie bez zewnętrznych zasobów; polskie znaki; brak danych pacjenta.
- Kryterium odbioru: Eksport odpowiada rewizji; test polskich znaków i odmowy dostępu.
- [ ] Audyt istniejącej implementacji i zależności.
- [ ] Testy jednostkowe i integracyjne.
- [ ] Implementacja oraz interfejs użytkownika lub procedura operatora.
- [ ] Weryfikacja uprawnień, regresji i dokumentacji.

### P-PUBLIC — Anonimowe linki

- Priorytet: Wysoki.
- Kontrakt: `PublicPlanShareService`.
- Model/stany: `token_digest, password_hash, expires_at, revoked_at, snapshot_id`.
- Operacje: `create/revoke/resolve`.
- Projekt: Domyślnie wyłączone; losowy token, hasło haszowane, ograniczenie prób, tylko oczyszczona migawka; brak dostępu do plików i kartotek.
- Kryterium odbioru: Wygasły/cofnięty link niedostępny; brak wycieku danych; testy przed rejestracją tras.
- [ ] Audyt istniejącej implementacji i zależności.
- [ ] Testy jednostkowe i integracyjne.
- [ ] Implementacja oraz interfejs użytkownika lub procedura operatora.
- [ ] Weryfikacja uprawnień, regresji i dokumentacji.

### P-ACL — Izolacja użytkowników

- Priorytet: Krytyczny.
- Kontrakt: `PlanAuthorizationPolicy`.
- Model/stany: `actor, resource, action`.
- Operacje: `authorize`.
- Projekt: Odmowa domyślna; kontrola właściciela i przydziału przy każdej operacji.
- Kryterium odbioru: Dwa konta, próby dostępu do obcych rekordów, cofnięcie przydziału.
- [ ] Audyt istniejącej implementacji i zależności.
- [ ] Testy jednostkowe i integracyjne.
- [ ] Implementacja oraz interfejs użytkownika lub procedura operatora.
- [ ] Weryfikacja uprawnień, regresji i dokumentacji.

## Patients

Docelowy obszar kodu: `apps/nextcloud_patients/lib/Service`.

### PT-DEMO — Dane demograficzne

- Priorytet: Wysoki.
- Kontrakt: `DemographicsService`.
- Model/stany: `patient_id, contact, optional_birth_date, revision`.
- Operacje: `read/update`.
- Projekt: Minimalizacja pól, walidacja, brak obowiązkowych nadmiarowych identyfikatorów.
- Kryterium odbioru: Niepoprawna data odrzucona; konflikt rewizji.
- [ ] Audyt istniejącej implementacji i zależności.
- [ ] Testy jednostkowe i integracyjne.
- [ ] Implementacja oraz interfejs użytkownika lub procedura operatora.
- [ ] Weryfikacja uprawnień, regresji i dokumentacji.

### PT-SEARCH — Wyszukiwanie kartotek

- Priorytet: Wysoki.
- Kontrakt: `PatientSearchService`.
- Model/stany: `query, cursor, limit, status`.
- Operacje: `search`.
- Projekt: Filtrowanie ACL przed stronicowaniem; zapytania parametryzowane; ograniczony limit.
- Kryterium odbioru: Brak obcych rekordów także w liczniku; stabilne strony.
- [ ] Audyt istniejącej implementacji i zależności.
- [ ] Testy jednostkowe i integracyjne.
- [ ] Implementacja oraz interfejs użytkownika lub procedura operatora.
- [ ] Weryfikacja uprawnień, regresji i dokumentacji.

### PT-VISIT — Historia wizyt i wpisów

- Priorytet: Wysoki.
- Kontrakt: `VisitHistoryService`.
- Model/stany: `patient_id, author, occurred_at, entry_type, revision`.
- Operacje: `append/list`.
- Projekt: Chronologia i autorstwo; nie nadpisywać zatwierdzonych wpisów.
- Kryterium odbioru: Kolejność, autoryzacja, niezmienność wpisu.
- [ ] Audyt istniejącej implementacji i zależności.
- [ ] Testy jednostkowe i integracyjne.
- [ ] Implementacja oraz interfejs użytkownika lub procedura operatora.
- [ ] Weryfikacja uprawnień, regresji i dokumentacji.

### PT-MEASURE — Pomiary i wyniki badań

- Priorytet: Wysoki.
- Kontrakt: `MeasurementService`.
- Model/stany: `patient_id, type, value, unit, measured_at, source`.
- Operacje: `append/list`.
- Projekt: Jawne jednostki i źródło; brak automatycznej interpretacji klinicznej.
- Kryterium odbioru: Walidacja jednostek, dat, wartości i uprawnień.
- [ ] Audyt istniejącej implementacji i zależności.
- [ ] Testy jednostkowe i integracyjne.
- [ ] Implementacja oraz interfejs użytkownika lub procedura operatora.
- [ ] Weryfikacja uprawnień, regresji i dokumentacji.

### PT-CORRECT — Sprostowania

- Priorytet: Krytyczny.
- Kontrakt: `CorrectionService`.
- Model/stany: `entry_id, correction_id, reason, author, timestamp`.
- Operacje: `append/list`.
- Projekt: Sprostowanie jako nowy wpis powiązany z oryginałem; transakcja i audyt.
- Kryterium odbioru: Oryginał zachowany; brak cichej edycji.
- [ ] Audyt istniejącej implementacji i zależności.
- [ ] Testy jednostkowe i integracyjne.
- [ ] Implementacja oraz interfejs użytkownika lub procedura operatora.
- [ ] Weryfikacja uprawnień, regresji i dokumentacji.

### PT-TEAM — Uprawnienia zespołowe

- Priorytet: Krytyczny.
- Kontrakt: `CareTeamPolicy`.
- Model/stany: `team_id, member_id, role, patient_id`.
- Operacje: `authorize/grant/revoke`.
- Projekt: Najmniejsze uprawnienia; członkostwo i zakres kartoteki sprawdzane na serwerze.
- Kryterium odbioru: Cofnięcie dostępu działa natychmiast dla nowych żądań.
- [ ] Audyt istniejącej implementacji i zależności.
- [ ] Testy jednostkowe i integracyjne.
- [ ] Implementacja oraz interfejs użytkownika lub procedura operatora.
- [ ] Weryfikacja uprawnień, regresji i dokumentacji.

### PT-ASSIGN — Przydział pacjentów

- Priorytet: Wysoki.
- Kontrakt: `PatientAssignmentService`.
- Model/stany: `patient_id, clinician_id, granted_by, revoked_at`.
- Operacje: `assign/revoke/list`.
- Projekt: Jawny przydział przez upoważnionego użytkownika; audyt.
- Kryterium odbioru: Brak samodzielnego nadawania sobie dostępu.
- [ ] Audyt istniejącej implementacji i zależności.
- [ ] Testy jednostkowe i integracyjne.
- [ ] Implementacja oraz interfejs użytkownika lub procedura operatora.
- [ ] Weryfikacja uprawnień, regresji i dokumentacji.

### PT-DUP — Powielone kartoteki

- Priorytet: Średni.
- Kontrakt: `DuplicateReviewService`.
- Model/stany: `candidate_ids, review_status`.
- Operacje: `suggest/review`.
- Projekt: Tylko w zakresie uprawnień; bez automatycznego scalania.
- Kryterium odbioru: Podobne nazwiska nie powodują automatycznego połączenia.
- [ ] Audyt istniejącej implementacji i zależności.
- [ ] Testy jednostkowe i integracyjne.
- [ ] Implementacja oraz interfejs użytkownika lub procedura operatora.
- [ ] Weryfikacja uprawnień, regresji i dokumentacji.

### PT-EXPORT — Kontrolowany eksport

- Priorytet: Wysoki.
- Kontrakt: `PatientExportService`.
- Model/stany: `patient_id, scope, format, actor`.
- Operacje: `export`.
- Projekt: Jawny zakres, ponowna autoryzacja, audyt, brak publicznych linków.
- Kryterium odbioru: Odmowa dla nieuprawnionego; brak danych spoza zakresu.
- [ ] Audyt istniejącej implementacji i zależności.
- [ ] Testy jednostkowe i integracyjne.
- [ ] Implementacja oraz interfejs użytkownika lub procedura operatora.
- [ ] Weryfikacja uprawnień, regresji i dokumentacji.

### PT-PLAN — Powiązanie z konspektem

- Priorytet: Wysoki.
- Kontrakt: `PatientPlanLinkService`.
- Model/stany: `patient_id, snapshot_id, created_by`.
- Operacje: `link/unlink/list`.
- Projekt: Prywatne powiązanie; kontrola dostępu do obu obiektów; bez identyfikatora pacjenta w publicznej treści.
- Kryterium odbioru: Brak dostępu po cofnięciu uprawnienia.
- [ ] Audyt istniejącej implementacji i zależności.
- [ ] Testy jednostkowe i integracyjne.
- [ ] Implementacja oraz interfejs użytkownika lub procedura operatora.
- [ ] Weryfikacja uprawnień, regresji i dokumentacji.

### PT-DICOM — Powiązanie z DICOM

- Priorytet: Wysoki.
- Kontrakt: `PatientStudyLinkService`.
- Model/stany: `patient_id, study_uid, file_reference, verified_by`.
- Operacje: `link/unlink/list`.
- Projekt: Jawne potwierdzenie tożsamości i ACL pliku; bez dopasowania automatycznego po nazwisku.
- Kryterium odbioru: Nieprawidłowe lub niedostępne badanie nie jest łączone.
- [ ] Audyt istniejącej implementacji i zależności.
- [ ] Testy jednostkowe i integracyjne.
- [ ] Implementacja oraz interfejs użytkownika lub procedura operatora.
- [ ] Weryfikacja uprawnień, regresji i dokumentacji.

### PT-AUDIT — Audyt i retencja

- Priorytet: Krytyczny.
- Kontrakt: `ClinicalAuditService`.
- Model/stany: `actor, action, opaque_resource_id, timestamp, outcome`.
- Operacje: `record/review`.
- Projekt: Bez treści medycznej w logach; ograniczony dostęp; retencja zatwierdzona przez administratora danych.
- Kryterium odbioru: Audyt odczytu i zapisu; brak sekretów; test trwałości.
- [ ] Audyt istniejącej implementacji i zależności.
- [ ] Testy jednostkowe i integracyjne.
- [ ] Implementacja oraz interfejs użytkownika lub procedura operatora.
- [ ] Weryfikacja uprawnień, regresji i dokumentacji.

### PT-BACKUP — Kopie i odtwarzanie

- Priorytet: Krytyczny.
- Kontrakt: `RecoveryVerification`.
- Model/stany: `backup_id, source_version, verified_at`.
- Operacje: `operator checklist`.
- Projekt: Spójna kopia bazy, danych i konfiguracji; szyfrowanie; odtwarzanie w izolacji; bez endpointu do pobierania bazy.
- Kryterium odbioru: Próba odtworzenia syntetycznych kartotek, audytu i uprawnień.
- [ ] Audyt istniejącej implementacji i zależności.
- [ ] Testy jednostkowe i integracyjne.
- [ ] Implementacja oraz interfejs użytkownika lub procedura operatora.
- [ ] Weryfikacja uprawnień, regresji i dokumentacji.

## DICOM Plus

Docelowy obszar kodu: `apps/nextcloud_dicomplus/js`.

### D-VIEWPORT — Przeglądarka wielookienkowa

- Priorytet: Wysoki.
- Kontrakt: `ViewportWorkspace`.
- Model/stany: `layout, activeViewport, series, slice, window, level, syncGroup`.
- Operacje: `local layout/select/scroll/preset/sync`.
- Projekt: 1/2/4 okna, niezależne stany, synchronizacja jawna tylko przy zgodnej geometrii; linie odniesienia z IOP/IPP; presety techniczne, nie diagnostyczne.
- Kryterium odbioru: Zmiana aktywnego okna nie modyfikuje innych bez synchronizacji; niezgodna geometria odrzucana; testy syntetyczne.
- [ ] Audyt istniejącej implementacji i zależności.
- [ ] Testy jednostkowe i integracyjne.
- [ ] Implementacja oraz interfejs użytkownika lub procedura operatora.
- [ ] Weryfikacja uprawnień, regresji i dokumentacji.

## Kolejność integracji

1. P-ACL, PT-TEAM, PT-AUDIT, PT-BACKUP oraz PT-CORRECT przed funkcjami z rzeczywistymi danymi.
2. PT-DEMO, PT-SEARCH, PT-VISIT, PT-MEASURE, PT-ASSIGN, PT-DUP; ponownie wykorzystać istniejące migracje i usługi.
3. P-TEMPLATE, P-PLAYER, P-TTS, P-PDF; P-PUBLIC dopiero po testach izolacji i prywatności.
4. PT-EXPORT, PT-PLAN, PT-DICOM po weryfikacji dostępu do obu stron relacji.
5. D-VIEWPORT równolegle na syntetycznych obrazach; niezależna walidacja przed użyciem diagnostycznym.

## Bramka odbioru

Testy dwóch kont, SQLite/MariaDB/PostgreSQL, migracje i odtwarzanie, brak sekretów w logach, kompatybilność Nextcloud i testy dostępności. Nie oznaczać zadań jako wykonane na podstawie samego szkieletu.
