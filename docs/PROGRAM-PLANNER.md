# Program wielodniowy — pierwsza wersja sesyjna

Panel w prywatnym katalogu Physiotherapy umożliwia ręczne przypisywanie jednego zapisanego konspektu do wybranego dnia od 1 do 30. Ten sam konspekt można przypisać do wielu dni; dni bez przypisania pozostają puste. Nie ma automatycznego doboru ćwiczeń lub dawkowania.

- Wybierz dzień i konspekt, następnie **Przypisz do dnia**. Zastąpienie istniejącego przypisania wymaga potwierdzenia. Przypisanie nie zmienia źródłowego konspektu.
- Lista pokazuje dni w kolejności rosnącej. **Odtwórz** uruchamia istniejący odtwarzacz prywatnego konspektu. Usuń dzień lub wyczyść cały program (potwierdzenie).
- Przypisanie przechowuje identyfikator i numer rewizji widocznej w ostatnio pobranej liście. **Odśwież konspekty** pobiera ponownie prywatną listę. Zmieniona rewizja, brak konspektu lub niepotwierdzona lista blokują odtworzenie do czasu ponownego potwierdzenia; zmienioną wersję trzeba ręcznie przypisać. To nie jest sprawdzanie na żywo przy każdym odtworzeniu.
- Program jest wyłącznie w pamięci otwartej strony. Nie jest zapisywany na serwerze, nie używa pamięci trwałej przeglądarki, nie jest publikowany ani przypisywany do pacjenta. Nie rejestruje wykonania ćwiczeń i nie tworzy zdarzeń kalendarza.
- Testy: `node --test tests/program-planner.test.js tests/plan-copy.test.js tests/plan-section-templates.test.js`. Atrapy DOM testują wybór, odświeżenie, potwierdzanie zastąpienia i brak odtworzenia zmienionej rewizji. Odbiór integracyjny na Nextcloud wymaga dwóch syntetycznych planów, zmian i usunięcia jednego z nich, nieudanego odświeżenia, sprawdzenia klawiatury, prywatnego odtwarzacza oraz ponownego wejścia na stronę.

Trwałe programy, niezależne migawki wielodniowe, wersjonowanie i kontrolowane udostępnianie pozostają odrębnymi zadaniami.
