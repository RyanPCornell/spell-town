// Everything you can buy in Spell Town. Price is in Lumens (one Lumen for every word spelled).
// type: food (eaten, gives an effect) · wear (slot) · shirt/pants (recolour) · toy (use: a toy or a game) ·
//       pet (follows you) · mount (ride or fly) · wand (duel power) · spell (a new duel spell) · treat (consumed by toys/games)
// Words in {braces} are spelling-bee words: they show in their own colour wherever the text appears.

const I = [];
// The prices listed below are the first ones. Dec 2026: 20% off everything, then another 10% off that (always at least 1 Lumen less)
const cut20 = p => p < 20 ? Math.max(1, Math.round(p * 0.8)) : Math.round(p * 0.8 / 5) * 5;
const cut10 = p => p < 100 ? Math.max(1, Math.min(p - 1, Math.round(p * 0.9))) : Math.round(p * 0.9 / 5) * 5;
const cut = p => !p ? p : cut10(cut20(p));
const add = (shop, list) => list.forEach(([id, name, price, type, icon, desc, extra]) => I.push(Object.assign({ id, name, price: cut(price), type, icon, desc, shop }, extra || {})));

// ---------------------------------------------------------------- food
add('bakery', [
  ['f_bun', 'Cinnamon Swirl', 5, 'food', '🥐', 'Warm, sticky and {scrumptiously} spiced.', { fx: 'cozy', dur: 30 }],
  ['f_bannock', 'Hearth {Bannock}', 6, 'food', '🫓', 'A round griddle bread, crisp at the edges.', { fx: 'cozy', dur: 30 }],
  ['f_babka', 'Chocolate {Babka}', 12, 'food', '🍫', 'Twisted, marbled and very hard to share.', { fx: 'speed', dur: 60 }],
  ['f_focaccia', 'Rosemary {Focaccia}', 10, 'food', '🍞', 'Dimpled bread with olive oil and sea salt.', { fx: 'jump', dur: 60 }],
  ['f_lebkuchen', 'Starry {Lebkuchen}', 14, 'food', '⭐', 'Gingerbread stars that make you light on your feet.', { fx: 'float', dur: 45 }],
  ['f_panettone', 'Tall {Panettone}', 22, 'food', '🎂', 'A dome of a cake, studded with fruit.', { fx: 'giant', dur: 45 }],
  ['f_millefeuille', '{Mille-feuille}', 25, 'food', '🍰', 'A thousand flaky leaves of pastry. You will count them.', { fx: 'sparkle', dur: 90 }],
  ['f_croquembouche', '{Croquembouche} Tower', 60, 'food', '🗼', 'A tower of cream puffs held together with spun sugar. Eat it and glow like a lantern.', { fx: 'glow', dur: 120 }],
  ['f_schnecken', 'Pecan {Schnecken}', 9, 'food', '🐌', 'Snail-shaped sticky buns. Faster than they look.', { fx: 'speed', dur: 45 }],
]);
add('sweets', [
  ['f_lolly', 'Rainbow Lolly', 5, 'food', '🍭', 'Leaves a rainbow behind you wherever you run.', { fx: 'rainbow', dur: 60 }],
  ['f_spumoni', '{Spumoni} Scoop', 8, 'food', '🍨', 'Cherry, pistachio and chocolate in stripes.', { fx: 'cool', dur: 40 }],
  ['f_tutti', '{Tutti-frutti} Chews', 7, 'food', '🍬', 'Every flavour at once. Gives you a bounce.', { fx: 'jump', dur: 60 }],
  ['f_ganache', '{Ganache} Truffles', 15, 'food', '🍫', 'Dark chocolate so smooth it hums.', { fx: 'sparkle', dur: 60 }],
  ['f_sorbet', 'Moonbeam {Sorbet}', 12, 'food', '🍧', 'Glows faintly blue. So do you, after.', { fx: 'glow', dur: 60 }],
  ['f_maraschino', '{Maraschino} Fizz', 10, 'food', '🍒', 'An {effervescent} cherry soda that tickles your nose.', { fx: 'float', dur: 40 }],
  ['f_shrink', 'Shrinking Sherbet', 18, 'food', '🍡', 'Makes you tiny for a while. Mind the cats.', { fx: 'tiny', dur: 45 }],
  ['f_grow', 'Giant’s Gobstopper', 20, 'food', '🟣', 'Makes you enormous for a while. Mind the roofs.', { fx: 'giant', dur: 45 }],
  ['f_cloudfloss', 'Cloud Floss', 16, 'food', '☁️', 'Spun cloud on a stick. You will feel weightless.', { fx: 'float', dur: 60 }],
  ['f_whizz', 'Whizz-Pop Rocks', 14, 'food', '💥', 'Crackling candy that makes your feet fly.', { fx: 'speed', dur: 90 }],
  ['f_tortoni', 'Biscuit {Tortoni}', 11, 'food', '🍦', 'Frozen cream with toasted almond crumbs.', { fx: 'cool', dur: 40 }],
  ['f_hearts', 'Sweetheart Drops', 9, 'food', '💗', 'Hearts float up around you.', { fx: 'hearts', dur: 60 }],
]);
add('tea', [
  ['f_chamomile', '{Chamomile} Tea', 5, 'food', '🍵', 'A calm cup. Words come a little easier.', { fx: 'cozy', dur: 60 }],
  ['f_darjeeling', '{Darjeeling} with Honey', 6, 'food', '🫖', 'Bright and golden.', { fx: 'cozy', dur: 60 }],
  ['f_gyokuro', '{Gyokuro} Green Tea', 9, 'food', '🍵', 'Shade-grown and sweet as grass after rain.', { fx: 'speed', dur: 45 }],
  ['f_affogato', '{Affogato}', 12, 'food', '☕', 'Vanilla ice cream drowned in hot cocoa.', { fx: 'cool', dur: 45 }],
  ['f_frappe', 'Starlight {Frappé}', 14, 'food', '🥤', 'Blended with real stardust (probably).', { fx: 'sparkle', dur: 60 }],
  ['f_scone', 'Clotted-Cream Scone', 7, 'food', '🧁', 'Gran Tibby’s own recipe. She will not tell you it.', { fx: 'cozy', dur: 45 }],
  ['f_souffle', 'Rising {Soufflé}', 24, 'food', '🥧', 'It rises. So will you.', { fx: 'float', dur: 75 }],
  ['f_haupia', 'Coconut {Haupia}', 10, 'food', '🥥', 'Cool, wobbly coconut pudding from Hawaii.', { fx: 'cool', dur: 40 }],
]);
add('hearth', [
  ['f_ramen', 'Lantern {Ramen}', 12, 'food', '🍜', 'A big steaming bowl. Warms you to the toes.', { fx: 'cozy', dur: 90 }],
  ['f_udon', 'Thick {Udon}', 11, 'food', '🍜', 'Slurpable noodles in a golden broth.', { fx: 'speed', dur: 45 }],
  ['f_empanada', 'Crispy {Empanada}', 8, 'food', '🥟', 'Hand pies with spiced filling.', { fx: 'jump', dur: 45 }],
  ['f_quesadilla', 'Cheesy {Quesadilla}', 9, 'food', '🌮', 'Stretchy, melty, folded.', { fx: 'cozy', dur: 45 }],
  ['f_jambalaya', '{Jambalaya} Pot', 16, 'food', '🥘', 'Rice, peppers and a little {cayenne} fire.', { fx: 'fire', dur: 60 }],
  ['f_gnocchi', 'Pillowy {Gnocchi}', 13, 'food', '🥔', 'Little dumplings in butter and sage.', { fx: 'cozy', dur: 60 }],
  ['f_raclette', 'Melted {Raclette}', 18, 'food', '🧀', 'Cheese scraped hot onto potatoes.', { fx: 'giant', dur: 30 }],
  ['f_bibimbap', 'Sizzling {Bibimbap}', 15, 'food', '🍲', 'Rice, vegetables and a crackling stone bowl.', { fx: 'speed', dur: 60 }],
  ['f_yakitori', '{Yakitori} Skewers', 10, 'food', '🍢', 'Grilled over glowing coals.', { fx: 'fire', dur: 45 }],
  ['f_tempura', 'Golden {Tempura}', 14, 'food', '🍤', 'So light it nearly floats off the plate.', { fx: 'float', dur: 40 }],
  ['f_burrito', 'Mighty {Burrito}', 13, 'food', '🌯', 'Almost as long as your arm.', { fx: 'giant', dur: 30 }],
  ['f_stroganoff', 'Mushroom {Stroganoff}', 15, 'food', '🍄', 'Creamy, with Moonwood mushrooms that glow a little.', { fx: 'glow', dur: 60 }],
  ['f_cioppino', 'Harbor {Cioppino}', 20, 'food', '🦞', 'Old Salt’s favourite fish stew.', { fx: 'swim', dur: 120 }],
]);
add('grove', [
  ['f_persimmon', 'Moon {Persimmon}', 8, 'food', '🍑', 'A fruit that ripens only under moonlight.', { fx: 'glow', dur: 60 }],
  ['f_pomegranate', 'Star {Pomegranate}', 10, 'food', '🍎', 'Each seed a tiny ruby star.', { fx: 'sparkle', dur: 60 }],
  ['f_nectarine', 'Dryad {Nectarine}', 7, 'food', '🍑', 'Sweet enough to make the trees jealous.', { fx: 'jump', dur: 60 }],
]);

