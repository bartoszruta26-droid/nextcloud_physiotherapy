# Odbiór C-09: trzy paczki po scaleniu poprawki TTS

16 grudnia 2026 porównano dwa zestawy paczek z `main`, przed scaleniem
i po scaleniu [PR #350](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/pull/350).
Celem było sprawdzenie, czy poprawka znalazła się w paczce Physiotherapy
i czy pakowanie zmieniło zwykłe pliki w pozostałych dwóch aplikacjach.

| Zestaw | `SOURCE_SHA` z ZIP-a | Przebieg i identyfikator ZIP-a |
| --- | --- | --- |
| Przed scaleniem | `a70fd0c33e02a6f72635feb92b55f94f9ba24522` | [49668080922](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49668080922), `16939037710` |
| Po scaleniu | `839f19a50ded7fd4d08b13d1d0932bd9b8a61c0e` | [49727234144](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49727234144), `16966910666` |

Potwierdzono SHA-256 obu ZIP-ów z metadanych GitHuba i wszystkich sześciu
`tar.gz` z manifestów `SHA256SUMS`. Poniższe porównanie dotyczy listy
ścieżek i bajtów zwykłych plików w paczkach, nie metadanych archiwów:

- **Physiotherapy:** zmienił się tylko `js/player-session-draft.js`.
  SHA-256 w nowej paczce: `b6da024c7bcdd3b868aa4bf3023e9b1c684bc07f3f127b5af9b5b51ae387b7f1`.
  Zgadza się dokładnie z zawartością pliku w scalonym commicie.
  Zmieniony test z repozytorium nie jest elementem paczki.
- **Patients:** te same ścieżki i identyczne bajty wszystkich 20 zwykłych plików.
- **DICOM Plus:** te same ścieżki i identyczne bajty wszystkich 29 zwykłych plików.

Zewnętrzne sumy archiwów pakietów różnią się także dla Patients i DICOM Plus.
Nie oznacza to zmiany zawartości zwykłych plików. Nie mierzono uprawnień,
właścicieli ani przyczyn różnic metadanych.

Na nowym SHA zadanie pakowania oraz 7 zadań w
[Static checks 49727234151](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49727234151)
zakończyły się sukcesem (native, JS i PHP 8.1–8.5). Nie potwierdzono testu
instalacji na tym SHA, działania TTS w przeglądarce ani wdrożenia.
