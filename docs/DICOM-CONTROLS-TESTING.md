# DICOM Plus: odbiór układu kontrolek

Wyłącznie syntetyczne dane. Próby manualne do wykonania, bez walidacji klinicznej.

| ID | Próba | Oczekiwany wynik |
|---|---|---|
| U01 | Ekran 320 CSS px | Kontrolki mieszczą się w widoku |
| U02 | Ekran 480 CSS px | Etykiety zawijają się |
| U03 | Ekran 768 CSS px | Zawijanie pasków narzędzi |
| U04 | Powiększenie przeglądarki do 200% | Dostępne przyciski i pola |
| U05 | Długie nazwy serii | Wybór serii nie poszerza paska |
| U06 | Długie komunikaty techniczne | Zawijanie komunikatu |
| U07 | Tab i Shift+Tab | Widoczny fokus na kontrolkach |
| U08 | Jasny i ciemny motyw | Widoczny obrys fokusu |
| U09 | Telefon | Wysokość przycisków co najmniej 44 CSS px |
| U10 | Syntetyczny obraz w układach 1–4 | Brak regresji położenia nakładek, zoomu i przewijania |

Zmiany ograniczone do CSS kontrolek. U10 wymaga porównania przed/po i nie stanowi walidacji pomiarów.
