# BodyParts3D 4.3 – kości obu stóp

BodyParts3D, © Database Center for Life Science (DBCLS), licensed [CC-BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/).

[Źródło danych](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/) · [Oryginalne modele i zasady atrybucji](https://github.com/olivercase/body_parts_3d_api/tree/fd527e6f4daf732fd814314d9257df5877b844bc)

52 pliki OBJ obejmują po 5 kości stępu (łódkowatą, sześcienną i trzy klinowate), 5 kości śródstopia, 14 paliczków i 2 trzeszczki na każdą stronę. Kości skokowe i piętowe obu stóp znajdują się w [PR #486](https://github.com/bartoszruta26-droid/nextcloud_physiotherapy/pull/486).

Każda para trzeszczek ma wspólny identyfikator FMA na daną stronę (FMA45098 po lewej, FMA45097 po prawej). Pliki różnią się geometrią i położeniem. Do identyfikowania poszczególnych modeli używaj nazwy pliku lub identyfikatora FJ ze ścieżki źródłowej.

Wybrano reprezentacje FJ3xxx. Zmieniono tylko nazwy plików. Zachowano oryginalną geometrię, wspólny układ współrzędnych i jednostki (mm). Przy składaniu nie centruj osobno poszczególnych modeli. Materiał edukacyjny bez walidacji klinicznej.

W manifest.tsv podano identyfikatory FMA, liczbę wierzchołków i trójkątów oraz ścieżki źródłowe. W tym katalogu uruchom `sha256sum -c SHA256SUMS`, aby porównać zawartość z identyfikatorami Git LFS źródła. Zachowaj atrybucję i licencję przy redystrybucji.
