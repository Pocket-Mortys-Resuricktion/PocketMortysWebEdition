# Umowa między modułami (CONTRACT)

Ten plik opisuje, jak moduły gry rozmawiają ze sobą. Jeśli podmieniasz moduł na nową wersję, wystarczy, że trzyma się tych zasad,
a reszta gry będzie działać bez zmian. Zmieniając którąkolwiek zasadę, zmień ją tutaj i we wszystkich modułach naraz.

## 1. Pliki i kolejność ładowania (index.html)

```
shared/AttackInfo.js   ruchy (JSON)
shared/MortyInfo.js    Morty (JSON); pozycja na liście = id gatunku, nowe tylko NA KOŃCU
shared/data.js         dane i liczby do strojenia (wymiary, sklep, szanse, XP, BOXMAX = limit kolekcji 440)
shared/engine.js       cała logika gry, bez DOM i bez localStorage (testowana: node tests/test_engine.js)
modules/map/walkmaps.js  dane map do chodzenia
modules/map/walk.js  chodzenie po mapie (canvas)            -> WALK
modules/battle/battle.js  ekran walki                            -> BTL
js/core.js         stan gracza, zapis, router, wspólne elementy UI (też begin(), ALLPOS, FIT)   -> G, S, B, N, SEL, save, view, R, Game, FIT
modules/storage/storage.js  Storage: hub, drużyna i magazyn, decki, ewolucja, My Team   -> ekrany stohub, storage, decks (lista + Edit deck), myteam
modules/shop/shop.js         Sklep: lada, lista przedmiotów, ekran Customize          -> ekrany shopfront, shop, avatars
modules/heal/heal.js         Healing Center                                           -> ekran heal; healAfterLoss() dla strony
modules/lab/lab.js          Morty Lab: wybór Morty'ego i jego ruchów                 -> ekran lab
modules/portal/portal.js       Portal: podróż między wymiarami                          -> ekran portal; tp(i)
modules/map/map.js  Mapa: pasek gracza, dzikie Morty na mapie, start i koniec walki, połączenie z walk.js -> ekrany menu (mapa), battle; mapReset(), mapSpawns()
modules/mba/movelabels.js  opisy ruchów (etykiety w listach)
modules/device/device.js  panel urządzenia (czerwony trapez)                       -> devIsOpen(), devReturn()
modules/settings/settings.js  Ustawienia i reset postępu                               -> ekran settings; rset(n)
modules/title/title.js  ekran tytułowy i zakładanie konta                        -> ekrany title, signup
modules/mba/mba.js  Mortys & Attacks (lista Morty i ruchów)                  -> ekran mba
<script> w index   tylko `R();` (start gry). Wszystkie ekrany są już w osobnych plikach.
```

## 0. Układ folderów (od v48, wzorzec: moduł walki)

```
shared/            wspólne dla gry i wszystkich sandboxów: AttackInfo, MortyInfo, data, engine. JEDNA kopia, nigdzie nie kopiujemy.
modules/<nazwa>/   jeden moduł = własny folder: <nazwa>.js, <nazwa>.css, sandbox.html, README.md
js/core.js, css/   wspólny rdzeń: stan gracza, router, wspólne UI (core.js), wspólny wygląd (base.css) i przemalowanie ekranów (gamelook.css)
grafiki/           obrazki; ścieżki w kodzie liczone od głównego folderu gry
```

Zasady modułu w `modules/`: ścieżki w kodzie i CSS są względem głównego folderu gry (`grafiki/...`, `modules/<nazwa>/<nazwa>.css`),
a `sandbox.html` ma `<base href="../../">`, więc działa tak samo jak `index.html`. Moduł nie ma własnych kopii plików z `shared/`.
Przeniesione (v54): wszystkie moduły: `battle`, `storage`, `shop`, `heal`, `lab`, `portal`, `settings`, `mba` (z `movelabels.js`), `title`, `device`, `map` (z `walk.js` i `walkmaps.js`). W `js/` zostaje tylko `core.js` (stan gracza, router, wspólne UI), a w `css/` `base.css` i `gamelook.css`.

Style (`<link>` w `index.html`, kolejność ma znaczenie, bo późniejszy plik przesłania wcześniejszy):

