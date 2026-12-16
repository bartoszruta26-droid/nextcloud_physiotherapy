# Program wielodniowy — pierwsza wersja sesyjna

Panel w prywatnym katalogu Physiotherapy umożliwia ręczne przypisywanie jednego zapisanego konspektu do wybranego dnia od 1 do 31. Ten sam konspekt można przypisać do wielu dni; dni bez przypisania pozostają puste. Nie ma automatycznego doboru ćwiczeń lub dawkowania.

- Wybierz dzień i konspekt, następnie **Przypisz do dnia**. Zastąpienie istniejącego przypisania wymaga potwierdzenia. Przypisanie nie zmienia źródłowego konspektu.
- Lista pokazuje dni w kolejności rosnącej, a podsumowanie liczbę przypisanych, gotowych i wymagających sprawdzenia dni. **Dzień wcześniej / Dzień później** przenosi przypisanie wyłącznie na wolny dzień w zakresie 1–31, zachowując rewizję. Zajęte dni nie są nadpisywane. **Odtwórz** uruchamia istniejący odtwarzacz prywatnego konspektu. Usuń dzień lub wyczyść cały program (potwierdzenie).
- **Kopia dla odbiorcy** otwiera istniejący podgląd zapisanej rewizji wybranego dnia. W tym podglądzie właściciel może po przeglądzie treści skorzystać z TXT, wydruku lub zapisu w natywnych Plikach Nextcloud; kliknięcie w planerze nie zapisuje pliku i nie publikuje programu. Nieaktualna lub niedostępna rewizja blokuje tę akcję.
- Przypisanie przechowuje identyfikator i numer rewizji widocznej w ostatnio pobranej liście. **Odśwież konspekty** pobiera ponownie prywatną listę. Zmieniona rewizja, brak konspektu lub niepotwierdzona lista blokują odtworzenie do czasu ponownego potwierdzenia; zmienioną wersję trzeba ręcznie przypisać. To nie jest sprawdzanie na żywo przy każdym odtworzeniu.
- Program jest wyłącznie w pamięci otwartej strony. Nie jest zapisywany na serwerze, nie używa pamięci trwałej przeglądarki, nie jest publikowany ani przypisywany do pacjenta. Nie rejestruje wykonania ćwiczeń i nie tworzy zdarzeń kalendarza.
- Testy: `node --test tests/program-planner.test.js tests/plan-copy.test.js tests/plan-section-templates.test.js`. Atrapy DOM testują wybór, odświeżenie, potwierdzanie zastąpienia, zmianę dnia, podsumowanie i przekazanie aktualnej rewizji do istniejącego podglądu; nie zastępują odbioru na serwerze. Odbiór integracyjny na Nextcloud wymaga dwóch syntetycznych planów, zmian i usunięcia jednego z nich, nieudanego odświeżenia, sprawdzenia klawiatury, prywatnego odtwarzacza oraz ponownego wejścia na stronę.

Trwałe programy, niezależne migawki wielodniowe, wersjonowanie i kontrolowane udostępnianie pozostają odrębnymi zadaniami.

## Lokalny podgląd kalendarza
Wybierz datę i zakres tygodnia (poniedziałek–niedziela) lub miesiąca. Dzień programu oznacza pozycję w wybranym zakresie. Podgląd pokazuje wyłącznie potwierdzone rewizje, a pozostałe zlicza jako zablokowane lub poza zakresem. Program obsługuje 31 dni; krótsze miesiące pokazują nadmiarowe dni jako poza zakresem. Podgląd nie zapisuje zdarzeń ani danych pacjentów. Testy: `node --test tests/program-planner.test.js tests/program-calendar-dates.test.js tests/program-calendar-preview.test.js`.

## Szkic z pojedynczych ćwiczeń

W sekcji „Szablon programu wielodniowego” wybierz własne ćwiczenie, dodaj je do dnia i ustaw kolejność przyciskami „W górę” i „W dół”. Pusty dzień oznacza odpoczynek. Można przygotować do 90 dni po maksymalnie 100 pozycji. Nazwa może zajmować do 240 bajtów UTF-8. „Sprawdź szkic” potwierdza dostęp do ćwiczeń na serwerze. Po zmianie szkicu sprawdź go ponownie. Odświeżenie strony usuwa szkic.

Planer zapisanych konspektów pracuje na rewizjach i ma zakres 1–31. Sprawdzenie szkicu nie przenosi go automatycznie do planera.
