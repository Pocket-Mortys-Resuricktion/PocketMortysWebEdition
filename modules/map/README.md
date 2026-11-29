# Moduł Map i chodzenie (Pocket Mortys)

Mapa (ekran `menu`), chodzenie po niej (canvas), dzikie Morty stojące na mapie i początek oraz koniec walki z mapy. Rick chodzi strzałkami lub padem na ekranie, A wchodzi do miejsca (Storage, Shop, Heal, Lab, Portal) albo do walki z dzikim Mortym; Morty z drużyny idą za nim.

Pliki modułu:
- `map.js` – pasek gracza (HUD), przycisk urządzenia, komunikaty (toast), dzikie Morty wymiaru (`SPN`), `go()` (start walki) i `run()` (koniec walki: wynik, mapa albo Healing Center)
- `walk.js` – chodzenie (obiekt `WALK`: `init`, `show`, `hide`, `arrive`, `reset`), arkusze sprite'ów (`WALKSHEETS`, `WALKSPECIES`)
- `walkmaps.js` – dane map do chodzenia (`WALKMAPS`: ściany, miejsca, NPC)
- `map.css` – mapa, HUD, toasty, dzikie Morty

To najtrudniejszy moduł, więc przeniesiony ostatni. Ładowanie w `index.html` zostało dokładnie takie jak było: `walkmaps.js` i `walk.js` na początku (przed walką), `map.js` po Portalu.

## Jak tego używać

1. Otwórz `modules/map/sandbox.html` (dwuklik, działa z dysku). Cała gra jest załadowana, na dole pasek: preset stanu gracza, przyciski **Map** i **Wild fight**, **Smoke test** i **State**. Nic się nie zapisuje.
2. Własną wersję pliku wypróbujesz tak: `sandbox.html?src=../../moje/map_nowy.js` (ścieżka względem głównego folderu gry).
3. Gdy wszystko gra, odeślij mi plik. Ja wstawiam go do gry i puszczam testy.
Preset "Mid game" ma pełną drużynę, więc chodzenie i walka działają od razu.
Potrzebujesz całego folderu gry (`shared/`, `js/core.js`, `grafiki/`).

## Kontrakt

`map.js` rejestruje ekrany `menu` i `battle`. Globalnie wystawia `newBattle go run mapv wsync mapReset mapSpawns` (reszta jest prywatna; dzikie Morty czytają tylko `mapSpawns()` i kasują `mapReset()`).
`walk.js` wystawia `WALK` (szczegóły w nagłówku pliku). Zasady dzikich Mortych (miejsca, odrodzenie, limit IV) zostają w `shared/engine.js`, a `walk.js` tylko rysuje i zgłasza "A na miejscu i". Pozycje przycisków miejsc w procentach mapy są w `DIM` (`shared/data.js`).

## Gdzie co jest (szukaj po nazwie)

| Co zmienić | Plik, nazwa |
|---|---|
| Start i koniec walki, komunikaty po przegranej | `map.js`: `go()`, `run()` |
| HUD, przycisk urządzenia, toast | `map.js`: `mapv()`, `wsync()` |
| Ściany, miejsca i NPC na mapie | `walkmaps.js` |
| Sprite'y chodzenia nowego Morty'ego | `walk.js`: `WALKSHEETS`, `WALKSPECIES` |
| Wygląd HUD i mapy | `map.css` |

## Testy

- `node tools/check_modules.js .`: nagłówek i kod zgodne, przyciski używają tylko nazw globalnych, testy Node.
- `node tools/screens_snapshot.js . | diff - tests/screens_baseline.txt`: brak wyjścia = gracz widzi to samo co przedtem.
- `node tests/test_walkmaps.js`: dane map (każdy wymiar ma po jednym miejscu każdego rodzaju, wszystkie osiągalne, 4 dzikie spoty osiągalne).
- `node tools/e2e_walk.js . out`: chodzenie, kolizje, A na każdym miejscu, walka z dzikim Mortym i powrót, porażka -> Healing Center, podróże portalem.
- `node tools/e2e_game_battle.js . out`: cała walka w grze (21 sprawdzeń).