# Nextcloud: osobne dowody pakowania i próby instalacji

Stan repozytorium sprawdzony 16 grudnia 2026 r. Dane CI były syntetyczne.
Nie uruchamiano testu na serwerze użytkownika.

- [Pakowanie main, przebieg 49813690371](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49813690371):
  3 paczki i artefakt 17006779702, `SOURCE_SHA=88ac5ac2f597552312a25ae723bf20aae25ad410`.
- [Próbna instalacja, przebieg 49803585392](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49803585392):
  9/9 zadań SQLite (27.1.11 oraz zadeklarowane w przebiegu wersje 28–35).
  Użyto artefaktu 17003251344 z innym `SOURCE_SHA=170dc5f16680b52c83272865e12e733571e6a636`.
  SHA źródeł w paczce nie należy zastępować SHA gałęzi nagłówkowej PR.
- Porównanie `88ac5ac…401496c` wykazało wyłącznie zmiany w dokumentacji i testach.
  Oznacza to brak zaobserwowanych zmian wejść pakowania w tym zakresie,
  a nie nowo zbudowaną albo zainstalowaną paczkę dla `401496c`.

| Paczka | Pliki tylko w artefakcie main | Pliki tylko w próbie instalacji | Wspólne ścieżki z inną treścią |
| --- | ---: | ---: | ---: |
| Physiotherapy | 4 | 46 | 12 |
| Patients | 1 | 0 | 1 |
| DICOM Plus | 1 | 0 | 0 |

Zweryfikowano dwie sumy ZIP względem GitHub, sześć sum TAR.GZ względem
`SHA256SUMS` i ścieżki zwykłych plików według SHA-256. Nie porównywano
pełnych metadanych systemu plików ani nie instalowano archiwów.
**Zielone wyniki SQLite nie są dowodem instalacji paczek z main.**
