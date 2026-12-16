# Ponowne używanie zapisanych konspektów

Zapisany prywatny konspekt może pełnić rolę podstawy kolejnych zajęć. W liście właściciela wybierz **Utwórz kopię do edycji**. Używa to istniejącej operacji duplikowania na serwerze (nowy identyfikator, rewizja 1, kopia zapisanej treści). Operacja tworzy rekord od razu; zamknięcie edytora nie usuwa tej kopii. Nie zmienia oryginału i nie kopiuje rekordów udostępnień. Nie jest to osobny trwały katalog oznaczonych szablonów.

Serwer duplikuje aktualną zapisaną wersję w chwili obsługi żądania, nie gwarantuje kopiowania wcześniejszej wersji widocznej w nieodświeżonej liście. Edytor ładuje nowy rekord według zwróconego identyfikatora, a nie według nazwy czy kolejności listy. W razie zmian edytora w trakcie operacji kopia pozostaje dostępna na liście; bieżące zmiany nie są nadpisywane. Niepewnego wyniku nie ponawiaj bez sprawdzenia listy.

Karta konspektu pokazuje liczbę pozycji, kolejnych grup sekcji, kroków (serie i przerwy), czas odliczania i liczbę kroków ręcznych. To czas zaprogramowanego minutnika, nie rzeczywisty czas terapii. Wyszukiwarka obejmuje też nazwy sekcji. Parametry i instrukcje nadal zatwierdza człowiek.

Testy: `node --test tests/plan-copy.test.js tests/plan-section-templates.test.js`. Odbiór na serwerze: kopia prywatna, brak odziedziczonych udostępnień, niezależna zmiana nazwy, zachowanie migawki po usunięciu ćwiczenia z katalogu, odrzucenie konfliktu rewizji, odświeżenie listy po przerwaniu połączenia i zachowanie równoległej edycji. Testy JS używają atrap API i DOM; nie zastępują odbioru serwerowego.