```
css/base.css       wspólny wygląd: kolory, body, karty, przyciski, plakietki rzadkości
modules/device/device.css  panel urządzenia           (device.js)
modules/title/title.css    ekran tytułowy, konto, przyciski na obrazkach (title.js, sklep, Storage, Heal, Lab)
modules/shop/shop.css       sklep i Customize                 (shop.js)
modules/map/map.css        mapa, HUD, toasty          (map.js)
modules/storage/storage.css  lista decków, My Team, pasek ewolucji    (storage.js); tło decków: ../../grafiki/
(modules/storage/storage_edit.css  ekran Edit deck: ładowany przez storage.js do shadow root razem z battle.css, NIE przez index.html)
modules/mba/mba.css        Mortys & Attacks i karty ruchów (mba.js)
css/gamelook.css   "GAME LOOK": przemalowanie zwykłych ekranów; ładowany OSTATNI i przesłania resztę
modules/battle/battle.css     ekran walki (ładuje go sam battle.js do shadow root)
```

Nowa reguła CSS idzie do pliku swojego modułu. Ścieżki do grafik w CSS są względem pliku CSS (`../grafiki/...`).

Zwykłe skrypty (bez modułów ES), więc gra działa po otwarciu `index.html` z dysku. Zmienne najwyższego poziomu są wspólne dla wszystkich skryptów.

## 2. Stan gracza `G` (zapis w localStorage pod kluczem `K`, dziś `"pmr4"`)

| pole | znaczenie |
|---|---|
| `G.mons` | drużyna, do 5 Morty (kolejność = kolejność w walce, pierwszy prowadzi) |
| `G.box` | magazyn (reszta Morty) |
| `G.dim` | numer aktualnego wymiaru (indeks w `DIM`) |
| `G.c` | Flurbosy |
| `G.it` | przedmioty: `{potion, chip, great, sens, pure, seed}` |
| `G.pl` | gracz: `{l: poziom, xp}` |
| `G.user` | nazwa konta |
| `G.dk`, `G.ad` | 9 decków po 5 miejsc (id Morty lub null); `G.ad` = numer aktywnego decku (jego Morty to `G.mons`) |
| `G.nid` | następne wolne id Morty'ego |
| `G.sk` | licznik serii (silnik, do nagród) |

Pojedynczy Morty: `{s: id gatunku, l: poziom, xp, iv: [4 liczby], hp, id: unikalne id, eq?: wybrane w Labie ruchy}`.
Pola `sx`, `ps` oraz `_d`, `_xm`, `_xv`, `_xl`, `_xr` są tymczasowe (tylko w walce) i nie trafiają do zapisu.

Zasady: pola **tylko dodajemy**, nigdy nie zmieniamy nazwy ani znaczenia. Stary zapis musi się wczytać (migracje są w `core.js`).
Każda zmiana `G` kończy się wywołaniem `save()`.

## 3. Ekrany i router (`core.js`)

- `S` = nazwa aktualnego ekranu, `view(nazwa)` przełącza ekran, `R()` przerysowuje bieżący.
- Ekran rejestruje się: `Game.screen("nazwa", def)`, gdzie `def` to jedno z dwóch:
  - `{ draw() }` ekran sam maluje `#a` (np. sklep, Storage hub, decki),
  - `{ html(), after?, bare? }` `html()` zwraca zawartość pod tytułem gry; `bare` = bez tytułu (pełna warstwa, jak mapa); `after` = po narysowaniu.
- Ekran rozmawia z innymi **tylko** przez `view("nazwa")`. Nie woła funkcji innego ekranu.
- Wejście z mapy: `WALK` zgłasza klucz miejsca (`storage`, `shop`, `heal`, `lab`, `portal`), a strona zamienia go na ekran
  (`storage` -> `stohub`, `shop` -> `shopfront`, reszta tak samo).
- Haki: `Game.beforeView` (lista funkcji `(następnyEkran)=>…`, wołane przed zmianą ekranu, tu moduł zeruje swoje zaznaczenia),
  `Game.afterDraw` (po każdym przerysowaniu; strona używa tego do pokazania lub ukrycia mapy)
  i `Game.relayout` (przy zmianie rozmiaru okna lub obrotu; ekrany z obrazkiem ustawiają tu swoje przyciski na obrazku).
- Nieznana nazwa ekranu = powrót do mapy (`menu`).

## 4. Walka i chodzenie (bez zmian)

- Walka: `BTL.open({G, B, save, done})`; `done` wołane po zakończeniu walki. `B` robi `newBattle(e, spot)`.
- Chodzenie: `WALK.init({wild, onPoi, onWild})`, `WALK.show/hide/arrive/reset` (szczegóły w nagłówku `walk.js`).

