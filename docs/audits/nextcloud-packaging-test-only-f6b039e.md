# Odbiór pakietów po zmianie obejmującej wyłącznie test

C-07 / C-09 · 16 grudnia 2026

| Ślad | Wynik |
| --- | --- |
| Źródło znanych paczek | `839f19a50ded7fd4d08b13d1d0932bd9b8a61c0e`; [przebieg pakowania 49727234144](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49727234144), artefakt 16966910666. |
| Kolejny `main` | `f6b039e4c617147d91e89ece63a5cf6e00167544`; [porównanie commitów](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/compare/839f19a50ded7fd4d08b13d1d0932bd9b8a61c0e...f6b039e4c617147d91e89ece63a5cf6e00167544) wykazuje wyłącznie nowy `tests/catalogue-search-field-scope.test.js`. |
| Składniki pakowania | Identyczne obiekty Git w 12 sprawdzonych ścieżkach: sześć katalogów Physiotherapy (`appinfo`, `lib`, `templates`, `js`, `css`, `img`), kompletne drzewa Patients i DICOM Plus, `LICENSE`, oba skrypty pakowania i weryfikacji oraz workflow paczek. |
| Kontrole nowego SHA | [Static checks 49732425894](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49732425894): 7/7 zadań, w tym regresje JS i cztery istniejące próby skryptów pakowania w zadaniu JS. Późniejsze anulowane przebiegi nie są dodatkowymi zaliczeniami. |
| Nowy artefakt lub instalacja | Dla `f6b039e` nie znaleziono przebiegu pakowania ani próby instalacyjnej. Nie wyprodukowano ani nie pobrano w tym odbiorze nowych paczek. |

**Decyzja dla odbioru:** gdy potrzebna jest poprzednio zweryfikowana paczka, zachowaj jej rzeczywisty `SOURCE_SHA=839f19a50ded7fd4d08b13d1d0932bd9b8a61c0e`. Identyczne wejścia pakowania nie oznaczają, że nowszy SHA ma własny artefakt, że dwa niezależnie zbudowane archiwa byłyby identyczne bajtowo ani że którakolwiek wersja Nextcloud została ponownie przetestowana. Gdy odbiór wymaga artefaktu z `f6b039e`, dowodem musi być jego własny przebieg pakowania oraz sumy; próbę instalacyjną rejestruje się osobno.
