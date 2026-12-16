# Odbiór C-09: paczki z testu instalacji a paczki z main

Porównanie wykonano 16 grudnia 2026. Celem jest ustalenie, czy dziewięć
wcześniejszych prób instalacji i restartu można przypisać paczkom z `main`.
**Nie można: każdy z trzech pakietów ma inną zawartość.**

- **Paczki z próby instalacyjnej:** ZIP `16911327617` z
  [przebiegu 49606298489](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49606298489).
  Pole `SOURCE_SHA` w ZIP-ie: `dd72d2c98e77db3ad5ed465ac85bebf22d79af02`.
- **Paczki z main:** ZIP `16939037710` z
  [przebiegu 49668080922](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49668080922).
  Pole `SOURCE_SHA` w ZIP-ie: `a70fd0c33e02a6f72635feb92b55f94f9ba24522`.

Sprawdzono SHA-256 obu pobranych ZIP-ów względem metadanych GitHuba
i wszystkich sześciu wewnętrznych archiwów względem odpowiednich
`SHA256SUMS`. Następnie porównano ścieżki i sumy SHA-256 zwykłych
plików, bez uruchamiania ani instalowania zawartości.

| Pakiet | Zmiany w paczce z main względem paczki z próby |
| --- | --- |
| `nextcloud_physiotherapy` | 4 nowe pliki: `js/player-clock-draft.js`, `js/player-session-draft.js`, `js/speech-adapter-draft.js`, `lib/Service/ProgramTemplateDraft.php`. Zmienione bajty 2 plików: `appinfo/routes.php` i `lib/Controller/PlanController.php`. |
| `nextcloud_patients` | 1 nowy plik: `lib/Service/MeasurementDraft.php`. |
| `nextcloud_dicomplus` | 1 nowy plik: `js/viewport-workspace-draft.js`. |

W porównaniu nie wykazano usuniętych ścieżek ani innych zmian bajtów
zwykłych plików. Nie wystarcza to do stwierdzenia zgodności aplikacji:
porównanie nie sprawdza działania tras, uprawnień, migracji ani restartu.
Sześć nowych plików i dwie zmiany treści dowodzą, że różnica nie sprowadza
się do znaczników czasu archiwów.

**Następny krok odbioru:** w odizolowanej instalacji testowej uruchomić
próby na dokładnie wskazanym SHA i zachować powiązanie sum paczek z wynikami.
Nie przypisywać wyników poprzedniej macierzy paczkom z main. Nie wykonano
nowej instalacji ani nie użyto serwera produkcyjnego.
