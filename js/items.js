// Shop catalog. Each item is pixel art drawn as a layer on the hero (see avatar.js).
// Prices here are shown in the shop; the database (supabase/schema.sql) holds the
// official prices, so students can't change them. Keep the two lists in sync
// (run `node tools/gen-shop-sql.mjs` after editing this file).
//
// Coordinates are in "hero space" (the 20 x 24 hero). Pets use canvas space (abs: true).
// Letters map to colors through each item's own palette; '.' is transparent.

export const SLOTS = [
  { id: 'phat', label: 'Hats' },
  { id: 'top', label: 'Outfits' },
  { id: 'cape', label: 'Capes' },
  { id: 'acc', label: 'Face' },
  { id: 'pet', label: 'Pets' },
  { id: 'emote', label: 'Emotes' },
];

const cape = (id, name, price, X, x, trim) => ({
  id, slot: 'cape', name, price, y: 12,
  pal: { X, x, T: trim || x },
  rows: [
    '..KXXXXXXXXXXXXK',
    '.KXXXXXXXXXXXXXXK',
    'KXXXXXXXXXXXXXXXXK',
    'KXXXXXXXXXXXXXXXXK',
    'KXXXXXXXXXXXXXXXXK',
    'KXXXXXXXXXXXXXXXXK',
    'KXXXXXXXXXXXXXXXXK',
    'KXXXXXXXXXXXXXXXXK',
    'KXXXXXXXXXXXXXXXXK',
    'KxXXXXXXXXXXXXXXxK',
    'KxxXXxXXxXXxXXxxxK',
  ],
  // drawn over the body: cape draped on the shoulders with a clasp at the neck
  front: { y: 12, rows: ['....XX..TT..XX'] },
});