// ---------------------------------------------------------------- clothes: shirts and trousers are colours (and patterns) for your outfit
const SHIRTS = [['s_crimson', 'Crimson', '#b8282e'], ['s_saffron', 'Saffron', '#e8a82a'], ['s_moss', 'Moss', '#4a7a3a'], ['s_tide', 'Tide Teal', '#1f8a86'], ['s_azure', '{Azure}', '#2a6ad8'], ['s_violet', 'Violet', '#6a4ab0'],
  ['s_rose', 'Rose', '#d87aa0'], ['s_snow', 'Snow', '#e8e8f0'], ['s_coal', 'Coal', '#2a2830'], ['s_coral', 'Coral', '#f07a5a'], ['s_mint', 'Mint', '#7ad8b0'], ['s_lavender', '{Lavender}', '#a890e0'],
  ['s_mauve', '{Mauve}', '#a06a9a'], ['s_emerald', '{Emerald}', '#1a8a4a'], ['s_sapphire', '{Sapphire}', '#1a3a9a'], ['s_tangerine', '{Tangerine}', '#ff8a20'], ['s_tawny', '{Tawny}', '#a8743a'], ['s_mahogany', '{Mahogany}', '#6a2a1a']];
add('tailor', SHIRTS.map(([id, nm, c], i) => [id, nm + ' Jumper', 15 + (i % 4) * 5, 'shirt', '👕', 'A soft knit jumper in ' + nm.toLowerCase() + '.', { color: c }]));
add('tailor', [
  ['s_stars', 'Starry Night Jumper', 45, 'shirt', '🌌', 'Deep blue, scattered with stitched stars that twinkle.', { color: '#1a2a6a', pattern: 'stars' }],
  ['s_stripes', 'Sailor Stripes', 30, 'shirt', '🎽', 'Navy and white, like Old Salt’s.', { color: '#2a3a7a', pattern: 'stripes' }],
  ['s_plaid', 'Highland Plaid', 35, 'shirt', '🧣', 'Warm tartan in the colours of the {Highlands}.', { color: '#9a2a2a', pattern: 'plaid' }],
  ['s_dots', 'Polka-Dot Smock', 28, 'shirt', '👚', 'Cheerful spots in every colour.', { color: '#e8a0c0', pattern: 'dots' }],
  ['s_gold', 'Cloth-of-Gold Doublet', 120, 'shirt', '✨', 'Shimmers like the Lantern Clock at midnight.', { color: '#e8b830', pattern: 'shine' }],
  ['s_rainbow', 'Rainbow Weave', 90, 'shirt', '🌈', 'Every colour of the {aurora}, woven in rows.', { color: '#ff5a5a', pattern: 'rainbow' }],
  ['s_dashiki', 'Festival {Dashiki}', 40, 'shirt', '🎨', 'Bright, bold and embroidered at the collar.', { color: '#e86a1a', pattern: 'dashiki' }],
  ['s_guayabera', 'Linen {Guayabera}', 35, 'shirt', '👔', 'Crisp, pleated and perfect for warm nights.', { color: '#e8e0c8' }],
  ['p_denim', '{Denim} Trousers', 15, 'pants', '👖', 'Sturdy blue jeans.', { color: '#2a4a7a' }],
  ['p_corduroy', '{Corduroy} Trousers', 18, 'pants', '👖', 'Ribbed and brown, like a cello.', { color: '#7a4a2a' }],
  ['p_dungarees', 'Red {Dungarees}', 22, 'pants', '👖', 'Pockets for everything.', { color: '#a82a2a' }],
  ['p_black', 'Midnight Trousers', 15, 'pants', '👖', 'Black as a cat on a roof.', { color: '#1a1820' }],
  ['p_violet', 'Violet Skirt or Trousers', 18, 'pants', '👗', 'Your choice of cut, in deep violet.', { color: '#4a2a7a' }],
  ['p_green', 'Forest Green Bottoms', 18, 'pants', '🌲', 'For Moonwood adventures.', { color: '#2a4a2a' }],
  ['p_bermudas', 'Sunny {Bermudas}', 16, 'pants', '🩳', 'Shorts with palm trees on them, in the middle of the night.', { color: '#e8c040', pattern: 'dots' }],
  ['p_kilt', 'Tartan {Kilt}', 40, 'pants', '🏴', 'Swishes when you run.', { color: '#2a5a3a', pattern: 'plaid' }],
  ['p_stars', 'Starfield Trousers', 45, 'pants', '✨', 'Little stars that glimmer as you walk.', { color: '#1a1a4a', pattern: 'stars' }],
  ['p_white', 'Snow White Bottoms', 15, 'pants', '⬜', 'Crisp as new paper.', { color: '#e8e8f0' }],
]);
add('tailor', [
  ['b_cape_red', 'Crimson Cape', 60, 'wear', '🦸', 'Billows heroically, even when there is no wind.', { slot: 'back', model: 'cape', color: '#a8202a' }],
  ['b_cape_blue', 'Midnight Cape', 60, 'wear', '🌃', 'Lined with a sky full of stars.', { slot: 'back', model: 'cape', color: '#1a2a6a' }],
  ['b_cape_violet', 'Wizard’s Mantle', 85, 'wear', '🧙', 'A long violet mantle with a golden clasp.', { slot: 'back', model: 'cape', color: '#5a2a9a' }],
  ['b_pelerine', 'Velvet {Pelerine}', 70, 'wear', '🧥', 'A short shoulder cape for very fancy evenings.', { slot: 'back', model: 'capelet', color: '#6a1a3a' }],
  ['n_scarf_red', 'Striped Scarf', 20, 'wear', '🧣', 'Long enough to wrap twice.', { slot: 'neck', model: 'scarf', color: '#b8302a' }],
  ['n_scarf_gold', 'Golden Scarf', 25, 'wear', '🧣', 'Soft as a sunrise.', { slot: 'neck', model: 'scarf', color: '#e8b030' }],
  ['n_kerchief', 'Spotted {Kerchief}', 12, 'wear', '🔴', 'Knotted at the neck like a ship’s cook.', { slot: 'neck', model: 'kerchief', color: '#c8303a' }],
  ['n_bowtie', 'Dapper Bow Tie', 15, 'wear', '🎀', 'For the {debutante} in all of us.', { slot: 'neck', model: 'bowtie', color: '#2a1a5a' }],
  ['n_pashmina', 'Soft {Pashmina}', 45, 'wear', '🧶', 'Light as gossip and twice as warm.', { slot: 'neck', model: 'scarf', color: '#d8b8d0' }],
]);
add('hatter', [
  ['h_wizard', 'Pointed Wizard Hat', 40, 'wear', '🧙', 'Tall, starry and a little floppy at the tip.', { slot: 'head', model: 'wizard', color: '#3a2a8a' }],
  ['h_witch', 'Brimmed Witch Hat', 40, 'wear', '🎩', 'A wide brim and a buckle that never needs polishing.', { slot: 'head', model: 'witch', color: '#1a1420' }],
  ['h_top', 'Tall Top Hat', 35, 'wear', '🎩', 'Very good for pulling rabbits out of.', { slot: 'head', model: 'top', color: '#1a1820' }],
  ['h_beanie', 'Bobble Beanie', 12, 'wear', '🧢', 'A woolly hat with a pom-pom.', { slot: 'head', model: 'beanie', color: '#c84a4a' }],
  ['h_beanie2', 'Teal Bobble Beanie', 12, 'wear', '🧢', 'Same pom-pom, different mood.', { slot: 'head', model: 'beanie', color: '#2a8a8a' }],
  ['h_fez', 'Red {Fez}', 22, 'wear', '🔴', 'With a tassel that swings when you nod.', { slot: 'head', model: 'fez', color: '#a8202a' }],
  ['h_busby', 'Guardsman’s {Busby}', 55, 'wear', '💂', 'Tall, furry and very serious.', { slot: 'head', model: 'busby', color: '#1a1418' }],
  ['h_tam', 'Plaid {Tam-o’-shanter}', 26, 'wear', '🏴', 'A flat bonnet with a woolly toorie on top.', { slot: 'head', model: 'tam', color: '#2a5a3a' }],
  ['h_pirate', 'Pirate’s Tricorn', 45, 'wear', '🏴‍☠️', 'Three corners, no manners.', { slot: 'head', model: 'tricorn', color: '#1a1418' }],
  ['h_crown', 'Golden Crown', 250, 'wear', '👑', 'For the ruler of a very small kingdom.', { slot: 'head', model: 'crown', color: '#e8c040' }],
  ['h_diadem', 'Starlight {Diadem}', 320, 'wear', '💠', 'A thin silver band with a single glowing star.', { slot: 'head', model: 'diadem', color: '#d8e0ff' }],
  ['h_flowers', 'Flower Crown', 30, 'wear', '🌸', 'Fresh from Larkspur Blooms. Still smells of spring.', { slot: 'head', model: 'flowers', color: '#ff9ac0' }],
  ['h_cat', 'Cat Ears', 18, 'wear', '🐱', 'They twitch when you are curious.', { slot: 'head', model: 'catears', color: '#3a2a2a' }],
  ['h_bunny', 'Bunny Ears', 18, 'wear', '🐰', 'Long, soft, and terribly expressive.', { slot: 'head', model: 'bunny', color: '#f0e8e8' }],
  ['h_antlers', 'Moonwood Antlers', 70, 'wear', '🦌', 'Branching antlers hung with tiny glowing berries.', { slot: 'head', model: 'antlers', color: '#8a6a4a' }],
  ['h_halo', 'Golden {Aureole}', 150, 'wear', '😇', 'A ring of light that hovers just above your head.', { slot: 'head', model: 'halo', color: '#ffe080' }],
  ['h_chef', 'Baker’s Toque', 20, 'wear', '👨‍🍳', 'Tall, white, pleated. Smells faintly of bread.', { slot: 'head', model: 'chef', color: '#f8f8f8' }],
  ['h_cloud', 'Rain-Cloud Hat', 90, 'wear', '🌧', 'A little cloud that follows your head and drizzles politely.', { slot: 'head', model: 'raincloud', color: '#c8d0e0' }],
  ['h_hennin', 'Pointed {Hennin}', 60, 'wear', '👸', 'A tall cone with a long silk veil, like a storybook princess.', { slot: 'head', model: 'hennin', color: '#c890e0' }],
]);
add('gilt', [
  ['g_round', 'Round Spectacles', 15, 'wear', '👓', 'Make you look very well read.', { slot: 'face', model: 'glasses', color: '#c8a040' }],
  ['g_star', 'Star Glasses', 25, 'wear', '🤩', 'Star-shaped and sparkly.', { slot: 'face', model: 'starglasses', color: '#ff70c0' }],
  ['g_shades', 'Night Shades', 20, 'wear', '🕶', 'Sunglasses. At night. Bold.', { slot: 'face', model: 'shades', color: '#1a1a1a' }],
  ['g_monocle', 'Gold Monocle', 30, 'wear', '🧐', 'One lens is enough for a person of your {discernment}.', { slot: 'face', model: 'monocle', color: '#e8c040' }],
  ['g_mask', 'Masquerade Mask', 50, 'wear', '🎭', 'Feathered, mysterious, absolutely {clandestine}.', { slot: 'face', model: 'mask', color: '#6a2a9a' }],
  ['g_mustache', 'Magnificent Moustache', 10, 'wear', '🥸', 'Twirl it while you think.', { slot: 'face', model: 'mustache', color: '#3a2418' }],
  ['n_amulet', 'Moonstone {Amulet}', 80, 'wear', '🔮', 'Glows softly when a word is spelled right.', { slot: 'neck', model: 'amulet', color: '#a0c8ff' }],
  ['n_locket', 'Silver {Locket}', 40, 'wear', '💝', 'Holds a tiny picture of whoever you like best.', { slot: 'neck', model: 'locket', color: '#d8d8e8' }],
  ['n_medallion', 'Golden {Medallion}', 120, 'wear', '🏅', 'Stamped with the Lantern Clock.', { slot: 'neck', model: 'medallion', color: '#e8c040' }],
  ['n_talisman', 'Lucky {Talisman}', 65, 'wear', '🍀', 'A four-leaf charm set in green glass.', { slot: 'neck', model: 'amulet', color: '#4ae08a' }],
  ['n_agate', 'Banded {Agate} Pendant', 35, 'wear', '🟠', 'Stripes of orange and cream, polished smooth.', { slot: 'neck', model: 'amulet', color: '#e88a4a' }],
  ['n_sapphire', '{Sapphire} Pendant', 180, 'wear', '💎', 'Blue as the deepest part of Lake Lumen.', { slot: 'neck', model: 'amulet', color: '#3a5aff' }],
  ['n_emerald', '{Emerald} Pendant', 180, 'wear', '💚', 'Green fire in a silver claw.', { slot: 'neck', model: 'amulet', color: '#2ae07a' }],
  ['a_sparkle', 'Sparkle Aura', 100, 'wear', '✨', 'A drifting cloud of sparkles that follows you everywhere.', { slot: 'aura', model: 'sparkles', color: '#ffe8a0' }],
  ['a_hearts', 'Heart Aura', 100, 'wear', '💕', 'Little hearts float up around you.', { slot: 'aura', model: 'hearts', color: '#ff7ab0' }],
  ['a_snow', 'Snowfall Aura', 120, 'wear', '❄️', 'Your own small, private snowstorm.', { slot: 'aura', model: 'snow', color: '#e8f4ff' }],
  ['a_stars', 'Orbiting Stars', 200, 'wear', '🌟', 'Three tiny stars circle you like moons.', { slot: 'aura', model: 'orbit', color: '#ffe070' }],
  ['a_fire', 'Ember Aura', 160, 'wear', '🔥', 'Harmless sparks rise from your shoulders.', { slot: 'aura', model: 'embers', color: '#ff8a3a' }],
  ['a_bubbles', 'Bubble Aura', 80, 'wear', '🫧', '{Iridescent} bubbles drift off you and pop.', { slot: 'aura', model: 'bubbles', color: '#c8f0ff' }],
]);
add('brooms', [
  ['b_wings_fairy', 'Fairy Wings', 140, 'wear', '🧚', '{Gossamer} wings that shimmer and flutter.', { slot: 'back', model: 'fairywings', color: '#a0f0ff' }],
  ['b_wings_butterfly', 'Monarch Wings', 160, 'wear', '🦋', 'Orange and black, like the great migration.', { slot: 'back', model: 'butterfly', color: '#ff8a20' }],
  ['b_wings_bat', 'Bat Wings', 140, 'wear', '🦇', 'Leathery and dramatic.', { slot: 'back', model: 'batwings', color: '#2a1a3a' }],
  ['b_wings_angel', 'Feathered Wings', 260, 'wear', '🕊', 'White, soft, and big enough to hide behind.', { slot: 'back', model: 'feathers', color: '#f8f4ff' }],
  ['b_wings_phoenix', 'Phoenix Wings', 480, 'wear', '🔥', 'Wings of living flame. They are warm but they do not burn.', { slot: 'back', model: 'phoenix', color: '#ff6a1a' }],
  ['b_pack', 'Explorer’s Rucksack', 30, 'wear', '🎒', 'With a bedroll strapped on top.', { slot: 'back', model: 'pack', color: '#6a4a2a' }],
  ['m_broom', 'Hazel Broomstick', 300, 'mount', '🧹', 'A beginner’s broom: steady, slow, and flies as high as the rooftops and a bit more.', { mount: 'broom' }],
  ['m_carpet', 'Flying Carpet', 650, 'mount', '🧞', 'A woven carpet from far away. Fast and smooth, and it flies anywhere.', { mount: 'carpet' }],
  ['m_cloud', 'Fluffy Cloud', 700, 'mount', '☁️', 'A gentle little cloud you can sit on. It flies wherever you like.', { mount: 'cloud' }],
  ['t_kite', 'Dragon Kite', 25, 'toy', '🪁', 'A kite shaped like a red dragon. Flies above you as you walk.', { use: 'kite' }],
  ['t_racebroom', 'Racing Goggles', 40, 'toy', '🥽', 'Unlocks the Broom Race Rings in Barnaby Meadows (you need something that flies).', { use: 'race' }],
]);
// ---------------------------------------------------------------- toys and games
add('toys', [
  ['t_bubbles', 'Bubble Wand', 8, 'toy', '🫧', 'Blow a stream of {iridescent} bubbles.', { use: 'bubbles' }],
  ['t_kazoo', '{Kazoo}', 5, 'toy', '🎺', 'Hum into it. Everyone will turn around.', { use: 'kazoo' }],
  ['t_tambourine', '{Tambourine}', 12, 'toy', '🪘', 'Shake it and people nearby start dancing.', { use: 'dance' }],
  ['t_kalimba', '{Kalimba}', 20, 'toy', '🎵', 'A thumb piano that plays a little tune.', { use: 'tune' }],
  ['t_ball', 'Bouncy Ball', 6, 'toy', '⚽', 'Kick it around. It bounces off everything.', { use: 'ball' }],
  ['t_kaleido', '{Kaleidoscope}', 18, 'toy', '🔭', 'Turns the whole town into patterns for a while.', { use: 'kaleido' }],
  ['t_yoyo', 'Glow Yo-yo', 10, 'toy', '🪀', 'Walk the dog. Round the world. Glow in the dark.', { use: 'dance' }],
  ['t_zeppelin', 'Toy {Zeppelin}', 35, 'toy', '🎈', 'A little airship that circles above your head.', { use: 'zeppelin' }],
  ['t_scooter', 'Kick {Scooter}', 80, 'mount', '🛴', 'Zip along the cobbles faster than walking.', { mount: 'scooter' }],
  ['t_zoetrope', 'Spinning {Zoopraxiscope}', 45, 'toy', '🎞', 'Spin it to watch a galloping horse come alive.', { use: 'tune' }],
  ['t_marimba', 'Pocket {Marimba}', 40, 'toy', '🎶', 'Play the Spell Town anthem anywhere.', { use: 'tune' }],
  ['t_sousaphone', 'Brass {Sousaphone}', 120, 'toy', '📯', 'Enormous. Loud. Wraps all the way around you.', { use: 'kazoo' }],
]);
add('wonder', [
  ['t_map', 'Treasure Map', 30, 'toy', '🗺', 'Starts a treasure hunt: follow the clues to dig up a chest.', { use: 'treasure' }],
  ['t_lantern', 'Ghost Lantern', 60, 'toy', '🏮', 'Lights up hidden things. Shows where lost letters hide.', { use: 'ghostlantern' }],
  ['t_net', 'Firefly Net', 25, 'toy', '🥅', 'Catch fireflies in a jar. Play in the Moonwood or the parks.', { use: 'fireflies' }],
  ['t_chess', 'Wizard’s {Kriegspiel} Set', 75, 'toy', '♟', 'Play a game against the Gargoyle on Gargoyle Bridge.', { use: 'chess' }],
  ['t_dice', '{Dodecahedron} Dice', 15, 'toy', '🎲', 'Twelve-sided dice. Roll for Lumens with Gideon Tock.', { use: 'dice' }],
  ['t_camera', '{Daguerreotype} Camera', 90, 'toy', '📷', 'Takes a picture of you and saves it.', { use: 'camera' }],
  ['t_spyglass', 'Brass Spyglass', 40, 'toy', '🔭', 'Zoom in on faraway things.', { use: 'spyglass' }],
  ['t_planisphere', '{Planisphere}', 35, 'toy', '🌠', 'A star wheel: find the constellations from Observatory Hill.', { use: 'stars' }],
  ['t_puzzle', '{Labyrinthine} Puzzle Box', 50, 'toy', '🧩', 'Unscramble the words to open it. Something is rattling inside.', { use: 'puzzle' }],
  ['t_snowglobe', 'Spell Town Snow Globe', 28, 'toy', '🔮', 'Shake it and it snows. Here. In town.', { use: 'snow' }],
  ['t_compass', 'Truth Compass', 55, 'toy', '🧭', 'Always points at the nearest secret.', { use: 'ghostlantern' }],
]);
add('fireworks', [
  ['t_sparkler', 'Sparkler', 5, 'toy', '🎇', 'Write words in the air with light.', { use: 'sparkler' }],
  ['t_rocket', 'Sky Rocket', 10, 'toy', '🚀', 'Whoosh, bang, ooooh.', { use: 'firework', size: 1 }],
  ['t_peony', 'Peony Shell', 18, 'toy', '🌸', 'A huge round bloom of coloured stars.', { use: 'firework', size: 2 }],
  ['t_willow', 'Golden Willow', 25, 'toy', '🌟', 'Golden trails that hang in the sky like a willow tree.', { use: 'firework', size: 3 }],
  ['t_letters', 'Letter Rocket', 35, 'toy', '🔤', 'Spells your name across the sky.', { use: 'firework', size: 4 }],
  ['t_finale', 'Grand Finale Crate', 120, 'toy', '🎆', 'Twenty shells at once. The whole town will hear.', { use: 'firework', size: 5 }],
  ['t_pyro', '{Pyrotechnics} Kit', 200, 'toy', '💫', 'Rockets, wheels and fountains, and a {cacophonous} grand bang.', { use: 'firework', size: 6 }],
]);
add('tackle', [
  ['t_rod', 'Willow Fishing Rod', 20, 'toy', '🎣', 'Fish off the Harbor Pier or the canal. Some fish are very strange.', { use: 'fish' }],
  ['t_goldrod', 'Golden Rod', 150, 'toy', '🎣', 'Rare fish bite more often.', { use: 'fish', luck: 2 }],
  ['f_bait', 'Glow-Worm Bait', 5, 'treat', '🪱', 'Fish come to the light.', {}],
  ['f_cockles', 'Hot {Cockles}', 8, 'food', '🐚', 'Steamed in a paper cone. Good for swimming.', { fx: 'swim', dur: 90 }],
  ['t_boat', 'Rowing Boat', 220, 'mount', '🛶', 'Row across Lake Lumen and along the canal.', { mount: 'boat' }],
]);
add('books', [
  ['sp_spark', 'Spellbook: Spark', 0, 'spell', '✨', 'You already know this one.', { spell: 'spark', hidden: true }],
  ['sp_shield', 'Spellbook: {Bulwark}', 40, 'spell', '🛡', 'A shimmering shield that blocks the next attack.', { spell: 'shield' }],
  ['sp_heal', 'Spellbook: Mending Light', 60, 'spell', '💚', 'Heals you in a duel.', { spell: 'heal' }],
  ['sp_bolt', 'Spellbook: Lightning Lexicon', 90, 'spell', '⚡', 'A crackling bolt of three words.', { spell: 'bolt' }],
  ['sp_snare', 'Spellbook: Bramble Snare', 120, 'spell', '🌿', 'Roots that hold a foe still for a turn.', { spell: 'snare' }],
  ['sp_storm', 'Spellbook: Starstorm', 220, 'spell', '🌠', 'A storm of falling stars. Six words. Very loud.', { spell: 'storm' }],
  ['sp_dawn', 'Spellbook: Dawnburst', 400, 'spell', '🌅', 'The legendary spell. Ten words. Use it when everything is on the line.', { spell: 'dawn' }],
  ['k_compendium', 'Spell Town {Compendium}', 25, 'toy', '📘', 'The history of the town. Read it for a fact about Spell Town.', { use: 'lore' }],
  ['k_lexicon', 'Pocket {Lexicon}', 15, 'toy', '📕', 'Shows a word you spelled, and where it comes from.', { use: 'lexicon' }],
]);
add('wands', [
  ['w_twig', 'Twig Wand', 0, 'wand', '🪵', 'A practice wand. It works. Mostly.', { power: 1, hidden: true }],
  ['w_willow', 'Willow and Moonhair', 80, 'wand', '🪄', 'Supple and kind. +25% spell power.', { power: 1.25, color: '#c8e0ff' }],
  ['w_holly', 'Holly and Ember Feather', 160, 'wand', '🪄', 'Warm in the hand. +50% spell power.', { power: 1.5, color: '#ff8a4a' }],
  ['w_ebony', 'Ebony and Starlight', 300, 'wand', '🪄', 'Dark wood with a silver tip. +80% spell power.', { power: 1.8, color: '#c8a0ff' }],
  ['w_crystal', 'Crystal Wand of the Lexicon', 600, 'wand', '💎', 'Carved from a shard of the Lexicon Stone. Doubles spell power.', { power: 2.0, color: '#a0f0ff' }],
  ['w_candy', 'Peppermint Wand', 45, 'wand', '🍬', 'Striped, sticky, surprisingly strong. +15% spell power.', { power: 1.15, color: '#ff8aa8' }],
]);
add('potions', [
  ['f_speed', 'Swiftfoot Draught', 20, 'food', '🧪', 'Run like the wind for two whole minutes.', { fx: 'speed', dur: 120 }],
  ['f_float', 'Featherfall Philtre', 25, 'food', '🪶', 'You will float down instead of falling.', { fx: 'float', dur: 120 }],
  ['f_glow', 'Lantern-Light Tonic', 18, 'food', '🕯', 'Makes you glow like a lantern.', { fx: 'glow', dur: 180 }],
  ['f_tiny', 'Smallening Syrup', 30, 'food', '🐭', 'Smaller than a teacup for a minute.', { fx: 'tiny', dur: 60 }],
  ['f_huge', 'Enormity {Elixir}', 30, 'food', '🐘', 'Taller than the lampposts for a minute.', { fx: 'giant', dur: 60 }],
  ['f_heal', 'Mending Potion', 15, 'food', '❤️', 'Take it into a duel: heals you when your health runs low.', { fx: 'healpot', dur: 0 }],
  ['f_swim', 'Gillyweed Gulp', 20, 'food', '🐟', 'Swim twice as fast.', { fx: 'swim', dur: 180 }],
  ['f_rainbow', 'Prismatic Potion', 35, 'food', '🌈', 'Leaves a rainbow behind you.', { fx: 'rainbow', dur: 120 }],
  ['f_moon', 'Moonjump Draught', 40, 'food', '🌙', 'Jump as if the moon were pulling you up.', { fx: 'moonjump', dur: 90 }],
  ['f_invisible', 'Vanishing Vapour', 50, 'food', '👻', 'Turn see-through for a while.', { fx: 'ghost', dur: 60 }],
]);
// ---------------------------------------------------------------- pets
add('pets', [
  ['pet_cat', 'Tabby Kitten', 60, 'pet', '🐈', 'Follows you, sits on your feet when you stop.', { pet: 'cat', color: '#c8843a' }],
  ['pet_blackcat', 'Black Cat', 60, 'pet', '🐈‍⬛', 'Very lucky, whatever they say.', { pet: 'cat', color: '#1a1820' }],
  ['pet_owl', 'Snowy Owl', 120, 'pet', '🦉', 'Flies after you and hoots at the right moments.', { pet: 'owl', color: '#f0ece8' }],
  ['pet_toad', 'Warty Toad', 25, 'pet', '🐸', 'Hops. Croaks. Regrets nothing.', { pet: 'toad' }],
  ['pet_fox', 'Glimmerfox', 180, 'pet', '🦊', 'A fox with a tail full of light.', { pet: 'glimmerfox' }],
  ['pet_bunny', 'Fire-Bunny', 150, 'pet', '🐇', 'Its ear tips flicker with harmless flame.', { pet: 'firebunny' }],
  ['pet_otter', 'River Otter', 140, 'pet', '🦦', 'Carries a favourite shell.', { pet: 'otter' }],
  ['pet_moth', 'Luna Moth', 90, 'pet', '🦋', 'Pale green wings that glow under the moon.', { pet: 'lunamoth' }],
  ['pet_pup', 'Inkpup', 110, 'pet', '🐶', 'A puppy made of friendly ink.', { pet: 'inkpup' }],
  ['pet_corgi', 'Corgi', 100, 'pet', '🐕', 'Short legs, big heart.', { pet: 'dog', color: '#e09a4a' }],
  ['pet_dalmatian', '{Dalmatian}', 120, 'pet', '🐕', 'Spotted from nose to tail.', { pet: 'dog', color: '#f8f8f8', spots: true }],
  ['pet_labradoodle', '{Labradoodle}', 120, 'pet', '🐩', 'Curly, cuddly, everyone’s best friend.', { pet: 'dog', color: '#d8b880' }],
  ['pet_pom', '{Pomeranian}', 110, 'pet', '🐕', 'A walking puffball.', { pet: 'dog', color: '#f0a050', fluffy: true }],
  ['pet_alpaca', 'Baby {Alpaca}', 160, 'pet', '🦙', 'Fluffy, curious, and hums when happy.', { pet: 'alpaca', color: '#f0e0c8' }],
  ['pet_wombat', '{Wombat}', 130, 'pet', '🐻', 'Square and sturdy and very fond of naps.', { pet: 'bear', color: '#7a6a5a' }],
  ['pet_mammoth', 'Teacup {Mammoth}', 300, 'pet', '🦣', 'A woolly mammoth the size of a footstool.', { pet: 'mammoth' }],
  ['pet_tri', 'Tiny {Triceratops}', 320, 'pet', '🦕', 'Three horns, zero bad days.', { pet: 'dino', color: '#5a9a6a' }],
  ['pet_dragon', 'Baby Dragon', 500, 'pet', '🐉', 'Small, purple, and breathes warm sparkles.', { pet: 'dragon' }],
  ['pet_snicker', 'Snickerwing', 200, 'pet', '🦇', 'A giggling little bat-bird.', { pet: 'snickerwing' }],
  ['pet_kakapo', '{Kakapo}', 140, 'pet', '🦜', 'A round green parrot that cannot fly and does not mind at all.', { pet: 'bird', color: '#6ab04a' }],
  ['pet_lorikeet', 'Rainbow {Lorikeet}', 90, 'pet', '🦜', 'Every colour, and very chatty.', { pet: 'bird', color: '#3a8aff', fly: true }],
  ['pet_axolotl', 'Pink Puddle-Whale', 260, 'pet', '🐋', 'A tiny whale that swims through the air.', { pet: 'puddlewhale' }],
]);
// ---------------------------------------------------------------- mounts
add('stables', [
  ['m_tortoise', 'Giant Tortoise', 120, 'mount', '🐢', 'The slowest mount in Spell Town. Possibly the wisest.', { mount: 'tortoise' }],
  ['m_pony', 'Shetland Pony', 250, 'mount', '🐴', 'A shaggy little pony from {Shetland}. Trots briskly.', { mount: 'pony' }],
  ['m_beetle', 'Great Stag Beetle', 350, 'mount', '🪲', 'Huge, shiny and surprisingly comfy.', { mount: 'beetle' }],
  ['m_horse', 'Chestnut Horse', 500, 'mount', '🐎', 'A strong, swift horse. Gallop anywhere in Spell Town.', { mount: 'horse' }],
  ['m_greyhorse', 'Dapple-Grey Mare', 520, 'mount', '🐎', 'Silver-grey with a dark mane. Steady and quick.', { mount: 'horse', color: '#b8b8c0', mane: '#3a3a44' }],
  ['m_unicorn', 'Moonlit Unicorn', 850, 'mount', '🦄', 'Leaves a trail of starlight. The fastest runner in town.', { mount: 'unicorn' }],
  ['f_apple', 'Honeycrisp Apple', 5, 'treat', '🍎', 'For horses (and anybody else).', {}],
  ['f_carrot', 'Carrot Bunch', 5, 'treat', '🥕', 'A pony’s favourite.', {}],
]);
add('aerie', [
  ['m_hippogriff', 'Hippogriff', 1000, 'mount', '🦅', 'Eagle in front, horse behind, feathers everywhere. Fly over every roof in Spell Town and up to the islands in the sky.', { mount: 'hippogriff' }],
  ['m_whale', 'Sky Puddle-Whale', 950, 'mount', '🐋', 'A gentle whale that swims through the sky. Slow, huge and {statuesque}.', { mount: 'whale' }],
  ['m_dragon', 'Moon Dragon', 1000, 'mount', '🐉', 'A violet dragon that loves to fly very fast and very high.', { mount: 'dragon' }],
  ['f_feathertreat', 'Hippogriff Treat', 8, 'treat', '🍖', 'Bow first. Then offer the treat.', {}],
]);
add('grove', [
  ['h_leafcrown', 'Dryad’s Leaf Crown', 140, 'wear', '🍃', 'Woven by Fenna from leaves that never fall.', { slot: 'head', model: 'leafcrown', color: '#5ae08a' }],
  ['b_vines', 'Glowvine Cloak', 220, 'wear', '🌿', 'A living cloak of glowing vines.', { slot: 'back', model: 'cape', color: '#2a6a4a', glow: true }],
  ['m_stag', 'Moonwood Stag', 900, 'mount', '🦌', 'Fenna’s gift to those who earn it: a silver stag with glowing antlers.', { mount: 'stag' }],
  ['pet_sprite', 'Will-o’-the-Wisp', 240, 'pet', '💫', 'A floating light that bobs at your shoulder.', { pet: 'wisp' }],
]);
// house items for the Inkpot Inn room (shown in your room and the Trophy shelf)
add('hearth', [['f_cocoa', 'Mug of Cocoa', 5, 'food', '☕', 'With a marshmallow island in the middle.', { fx: 'cozy', dur: 30 }]]);

