# Patients: odbiór responsywności i dostępności

Testy do wykonania na izolowanej instancji Nextcloud 27.1.11 oraz aktualnej wspieranej wersji. Wyłącznie syntetyczne rekordy. Zmiana CSS nie potwierdza zgodności WCAG ani działania w przeglądarce.

| ID | Scenariusz | Kryterium akceptacji |
| --- | --- | --- |
| R01 | Widok 320 CSS px | Brak przewijania całej strony w poziomie z powodu formularza |
| R02 | Widok 480 CSS px | Formularz ma jedną kolumnę |
| R03 | Widok 768 CSS px | Pola mieszczą się w dostępnej przestrzeni |
| R04 | Powiększenie przeglądarki do 200% | Pola i etykiety pozostają dostępne |
| R05 | Długie syntetyczne etykiety | Tekst nie wychodzi poza kartę |
| R06 | Długie wartości w tabeli | Dane zawijają się lub tabela przewija się wewnętrznie |
| R07 | Klawiatura Tab i Shift+Tab | Fokus jest widoczny na każdym kontrolowanym elemencie |
| R08 | Motyw jasny i ciemny | Obrys fokusu pozostaje widoczny w obu motywach |
| R09 | Widok dotykowy do 480 px | Przyciski mają wysokość co najmniej 44 CSS px |
| R10 | Audyt z długą syntetyczną nazwą | Wiersz zawija się bez obcinania informacji |

Zarejestrować wersję serwera i przeglądarki, rozmiar okna, rezultat każdego scenariusza i ewentualne zrzuty wyłącznie danych fikcyjnych. Nie uznawać tej listy za wykonane testy.
