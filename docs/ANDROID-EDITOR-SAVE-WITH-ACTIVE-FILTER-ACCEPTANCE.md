# Android: zapis ćwiczenia, którego nie widać w bieżącym widoku

Scenariusz odbioru C-05 dla lokalnego wariantu administratora.
Na odizolowanym emulatorze użyj wyłącznie fikcyjnej biblioteki.
Zacznij od jednego przykładowego konspektu „Konspekt Alfa” i jednego
ćwiczenia „Próba Alfa”. Bez konta, połączenia z serwerem i danych medycznych.

| Próba | Co zapisać w wyniku |
| --- | --- |
| W „Ćwiczeniach” wpisz filtr `Alfa`. Dodaj ćwiczenie „Próba Beta”. | Status zapisu i licznik sprawdź oddzielnie. Po sukcesie pole nazwy jest puste, filtr nadal brzmi `Alfa`, a lista nie zmienia liczby dopasowań. |
| Wyczyść filtr. | „Próba Beta” pojawia się dokładnie raz. To potwierdza obecność wpisu w lokalnym widoku bez ponawiania zapisu. |
| Przełącz na „Konspekty” i dodaj ćwiczenie „Próba Gamma”. | Po sukcesie nadal widać „Konspekty”, bez nowej pozycji tego rodzaju. W „Ćwiczeniach”, przy pustym filtrze, „Próba Gamma” pojawia się dokładnie raz. |

Jeżeli w trakcie którejkolwiek próby nie widać potwierdzenia zapisu,
zanotuj to osobno od wyniku listy. Brak wiersza w aktualnie przefiltrowanym
widoku nie jest dowodem nieudanego zapisu. Nie naciskaj ponownie
„Dodaj ćwiczenie”, zanim sprawdzisz właściwą sekcję i wyczyścisz filtr.

**Przegląd źródła:** [MainActivity](../clients/android/app/src/main/kotlin/org/physiotherapy/MainActivity.kt)
po sukcesie czyści pole nowej nazwy i odświeża listę z bieżącej sekcji oraz
frazy. Nie resetuje ich w obsłudze zapisu. Potwierdzenie pochodzi z osobnej
kontrolki niż licznik dopasowań.

**Próba emulatora: niewykonana.** Nie potwierdzono wyświetlenia ani odczytu
statusu przez TalkBack. Nie wykonano kompilacji, podpisu ani publikacji.
