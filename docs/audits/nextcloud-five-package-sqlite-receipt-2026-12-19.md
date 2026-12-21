# Odbiór pięciu pakietów Nextcloud w SQLite, 19 grudnia 2026

Ten zapis rozróżnia paczki faktycznie użyte w próbie instalacyjnej od paczek z osobnego przebiegu `main`.

| Dowód | Próba instalacyjna PR #629 | Osobny przebieg main |
| --- | --- | --- |
| Źródło | `bb7c05bab03940d877f450e3ff64ab248efba751`, próbne scalenie z `4862428bd3533019f7885b3f5deb669839d59586` | `91613009aa9ad3f59af249b5f5d79b64f9f7a065` |
| Artefakt | [17309681489](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/50487968430/artifacts/17309681489) | [17309591188](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/50487500018/artifacts/17309591188) |
| SHA-256 zewnętrznego ZIP-a według GitHub | `7c3b1fb6eed0bebc16b89c510ff5f12a829a330c207dceb6abba721fd9f25ff0` | `d030dfb0ca7be228f5a424555a404c1f9ca1bc57cf93d2d7af63cda453ae3097` |
| Wygaśnięcie według GitHub | 26.12.2026, 12:34:51 UTC | 26.12.2026, 12:30:27 UTC |

W [logu zadania Nextcloud 27.1.11](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/50487968430/job/155784285617) odnotowano dokładny checkout, pobranie **17309681489** i zakończenie świeżej instalacji z ponowną aktywacją pięciu aplikacji. Wersje widoczne w logu:

- Physiotherapy `0.8.1`
- Patients `0.5.2`
- DICOM Plus `0.1.0`
- Atlas Anatomii `0.1.0`
- Atlas Ćwiczeń `0.1.0`

[Lista zadań](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/actions/runs/50487968430) pokazuje sukces dziewięciu prób SQLite, od 27.1.11 do 35.0.4. Szczegółową aktywację wszystkich pięciu aplikacji odczytano z logu dla 27.1.11. Był to jednorazowy kontener CI z syntetycznymi danymi, nie wdrożenie użytkownika.

**Nie przenoś wyniku instalacji na ZIP z `main`.** Różne sumy potwierdzają, że zewnętrzne archiwa nie są identyczne; bez porównania plików wewnętrznych nie wskazują, które pliki się różnią. Nie pobrano ZIP-ów do tego przeglądu, nie wykonano nowej instalacji, migracji ani próby bez Dockera. Po wygaśnięciu artefaktów logi nadal dokumentują historyczny wynik, o ile pozostają dostępne; nie zastępują nowego odbioru.
