# Odbiór instalacyjny Nextcloud: odizolowana próba CLI

## Wymagania
- Osobny, zaufany lokalny host/runner testowy z Dockerem. Nie używać produkcyjnego serwera ani zdalnego kontekstu Docker.
- Zaufany, lokalnie dostępny obraz Nextcloud Apache o dokładnej wersji 27.1.11 (lub innej jawnie zadanej wersji). Skrypt nie pobiera obrazu i nie zastępuje testu bezpieczeństwa starszej wersji.
- Trzy archiwa z tego samego SHA kodu, wytworzone przez `scripts/package-nextcloud.sh` albo pobrane jako zweryfikowane artefakty CI. Nie przyjmować obcych archiwów.
- Do testów sterowania skryptem wystarczą Bash, tar i PHP CLI; nie potrzeba działającego Dockera.

## Procedura
```bash
bash tests/smoke-nextcloud-install.test.sh
bash scripts/package-nextcloud.sh ./dist
bash scripts/smoke-nextcloud-install.sh ./dist nextcloud:27.1.11-apache 27.1.11
```

Skrypt nie uruchamia serwera HTTP, nie montuje katalogów hosta, nie publikuje portów, nie łączy się z siecią i nie używa istniejących danych. Tworzy jednorazową instancję SQLite, nowe fikcyjne konto, weryfikuje dokładną wersję, aktywuje trzy aplikacje, sprawdza ich obecność na liście aktywnych i powtarza cykl wyłączenia/włączenia. Usuwa wyłącznie swój kontener i jego anonimowy wolumen przy zakończeniu. W razie awarii sprzątania sprawdzić komunikat i kontener oznaczony etykietą org.physiotherapy.smoke=true.

## Wyniki i granice

| Próba | Kryterium |
|---|---|
| Kontrola argumentów | Brak argumentu lub niepełny numer wersji kończy próbę błędem |
| Brak obrazu | Brak pobierania lub uruchomienia kontenera |
| Weryfikacja archiwów | Wszystkie trzy przechodzą kontrolę zawartości |
| Instalacja | Polecenie occ maintenance:install kończy się powodzeniem |
| Wersja | Zgodność versionstring z żądaniem |
| Aktywacja | Trzy aplikacje są aktywne |
| Ponowna aktywacja | Trzy aplikacje są aktywne po cyklu wyłączenie/włączenie |
| Błąd aktywacji | Kod wyjścia różny od zera; brak komunikatu PASS |
| Błąd wersji | Kod wyjścia różny od zera; brak komunikatu PASS |
| Sprzątanie | Usunięcie własnego kontenera i wolumenu |

Lokalnie zaliczono składnię Bash, trzy próby odrzucenia błędnego wejścia oraz cztery scenariusze z symulowanym Dockerem (sukces, zła wersja, błąd aktywacji, brak obrazu). **Nie wykonano rzeczywistej instalacji Nextcloud**: środowisko sprawdzające nie miało Dockera. Symulacja nie potwierdza zgodności poleceń z rzeczywistym obrazem.

Właściwy odbiór wymaga zapisania pełnego SHA źródła, sum archiwów, identyfikatora obrazu, rzeczywistej wersji serwera/PHP i wyniku próby. Nadal osobno sprawdzić HTTP/API, izolację kont, migracje z poprzednich wersji, UI i dostępność. Nie używać do walidacji klinicznej ani nie przetwarzać danych pacjentów.

Dokumentacja referencyjna: https://docs.nextcloud.com/server/stable/admin_manual/installation/command_line_installation.html ; https://github.com/nextcloud/docker . Aktualne instrukcje nie stanowią dowodu działania w wersji 27.1.11.
