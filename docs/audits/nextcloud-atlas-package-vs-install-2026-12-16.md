# Odbiór paczek atlasów: pakowanie a instalacja (16 grudnia 2026)

Zakres: dowód C-07/C-08 dla [PR #471](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/pull/471),
nie wydanie z `main`. Sprawdzone przebiegi dotyczyły głowy PR
`2d3cd8f9140a0c3949a4be92175dda75649f280f`; obie paczki zbiorcze
zawierają zgodny `SOURCE_SHA`
`8e5677dc6db565f8bda79755ea126cd2409075ca` (migawka CI dla PR).
Na godzinę sprawdzenia gałąź `main` wskazywała `afcd5387e7b6123339e180b5f0f20e440e48c31f`.

- [Budowanie paczek, run 49851352990](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49851352990),
  artefakt `17025085869`: pięć archiwów.
- [Izolowana instalacja, run 49851353044](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49851353044),
  artefakt `17023859551`: pięć archiwów wejściowych, ale skrypt instalacyjny
  aktywuje trzy aplikacje. Przebieg zakończył się powodzeniem: 9/9 zadań SQLite
  od Nextcloud 27.1.11 do 35.0.4 (po jednej wersji na linię).

| ID i wersja | Manifest w obu archiwach | Objęte aktywacją w próbach SQLite |
| --- | --- | --- |
| `nextcloud_physiotherapy` 0.7.0 | Tak | Tak |
| `nextcloud_patients` 0.4.0 | Tak | Tak |
| `nextcloud_dicomplus` 0.1.0 | Tak | Tak |
| `nextcloud_anatomy_atlas` 0.1.0 | Tak | Nie |
| `nextcloud_exercise_atlas` 0.1.0 | Tak | Nie |

Zgodne 2/2 sum ZIP z metadanymi GitHub Actions oraz 10/10 sum TAR
z ich listami kontrolnymi. Sprawdzono pliki `appinfo/info.xml`
w każdej paczce bez uruchamiania kodu. Skrypt pakowania sprawdza
wszystkie pięć archiwów; o zakresie instalacji decyduje lista
`apps` w `scripts/smoke-nextcloud-install.sh`, a nie zawartość ZIP-a.

**Następny test odbioru:** w środowisku jednorazowym aktywować oba atlasy,
zweryfikować, czy otwierają się osobne widoki i czy Atlas ćwiczeń
tworzy własną tabelę na fikcyjnych danych. Następnie sprawdzić wariant
bez opcjonalnych integracji. Tych prób jeszcze nie wykonano.
Wynik nie potwierdza wdrożenia, zgodności na innych bazach ani walidacji klinicznej.