// things for your room at the Inkpot Inn: each has its own place in the room, and appears there when you walk in
const D = (id, name, price, icon, desc) => [id, name, price, 'decor', icon, desc];
add('nook', [
  D('d_armchair', 'Velvet Armchair', 75, '🛋', 'A deep red chair by the fire, for reading and for dozing.'),
  D('d_cushions', 'Floor Cushions', 35, '🟠', 'Three fat cushions for lying in front of the fire.'),
  D('d_lamp', 'Toadstool Lamp', 45, '🍄', 'A spotted mushroom that glows pink at bedtime.'),
  D('d_rug', 'Rainbow Rug', 50, '🌈', 'A round rug with every colour in it.'),
  D('d_desk', 'Writing Desk', 100, '🪶', 'With an inkpot, a quill and a fresh sheet of paper, for practising words.'),
  D('d_plant', 'Fern in a Pot', 25, '🪴', 'It will grow, if you talk to it. Lettie says so.'),
  D('d_fairy', 'Fairy Lights', 60, '✨', 'Strings of little coloured lights, all the way round the ceiling.'),
  D('d_canopy', 'Starry Bed Canopy', 180, '🌌', 'A deep blue canopy over your bed, stitched with tiny glowing stars.'),
]);
add('toys', [D('d_dollhouse', 'Little Dollhouse', 140, '🏠', 'A tiny pink house with lit windows. Mr. Tock swears someone lives in it.'),
  D('d_clock', 'Cuckoo Clock', 95, '🕰', 'Made by Mr. Tock. The pendulum swings and the hands go round.')]);
