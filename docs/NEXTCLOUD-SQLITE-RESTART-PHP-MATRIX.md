# Macierz odbioru: wersja Nextcloud, PHP CLI i restart SQLite

W przebiegu [49606298489](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49606298489) wszystkie zadania
korzystały z testowego commitu scalenia
`dd72d2c98e77db3ad5ed465ac85bebf22d79af02`.
W logach każdego zadania potwierdzono osobno świeżą instalację SQLite
oraz zachowanie nowego syntetycznego wpisu po restarcie kontenera.

| Nextcloud | Zaobserwowany PHP CLI | Świeża instalacja i zapis po restarcie |
| --- | --- | --- |
| 27.1.11 | 8.2.22 | [Zaliczone](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49606298489/job/152763311942) |
| 28.0.14 | 8.2.27 | [Zaliczone](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49606298489/job/152763311825) |
| 29.0.16 | 8.2.29 | [Zaliczone](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49606298489/job/152763311739) |
| 30.0.17 | 8.3.28 | [Zaliczone](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49606298489/job/152763311939) |
| 31.0.14 | 8.3.30 | [Zaliczone](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49606298489/job/152763311810) |
| 32.0.15 | 8.3.37 | [Zaliczone](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49606298489/job/152763311961) |
| 33.0.12 | 8.4.28 | [Zaliczone](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49606298489/job/152763311913) |
| 34.0.7 | 8.5.13 | [Zaliczone](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49606298489/job/152763311852) |
| 35.0.4 | 8.5.13 | [Zaliczone](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49606298489/job/152763311698) |

Nie jest to macierz dowolnych kombinacji Nextcloud i PHP: PHP pochodził
z obrazu danej wersji. Nie potwierdza MariaDB, PostgreSQL, ARM64,
migracji istniejącej instancji ani odzyskania z kopii. Dla każdej z tych
prób zapisz osobno wersję i identyfikator obrazu, silnik bazy, architekturę,
pełny SHA kodu, sumy testowanych paczek i link do wyniku.

Na `main` w chwili kontroli był inny commit:
`a70fd0c33e02a6f72635feb92b55f94f9ba24522`. Jego
[przebieg pakietowania](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/49668080922)
nie daje wyniku instalacji ani restartu. Nie przenoś na niego zielonego
wyniku z tabeli. Nadal nie wykonano wdrożenia ani oceny klinicznej.
