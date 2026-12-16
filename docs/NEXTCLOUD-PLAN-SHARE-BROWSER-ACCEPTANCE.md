# Odbiór przeglądarkowy: konspekt dla wskazanego konta

**Status: procedura do wykonania.** Testy usług PHP, restartu i lokalnego ekranu logowania z [próby instalacji](NEXTCLOUD-INSTALL-SMOKE.md) nie stanowią dowodu, że odbiorca może otworzyć konspekt w przeglądarce ani że cofnięcie zostanie pokazane poprawnie.

## Warunki

- Jednorazowy Nextcloud 27.1.11, bez wystawiania go do internetu. Zapisz digest obrazu, pełny `SOURCE_SHA` oraz sumę pakietu Physiotherapy. Użyj tego samego pakietu podczas całej próby.
- Trzy fikcyjne konta w odrębnych profilach przeglądarki: autor A, wyznaczony odbiorca B i niezależny użytkownik C. Jeden fikcyjny konspekt z dwiema łatwo rozróżnialnymi pozycjami; bez materiałów zewnętrznych i bez danych pacjentów.
- Test dotyczy linku przypisanego do konta, nie anonimowego linku do pliku Nextcloud ani publicznego dostępu.

## Kolejność i kryteria

| Krok | Działanie na instancji testowej | Oczekiwany wynik |
|---|---|---|
| 1 | A tworzy link w „Udostępnianiu konspektu”, wskazując B. | Jedno udostępnienie dla B; A nadal widzi własny konspekt. |
| 2 | B otwiera link i uruchamia odtwarzacz. | Widać właściwy tytuł i obie pozycje we właściwej kolejności; start nie zmienia treści konspektu. |
| 3 | C otwiera ten sam link w swojej sesji. | Nie ma tytułu ani pozycji i nie da się uruchomić odtwarzacza. |
| 4 | A cofa udostępnienie. B odświeża dokument w swojej sesji. | Komunikat o niedostępności, bez tytułu, pozycji i możliwości odtwarzania. A nadal ma oryginał. |
| 5 | W osobnym powtórzeniu B ma otwarty podgląd, ale jeszcze nie uruchomił odtwarzacza. Po cofnięciu przez A, B klika start bez odświeżania. | Ponowne sprawdzenie blokuje start i czyści stary podgląd. |

Nie wnioskuj, że cofnięcie wyłącza już uruchomione odtwarzanie albo usuwa zapisaną wcześniej kopię. To oddzielne przypadki, których ta karta nie zalicza.

Zapisz rezultat każdego kroku jako PASS / FAIL / NOT RUN i usuń jednorazową instancję. W dowodach zachowaj wyłącznie etykiety A/B/C, wersje i statusy; pomiń adres udostępnienia, identyfikator, dane sesji i dane logowania. Jeśli nie da się uruchomić przeglądarki na izolowanej instancji, wynik pozostaje **NOT RUN**, nie PASS.

Punkty odniesienia w repozytorium: [formularz](../templates/main.php), [obsługa podglądu i startu](../js/plan-grants.js), [kontroler udostępnień](../lib/Controller/PlanShareController.php).
