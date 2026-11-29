# Mortys bez ikon (do uzupełnienia)

Ten plik jest dla osoby, która wróci do pracy nad grą w nowym czacie. Aktualizuj go, gdy dodajesz Mortya albo dostajesz ikony.

Stan na wersję 199 (wszystkie głowy 63–115 gotowe; arkusz chodzenia i ikona listy gotowe dla 63–115 (Pale Morty celowo nieruchomy: jedna klatka przodu w całym arkuszu, wyższy od zwykłego Morty'ego); poniżej stan ikon). Stan walki/chodzenia na wersję 116 (ikony walki front/back dla Mortych 40–62 są w grze; New Years, Brake Fluid, Struggling Artist, Big, Hammerhead, Mini, Snowman, Mascot, Pancake, Butt Face, Funny, Glockenspiel, Trover, Ants in My Eyes, Rick's Pet, Beth's Pet, Resurrected, Pumpkin, Charred, Space Suit, Professor Shabooboo, Badass Suit i Drone mają już arkusze chodzenia).

## Mortye 0–62
Mają komplet: ikonę listy, głowę, walkę i arkusz chodzenia.

## Mortye 40–62
Mają już: walkę `grafiki/battle/front_NN_slug.webp` i `back_NN_slug.webp` (tło wycięte, wpisy w `BSZ` i `DZH` w `battle.js`), głowę, pole `img` w `MortyInfo.js` z numerem id, arkusz chodzenia oraz ikonę listy `grafiki/morty/NN_slug.webp`. Ikona listy to pierwsza klatka przodu z arkusza chodzenia (wiersz 1) (rozmiar klatki: 125 albo 126 × 162, u Struggling Artist 126×163).
Uwaga: `DZH` (gwiazdki przy zemdleniu) jest ustawione automatycznie z kształtu sprite'a, do sprawdzenia w grze (np. Badass Suit, Drone, Pancake).

| id | Morty | slug | Spawn | Walka front/back | Ikona listy | Chodzenie |
|---|---|---|---|---|---|---|
| 40 | New Years Morty | new_years_morty | (patrz DIM) | ✅ | ✅ | ✅ |
| 41 | Brake Fluid Morty | brake_fluid_morty | Mortyland | ✅ | ✅ | ✅ |
| 42 | Struggling Artist Morty | struggling_artist_morty | Mortyland | ✅ | ✅ | ✅ |
| 43 | Big Morty | big_morty | Plumbubo Prime 51b | ✅ | ✅ | ✅ |
| 44 | Hammerhead Morty | hammerhead_morty | Plumbubo Prime 51b | ✅ | ✅ | ✅ |
| 45 | Mini Morty | mini_morty | Plumbubo Prime 51b | ✅ | ✅ | ✅ |
| 46 | Snowman Morty | snowman_morty | Plumbubo Prime 51b | ✅ | ✅ | ✅ |
| 47 | Mascot Morty | mascot_morty | Plumbubo Prime 51b | ✅ | ✅ | ✅ |
| 48 | Pancake Morty | pancake_morty | Mortopia | ✅ | ✅ | ✅ |
| 49 | Butt Face Morty | butt_face_morty | Mortopia | ✅ | ✅ | ✅ |
| 50 | Funny Morty | funny_morty | Mortopia | ✅ | ✅ | ✅ |
| 51 | Glockenspiel Morty | glockenspiel_morty | Mortopia | ✅ | ✅ | ✅ |
| 52 | Trover Morty | trover_morty | GF Mortanic | ✅ | ✅ | ✅ |
| 53 | Ants in My Eyes Morty | ants_in_my_eyes_morty | GF Mortanic | ✅ | ✅ | ✅ |
| 54 | Rick's Pet Morty | ricks_pet_morty | GF Mortanic | ✅ | ✅ | ✅ |
| 55 | Beth's Pet Morty | beths_pet_morty | GF Mortanic | ✅ | ✅ | ✅ |
| 56 | Resurrected Morty | resurrected_morty | GF Mortanic | ✅ | ✅ | ✅ |
| 57 | Pumpkin Morty | pumpkin_morty | Mortyland | ✅ | ✅ | ✅ |
| 58 | Charred Morty | charred_morty | Mortyland | ✅ | ✅ | ✅ |
| 59 | Space Suit Morty | space_suit_morty | Mortyland | ✅ | ✅ | ✅ |
| 60 | Professor Shabooboo Morty | professor_shabooboo_morty | Mortyland | ✅ | ✅ | ✅ |
| 61 | Badass Suit Morty | badass_suit_morty | Plumbubo Prime 51b | ✅ | ✅ | ✅ |
| 62 | Drone Morty | drone_morty | Mortopia | ✅ | ✅ | ✅ |

## Mortye 63+ (dodane w v117; wszystkie głowy 63–115 są, reszta ikon nie)
Dane (statystyki, ruchy, spawn, ewolucja) są w grze. Do czasu dodania ikon `img` i `hd` wskazują na ikonę zwykłego Morty'ego (`00_morty.webp`, `head_00_morty.webp`) jako placeholder; po dodaniu ikon trzeba je zmienić na pliki z numerem id (nazwa z kolumny slug). Do zrobienia dla każdego: ikona listy, głowa, walka front/back, arkusz chodzenia (wpisy w `BSZ`, `DZH`, `HEAD`, `WALKSHEETS`, `WALKSPECIES`).

| id | Morty | slug | Spawn | Walka front/back | Ikona listy | Głowa | Chodzenie |
|---|---|---|---|---|---|---|---|
| 63 | Roller Disco Morty | roller_disco_morty | Mortopia | ❌ | ✅ (v147) | ✅ (v138) | ✅ (v147) |
| 64 | Roller Derby Morty | roller_derby_morty | nie spawnuje się (ewolucja: 4× Roller Disco Morty, `EVO` w data.js) | ❌ | ✅ (v148) | ✅ (v138) | ✅ (v148) |
| 65 | Doctor Morty | doctor_morty | GF Mortanic | ❌ | ✅ (v149) | ✅ (v138) | ✅ (v149) |
| 66 | Surgeon Morty | surgeon_morty | nie spawnuje się (ewolucja: 4× Doctor Morty) | ❌ | ✅ (v150) | ✅ (v138) | ✅ (v150) |
| 67 | Car Morty | car_morty | Mortopia | ❌ | ✅ (v151) | ✅ (v138) | ✅ (v151) |
| 68 | Yankee Doodle Morty | yankee_doodle_morty | GF Mortanic | ❌ | ✅ (v152) | ✅ (v138) | ✅ (v152) |
| 69 | Headless Morty | headless_morty | GF Mortanic | ❌ | ✅ (v153) | ✅ (v138) | ✅ (v153) |
| 70 | Pale Morty | pale_morty | nie spawnuje się (exclusive) | ❌ | ✅ (v154) | ✅ (v138) | ✅ (v154) |
| 71 | Christmas Future Morty | christmas_future_morty | nie spawnuje się (exclusive) | ❌ | ✅ (v155) | ✅ (v138) | ✅ (v155) |
| 72 | Christmas Present Morty | christmas_present_morty | nie spawnuje się (exclusive) | ❌ | ✅ (v156) | ✅ (v138) | ✅ (v156) |
| 73 | Christmas Past Morty | christmas_past_morty | nie spawnuje się (exclusive) | ❌ | ✅ (v157) | ✅ (v138) | ✅ (v157) |
| 74 | Nerd Morty | nerd_morty | Mortopia | ❌ | ✅ (v158) | ✅ (v138) | ✅ (v158) |
| 75 | High Intern Morty | high_intern_morty | Mortyland | ❌ | ✅ (v159) | ✅ (v138) | ✅ (v159) |
| 76 | Dethklok Morty | dethklok_morty | GF Mortanic | ❌ | ✅ (v160) | ✅ (v138) | ✅ (v160) |
| 77 | Glorzo Disguise Morty | glorzo_disguise_morty | Mortyland | ❌ | ✅ (v161) | ✅ (v138) | ✅ (v161) |
| 78 | Tickets Please Morty | tickets_please_morty | Mortyland | ❌ | ✅ (v162) | ✅ (v138) | ✅ (v162) |
| 79 | Year of the Rat Morty | year_of_the_rat_morty | nie spawnuje się (exclusive) | ❌ | ✅ (v163) | ✅ (v138) | ✅ (v163) |
| 80 | Tanguu Drummer Morty | tanguu_drummer_morty | nie spawnuje się (exclusive) | ❌ | ✅ (v164) | ✅ (v138) | ✅ (v164) |
| 81 | Fan Dancer Morty | fan_dancer_morty | nie spawnuje się (exclusive) | ❌ | ✅ (v165) | ✅ (v138) | ✅ (v165) |
| 82 | Hopeless Romantic Morty | hopeless_romantic_morty | nie spawnuje się (exclusive) | ❌ | ✅ (v166) | ✅ (v138) | ✅ (v166) |
| 83 | Love Heart Morty | love_heart_morty | nie spawnuje się (exclusive) | ❌ | ✅ (v167) | ✅ (v138) | ✅ (v167) |
| 84 | Cupid Morty | cupid_morty | nie spawnuje się (exclusive) | ❌ | ✅ (v168) | ✅ (v139) | ✅ (v168) |
| 85 | Cookout Morty | cookout_morty | nie spawnuje się (exclusive) | ❌ | ✅ (v169) | ✅ (v139) | ✅ (v169) |
| 86 | Declaration Morty | declaration_morty | nie spawnuje się (exclusive) | ❌ | ✅ (v170) | ✅ (v139) | ✅ (v170) |
| 87 | Liberty Morty | liberty_morty | nie spawnuje się (exclusive) | ❌ | ✅ (v171) | ✅ (v139) | ✅ (v171) |
| 88 | Wendy Morty | wendy_morty | nie spawnuje się (exclusive) | ❌ | ✅ (v172) | ✅ (v139) | ✅ (v172) |
| 89 | Breakfast Morty | breakfast_morty | nie spawnuje się (exclusive) | ❌ | ✅ (v173) | ✅ (v139) | ✅ (v173) |
| 90 | Mortybot | mortybot | nie spawnuje się (exclusive) | ❌ | ✅ (v174) | ✅ (v139) | ✅ (v174) |
| 91 | Back to the Past Morty | back_to_the_past_morty | nie spawnuje się (exclusive) | ❌ | ✅ (v175) | ✅ (v139) | ✅ (v175) |
| 92 | Stone Age Morty | stone_age_morty | nie spawnuje się (exclusive; ewolucja: 4× Stone Age → Bronze Age) | ❌ | ✅ (v176) | ✅ (v139) | ✅ (v176) |
| 93 | Bronze Age Morty | bronze_age_morty | nie spawnuje się (ewolucja: 4× Stone Age; dalej 4× Bronze Age → Iron Age) | ❌ | ✅ (v177) | ✅ (v139) | ✅ (v177) |
| 94 | Iron Age Morty | iron_age_morty | nie spawnuje się (ewolucja: 4× Bronze Age) | ❌ | ✅ (v178) | ✅ (v139) | ✅ (v178) |
| 95 | Baby Morty | baby_morty | nie spawnuje się (exclusive; ewolucja: 4× Baby → College) | ❌ | ✅ (v179) | ✅ (v139) | ✅ (v179) |
| 96 | College Morty | college_morty | nie spawnuje się (ewolucja: 4× Baby; dalej 4× College → Adult) | ❌ | ✅ (v180) | ✅ (v139) | ✅ (v180) |
| 97 | Adult Morty | adult_morty | nie spawnuje się (ewolucja: 4× College) | ❌ | ✅ (v181) | ✅ (v139) | ✅ (v181) |
| 98 | Static Morty | static_morty | nie spawnuje się (exclusive; ewolucja: 4× Static → High Voltage) | ❌ | ✅ (v182) | ✅ (v139) | ✅ (v182) |
| 99 | High Voltage Morty | high_voltage_morty | nie spawnuje się (ewolucja: 4× Static; dalej 4× High Voltage → Electrokinesis) | ❌ | ✅ (v183) | ✅ (v139) | ✅ (v183) |
| 100 | Electrokinesis Morty | electrokinesis_morty | nie spawnuje się (ewolucja: 4× High Voltage) | ❌ | ✅ (v184) | ✅ (v139) | ✅ (v184) |
| 101 | Tourist Morty | tourist_morty | nie spawnuje się (exclusive; ewolucja: 4× Tourist → Tour Guide) | ❌ | ✅ (v185) | ✅ (v140) | ✅ (v185) |
| 102 | Tour Guide Morty | tour_guide_morty | nie spawnuje się (ewolucja: 4× Tourist; dalej 4× Tour Guide → Mountain Guide) | ❌ | ✅ (v186) | ✅ (v140) | ✅ (v186) |
| 103 | Mountain Guide Morty | mountain_guide_morty | nie spawnuje się (ewolucja: 4× Tour Guide) | ❌ | ✅ (v187) | ✅ (v140) | ✅ (v187) |
| 104 | Blogger Morty | blogger_morty | Plumbubo Prime 51b (ewolucja: 4× Blogger → Vlogger) | ❌ | ✅ (v188) | ✅ (v140) | ✅ (v188) |
| 105 | Vlogger Morty | vlogger_morty | Plumbubo Prime 51b (ewolucja: 4× Blogger; dalej 4× Vlogger → Influencer) | ❌ | ✅ (v189) | ✅ (v140) | ✅ (v189) |
| 106 | Influencer Morty | influencer_morty | nie spawnuje się (ewolucja: 4× Vlogger) | ❌ | ✅ (v190) | ✅ (v140) | ✅ (v190, cw 136) |
| 107 | Agent Morty | agent_morty | Plumbubo Prime 51b (ewolucja: 4× Agent → Spy) | ❌ | ✅ (v191) | ✅ (v140) | ✅ (v191) |
| 108 | Spy Morty | spy_morty | Mortopia (ewolucja: 4× Agent; dalej 4× Spy → Spec Ops) | ❌ | ✅ (v192) | ✅ (v140) | ✅ (v192) |
| 109 | Spec Ops Morty | spec_ops_morty | nie spawnuje się (ewolucja: 4× Spy) | ❌ | ✅ (v193) | ✅ (v140) | ✅ (v193) |
| 110 | Employee Morty | employee_morty | GF Mortanic (ewolucja: 4× Employee → Assistant Manager) | ❌ | ✅ (v194) | ✅ (v140) | ✅ (v194) |
| 111 | Assistant Manager Morty | assistant_manager_morty | GF Mortanic (ewolucja: 4× Employee; dalej 4× Assistant Manager → Night Manager) | ❌ | ✅ (v195) | ✅ (v140) | ✅ (v195) |
| 112 | Night Manager Morty | night_manager_morty | nie spawnuje się (ewolucja: 4× Assistant Manager) | ❌ | ✅ (v196) | ✅ (v140) | ✅ (v196) |
| 113 | Prince Morty | prince_morty | Plumbubo Prime 51b (ewolucja: 4× Prince → Princess) | ❌ | ✅ (v197) | ✅ (v140) | ✅ (v197) |
| 114 | Princess Morty | princess_morty | Mortyland (ewolucja: 4× Prince; dalej 4× Princess → Queen) | ❌ | ✅ (v198) | ✅ (v140) | ✅ (v198) |
| 115 | Queen Morty | queen_morty | nie spawnuje się (ewolucja: 4× Princess) | ❌ | ✅ (v199) | ✅ (v140) | ✅ (v199) |
## Pliki, które trzeba zmienić przy każdej nowej ikonie

- `shared/MortyInfo.js`: pole `img` musi wskazywać na nazwę pliku z numerem id (np. `57_pumpkin_morty.webp`), bo walka i głowa biorą nazwę z tego pola.
- `modules/battle/battle.js`: wpis w `BSZ` dla `front_` i `back_` (szerokość, wysokość 346/349, przesunięcie -12) oraz w `DZH` (położenie gwiazdek przy zemdleniu).
- `modules/storage/storage.js`: wpis w `HEAD` dla głowy.
- `modules/map/walkmaps.js`: wpis w `WALKSHEETS` i `WALKSPECIES` dla arkusza chodzenia.

## Zmiany w silniku (do wiedzy przy kolejnych Mortych)

- `"pt":"self"` na statusie: status trafia w używającego (Existential Dread).
- `"pt":"self"` na części z `"p"`: część zadaje obrażenia używającemu (Fire Play).
- `"ifp":1` na części: część dzieje się tylko, gdy wcześniejsza część w tym samym ruchu paraliżowała przeciwnika (Static Shock).
- fx `"enemyup"`: podnosi statystykę przeciwnika (Sprout).
- fx `"selfdown"`: obniża statystykę używającego (Fury, Hermetically Sealed).
- `"special":true`: ruch w kategorii Special moves i żółty w bitwie.


## Kolejność wierszy w arkuszu chodzenia (ważne)
Wiersz 0 = tył, wiersz 1 = przód, wiersz 2 = bok w lewo (tak czyta to `walk.js`). Sprity przychodzą w kolejności przód, bok, tył, więc przy składaniu arkusza trzeba je przestawić: wiersz 0 = klatki 9–12 (tył), wiersz 1 = klatki 1–4 (przód), wiersz 2 = klatki 5–8 (bok). W wersji 116 poprawiono arkusze 45–62 (wcześniej zły układ).
