# Atlas anatomiczny 3D

## Jak znaleźć strukturę

W katalogu BodyParts3D wpisz identyfikator w polu **Wyszukaj model**. Wpisanie pełnego numeru FJ wybiera konkretną geometrię. Numer FMA łączy modele opisujące tę samą strukturę. Jeżeli wyników brakuje, wyczyść filtr układu i wybierz wszystkie modele.

Przykład z katalogu 4.3

1. Wpisz `FJ1285` albo `fj: 1285`.
2. Kliknij **Pokaż modele FMA58300**. Przycisk usuwa ograniczenia bieżącego filtra i pokazuje wszystkie modele z tym FMA.
3. Na liście znajdziesz m.in. FJ1285 i FJ1286, opisane jako „Left choroid”. Możesz też wpisać `fma: 58300` bezpośrednio.

W Z-Anatomy użyj pola **Szukaj we wszystkich układach Z-Anatomy**. Przeszukuje ono lokalny indeks nazw i układów. Kliknięcie wyniku pobiera odpowiednią warstwę. Numer węzła po znaku # ma znaczenie w obrębie danego pliku GLB. Nie używaj go jako numeru FMA lub FJ.

## Praca z warstwami

- **Wczytaj model** zastępuje scenę. **Dodaj warstwę** zachowuje pozostałe układy i ustawienie kamery.
- Przeciągnij, aby obrócić model. Użyj kółka myszy lub gestu dwoma palcami, aby zmienić przybliżenie.
- Włącz **Wybór wielu struktur** lub przytrzymaj Shift podczas wybierania. Suwak **Krycie** działa na zaznaczone siatki.
- **Izoluj** pozostawia widoczne zaznaczenie. **Pokaż wszystkie** przywraca ukryte siatki. Aby odsłonić tylko jedną, wybierz ją z wyników wyszukiwania w załadowanych warstwach.
- Wybierz płaszczyznę i przesuń suwak przekroju. **Odwróć przekrój** zmienia widoczną stronę. **Bez przekroju** wyłącza cięcie. Powierzchnie cięcia pozostają otwarte.
- **Tryb oszczędny** obniża rozdzielczość i ogranicza dekodowanie kolejnych warstw do jednego procesu roboczego.

## Moje widoki na tym urządzeniu

Trzy miejsca zapisu obejmują warstwy, kamerę, przekrój, widoczność, zaznaczenie i krycie. Ponowny zapis w tym samym miejscu zastępuje poprzedni widok. Przeglądarka przechowuje widoki lokalnie dla danego konta i ścieżki atlasu. Wyczyszczenie danych witryny usuwa zapisy. Po zmianie wersji modeli zapis może wymagać odtworzenia ręcznego.

## Kontrola klasyfikacji BodyParts3D 4.3

Filtr **Dawna kategoria „Pozostałe”** pozwala przejrzeć 651 wpisów źródłowych. Poniższe liczby dotyczą geometrii po przypisaniu głównego układu przez słownik atlasu.

| Układ | Modele |
|---|---:|
| Oddechowy | 224 |
| Nerwowy | 139 |
| Mięśniowy | 99 |
| Krwionośny | 51 |
| Pokarmowy | 40 |
| Narządy zmysłów | 35 |
| Kostno-stawowy | 29 |
| Dokrewny | 12 |
| Rozrodczy | 12 |
| Powłokowy | 5 |
| Moczowy | 3 |
| Limfatyczny | 2 |
| **Razem** | **651** |

W tej grupie jest 425 różnych identyfikatorów FMA. Z nich 71 występuje wielokrotnie. Dla każdego powtarzającego się FMA przypisania układu są zgodne. Wszystkie 651 wartości SHA-256 w manifeście jest różnych. Samo powtórzenie FMA nie uzasadnia usuwania modelu.

Kontrola obejmuje spójność katalogu. Poprawność anatomiczna przypisań i wzajemnego położenia warstw wymaga niezależnej oceny.

## Instalacja podglądu

Z katalogu głównego repozytorium uruchom `bash scripts/package-nextcloud.sh`. Użyj archiwum `nextcloud_anatomy_atlas.tar.gz` z katalogu `dist`. Pakowanie przygotowuje podgląd, dekoder Draco i indeks Z-Anatomy. Samo skopiowanie katalogu źródłowego pomija ten etap. Przeglądarka musi obsługiwać WebGL2. Zachowaj informacje licencyjne i autorstwa w katalogu third_party.
