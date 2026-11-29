# Moduł walki (Pocket Mortys)

To jest **ekran walki z symulacji** wyjęty z gry jako samodzielny moduł. Źródłem prawdy są dwa pliki:

- `battle.js` – cała scena walki (kod + animacje + teksty)
- `battle.css` – cały wygląd sceny

Gra (`index.html`) tylko je wywołuje. **Zmiany wizualne robi się wyłącznie w tych dwóch plikach i w `grafiki/`.** Silnik i dane (`shared/`) są jedną wspólną kopią dla gry i wszystkich sandboxów, więc nie ma tu własnych kopii, które mogłyby się rozjechać.

## Jak tego używać (obieg „oddaj → zmieniam → wracasz”)

1. Otwórz `modules/battle/sandbox.html` (dwuklik, działa z dysku, bez serwera). Wybierasz wrogiego Morty, poziomy i drużynę, klikasz **Start fight**. Walka działa na prawdziwym silniku.
2. Odeślij mi folder `modules/battle/` (plus nowe grafiki z `grafiki/`) i napisz, co zmienić, np. „plansza HP większa”, „inny kolor paska XP”, „wolniejszy efekt buffa”.
3. Dostajesz z powrotem te same pliki. **W grze podmieniasz:** `modules/battle/battle.js`, `modules/battle/battle.css` i dodane pliki w `grafiki/`. Nic więcej.

Nie zmieniam przy tym `shared/engine.js`, `shared/data.js` ani strony gry, chyba że poprosisz o zmianę zasad.

## Kontrakt z grą (nie zmienia się)

```js
BTL.open({ G, B, save, done })   // start walki
BTL.hide()                        // schowaj ekran (gra woła przy zmianie ekranu)
BTL.active()                      // czy walka trwa
```

- `G` – stan gracza, `B` – obiekt walki z `newBattle()` (`B.e` = dziki Morty, `B.spot` = miejsce na mapie)
- `save()` – wołane po każdej akcji; `done()` – wołane po zakończeniu walki (w grze to `run()`: wynik, mapa albo centrum leczenia)

Ten sam kontrakt jest w `sandbox.html`, więc to, co widzisz w sandboxie, jest tym, co zobaczysz w grze.

## Gdzie co jest w `js/battle.js` (do szukania po nazwie)

| Co zmienić | Nazwa |
|---|---|
| Tempo komunikatów, przyspieszenie po kliknięciu | `SLOWM`, `FASTX` |
| Czasy animacji chipa | `CAP` |
| Rozmiar i położenie ikon Mortych | `BSZ` (na ikonę), `FDN`, `ICS` (wszystkie) |
| Kolory rzadkości (tabliczki, gwiazdki, poświata) | `RC`, `RS`, `GL`, `RP` |
| Czas efektów buff/debuff | `BFK` |
| Przyciski ATTACK / ITEM / SWITCH / RUN | `mbtn()` |
| Przyciski ruchów | `mvbtn()` |
| Zjazd/wjazd menu (ATTACK ↔ ruchy), czasy i dystans | `MSL`, `slideTo()` |
| Dolne przyciski ekranów Items/Switch | `fbt()` |
| Ekrany Items / Switch (drużyna) | `items()`, `team()` |
| Teksty komunikatów | `txt()` |
| Ekran nagród / złapania Morty | `reward()`, `caughtScr()` |
| Animacja chipa, efekty buff/debuff | `chipAnim()`, `buffFx()`, `debuffFx()` |
| Efekty paralyze / poison (czasy: `PZK`, `PNK`, `PNA`, `PNT`) | `paralyzeFx()`, `poisonFx()` |
| Awans na poziom: błysk, niebieska scena, panel statystyk (czasy: `LVK`) | `levelFx()`, `lvScene()` |
| Wejście do walki / wyjście | `begin()`, `exit()` |

Wygląd (kolory, ramki, czcionki, rozmiary) jest w `css/battle.css`. Scena ma stały rozmiar 968×440 i sama się skaluje do ekranu.

## Ważne zasady techniczne

- Ekran żyje w **shadow DOM** (`#bt-host`), więc jego CSS nie miesza się ze stylami gry. Nie używaj w nim selektorów strony ani `document.getElementById`; w kodzie jest `$()` (szuka w scenie).
- Obrazki to zwykłe pliki: `IMG[ścieżka]` zwraca ścieżkę. Nowa grafika = plik w `grafiki/…` + odwołanie po ścieżce.
- Wyjątek: `BUBM` w `battle.js` to mała maska (`data:`) dla flasha przy nieudanym chipie. Maski CSS nie działają z plików przy otwieraniu z dysku. Pozostałe obrazki zostają plikami.
- Czcionki: Fredoka i Ubuntu z Google Fonts (jak w grze).

## Gdzie leży to w grze

```
modules/battle/     battle.js, battle.css, sandbox.html, README.md   (ten moduł)
shared/             engine.js, data.js, AttackInfo.js, MortyInfo.js  (wspólne: gra i sandboxy)
grafiki/            battle/ drops/ ui/ shop/ heads/ morty/ ...
```

