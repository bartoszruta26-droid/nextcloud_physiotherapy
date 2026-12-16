# Android: szczegóły pustego konspektu i powtórzonych pozycji

Scenariusz C-06 dla wariantu odbiorcy, do wykonania na odizolowanym
emulatorze. Użyj tylko fikcyjnej lokalnej biblioteki; konto i serwer
Nextcloud nie są potrzebne. Test dotyczy wyłącznie prezentacji kolejności
i komunikatów dla pustych pozycji, nie treści ani zaleceń.

| Dane fikcyjne | Oczekiwany wynik w szczegółach |
| --- | --- |
| Ćwiczenie „Próba A” bez dodatkowych pól tekstowych | „Brak dodatkowego opisu”, bez komunikatu o pustym konspekcie. |
| Konspekt „Próba Pusta” z `items: []` | „Brak zapisanych pozycji konspektu.”, bez ponumerowanych pozycji. |
| Konspekt „Próba Kolejność” z trzema pozycjami o tytułach „Próba A”, „Próba B”, „Próba A” | Dokładnie trzy kolejno ponumerowane pozycje: `1. Próba A`, `2. Próba B`, `3. Próba A`. Powtórzenie pozostaje osobną pozycją. |

Dla ostatniego wiersza zamknij okno przyciskiem „OK”, otwórz inny konspekt,
a następnie wróć do „Próba Kolejność”. Sprawdź, czy kolejność jest ta sama
i czy w szczegółach nie pojawiły się pozycje z poprzedniego okna. Osobno
zapisz wyświetloną treść i ewentualny wynik TalkBack.

**Dowód statyczny:** [LibraryDetails](../clients/android/app/src/main/kotlin/org/physiotherapy/LibraryDetails.kt)
odróżnia pusty konspekt od braku opisu i numeruje elementy w kolejności
tablicy JSON. [MainActivity](../clients/android/app/src/main/kotlin/org/physiotherapy/MainActivity.kt)
przekazuje wybrany rekord i bieżący rodzaj do nowego dialogu.

**Stan odbioru na emulatorze i TalkBack: niewykonany.** Przegląd źródła
nie potwierdza wyświetlenia ani kolejności odczytu na Androidzie.
