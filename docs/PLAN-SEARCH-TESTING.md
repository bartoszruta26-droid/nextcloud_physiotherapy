# Odbiór wyszukiwania konspektów

Wymaga izolowanej instancji Nextcloud 27.1.11 oraz aktualnej wspieranej wersji. Używać wyłącznie fikcyjnych danych. Scenariusze niewykonane.

| ID | Próba | Oczekiwany wynik |
|---|---|---|
| S01 | Puste pole | Wszystkie wczytane konspekty |
| S02 | Fragment tytułu | Tylko dopasowane karty |
| S03 | Fragment opisu | Dopasowana karta |
| S04 | Nazwa pozycji konspektu | Dopasowana karta |
| S05 | Wielkie/małe litery | Jednakowy wynik |
| S06 | Unicode NFKC i odstępy na końcach | Jednakowy wynik |
| S07 | Brak dopasowań | Licznik 0, brak kart |
| S08 | Wyczyszczenie wyszukiwania | Wszystkie karty |
| S09 | Zapis/duplikacja przy aktywnym filtrze | Zachowany filtr, aktualny licznik |
| S10 | Dwa odczyty kończą się w odwrotnej kolejności | Starsza odpowiedź nie zastępuje nowej |

Sprawdzić również działanie klawiaturą i zachowanie istniejącego edytora. Filtr lokalny nie zmienia uprawnień, danych ani zapisanych dawek.