Ścieżki w `battle.js` i `battle.css` są liczone od głównego folderu gry (`grafiki/...`, `modules/battle/battle.css`). `sandbox.html` ma `<base href="../../">`, więc działa tak samo jak `index.html`.

## Zmiany w v86 (zasady walki)

- Atak efektywny (papier > kamień, kamień > nożyce, nożyce > papier): obrażenia ×1,75, komunikat „It's sensational!”. Atak nieefektywny: ×0,75, komunikat „It's pathetic!”. Ten sam typ, atak normalny albo obrońca bez typu: ×1 i brak komunikatu. Mnożnik: `tm()` w `engine.js`, tekst: `txt()` (`case "hit"`) w `battle.js`.
- Komunikat o trafieniu krytycznym ma pierwszeństwo przed „sensational” / „pathetic”. W ruchach wieloczęściowych nie ma komunikatu o skuteczności, tylko o crycie (mnożnik obrażeń działa tak samo).
- Szansa na crita: `CRB = 10` w `data.js` (+10 punktów za każdy stack Crit).
- Trucizna: 8% maksymalnego HP na turę, minimum 1 (`ptick()` w `engine.js`).
- Kod w `engine.js`, `battle.js`, `data.js` i `battle.css` jest sformatowany, na górze `engine.js` i `battle.js` jest słowniczek skrótów.

## Zmiany w v87 (kalkulacja obrażeń)

`dmg()` w `engine.js`, stałe w `data.js` (`CRM`, `TME`, `TMW`, `BFS`, `LVPULL`, `DLV`):

1. Siła bazowa: power × (AA/DD + 0,5·(1 − AA/DD)). Atak 2× wyższy niż obrona daje ok. 1,5×.
2. Stacki: ×1,25 za stack Atk atakującego, obrona obrońcy dzieli o 1,25 za stack (debuff = ×0,8), limit ±6.
3. Level: czynnik (10 + 2·level)/325. Atakujący o niższym levelu ma efektywny level podciągnięty o 25% różnicy do obrońcy.
4. Dodatek stały: +2 (przed mnożnikiem typu).
5. Typ: ×1,75 / ×0,75 / ×1 (`tm()`).
6. Krytyk: 10% bazowo, ×1,75, brak critów przy samoobrażeniach. Losowy rzut 85–100% zostaje.
7. Speed (kolejność ruchów) też rośnie ×1,25 na stack (`ef()`), tak samo jak Atk/Def w obrażeniach. Accuracy/Evade bez zmian (`mul()`).

## Zmiany w v87 (XP)

`xpn()`, `xpOf()`, `gain()`, `win()` w `engine.js`, stałe w `data.js` (`BXP`, `XPDIV`, `XWILD`, `XTRN`, `XLVS`, `XLVMIN`, `XSPL`):

- XP za wygraną = ⌊ BaseXP × poziom pokonanego Morty'ego / 7 × LevelModifier × WildModifier ⌋.
- BaseXP wg rzadkości: common 75, rare 150, epic 250, exotic 350. Pojedynczy gatunek może mieć własną wartość w polu `xp` w `MortyInfo.js`.
- LevelModifier = 1 − 0,25 × (poziom własnego Morty'ego − poziom pokonanego), między 0,2 a 1. WildModifier: 1,0 dzikie, 1,5 trener (`B.tr = 1`).
- Podział XP 2:1:1 między Mortych, którzy walczyli: ten, który zadał ostatni cios, ma 2 części, każdy inny 1 (2 Morty = 2:1, 1 Morty = całość). Mortys z ławki dostają komunikaty tekstowe.
- Próg XP do następnego poziomu Morty'ego = level³ (`xpn()`), pasek XP w `battle.js` używa tej samej funkcji. Próg XP gracza (level × 100) bez zmian.

## Zmiany w v87 (nowe efekty ataków)

W `AttackInfo.js` (opis pól w nagłówku pliku), logika w `hitS()` i `afx()` w `engine.js`, tabela `NAM` w `data.js`:

- **Next Attack** to nowa statystyka numer 7 w `fx`, np. `"fx":[["self",[7],"medium"]]`. Stacki 0–6 dają mnożnik następnego trafienia zadającego obrażenia: ×1 / ×2 / ×3 / ×4 / ×5 / ×5,5 / ×6. Pierwsze trafienie zużywa wszystkie stacki, pudło ich nie zużywa. Samoobrażenia (Squirm Recoil) nie zużywają stacków. Nie ma debuffa poniżej 0 stacków. Stacki Next Attack nie są pokazywane przy ramkach ze statystykami.
- **Current move crit** to pole `cc` w części ruchu wieloczęściowego (`stg`), np. `"stg":[{"cc":0.6},{"acc":95,"p":80}]`. `cc 0.6` oznacza +60 punktów procentowych szansy na krytyka do końca tego jednego ruchu (baza 10% + 60% = 70%). Dodaje się do stacków Crit, razem maksymalnie 100%.
