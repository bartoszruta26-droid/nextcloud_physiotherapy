# Odbiór C-09/P-01: pięć paczek w testowej macierzy SQLite

Sprawdzenie wykonano 19 grudnia 2026 r. w GitHub Actions. Wynik instalacji
należy przypisać wyłącznie zestawowi pobranemu przez zadania macierzy.

| Zestaw | Źródło pakowania | ZIP w GitHub Actions | SHA-256 z metadanych GitHub |
| --- | --- | --- | --- |
| Test instalacji PR #629 | `bb7c05bab03940d877f450e3ff64ab248efba751`, testowe połączenie PR z main | [17309681489](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/50487968430/artifacts/17309681489) | `7c3b1fb6eed0bebc16b89c510ff5f12a829a330c207dceb6abba721fd9f25ff0` |
| Kandydat pakietów z main | `91613009aa9ad3f59af249b5f5d79b64f9f7a065` | [17309591188](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/50487500018/artifacts/17309591188) | `d030dfb0ca7be228f5a424555a404c1f9ca1bc57cf93d2d7af63cda453ae3097` |

GitHub oznacza ZIP-y jako wygasające 26 grudnia 2026 r. odpowiednio
o 12:34:51 i 12:30:27 UTC. Odsyłacze do logów pozostają zapisem próby,
nie obietnicą dalszej dostępności ZIP-ów. Powyższe sumy są metadanymi
zewnętrznych ZIP-ów; nie są wynikiem ponownego pobrania ani porównaniem
wewnętrznych plików obu paczek.

## Potwierdzony zakres

- [Log instalacji 27.1.11](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/50487968430/job/155784285617) potwierdza weryfikację wewnętrznych sum wszystkich pięciu archiwów
  i aktywację: `nextcloud_physiotherapy`, `nextcloud_patients`, `nextcloud_dicomplus`, `nextcloud_anatomy_atlas`, `nextcloud_exercise_atlas`.
- Ten sam test potwierdza podstawową odpowiedź HTTP, stronę logowania oraz
  zachowanie syntetycznych rekordów po restarcie w jednorazowym środowisku.
- Zakończono sukcesem 9/9 prób SQLite:
  27.1.11, 28.0.14, 29.0.16, 30.0.17, 31.0.14, 32.0.15, 33.0.12, 34.0.7, 35.0.4.

Wynik nie potwierdza instalacji ZIP-u z main, migracji z istniejącymi
danymi, pełnej pracy w przeglądarce ani gotowości do wdrożenia. Nie
używano serwera właściciela ani danych pacjentów. Przy następnym odbiorze
należy powiązać identyfikator testowanego ZIP-u z commitem, sumą i logiem
instalacji; nie wystarczy zgodność nazwy paczki.
