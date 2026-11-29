# Moduł Mortys & Attacks (Pocket Mortys)

Jeden ekran, `mba` (panel urządzenia > Mortys & Attacks): dwie zakładki, wszystkie Morty z ruchami (poziom nauki + opis) i wszystkie ruchy z Mortymi, którzy je znają. Wyszukiwarka, filtry (rzadkość, typ, wymiar, kategoria) i suwak poziomu. Lista buduje się z `SP`, `MV`, `DIM` i `ROAM`, więc nowe Morty i ruchy pojawiają się same.

Pliki modułu: `mba.js` (ekran), `movelabels.js` (**wspólne** opisy ruchów: etykiety, ikony buffów, opisy; używa ich też Lab) i `mba.css` (lista i karty ruchów).

## Jak tego używać

1. Otwórz `modules/mba/sandbox.html` (dwuklik, działa z dysku). Cała gra jest załadowana, na dole pasek: preset stanu gracza, przycisk ekranu **Mortys & Attacks**, **Smoke test** i **State**. Nic się nie zapisuje.
2. Własną wersję pliku wypróbujesz tak: `sandbox.html?src=../../moje/mba_nowy.js` (ścieżka względem głównego folderu gry).
3. Gdy wszystko gra, odeślij mi plik. Ja wstawiam go do gry i puszczam testy.
Plik `movelabels.js` jest ładowany osobno (przed Settings, jak dawniej), a `mba.js` na końcu. Kolejność w `index.html` się nie zmieniła.
Potrzebujesz całego folderu gry (`shared/`, `js/core.js`, `grafiki/`).

## Kontrakt

Rejestruje ekran `mba`. Globalnie wystawia `mbF mbTab mbQ mbLv mbDim mbMv mbMorty mbL mba`. `movelabels.js` wystawia `mdesc mlab pic mdl mcat` (nie ma ekranu).
Stan filtrów (`MB`) jest prywatny.

## Gdzie co jest (szukaj po nazwie)

| Co zmienić | Plik, nazwa |
|---|---|
| Karta Morty'ego, statystyki, ewolucja | `mba.js`: `mbMorty()` |
| Karta ruchu, rozwijany opis | `mba.js`: `mbMv()` |
| Skąd Morty spawnuje (tekst wymiarów) | `mba.js`: `mbDim()` |
| Etykieta ruchu z ikonami, kategoria, długi opis | `movelabels.js`: `mlab()`, `mcat()`, `mdesc()` |
| Wygląd list i kart | `mba.css` |

## Testy

- `node tools/check_modules.js .`: nagłówek i kod zgodne, przyciski używają tylko nazw globalnych, testy Node.
- `node tools/screens_snapshot.js . | diff - tests/screens_baseline.txt`: brak wyjścia = gracz widzi to samo co przedtem.
- `node tools/e2e_menus.js .`: m.in. Mortys & Attacks (wyszukiwarka, filtry, suwak poziomu, zakładka Attacks).