# Metryka odbioru paczek kandydujących: a70fd0c

**Wynik: 3/3 pakiety sprawdzone statycznie. To nie jest potwierdzenie instalacji ani wydanie.**

- Źródło: `main`, pełny SHA `a70fd0c33e02a6f72635feb92b55f94f9ba24522`.
- [Pakowanie: przebieg 49668080922](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49668080922), zdarzenie `push`, próba 1, wynik `success`.
- [Artefakt 16939037710](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49668080922/artifacts/16939037710). SHA-256 zewnętrznego ZIP-a: `a921bf33123396825f38ca4ef04746607504994edc3c287cfbc6a8c7b975a4d9`.
- [Oddzielne kontrole statyczne 49668081259](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49668081259), zdarzenie `push` dla tego samego SHA, wynik `success`. Późniejsze anulowane przebiegi nie zastępują dowodu z tej pary.

| Identyfikator z manifestu | Wersja | SHA-256 wewnętrznego archiwum |
| --- | --- | --- |
| `nextcloud_dicomplus` | 0.1.0 | `fb6ab8e78d853ded763e0daa80c2378846567c48d37c8d37d5f2cfcbe0de4140` |
| `nextcloud_patients` | 0.3.0 | `e4180874e7ccba0f743bcaf2dc46a4564173ffdc5ed7e24a6f1facf71832ad00` |
| `nextcloud_physiotherapy` | 0.6.0 | `d3b9382cd68957694f8653163d11433f15f4580f41d3bc09d4f62dd0d467e13c` |

Ponownie pobrano wskazany ZIP, porównano jego sumę, odczytano `SOURCE_SHA`,
porównano sumy trzech znanych plików z manifestem i uruchomiono
`verify-nextcloud-package.sh` z przypiętego SHA dla każdego archiwum.
Nie rozpakowywano pakietów aplikacji do instalacji.

**NOT RUN dla tego artefaktu:** instalacja na Nextcloud 27.1.11 lub nowszym,
migracja, ponowne uruchomienie i badania kliniczne. Nie przenosić na ten
artefakt wyniku instalacji otrzymanego dla innego SHA. Procedura powtórzenia:
[odbiór artefaktów CI](NEXTCLOUD-CI-ARTIFACT-ACCEPTANCE.md).
