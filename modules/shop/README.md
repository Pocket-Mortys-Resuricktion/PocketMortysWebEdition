# Moduł Shop (Pocket Mortys)

Ekrany sklepu (mapa > Shop): lada z Rickiem (`shopfront`), lista przedmiotów z cenami i przyciskiem kupna (`shop`) oraz ekran Customize (`avatars`).
Ceny i lista przedmiotów są w `shared/data.js` (`SHOP`), a samo kupowanie to `shopBuy()` w `shared/engine.js`. Ten moduł tylko to pokazuje.

Pliki: `shop.js` (kod, ekrany, teksty) i `shop.css` (lista przedmiotów, nagłówek, przycisk kupna).

## Jak tego używać

1. Otwórz `modules/shop/sandbox.html` (dwuklik). Cała gra jest załadowana, na dole pasek: preset stanu gracza, przyciski ekranów (Counter, Item list, Customize),
   **Smoke test** (każdy ekran na każdym presecie) i **State** (podgląd `G`). Nic się nie zapisuje. Preset "Rich, high level" jest dobry do testowania kupowania.
2. Własną wersję pliku wypróbujesz tak: `sandbox.html?src=../../moje/shop_nowy.js` (ścieżka względem głównego folderu gry).
3. Gdy wszystko gra, odeślij mi `shop.js` i/lub `shop.css` (plus nowe pliki z `grafiki/`). Ja wstawiam je do gry i puszczam testy.

Potrzebujesz całego folderu gry (`shared/`, `js/core.js`, `grafiki/`).

## Kontrakt (nie zmienia się)

Rejestruje ekrany `shopfront`, `shop`, `avatars` (`Game.screen`). Globalnie wystawia: `pick fl buyit sfgo shopfront sfpos SI SF`.
**Uwaga:** `SI` (ikony przedmiotów) jest używane także przez `storage.js` i `device.js`, więc nie zmieniaj jego nazwy ani kształtu bez zmiany tamtych plików.
Przyciski w HTML nie ruszają prywatnych zmiennych modułu (`SH` = wybrany przedmiot, `SM` = komunikat pod listą; oba zerują się przy każdym `view()`).

## Gdzie co jest w `shop.js` (szukaj po nazwie)

| Co zmienić | Nazwa |
|---|---|
| Ikony przedmiotów (chip, serum…) | `SI` |
| Ikona monety | `COIN` |
| Lada: obrazek i położenie przycisków (Items / Customize / wstecz) | `SF` (współrzędne), `sfpos()`, `sfgo()`, `shopfront()` |
| Wybór przedmiotu i kupno, komunikat po kupnie | `pick()`, `buyit()`, `fl()` |

Wygląd listy (żółte tło w paski, różowy nagłówek, niebieskie karty przedmiotów, zielony przycisk kupna) jest w `shop.css`: `.shop`, `.shdr`, `.it`, `.pr`, `.buyb`, `.sbar`, `.sch`.
Przyciski na obrazkach i wspólny wygląd są w `modules/title/title.css` i `css/base.css`, nie w tym module.

## Testy

- `node tools/check_modules.js .`: nagłówek i kod zgodne, przyciski używają tylko nazw globalnych, testy Node.
- `node tools/e2e_places.js .`: 38 sprawdzeń w przeglądarce (sklep: lada, kupowanie z monetami i bez; Healing Center, Lab, portal).
- `node tools/screens_snapshot.js . | diff - tests/screens_baseline.txt`: brak wyjścia = gracz widzi to samo co przedtem.
