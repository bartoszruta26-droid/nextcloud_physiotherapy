# Android: komunikaty wyszukiwania w trybie odbiorcy

**Stan: NOT RUN na emulatorze i w TalkBack.** W źródle potwierdzono oznaczenie
licznika jako uprzejmego regionu aktualizacji, wyliczanie jego tekstu na
podstawie wyników oraz powiązanie przycisku czyszczenia z niepustą frazą.
Nie jest to potwierdzenie wypowiedzenia komunikatu ani położenia fokusu.

Użyj lokalnego wariantu odbiorcy na odizolowanym emulatorze z dwiema
fikcyjnymi pozycjami „Próba zielona” i „Próba niebieska”. Nie loguj się i
nie łącz z serwerem. Włącz TalkBack, jeśli jest dostępny na obrazie testowym.

| Krok | Co porównać |
| --- | --- |
| W wyszukiwarce na liście konspektów wpisz „zielona”. | Jedna pozycja i „Wyniki: 1”. Oddzielnie zanotuj, czy i co wypowiedział czytnik. |
| Dopisz „zz”, poczekaj i zmień frazę z powrotem na „zielona”. | Najpierw „Brak wyników wyszukiwania.”, następnie „Wyniki: 1”. Brak samoczynnego otwarcia szczegółów. |
| Otwórz znalezione szczegóły i zamknij przyciskiem „OK”. | Zachowana fraza i ten sam wynik. Zapisz, dokąd faktycznie wrócił fokus, zamiast zakładać jego położenie. |
| Wybierz „Wyczyść wyszukiwanie”. | Obie pozycje, „Wyniki: 2”; przycisk czyszczenia staje się nieaktywny. |
| W oddzielnej próbie uruchom pustą fikcyjną bibliotekę bez frazy. | „Biblioteka jest pusta.”, nie komunikat o braku dopasowań. |

Zapisz wersję Androida i czytnika oraz rozdziel wynik wizualny, wypowiedzenie
komunikatu i fokus. Jeżeli czytnik grupuje szybkie komunikaty, nie zakładaj
kolejności co do każdego znaku; powtórz kroki pojedynczo po zatrzymaniu wpisywania.

Źródła: [kontrolki i odświeżanie](app/src/main/kotlin/org/physiotherapy/MainActivity.kt)
oraz [etykiety wyników](app/src/main/kotlin/org/physiotherapy/LibrarySearch.kt).
