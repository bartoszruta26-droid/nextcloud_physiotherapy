# Odbiór artefaktów CI Nextcloud przed instalacją (C-07, C-09, C-10)

Procedura uzupełnia [ogólny odbiór pakietów](TESTING.md). Dotyczy wyłącznie artefaktu pobranego z wcześniej zidentyfikowanego, zaufanego przebiegu GitHub Actions. Nie przyjmuj archiwów z nieznanych źródeł.

## 1. Powiąż artefakt z właściwym przebiegiem

- Zapisz repozytorium, identyfikator i odnośnik przebiegu, zdarzenie, identyfikator artefaktu oraz jego nazwę. Jeżeli GitHub udostępnia SHA-256 artefaktu, zapisz go osobno jako sumę **zewnętrznego ZIP-a**, nie sumę którejkolwiek paczki aplikacji.
- Ustal pełny SHA kodu faktycznie pobranego przez krok checkout (np. z dziennika tego kroku). Dla przebiegu PR może to być commit złożenia, nie commit gałęzi PR. Nie podstawiaj automatycznie dzisiejszego HEAD. Gdy nie da się wiarygodnie powiązać artefaktu ze źródłem, wstrzymaj odbiór.
- Rozpakuj wyłącznie zaufany ZIP do nowego pustego katalogu roboczego. Poniższy krok nie rozpakowuje paczek aplikacji.

## 2. Sprawdź trzy sumy bez czytania ścieżek z manifestu

Z katalogu rozpakowanego artefaktu uruchom poniższy przykład Bash/GNU. Zmienna `expected_sha` pochodzi z kroku 1; `source_tree` to ścieżka **bezwzględna** do czystego, zaufanego checkoutu właściwego SHA. Oczekiwane nazwy odpowiadają formatowi `SHA256SUMS` z workflow paczek.

```bash
set -euo pipefail
[[ "$expected_sha" =~ ^[0-9a-f]{40}$ ]]
[[ "$(git -C "$source_tree" rev-parse HEAD)" == "$expected_sha" ]]
[[ "$(<SOURCE_SHA)" == "$expected_sha" ]]
apps=(nextcloud_dicomplus nextcloud_patients nextcloud_physiotherapy)
archives=()
for app in "${apps[@]}"; do archives+=("./$app.tar.gz"); done
sha256sum -- "${archives[@]}" | diff -u SHA256SUMS -
for app in "${apps[@]}"; do
  bash "$source_tree/scripts/verify-nextcloud-package.sh" "./$app.tar.gz" "$app"
done
```

Ta kontrola odrzuca m.in. brak wpisu, dodatkowy wpis, zamianę sum oraz zmianę zawartości paczki. Plik `SHA256SUMS` jest porównywany z nowymi sumami, a jego ścieżki nie są wykonywane ani przekazywane do `sha256sum`. Zachowaj trzy potwierdzone sumy, wersje z `BUILD_INFO.txt` i wynik weryfikacji wraz z SHA źródła. Same sumy nie są podpisem. Odbiór kończy się na etapie artefaktu: nie potwierdza instalacji, migracji, zgodności 27.1.11 ani bezpieczeństwa.

## 3. Odróżnij paczkę do odbioru od zestawu użytego w macierzy

Dwa przebiegi mogą pracować na tym samym `SOURCE_SHA`, ale publikować osobne ZIP-y. Nie stosuj sumy jednego ZIP-a do drugiego i nie zakładaj, że wewnętrzne archiwa są identyczne bez porównania ich trzech sum.

| Przeznaczenie | Przebieg CI i artefakt | SHA-256 zewnętrznego ZIP-a |
| --- | --- | --- |
| Zestaw kandydatów do odbioru, `nextcloud-candidates-*` | [49606299103](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49606299103), artefakt `16909509861` | `fcef66b7366064a85d1e39a51b4c03213cdb747b03760e74c5c7525ae383ba17` |
| Wspólny zestaw do prób instalacyjnych, `nc-install-packages-*` | [49606298489](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49606298489), artefakt `16911327617` | `5bea1d0e5aa21ffb1612d3c0455348ce99409fde9ca0b3bb6dae0e6cddff67da` |

Przykład z 15 grudnia 2026 r.; oba przebiegi użyły testowego commitu scalenia `dd72d2c98e77db3ad5ed465ac85bebf22d79af02`, a nie samego HEAD gałęzi PR. W zestawie do prób instalacyjnych potwierdzono `SOURCE_SHA`, `SHA256SUMS` i trzy paczki aplikacji. Ten ZIP nie zawiera `BUILD_INFO.txt`; w odbiorze wydania użyj w tym celu metadanych właściwego artefaktu kandydatów. Jeżeli przenosisz wynik testów na inny zestaw, powiąż go z tym samym źródłem i porównaj każdą z trzech sum wewnętrznych.

Dziewięć zadań SQLite pobrało wspólny zestaw instalacyjny i zakończyło próbę restartu. Jest to dowód dla tych testów i ich artefaktu, nie potwierdzenie migracji, odtworzenia kopii ani gotowości produkcyjnej.