export const ITEMS = [
  // ---------- Hats (replace the free hair/hat) ----------
  { id: 'hat_top', slot: 'phat', name: 'Top Hat', price: 100, y: 0, pal: { D: '#22222b', R: '#e63946', n: '#3b2a20' }, rows: [
    '.....KKKKKKKK', '.....KDDDDDDK', '.....KDDDDDDK', '.....KRRRRRRK', '...KKKKKKKKKKKK', '...KnnK....KnnK'] },
  { id: 'hat_pirate', slot: 'phat', name: 'Pirate Hat', price: 120, y: 1, pal: { D: '#22222b', W: '#ffffff', Y: '#ffd23f' }, rows: [
    '.....KKKKKKKK', '....KDDDDDDDDK', '..KKDDDWWDDDDKK', '.KDDDDDDDDDDDDDDK', '..KYYYYYYYYYYYYK'] },
  { id: 'hat_viking', slot: 'phat', name: 'Viking Helmet', price: 150, y: 0, pal: { W: '#f4ecd8', M: '#c3ccd6', m: '#8b95a7', G: '#ffd23f' }, rows: [
    '..W..........W', '..WW........WW', '...WWKKKKKKKKWW', '....KMMMMMMMMK', '...KMMMMMMMMMMK', '...KmmGmmmmGmmK', '...Km........mK'] },
  { id: 'hat_chef', slot: 'phat', name: 'Chef Hat', price: 60, y: 0, pal: { W: '#ffffff', w: '#d9dde3' }, rows: [
    '......KKKKKK', '.....KWWWWWWK', '....KWWWWWWWWK', '....KWWWWWWWWK', '....KwwwwwwwwK'] },
  { id: 'hat_frog', slot: 'phat', name: 'Frog Hat', price: 90, y: 0, pal: { W: '#ffffff', E: '#1a1226', G: '#5fd068', g: '#3c9a47' }, rows: [
    '....KKK....KKK', '...KWEWK..KWEWK', '...KGGGKKKKGGGK', '...KGGGGGGGGGGK', '...KggggggggggK'] },
  { id: 'hat_halo', slot: 'phat', name: 'Halo', price: 200, y: 0, withHair: true, pal: { Y: '#ffe680' }, rows: [
    '......YYYYYY', '.....Y......Y', '......YYYYYY'] },
  { id: 'hat_flowers', slot: 'phat', name: 'Flower Crown', price: 80, y: 2, withHair: true, pal: { P: '#ff8fab', Y: '#ffd23f', g: '#3c9a47', W: '#ffffff' }, rows: [
    '.....P.W.P.Y', '....PgYgPgWgP'] },
  { id: 'hat_dragon', slot: 'phat', name: 'Dragon Helm', price: 300, y: 0, pal: { R: '#c0392b', r: '#7b241c', Y: '#ffd23f', W: '#ffffff' }, rows: [
    '...K..........K', '..KRK........KRK', '..KRRKKKKKKKKRRK', '...KRRRRRRRRRRK', '...KRRYRRRRYRRK', '...KrrrrrrrrrrK', '...Kr........rK'] },

  // ---------- Outfits (cover the shirt) ----------
  { id: 'top_armor', slot: 'top', name: 'Knight Armor', price: 160, y: 12, pal: { M: '#d8dee9', m: '#8b95a7', G: '#ffd23f' }, rows: [
    '....KMMMMMMMMK', '...KMMMMGMMMMMK', '..KSKMmmmmmmMKSK', '..KSKMMMGGMMMKSK', '..KKKmmmmmmmmKKK', '....KMMMMMMMMK', '....KmmMMMMmmK'] },
  { id: 'top_tux', slot: 'top', name: 'Tuxedo', price: 140, y: 12, pal: { D: '#22222b', W: '#ffffff', R: '#e63946' }, rows: [
    '....KDDWRRWDDK', '...KDDDWWWWDDDK', '..KSKDDDWWDDDKSK', '..KSKDDDWWDDDKSK', '..KKKDDDWWDDDKKK', '....KDDDWWDDDK', '....KDDDDDDDDK'] },
  { id: 'top_robe', slot: 'top', name: 'Wizard Robe', price: 120, y: 12, pal: { R: '#5b3fa8', r: '#3e2a78', G: '#ffd23f', Y: '#fff3b0' }, rows: [
    '....KRRRRRRRRK', '...KRRRGRRRRRRK', '..KSKRRRRRRRRKSK', '..KSKRRRRRYRRKSK', '..KKKGGGGGGGGKKK', '....KRRRRRRRRK', '...KRRRRYRRRRRK', '...KRRRRRRRRRRK', '...KrrrrrrrrrrK', '...KKKKKKKKKKKK'] },
  { id: 'top_jersey', slot: 'top', name: 'Team Jersey', price: 90, y: 12, pal: { J: '#e63946', j: '#a5222e', W: '#ffffff' }, rows: [
    '....KJJJJJJJJK', '...KJJJJJJJJJJK', '..KSKJJWWWWJJKSK', '..KSKJJJJJWJJKSK', '..KKKJJJJWJJJKKK', '....KJJJWJJJJK', '....KjjJJJJjjK'] },
  { id: 'top_hawaii', slot: 'top', name: 'Island Shirt', price: 110, y: 12, pal: { T: '#2ec4b6', F: '#ff8fab', f: '#ffd23f' }, rows: [
    '....KTTTTTTTTK', '...KTTFTTTTfTTK', '..KSKTTTTFTTTKSK', '..KSKTfTTTTTFKSK', '..KKKTTTFTTTTKKK', '....KTFTTTfTTK', '....KTTTTTTTTK'] },
  { id: 'top_hoodie', slot: 'top', name: 'Cozy Hoodie', price: 70, y: 12, pal: { H: '#6c757d', h: '#495057', W: '#ffffff' }, rows: [
    '....KHHWHWHHHK', '...KHHHWHWHHHHK', '..KHKHHHHHHHHKHK', '..KHKHhhhhhhHKHK', '..KKKHhHHHHhHKKK', '....KHhhhhhhHK', '....KhhHHHHhhK'] },

  // ---------- Capes ----------
  cape('cape_red', 'Hero Cape', 100, '#e63946', '#a5222e', '#ffd23f'),
  cape('cape_royal', 'Royal Cape', 180, '#5b3fa8', '#3e2a78', '#ffd23f'),
  cape('cape_shadow', 'Shadow Cape', 150, '#2b2b36', '#16161d', '#8e44ad'),
  cape('cape_ice', 'Frost Cape', 160, '#4cc9f0', '#1e88e5', '#eeeeee'),
  cape('cape_gold', 'Legendary Cape', 400, '#ffd23f', '#c9961a', '#ffffff'),

  // ---------- Face accessories ----------
  { id: 'acc_glasses', slot: 'acc', name: 'Smart Glasses', price: 50, y: 6, pal: {}, rows: [
    '....KKKK..KKKK', '....K..KKKK..K', '....K..K..K..K', '....KKKK..KKKK'] },
  { id: 'acc_patch', slot: 'acc', name: 'Eye Patch', price: 60, y: 6, pal: { k: '#2b2b36' }, rows: [
    '....kkkkkkKKK', '..........KKK', '..........KKK'] },
  { id: 'acc_stache', slot: 'acc', name: 'Mustache', price: 70, y: 9, pal: { D: '#5c3a21' }, rows: [
    '.....DDDDDDDD', '.....D......D'] },
  { id: 'acc_mask', slot: 'acc', name: 'Ninja Mask', price: 80, y: 9, pal: { k: '#2b2b36' }, rows: [
    '....kkkkkkkkkk', '.....kkkkkkkk'] },
  { id: 'acc_monocle', slot: 'acc', name: 'Monocle', price: 90, y: 6, pal: { G: '#ffd23f' }, rows: [
    '..........GGG', '..........G.G', '..........G.G', '..........GGG', '............G', '............G'] },
  { id: 'acc_shades', slot: 'acc', name: 'Star Shades', price: 120, y: 6, pal: { P: '#ff4d6d', p: '#ff8fab' }, rows: [
    '....P.P...P.P', '....PPPPPPPPPP', '....PppP..PppP', '.....PP....PP'] },

  // ---------- Pets (stand next to the hero) ----------
  { id: 'pet_slime', slot: 'pet', name: 'Slime Buddy', price: 150, abs: true, y: 18, x: 0, pal: { G: '#5fd068', g: '#3c9a47', W: '#ffffff', E: '#1a1226' }, rows: [
    '..KKK..', '.KGWGK.', 'KGEGEGK', 'KGGGGGK', 'KgggggK', '.KKKKK.'] },
  { id: 'pet_cat', slot: 'pet', name: 'Cat', price: 200, abs: true, y: 17, x: 0, pal: { O: '#f4845f', o: '#c96a45', P: '#ff8fab', E: '#1a1226' }, rows: [
    'K...K..', 'KOKOK..', 'KEOEK..', 'KOPOK.K', 'KOOOKKO', 'KoOoKK.', '.K.K...'] },
  { id: 'pet_owl', slot: 'pet', name: 'Owl', price: 250, abs: true, y: 17, x: 0, pal: { B: '#8d6346', b: '#5c3a21', W: '#ffffff', E: '#1a1226', o: '#ffa62b' }, rows: [
    'K...K', 'KBBBK', 'WEBEW', 'KBoBK', 'KBbBK', 'KbbbK', '.K.K.'] },
  { id: 'pet_duck', slot: 'pet', faces: 'r', name: 'Duck', price: 120, abs: true, y: 18, x: 0, pal: { Y: '#ffd23f', y: '#e0a800', O: '#ff7b00', E: '#1a1226' }, rows: [
    '..KKK..', '.KYYEK.', '.KYYYOO', 'KKYYYK.', 'KyYYYYK', '.KKKKK.'] },
  { id: 'pet_dragon', slot: 'pet', name: 'Baby Dragon', price: 400, abs: true, y: 16, x: 0, pal: { R: '#8e44ad', r: '#5b2c6f', Y: '#ffd23f', E: '#1a1226', W: '#ffffff' }, rows: [
    '.K.....', 'KrK.KK.', 'KRRKRRK', 'KRWERRK', '.KRRRYK', 'KRRRRK.', 'KRKKRK.', '.K..K..'] },
  // ---------- Wave 2 ----------
  { id: 'hat_cowboy', slot: 'phat', name: 'Cowboy Hat', price: 110, y: 1, pal: { B: '#8b5a2b', b: '#5c3a1a' }, rows: [
    '......KKKKKK', '.....KBBBBBBK', '.....KBBBBBBK', '.....KbbbbbbK', '.KBBBBBBBBBBBBBBK'] },
  { id: 'hat_party', slot: 'phat', name: 'Party Hat', price: 70, y: 0, withHair: true, pal: { P: '#ff4d6d', W: '#ffd23f', Y: '#4cc9f0' }, rows: [
    '........YY', '.......KPPK', '......KPWWPK', '......KPPPPK', '.....KWWPPWWK'] },
  { id: 'hat_bunny', slot: 'phat', name: 'Bunny Ears', price: 90, y: 0, withHair: true, pal: { W: '#f4f4f4', P: '#ff8fab' }, rows: [
    '....KWK..KWK', '....KPK..KPK', '....KPK..KPK', '....KWK..KWK'] },
  { id: 'hat_cat', slot: 'phat', name: 'Cat Ears', price: 80, y: 0, withHair: true, pal: { P: '#ff8fab' }, rows: [
    '....K......K', '....KK....KK', '....KPK..KPK'] },
  { id: 'hat_astro', slot: 'phat', name: 'Astronaut Helmet', price: 350, y: 1, pal: { g: 'rgba(200,230,255,.45)', W: '#ffffff', M: '#c3ccd6' }, rows: [
    '.....KKKKKKKK', '...KKggggggggKK', '..KgWggggggggggK', '..Kg..........gK', '..Kg..........gK', '..Kg..........gK',
    '..Kg..........gK', '..Kg..........gK', '..Kg..........gK', '...Kgg......ggK', '....KMMMMMMMMK'] },
  { id: 'hat_grad', slot: 'phat', name: 'Graduation Cap', price: 150, y: 1, pal: { D: '#22222b', Y: '#ffd23f' }, rows: [
    '...KKKKKKKKKKKK', '..KDDDDDDDDDDDDK', '....KKDDDDDDKK.Y', '.....KDDDDDDK..Y', '...............Y'] },
  { id: 'hat_santa', slot: 'phat', name: 'Santa Hat', price: 120, y: 0, pal: { R: '#e63946', W: '#ffffff' }, rows: [
    '..........KKK', '........KKRRRK', '......KKRRRRRRKWK', '.....KRRRRRRRRK', '...KWWWWWWWWWWK'] },
  { id: 'hat_mushroom', slot: 'phat', name: 'Mushroom Cap', price: 100, y: 0, pal: { R: '#e63946', W: '#ffffff' }, rows: [
    '.....KKKKKKKK', '...KKRRWRRRRWKK', '..KRRRRRRWWRRRRK', '..KRWWRRRRRRRWRK', '..KKKKKKKKKKKKKK'] },

  { id: 'top_space', slot: 'top', name: 'Space Suit', price: 200, y: 12, pal: { W: '#f4f4f4', w: '#c9ced6', B: '#4cc9f0', R: '#e63946', Y: '#ffd23f', G: '#8b95a7' }, rows: [
    '....KWWWWWWWWK', '...KWWWWWWWWWWK', '..KWKWWBRYBWWKWK', '..KSKWWWWWWWWKSK', '..KKKGGGGGGGGKKK', '....KWWWWWWWWK', '....KwwWWWWwwK'] },
  { id: 'top_super', slot: 'top', name: 'Superhero Suit', price: 180, y: 12, pal: { U: '#1e88e5', u: '#155fa0', R: '#e63946', Y: '#ffd23f' }, rows: [
    '....KUUUUUUUUK', '...KUUUYYYYUUUK', '..KUKUURRRRUUKUK', '..KSKUUURRUUUKSK', '..KKKYYYYYYYYKKK', '....KUUUUUUUUK', '....KuuUUUUuuK'] },
  { id: 'top_lab', slot: 'top', name: 'Lab Coat', price: 120, y: 12, pal: { W: '#ffffff', w: '#d9dde3', P: '#4cc9f0' }, rows: [
    '....KWWWCCWWWK', '...KWWWWCCWWWWK', '..KWKWWWCCWWWKWK', '..KSKWPWCCWWWKSK', '..KKKWWWCCWWWKKK', '....KWWWCCWWWK', '....KWWWwwWWWK'] },
  { id: 'top_pirate', slot: 'top', name: 'Pirate Coat', price: 150, y: 12, pal: { R: '#a5222e', r: '#7a1620', W: '#f4ecd8', Y: '#ffd23f', D: '#22222b' }, rows: [
    '....KRRWWWWRRK', '...KRRRWWWWRRRK', '..KRKRRYWWYRRKRK', '..KSKRRRWWRRRKSK', '..KKKDDDYYDDDKKK', '....KRRRRRRRRK', '....KrrRRRRrrK'] },
  { id: 'top_rainbow', slot: 'top', name: 'Rainbow Sweater', price: 100, y: 12, pal: { R: '#e63946', O: '#f4845f', Y: '#ffd23f', G: '#3ddc84', B: '#4cc9f0', P: '#8e44ad' }, rows: [
    '....KRRRRRRRRK', '...KOOOOOOOOOOK', '..KYKYYYYYYYYKYK', '..KSKGGGGGGGGKSK', '..KKKBBBBBBBBKKK', '....KPPPPPPPPK', '....KRRRRRRRRK'] },

  cape('cape_ember', 'Ember Cape', 170, '#ff7a45', '#c0392b', '#ffd23f'),
  cape('cape_forest', 'Forest Cape', 140, '#3c9a47', '#256b30', '#8b5a2b'),
  cape('cape_galaxy', 'Galaxy Cape', 250, '#2b2d6e', '#1a1b45', '#ff8fab'),

  { id: 'acc_clown', slot: 'acc', name: 'Clown Nose', price: 50, y: 8, pal: { R: '#e63946' }, rows: ['........RR'] },
  { id: 'acc_fangs', slot: 'acc', name: 'Vampire Fangs', price: 80, y: 10, pal: { W: '#ffffff' }, rows: ['.......W..W'] },
  { id: 'acc_hearts', slot: 'acc', name: 'Heart Eyes', price: 100, y: 6, pal: { P: '#ff4d6d' }, rows: ['.....P.P..P.P', '.....PPP..PPP', '......P....P'] },
  { id: 'acc_bandage', slot: 'acc', name: 'Bandage', price: 40, y: 9, pal: { B: '#e8b48a', b: '#c98f66' }, rows: ['..........BbB'] },
  { id: 'acc_freckles', slot: 'acc', name: 'Freckles', price: 30, y: 9, pal: { d: '#a0522d' }, rows: ['....d.d....d.d'] },

  { id: 'pet_penguin', slot: 'pet', name: 'Penguin', price: 220, abs: true, y: 17, x: 0, pal: { W: '#ffffff', O: '#ffa62b' }, rows: [
    '.KKK.', 'KWKWK', 'KKOKK', 'KWWWK', 'KWWWK', '.KKK.', '.O.O.'] },
  { id: 'pet_bunny', slot: 'pet', name: 'Bunny', price: 180, abs: true, y: 16, x: 0, pal: { W: '#f4f4f4', P: '#ff8fab', E: '#1a1226' }, rows: [
    '.K.K.', 'KPKPK', 'KWWWK', 'KEWEK', 'KWPWK', 'KWWWK', '.KKK.'] },
  { id: 'pet_ghost', slot: 'pet', name: 'Ghost', price: 260, abs: true, y: 16, x: 0, pal: { W: '#e8f0ff', E: '#1a1226', O: '#1a1226' }, rows: [
    '.KKK.', 'KWWWK', 'KEWEK', 'KWWWK', 'KWOWK', 'KWWWK', 'KWKWK', 'K.K.K'] },
  { id: 'pet_robot', slot: 'pet', name: 'Robot', price: 320, abs: true, y: 15, x: 0, pal: { M: '#8b95a7', C: '#4cc9f0', R: '#e63946', Y: '#ffd23f' }, rows: [
    '..R..', '..K..', 'KKKKK', 'KCMCK', 'KMMMK', 'KMYMK', 'KKKKK', '.K.K.', '.K.K.'] },
  { id: 'pet_fox', slot: 'pet', name: 'Fox', price: 240, abs: true, y: 17, x: 0, pal: { O: '#f4845f', W: '#ffffff', E: '#1a1226' }, rows: [
    'K...K..', 'KOKOK..', 'KEOEK..', 'KWKWK.K', 'KOOOKKO', 'KOOOKOW', '.K.K.K.'] },
  { id: 'pet_phoenix', slot: 'pet', name: 'Phoenix', price: 500, abs: true, y: 15, x: 0, pal: { R: '#ff5a1f', Y: '#ffd23f', E: '#1a1226', O: '#fff3b0' }, rows: [
    '..Y..', '.YRY.', 'YRERY', 'RRRRO', 'YRRRRY', 'YYRRYY', '.YRRY.', '..YY..'] },
  // ---------- Pets, wave 3 ----------
  { id: 'pet_turtle', slot: 'pet', faces: 'r', name: 'Turtle', price: 160, abs: true, y: 19, x: 0, pal: { G: '#3c9a47', g: '#256b30', H: '#9bd770', E: '#1a1226' }, rows: [
    '.KKK.KK', 'KGgGKHK', 'KgGgKEK', 'KKKKKK.', '.H..H..'] },
  { id: 'pet_frog', slot: 'pet', name: 'Frog', price: 140, abs: true, y: 18, x: 0, pal: { G: '#4caf50', W: '#ffffff', E: '#1a1226', R: '#ff6b6b' }, rows: [
    '.K...K.', 'KWK.KWK', 'KEGGGEK', 'KGGGGGK', 'KGRRRGK', '.KK.KK.'] },
  { id: 'pet_hamster', slot: 'pet', name: 'Hamster', price: 170, abs: true, y: 18, x: 0, pal: { O: '#e0a060', W: '#fff4e0', P: '#ff8fab', E: '#1a1226' }, rows: [
    '.K...K.', 'KPKKKPK', 'KOEOEOK', 'KWOPOWK', 'KOWWWOK', '.KKKKK.'] },
  { id: 'pet_panda', slot: 'pet', name: 'Panda', price: 280, abs: true, y: 17, x: 0, pal: { W: '#ffffff', D: '#2b2b33' }, rows: [
    'KK...KK', 'KKWWWKK', 'KWDWDWK', 'KWWKWWK', 'KDWWWDK', 'KDWWWDK', '.KK.KK.'] },
  { id: 'pet_octopus', slot: 'pet', name: 'Octopus', price: 300, abs: true, y: 17, x: 0, pal: { P: '#c77dff', p: '#9d4edd', E: '#1a1226' }, rows: [
    '.KKKKK.', 'KPPPPPK', 'KPEPEPK', 'KPPPPPK', 'KPpPpPK', 'KPKPKPK', 'K.K.K.K'] },
  { id: 'pet_bee', slot: 'pet', faces: 'r', name: 'Bumblebee', price: 190, abs: true, y: 18, x: 0, pal: { Y: '#ffd23f', D: '#22222b', W: '#d6f0ff', E: '#1a1226' }, rows: [
    '.WW.WW.', '.KWKWK.', 'KYDYDYK', 'KYDYDEK', 'KYDYDYK', '.KKKKKK'] },
  { id: 'pet_axolotl', slot: 'pet', name: 'Axolotl', price: 270, abs: true, y: 18, x: 0, pal: { P: '#ffb3c6', p: '#ff8fab', R: '#ff4d6d', E: '#1a1226' }, rows: [
    'R.KKK.R', 'RKPPPKR', 'RKEPEKR', '.KPpPK.', 'KPPPPPK', '.K.K.KK'] },
  { id: 'pet_unicorn', slot: 'pet', faces: 'r', name: 'Unicorn', price: 450, abs: true, y: 16, x: 0, pal: { W: '#ffffff', Y: '#ffd23f', P: '#ff8fab', B: '#4cc9f0', E: '#1a1226' }, rows: [
    '....Y..', '...KYK.', '..PKWWK', '.PBKWEK', 'KWWWWWK', 'KWWWWK.', 'KWKKWK.', '.K..K..'] },
];

