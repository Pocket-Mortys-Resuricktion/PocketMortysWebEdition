# Moduł Portal (Pocket Mortys)

Jeden ekran, `portal` (mapa > Portal): lista wymiarów z progami poziomu gracza i podróż do wybranego wymiaru.
Wymiary i progi są w `shared/data.js` (`DIM`, kolejność = numer wymiaru): Mortyland (poziom 1), Plumbubo Prime 51b (5), Mortopia (15), GF Mortanic (30).
Ten moduł tylko pokazuje listę i zmienia `G.dim`. Mapy, miejsca (Storage, Shop, Heal, Lab, Portal) i dzikie Morty danego wymiaru są w `DIM` oraz w `modules/map/walkmaps.js`.

Plik: `portal.js` (13 linii: kod, ekran, teksty). Moduł **nie ma własnego CSS**: przyciski i karty są z `css/base.css` i `css/gamelook.css`.

## Jak tego używać

1. Otwórz `modules/portal/sandbox.html` (dwuklik). Cała gra jest załadowana, na dole pasek: preset stanu gracza, przycisk ekranu **Portal**,
   **Smoke test** i **State**. Nic się nie zapisuje.
   Presety mają znaczenie: **New player** (poziom 1) ma zablokowane wymiary, **Mid game** (poziom 30) ma wszystkie odblokowane, **Rich, high level** (99) też.
2. Własną wersję pliku wypróbujesz tak: `sandbox.html?src=../../moje/portal_nowy.js` (ścieżka względem głównego folderu gry).
3. Gdy wszystko gra, odeślij mi `portal.js`. Ja wstawiam go do gry i puszczam testy.

Potrzebujesz całego folderu gry (`shared/`, `js/core.js`, `modules/map/walk.js`, `grafiki/`).

## Kontrakt (nie zmienia się)

Rejestruje ekran `portal` (`Game.screen`). Globalnie wystawia tylko `tp(i)`, które woła przycisk wymiaru, a także testy (`tools/e2e_places.js`).
`tp(i)` sprawdza próg poziomu (`DIM[i][2]` kontra `G.pl.l`), potem czy gracz już nie jest w tym wymiarze, ustawia `G.dim = i`,
woła `WALK.arrive("portal")` (Rick pojawia się przy portalu nowej mapy), wraca na mapę (`S="menu"`) i zapisuje (`save()`).
Komunikaty trafiają do wspólnej linii `N`.

## Gdzie co jest w `portal.js` (szukaj po nazwie)

| Co zmienić | Nazwa |
|---|---|
| Podróż: warunki, komunikaty ("unlocks at player level…", "You are already here.", "You step through the portal…") | `tp()` |
| Wygląd listy: nagłówek, opis "You are in …", przyciski wymiarów, zablokowane z poziomem | `Game.screen("portal",{html:…})` |

Wszystko jest w tych dwóch miejscach, bo moduł jest bardzo mały. Progi poziomu i nazwy wymiarów zmieniasz w `shared/data.js` (`DIM`), nie tu.

## Testy

- `node tools/check_modules.js .`: nagłówek i kod zgodne, przyciski używają tylko nazw globalnych, testy Node.
- `node tools/e2e_places.js .`: 38 sprawdzeń w przeglądarce (m.in. portal: lista wymiarów, wejście do dostępnego, blokada zbyt wysokiego; sklep, Healing Center, Lab).
- `node tools/screens_snapshot.js . | diff - tests/screens_baseline.txt`: brak wyjścia = gracz widzi to samo co przedtem.
