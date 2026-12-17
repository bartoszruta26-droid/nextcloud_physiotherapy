# BodyParts3D 4.3 – czaszka i zęby

BodyParts3D, © Database Center for Life Science (DBCLS), licensed [CC-BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/).

[Źródło danych](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/) · [Oryginalne modele i zasady atrybucji](https://github.com/olivercase/body_parts_3d_api/tree/fd527e6f4daf732fd814314d9257df5877b844bc)

Zestaw zawiera 50 plików OBJ.

- 22 kości czaszki z serii FJ6xxx, w tym żuchwa (mandible.obj) i obie szczęki (left-maxilla.obj, right-maxilla.obj).
- 28 zębów z serii FJ1xxx, po 7 na każdą ćwiartkę uzębienia. Brak trzecich zębów trzonowych. Pliki zębów mają końcówkę -tooth.obj.

Zmieniono tylko nazwy plików. Zachowano oryginalną geometrię, układ współrzędnych i jednostki (mm). Przy składaniu nie centruj osobno poszczególnych modeli. Import nie potwierdza dopasowania zgryzu. Materiał edukacyjny bez walidacji klinicznej.

W manifest.tsv podano identyfikatory FMA, liczbę wierzchołków i trójkątów oraz ścieżki źródłowe. W tym katalogu uruchom `sha256sum -c SHA256SUMS`, aby porównać zawartość z identyfikatorami Git LFS źródła. Zachowaj atrybucję i licencję przy redystrybucji.