// ---------- Emotes: reactions students can send between questions ----------
// Price 0 = free for everyone. `fx` picks the animation in css/style.css (.fx-*).
const emote = (id, name, price, text, fx) => ({ id, slot: 'emote', name, price, text, fx });
ITEMS.push(
  emote('emote_hi', 'Hi!', 0, 'Hi! 👋', 'wave'),
  emote('emote_gg', 'GG', 0, 'GG', 'pop'),
  emote('emote_nice', 'Nice one!', 0, 'Nice one!', 'pop'),
  emote('emote_67', '67', 150, '67', 'sixseven'),
  emote('emote_sheesh', 'Sheesh', 100, 'SHEEESH', 'stretch'),
  emote('emote_bruh', 'Bruh', 80, 'bruh.', 'deadpan'),
  emote('emote_oof', 'Oof', 60, 'OOF', 'drop'),
  emote('emote_bigbrain', 'Big Brain', 120, 'BIG BRAIN 🧠', 'pulse'),
  emote('emote_letsgo', 'Let’s Go', 100, 'LET’S GOOO!', 'shake'),
  emote('emote_aura', '+1000 Aura', 200, '+1000 AURA', 'glow'),
  emote('emote_thanks', 'Thank You', 90, 'THANK YOU! ❤', 'hearts'),
  emote('emote_hype', 'Hype', 250, 'HYPE!!', 'confetti'),
  emote('emote_dance', 'Victory Dance', 300, '♪ ♫ ♪', 'dance'),
  emote('emote_mindblown', 'Mind Blown', 150, 'MIND BLOWN 🤯', 'shake'),
  emote('emote_clutch', 'Clutch!', 120, 'CLUTCH!', 'glow'),
  emote('emote_freeze', 'Brain Freeze', 90, 'brain freeze 🥶', 'deadpan'),
  emote('emote_respect', 'Respect', 100, 'RESPECT 🫡', 'pop'),
  emote('emote_knewit', 'I Knew It!', 80, 'I KNEW IT!', 'pulse'),
  emote('emote_twist', 'Plot Twist!', 110, 'PLOT TWIST!', 'drop'),
);

export const ITEM_BY_ID = Object.fromEntries(ITEMS.map(i => [i.id, i]));
export const EMOTES = ITEMS.filter(i => i.slot === 'emote');
export const isFree = it => it && it.price === 0;