## 5. Jak wygląda gotowy moduł (wzór: `modules/storage/storage.js`)

- Cały plik jest jedną funkcją `(()=>{ … })();`, więc jego zmienne i funkcje pomocnicze są prywatne.
- Nagłówek pliku wypisuje: jakie ekrany rejestruje, czego potrzebuje z innych plików i jakie funkcje wystawia globalnie.
- Globalnie wystawione są tylko funkcje wołane z przycisków w HTML (`onclick="…"`). Robi to jedna linia `Object.assign(window,{…})` na końcu pliku.
- Własne zaznaczenia i stan ekranów moduł zeruje we własnym `Game.beforeView`, a własne układanie przycisków podpina do `Game.relayout`.
- Wspólne rzeczy (np. `FIT`, `det`, `card`) są w `core.js`, nie w module.

- **Dotyczy KAŻDEGO pliku, także core.js i strony: przycisk nie nazywa prywatnych zmiennych żadnego pliku (`RS=0`, `MB.q=''`, `DEV` były takimi błędami; dziś `rset(0)`, hak w mba.js, `devIsOpen()`).**
- **Przyciski w HTML wołają tylko funkcje wystawione przez moduł (`onclick="lbpage(0)"`). Nigdy nie przypisują zmiennej modułu (`onclick="LBP=0;R()"` nie zadziała, bo `LBP` jest prywatne).**
  Jeśli przycisk ma zmienić stan ekranu, napisz do tego małą funkcję w module.
- Inne części gry wołają moduł tylko przez to, co moduł wystawia. Dziś są to: `healAfterLoss()` (mapa po przegranej walce: budzisz się w Healing Center), `tp(i)` (portal; używają go też testy),
  `devIsOpen()` / `devReturn()` (czy panel urządzenia jest otwarty; wyjście z ekranu z powrotem do panelu), `rset(n)` (Ustawienia), `mapSpawns()` i `mapReset()` (które dzikie Morty stoją na mapie; testy, i nikt więcej, wołają je zamiast dotykać zmiennej `SPN`) oraz `newBattle(...)` (testy).

## 6. Reguły dla nowego modułu

1. Jeden folder w `modules/<nazwa>/` (plik `.js`, ewentualnie `.css`, `sandbox.html`, `README.md`), na górze pliku komentarz: co robi, czego potrzebuje, co udostępnia.
2. Nie dotyka `localStorage` (tylko `save()`), nie zmienia danych w `data.js` i silniku w locie.
3. Wszystko, czego używa z innych plików, ma być wypisane w komentarzu nagłówkowym.
4. Po zmianie: `node tests/test_engine.js`, `node tests/test_walkmaps.js`, `node tools/screens_snapshot.js . | diff - tests/screens_baseline.txt`,
   a dla modułów dodatkowo `node tools/e2e_storage.js .` (Storage) i `node tools/e2e_places.js .` (sklep, Healing Center, Lab, portal). Oba klikają przyciski jak gracz.
   Menu (v45): `node tools/e2e_menus.js .` (ekran tytułowy, konto, panel, Items, Ustawienia, Mortys & Attacks).

## 7. Narzędzia i strony testowe

- `node tools/check_modules.js .`: bez instalacji. Sprawdza pliki z `index.html`, zgodność nagłówków modułów z kodem (`Object.assign(window,{…})`),
  że przyciski w HTML używają tylko nazw globalnych, zgodność `shared/harness.js` z `index.html`, i uruchamia testy Node. Z `pack` robi też zip: `node tools/check_modules.js . pack`.
- `modules/<nazwa>/sandbox.html` (każdy moduł; `dev/index.html` to spis linków); otwierane z dysku: cała gra, ale na dole pasek: stan gracza (preset), przyciski ekranów tego modułu, "Smoke test", "State". Nic się nie zapisuje.
  Nową wersję modułu wypróbujesz bez ruszania gry: `modules/storage/sandbox.html?src=../../moje/storage_nowy.js` (ścieżka względem głównego folderu gry; na stronach `dev/` względem `dev/`). Gdy wszystko gra, wrzucasz plik do `modules/<nazwa>/`.
- `node tools/dev_smoke.js .` (Playwright): otwiera każdą stronę dev i robi Smoke test.
- Dodajesz nowy plik: dopisz go do `index.html` ORAZ do `ORDER` (i `CSS`) w `shared/harness.js` (check_modules to wyłapie). Kolejność ładowania nie zmienia się przy przenoszeniu plików.
