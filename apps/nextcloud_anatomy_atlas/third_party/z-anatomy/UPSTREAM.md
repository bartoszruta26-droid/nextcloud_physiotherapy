# Z-Anatomy – pełny zestaw siedmiu plików GLB

[Źródło plików](https://github.com/nqwrc/3d-anatomy/tree/8ca3b7421bcfbe88b85859eb1983d5cf79f21749/public/models). Kopie bez zmian. Weryfikacja w tym katalogu poleceniem `sha256sum -c SHA256SUMS`.

| Plik | Układ | Liczba siatek glTF |
| --- | --- | ---: |
| skeletal.glb | szkieletowy | 160 |
| joints.glb | stawy | 184 |
| muscular.glb | mięśniowy | 341 |
| cardiovascular.glb | sercowo-naczyniowy | 429 |
| lymphatic.glb | limfatyczny | 100 |
| nervous.glb | nerwowy | 317 |
| visceral.glb | narządy wewnętrzne | 105 |

Modele edukacyjne wymagają lokalnego dekodera KHR_draco_mesh_compression. Nie są jeszcze ładowane przez widok atlasu. Liczba siatek nie odpowiada liczbie struktur anatomicznych.

- BodyParts3D - The Database Center for Life Science - [CC-BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/)
- Z-Anatomy - The open source atlas of anatomy - [CC-BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

Zachowaj pełną informację z [License.txt](License.txt) przy dystrybucji. Wykaz dotyczy całej kolekcji. Przed wykorzystaniem komercyjnym zweryfikuj pochodzenie poszczególnych siatek, zwłaszcza ograniczenia dla ucha wewnętrznego i nerki. Samo filtrowanie nazw nie potwierdza licencji.

**Ograniczenia dystrybucji** — pełny zestaw przeznaczony wyłącznie do użytku niekomercyjnego. Plik visceral.glb zawiera Kidney.l i Kidney.r (lissiecowley, CC BY-NC 4.0). Źródło wskazuje też Anatomy of the Inner Ear (University of Dundee School of Medicine, CC BY-NC-SA 4.0). Nie dołączać pełnego zestawu do wydań komercyjnych.