add('books', [D('d_bookcase', 'Tall Bookcase', 110, '📚', 'Already full of books. Mistress Folio could not help herself.')]);
add('pets', [D('d_fishbowl', 'Goldfish Bowl', 55, '🐠', 'A goldfish called Admiral, who swims round and round and round.'),
  D('d_catbed', 'Cat Basket', 110, '🐈‍⬛', 'With a sleepy black cat in it. She came with the basket. She has decided to stay.')]);
add('wonder', [D('d_globe', 'Spinning Globe', 90, '🌍', 'It turns all by itself, very slowly, all day long.'),
  D('d_telescope', 'Brass Telescope', 150, '🔭', 'For the window. The stars over Spell Town are worth a look.'),
  D('d_stars', 'Ceiling of Stars', 75, '⭐', 'Forty little stars that twinkle on your ceiling.')]);

// quest rewards (not sold in any shop)
add('rewards', [
  ['h_lamplighter', 'Lamplighter’s Cap', 30, 'wear', '🧢', 'Every lamplighter in Spell Town wears one. Given by Bartholomew Wick.', { slot: 'head', model: 'beanie', color: '#7a3020', hidden: true }],
  ['a_alphabet', 'Alphabet Halo', 500, 'wear', '🔤', 'Three golden letters that circle you like moons. From Mistress Folio.', { slot: 'aura', model: 'orbit', color: '#ffd977', hidden: true }],
  ['m_thistle', 'Thistle', 0, 'mount', '🐴', 'A little grey pony who chose you, in the first snow. From Barnaby’s winter barn.', { mount: 'thistle', hidden: true }],
  ['t_drawing', 'Wim’s Drawing', 0, 'toy', '🖍', 'Drawn in crayon by Wim, aged seven. It is the best drawing in Spell Town.', { use: 'drawing', hidden: true }],
  ['t_slate', 'Miss Hazel’s Slate', 0, 'toy', '🪧', 'Fifty years of first words were written on this slate. The last one is your name.', { use: 'slate', hidden: true }],
  ['a_thanks', 'Lanterns of Thanks', 400, 'wear', '🏮', 'Three little paper lanterns that follow you. From the people of Starling Street.', { slot: 'aura', model: 'orbit', color: '#ffb860', hidden: true }],
  ['b_satchel', 'Postmaster’s Satchel', 200, 'wear', '👜', 'It belonged to Hollis Pell’s father. It has kept every promise but five, and now it has kept those too.', { slot: 'back', model: 'pack', color: '#8a5a30', hidden: true }],
  ['a_stardust', 'Stardust', 400, 'wear', '🌟', 'It fell off the littlest star, and it would like to stay with you.', { slot: 'aura', model: 'orbit', color: '#fff2a8', hidden: true }],
  ['m_dawnwing', 'Dawnwing', 1500, 'mount', '🐲', 'The youngest of Auriel’s dragons, and your friend. Faster than anything else in the sky.', { mount: 'dawnwing', hidden: true }],
  ['b_silverthread', 'Silverthread Cloak', 600, 'wear', '🕸️', 'Woven by the Pale Weaver herself for the speller who set her free. It glimmers like moonlight on a web.', { slot: 'back', model: 'cape', color: '#4a548a', web: true, hidden: true }],
  ['n_hero', 'Hero of Spell Town Medallion', 500, 'wear', '🏅', 'Given by the Mayor to the speller who saved Spell Town.', { slot: 'neck', model: 'medallion', color: '#ffd977', hidden: true }],
]);
// tidy: remove braces for display names in the bag, but keep them for colouring
export const ITEMS = Object.fromEntries(I.map(x => [x.id, x]));
export const SHOPS = {
  bakery: { name: 'Marigold’s Bakery', keeper: 'marigold', hello: 'Fresh from the oven, love! Everything’s still warm.' },
  sweets: { name: 'Sugarplum Sweets', keeper: 'sugarplum', hello: 'Welcome, welcome! Mind the floor, it is a little sticky. It is always a little sticky.' },
  tea: { name: 'The Bubbling Teapot', keeper: 'tibby', hello: 'Sit down, dear, sit down. The kettle knows you are here.' },
  hearth: { name: 'Hearth & Ladle', keeper: 'ladle', hello: 'Something hot? Everything is hot. That is the whole idea.' },
  tailor: { name: 'Velour & Thread', keeper: 'velour', hello: 'Ah! A new face. Let us find you something {sartorial}.' },
  hatter: { name: 'Hatter’s Heights', keeper: 'hatter', hello: 'Hats! Four floors of hats. Do not touch the top floor. The hats up there bite.' },
  gilt: { name: 'Glimmer & Gilt', keeper: 'gilt', hello: 'Everything that sparkles, and a few things that hum.' },
  wands: { name: 'Thornquist Wands', keeper: 'ilse', hello: 'The wand chooses the speller. But the speller pays at the counter.' },
  potions: { name: 'Fennimore’s Potions', keeper: 'hester', hello: 'Do not sniff the green ones. Do not sniff any of them, actually.' },
  books: { name: 'Quire & Quill', keeper: 'folio', hello: 'Spellbooks on the left, storybooks on the right, a sleeping cat in the middle.' },
  toys: { name: 'Tock’s Toyworks', keeper: 'tock', hello: 'Tick, tock, toys! Wind anything up and see what it does.' },
  pets: { name: 'Whisker & Wing', keeper: 'whisker', hello: 'Every creature here is looking for a friend. Take your time.' },
  brooms: { name: 'Broom & Carpet Co.', keeper: 'zephyr', hello: 'Brooms, carpets, wings! If it flies, we fly it first.' },
  wonder: { name: 'The Wonder Emporium', keeper: 'wonder', hello: 'Games, gadgets, gizmos and things nobody has named yet.' },
  fireworks: { name: 'Starburst & Daughters', keeper: 'starburst', hello: 'Ooh, careful with the matches. And the rockets. And me.' },
  nook: { name: 'The Cozy Nook', keeper: 'plum', hello: 'Come in out of the cold! Everything here is for making a room feel like home.' },
  tackle: { name: 'Old Salt’s Tackle', keeper: 'salt', hello: 'Rods, bait and boats. The fish here talk back, so be polite.' },
  rental: { name: 'The Borrowing House', keeper: 'tabitha', hello: 'Why buy when you can borrow?' },
  stables: { name: 'Barnaby Stables', keeper: 'barnaby', hello: 'Every horse here has been brushed, fed and told it is wonderful.' },
  aerie: { name: 'The Aerie', keeper: 'wynn', hello: 'Bow before you buy. Hippogriffs remember rudeness for {yonder} years.' },
  grove: { name: 'Fenna’s Grove', keeper: 'fenna', hello: 'The Moonwood trades in kindness and Lumens. Mostly Lumens, these days.' },
};
export const itemsIn = shop => I.filter(x => x.shop === shop && !x.hidden);
export const ALL_ITEMS = I;
export const plain = s => s.replace(/[{}]/g, '');
