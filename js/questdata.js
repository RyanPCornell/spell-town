// The stories of Spell Town. Main chapters run in order; side quests open up as you meet people.
// In dialogue, a plain string is said by the step's `who`; ['you', text] is you; [id, text] is someone else.
// { spell: 3, title, scene, done } in the middle of `say` = spell that many words to cast or get something; a `go` step can have cast: { spell... },
// and a `collect` step can have charms: { 2: { spell... } } (the 2nd one she reaches needs it).
// {word} = a spelling-bee word (shown in its own colour). $NAME = the player's name.
import { ISLANDS } from './places.js';

const isl = id => ISLANDS.find(i => i.id === id);

// 26 letters of the Runaway Alphabet, all over the world. [x, z, y?] (y given = floating at that height)
export const LETTERS = [
  [3, 6], [-20, 14], [24, -22], [60, -4], [-64, 6], [0, -70], [52, -90], [-52, -96], [0, 62.5, 3.2], [-62, 60.5, 2.2],
  [66, 60.5, 2.2], [0, 126], [92, 187, 0.8], [-86, -150, 66.5], [132, -126, 88.5], [-150, 64, 76.5], [30, -40, 120.5], [14, -224],
  [182, -66], [152, 44], [-222, 4], [-250, 70], [-82, -92], [118, 0], [-118, 0], [150, 100],
];

export const QUESTS = {
  // ======================================================================== MAIN STORY
  m1: { name: 'The Midnight Coach', kind: 'main', giver: 'mayor', blurb: 'You have just arrived in Spell Town. Find your feet, and find out why the lanterns keep going dark.',
    steps: [
      { t: 'talk', who: 'mayor', text: 'Talk to *Mayor Pennyworth* in Lantern Square', say: [
        ['mayor', 'Ah! You must be $NAME, off the Midnight Coach. Welcome, welcome to Spell Town!', { gesture: 'wave' }],
        'Mind the fountain, it sings when it is happy. That stone in the middle is the Lexicon Stone, and it is the beating heart of this town.',
        'You see, everything here runs on words. Every lantern, every sign, every cart and carriage. Spell a word well, and something somewhere starts to glow.',
        'And that is the work of this town: spelling. Every word you spell earns you one Lumen, our little golden coin. Spell enough and you can buy anything in Spell Town. Hats! Pastries! A whole {mammoth}, if you like. A small one.',
        ['you', 'A mammoth?'],
        'A teacup {mammoth}. Very sweet. Very hairy. Now, your room is ready at the Inkpot Inn on Market Row. Here is the key.',
        'Oh, and one more thing, $NAME. The lanterns have been going dark lately, one by one. It is probably nothing. Probably. Bartholomew Wick at the Lamplighters’ Guild could use a fresh pair of hands.' ] },
      { t: 'go', place: 'inn', r: 4, cast: { spell: 2, title: '🗝️ The Inkpot Inn', scene: 'The key is made of silver letters. Spell the words to turn it in the lock.' }, text: 'Find your room at the *Inkpot Inn* on Market Row (west of the square)', arrive: 'Your very own room at the Inkpot Inn! Come back here any time to rest or change your look.' },
      { t: 'talk', who: 'wick', text: 'Meet *Bartholomew Wick* at the Lamplighters’ Guild (north up Lantern Row)', say: [
        'Hm? A new face. Good, good. I need every pair of hands I can {scrounge}.',
        'Three lanterns went out on Starling Street last night. Not blown out, mind you. *Unwritten.* The word that lit them was simply gone, as if someone had rubbed it off the glass.',
        ['you', 'Who would do that?'],
        'That is the {conundrum}, isn’t it. For now, the town still needs light. Work a shift with me: spell the words, light the lanterns. One Lumen a word, and my eternal gratitude.' ] },
      { t: 'job', job: 'guild', text: 'Work a shift at the *Lamplighters’ Guild* (step inside the door)' },
      { t: 'talk', who: 'wick', text: 'Tell *Mr. Wick* how it went', say: [
        'Look at that! Twenty lanterns burning bright, all down the {avenue}. You have a gift, $NAME.',
        'But here is the strange thing. While you were working, Constable Quill came by. Letters have been hopping off the shop signs on Market Row. Whole letters, running down the street on their own.',
        'Something in this town is coming {awry}. Go and find the Constable in Lantern Square, would you? And take this cap. Every lamplighter wears one.' ] },
    ], reward: { coins: 10, items: ['h_lamplighter'] } },

  m2: { name: 'The Runaway Letters', kind: 'main', giver: 'quill', req: ['m1'], blurb: 'Letters are escaping from the shop signs. Catch them before Market Row forgets its own name.',
    steps: [
      { t: 'talk', who: 'quill', text: 'Find *Constable Quill* in Lantern Square', say: [
        'Halt! Oh. Sorry. You are not a letter. I have been chasing letters all evening and everyone is starting to look like one.',
        'Constable Ferris Quill, at your service. This is a proper {predicament}. Nine letters have jumped off the signs on Market Row and they are running about like {puckish} little squirrels.',
        'The bakery sign now says *MARIGOLD’S BAKER*. The baker is not pleased. Nor is the Y.',
        ['you', 'I’ll catch them!'],
        'Splendid! They are quick, mind. Run at them, and do not let them get away. They are {elusive} little things. East along Market Row, past the bakery.' ] },
      { t: 'collect', text: 'Catch the runaway letters on *Market Row* (east of the square)', icons: ['S', 'P', 'E', 'L', 'L', 'T', 'O', 'W', 'N'], color: '#ffd977', flee: 5.2,
        charms: { 4: { spell: 2, title: '🔤 Hold still!', scene: 'This letter wriggles like a fish. Spell the words to make it hold still.' }, 8: { spell: 2, title: '🔤 A very slippery letter', scene: 'It is nearly out of your hands! Spell the words, quick!' } },
        spots: [[38, -6], [46, 7], [58, -9], [70, 5], [80, -7], [92, 6], [100, -4], [108, 8], [116, -2]], area: [32, -11, 120, 11] },
      { t: 'spell', at: [92, 0], r: 6, n: 5, text: 'Put the letters back on the signs (stand in the middle of *Market Row*)', title: '🔤 Back on the signs!', scene: 'Spell each word to fix a letter back onto a sign. They wriggle, but they stay.' },
      { t: 'talk', who: 'quill', text: 'Report back to *Constable Quill*', say: [
        'You did it! The bakery is a bakery again. Marigold has stopped shouting. Mostly.',
        'But look at this. I found it stuck to the back of the sign. A scrap of paper, and on it, in silver ink: *UNWRITE*.',
        'Lanterns going dark. Letters running away. Someone is unwriting Spell Town, $NAME, one word at a time. And whoever it is knows real magic.',
        'If you are going to help me get to the bottom of this, you will need a wand you can trust, and someone to teach you how to use it. Go and see Ilse Thornquist on Wandwright Way. Tell her I sent you. She will be {surly} about it, but she will help.' ] },
    ], reward: { coins: 15 } },

  m3: { name: 'Wandwork', kind: 'main', giver: 'ilse', req: ['m2'], blurb: 'Learn to duel from the finest wandmaker in Spell Town.',
    steps: [
      { t: 'talk', who: 'ilse', text: 'Meet *Ilse Thornquist* outside Thornquist Wands, on Wandwright Way', say: [
        'Ferris sent you? Of course he did. Ferris sends everyone. Let me look at you.',
        'Hm. A twig wand. Charming. It will do, for now. A wand is only a pointer, $NAME. The magic is in the words.',
        'Here is how a duel works. Every spell costs words. A spark costs two. You spell them, and the better you spell, the stronger it flies. Miss a word and the spell is weaker. Miss them all and it fizzles.',
        'Watch the other side. They will always show you what they are about to do. When something big is coming, raise a shield.',
        'I will teach you *Bulwark*, the shield. Two words, and it soaks up a hit. Now, off to the Duelling Green, north-west of here. My practice scarecrow is waiting for you. Be gentle. He is a {mentor} to many.',
        { spell: 3, title: '🛡 Learn Bulwark', scene: 'Ilse draws a circle in the air. Spell the words to fill it with light.' },
        'There. Feel that? Solid as a door. That is your shield, and nobody can take it from you.' ], after: 'learnShield' },
      { t: 'duel', foe: 'dummy', at: { x: -82, z: -92, dir: 0 }, r: 12, text: 'Duel the *Practice Scarecrow* on the Duelling Green', intro: 'Ilse’s scarecrow wobbles to attention. Pick a spell, then spell its words!' },
      { t: 'talk', who: 'ilse', text: 'Return to *Ilse* on Wandwright Way', say: [
        'Not bad. Not bad at all! The scarecrow says you have a very {distinctive} style. He has never said that before. He has never said anything before.',
        'Now listen. Strange news from the canal. The skipper boys say something long and black is swimming under Gargoyle Bridge, and it is eating the names right off the boats.',
        'Go and talk to young Otis on Canal Walk, south of the square. He has seen it. And $NAME? You can buy better wands from me, and new spells from Quire & Quill. A good wand makes every word hit harder.' ] },
    ], reward: { coins: 15 } },

  m4: { name: 'Under Gargoyle Bridge', kind: 'main', giver: 'otis', req: ['m3'], blurb: 'Something in the canal is eating the names off the boats.',
    steps: [
      { t: 'talk', who: 'otis', text: 'Talk to *Otis* on Canal Walk (south of the square)', say: [
        'You’re the new speller! Everybody’s talking about the letter chase. My little sister says you ran like a {whirlybird}.',
        'Okay, listen. Last night I was skipping stones off Gargoyle Bridge, and the water went black. Like ink. And then this huge long thing came up, with eyes like lanterns, and it licked the name right off the {canoe} by the steps!',
        'Now the canoe doesn’t know what it’s called. It just sort of drifts around looking sad.',
        ['you', 'I’ll go and look.'],
        'Really? You’re so brave. Or maybe a bit {reckless}. Either way, I’ll be right behind you. Quite far behind you.' ] },
      { t: 'go', x: 0, z: 49, r: 6, text: 'Go to *Gargoyle Bridge* where Lantern Row crosses the canal', arrive: 'The canal water turns black as ink. Something stirs below the bridge...' },
      { t: 'duel', foe: 'inkwyrm', at: { x: 0, z: 48, dir: 0 }, r: 8, auto: true, text: 'Face the *Inkwyrm*!', intro: 'The Inkwyrm rises out of the canal in a spray of black ink!' },
      { t: 'talk', who: 'otis', text: 'Tell *Otis* what happened', say: [
        'Whoa. WHOA. You did it! It just went all calm and slid back under the bridge. I think it was purring?',
        ['you', 'It wasn’t mean. It was hungry. Someone has been feeding it words.'],
        { spell: 3, title: '🛶 Name the canoe', scene: 'The canoe has forgotten its name. Spell the words to bring it back.', done: 'The name on the canoe glows, and it gives a happy little bob.' },
        'It remembers! Look at it wag!',
        'And look, the big wyrm coughed this up. It’s a page from a book, all smudgy. There’s writing on it in silver ink. It says *“The Great Register of Spell Town. Page 13.”* But the bottom of the page is torn off.',
        'Mistress Folio at the bookshop knows about every book ever. Take it to her! And here, take these Lumens. The whole canal chipped in. The canoe would too, if it had pockets.' ] },
    ], reward: { coins: 25 } },

  m5: { name: 'The Briar and the Book', kind: 'main', giver: 'folio', req: ['m4'], blurb: 'A torn page from the Great Register leads into the Moonwood.',
    steps: [
      { t: 'talk', who: 'folio', text: 'Show the torn page to *Mistress Folio* at Quire & Quill (Wandwright Way)', say: [
        'Shh. Oh, it is you. You may speak. The cat is asleep, and she is the only one I shush for.',
        'The ink is so smudged. Hold it up to my lamp, and spell slowly.',
        { spell: 2, title: '📜 The torn page', scene: 'Spell the words, and the smudged ink will creep back into place.' },
        'Let me see that page. Oh my. Oh my, my. This is from the *Great Register*, the book where the name of every soul in Spell Town is written. It is kept in the Town Hall {vault}.',
        'And this ink! It is briar-ink, brewed from the thorns of the Moonwood. Only one person grows those thorns: Fenna, the {dryad} of the Moonwood, far west past the town wall.',
        'Go to her, $NAME. But be careful. The Moonwood has a guardian, the Briar Golem, and it does not like visitors who have not been introduced.' ] },
      { t: 'go', x: -196, z: -6, r: 10, text: 'Travel west into the *Moonwood* (through the west gate)', arrive: 'The trees lean closer. Thorns creak. Something enormous is unfolding from the bracken...' },
      { t: 'duel', foe: 'golem', at: { x: -196, z: -6, dir: -Math.PI / 2 }, r: 10, auto: true, text: 'Face the *Briar Golem*!', intro: 'The Briar Golem rises from the bracken, thorns bristling!' },
      { t: 'talk', who: 'fenna', text: 'Meet *Fenna* at the great tree in the Moonwood', say: [
        'Peace, little speller. The golem only guards. You have shown it you mean no harm, and now it will let you pass whenever you like.',
        'You carry a page of the Great Register. I know whose ink that is, because she bought the thorns from me. Her name is Morwenna Quell.',
        'The tree remembers her. Put your hand on the bark, and wake its memory with me.',
        { spell: 3, title: '🌳 The great tree remembers', scene: 'Spell the words to light up the rings of the old tree, one winter at a time.' },
        'Long ago, Morwenna was the Keeper of Words in Spell Town. She wrote every name into the Great Register in her beautiful hand. But one winter, there was a fire in the Town Hall. Many pages were lost, and when the town wrote the book again... her own name was left out.',
        'Nobody meant to. But without her name in the Register, the town stopped seeing her. People walked past her. Shopkeepers looked through her. She became a {spectral} sort of person, there and not there.',
        ['you', 'That’s so sad.'],
        'It is. And sadness that is left alone too long can turn into something {spiteful}. Now she unwrites the town, so that everyone will know how it feels.',
        'To find her, you must see the whole town at once, from above. Go to the Aerie, east of town, and ask Wynn about the sky islands. Here: a little Moonwood magic for your journey.' ] },
    ], reward: { coins: 25, items: ['f_cloudfloss'] } },

  m6: { name: 'Lights in the Sky', kind: 'main', giver: 'wynn', req: ['m5'], blurb: 'Relight the four beacons on the sky islands to see the whole town at once.',
    steps: [
      { t: 'talk', who: 'wynn', text: 'Talk to *Wynn* at the Aerie (east of town, up the hill)', say: [
        'Hi! Sorry, I have straw in my hair. I always have straw in my hair. You must be $NAME. Fenna sent a moth to say you were coming.',
        'The sky islands each have an old beacon on top. When all four are lit, you can see every street of Spell Town at once, even the hidden ones. Nobody has lit them in years.',
        'You need wings to get up there. So... would you like to borrow Biscuit? Biscuit is my best hippogriff. Ever so fast. Ever so proud.',
        'Just remember: *always bow to a hippogriff first.* It is very {churlish} not to.' ], choice: { q: 'Biscuit stares at you with huge amber eyes.', options: ['Bow politely', 'Climb straight on'], fail: 1, failSay: ['wynn', 'Oof! Biscuit has turned around and is showing you his tail feathers. That means *“how rude.”* Try again, and bow this time!'] }, after: 'loanGriff' },
      { t: 'spell', island: 'lantern', r: 14, n: 4, text: 'Fly to *Lantern Isle* and relight its beacon (hold Space to fly up)', title: '🔥 Relight the beacon', scene: 'Spell the words to wake the old beacon on Lantern Isle.', after: 'lightIsle' },
      { t: 'spell', island: 'wordmill', r: 14, n: 4, text: 'Fly to *the Wordmill* island and relight its beacon', title: '🔥 Relight the beacon', scene: 'The great sails of the Wordmill creak. Spell the words to light its beacon.', after: 'lightIsle' },
      { t: 'spell', island: 'starfall', r: 14, n: 4, text: 'Fly to *Starfall Garden* and relight its beacon', title: '🔥 Relight the beacon', scene: 'Crystals hum all around you. Spell the words to light the beacon.', after: 'lightIsle' },
      { t: 'spell', island: 'crown', r: 12, n: 5, text: 'Fly up to *the Cloud Crown*, the highest island, high above the square', title: '🔥 The last beacon', scene: 'The highest point in Spell Town. Spell the words, and see everything.', after: 'lightIsle' },
      { t: 'run', fn: 'seeTown' },
      { t: 'talk', who: 'wynn', text: 'Return Biscuit to *Wynn* at the Aerie', say: [
        'You lit all four! I saw them from here! The whole sky went gold!',
        ['you', 'I saw something, Wynn. A light in the Hush Hollow, south-west of the Moonwood. And at the Observatory, the stargazer was waving a lantern at me.'],
        'Then go to the Observatory first. Orrin sees everything from up there. And thank you for being kind to Biscuit. He says you can visit any time. He says it with his eyebrows.',
        'If you ever want a hippogriff of your own, I raise them here. They are eight hundred Lumens, because they eat eight hundred Lumens’ worth of fish.' ], after: 'returnGriff' },
    ], reward: { coins: 30 } },

  m7: { name: 'The Hush', kind: 'main', giver: 'orrin', req: ['m6'], blurb: 'Something in the Hush Hollow is swallowing every sound.',
    steps: [
      { t: 'talk', who: 'orrin', text: 'Climb to *the Observatory* on the hill north of town and talk to Orrin', say: [
        'There you are. I watched you light the beacons through my telescope. Splendid {escapade}. Now look through here.',
        { spell: 2, title: '🔭 Turn the great telescope', scene: 'Its gears only move for a good speller. Spell the words to swing it round.' },
        'See the Hush Hollow? The stones there glow when sound gathers. And something is gathering every sound in the valley. The owls have gone quiet. The crickets. Even the wind.',
        'Those little floating lights are *Hushlings*. They are harmless, really. Lost sounds, looking for someone to say them. Speak a word to each one, and it will fly home.',
        'But something larger hides in the middle of the Hollow. Something that will not want to give the sounds back. Be ready, $NAME.' ] },
      { t: 'collect', text: 'Free the *Hushlings* in the Hush Hollow (south-west, past the Moonwood)', icons: ['🫧', '🫧', '🫧', '🫧', '🫧', '🫧'], color: '#c8d8ff', spellEach: { spell: 1, title: '🫧 Speak a word to the Hushling', scene: 'Say it, spell it, and the lost sound flies home.' },
        spots: [[-238, 58], [-262, 62], [-244, 84], [-258, 80], [-232, 72], [-268, 70]] },
      { t: 'duel', foe: 'wraith', at: { x: -250, z: 70, dir: 0 }, r: 14, auto: true, text: 'Face the *Hush Wraith*', intro: 'The silence thickens into a towering, hooded shape: the Hush Wraith!' },
      { t: 'run', fn: 'wraithMessage' },
      { t: 'talk', who: 'mayor', text: 'Warn *Mayor Pennyworth* in Lantern Square', say: [
        'Midnight at the Lantern Clock? Tonight? Oh, oh dear. Oh, my hat.',
        'Right. {Composure}. The Mayor of Spell Town does not panic. The Mayor of Spell Town makes a list.',
        'One: everyone stays indoors. Two: the lamplighters keep every lantern burning. Three: $NAME, you meet Morwenna at the clock.',
        'You have done more for this town in a few days than most do in a lifetime. Rest up, buy something lovely, practise your spells. Come and find me when you are ready.' ] },
    ], reward: { coins: 30 } },

  m8: { name: 'Midnight at the Lantern Clock', kind: 'main', giver: 'mayor', req: ['m7'], blurb: 'Morwenna Quell is waiting at the Lantern Clock.',
    steps: [
      { t: 'talk', who: 'mayor', text: 'Tell *Mayor Pennyworth* you are ready', say: [
        'Are you ready, $NAME? Truly? You may want a stronger wand, and a spell or two from Quire & Quill. The Dawnburst, if you can afford it. They say it can light a whole sky.',
        'Whatever happens, Spell Town is proud of you. Now go. The clock is about to strike.' ] },
      { t: 'go', x: 6, z: -6, r: 7, text: 'Go to *the Lantern Clock* in the square', arrive: 'The clock strikes twelve. Every lantern in the square flickers...', after: 'morwennaAppears' },
      { t: 'talk', who: 'morwenna', text: 'Face *Morwenna Quell*', say: [
        'So. You are the speller everyone is talking about. Funny. Nobody has talked about me for thirty years.',
        ['you', 'Fenna told me what happened. About the fire, and the Register.'],
        'Then you know. I wrote every name in this town. Every baby, every baker, every bothersome little poet. And when they wrote the book again, they left me out. Not one person noticed.',
        'So I am giving them a gift. I am unwriting them, one word at a time, until they know exactly how it feels to be {obscure}.',
        ['you', 'Hurting the town won’t give you your name back.'],
        'Perhaps not. But it will be {exceedingly} satisfying. Raise your wand, little speller.' ], after: 'faceOff' },
      { t: 'duel', foe: 'morwenna', at: { x: 0, z: 17, dir: -Math.PI / 2 }, r: 30, auto: true, text: 'Duel *Morwenna Quell*!', intro: 'Morwenna raises a wand of black glass. The clock hands spin wildly!', music: 'unspeller' },
      { t: 'talk', who: 'morwenna', text: 'Speak to *Morwenna*', say: [
        'You... you are stronger than you look. Every word of yours landed like a bell.',
        ['you', 'I don’t want to beat you. I want to fix it. Let me write your name back into the Register.'],
        'You would do that? After everything?',
        ['you', 'It’s what this town is for. Words.'] ] },
      { t: 'spell', at: [0, -2], r: 30, n: 6, auto: true, text: 'Write Morwenna’s name back into the Great Register', title: '✒️ The Great Register', scene: 'Six words, in your very best spelling, to write *Morwenna Quell* back into Spell Town forever.' },
      { t: 'run', fn: 'finale' },
      { t: 'talk', who: 'mayor', text: 'Celebrate with *Mayor Pennyworth*', say: [
        'Look! LOOK! Every lantern in Spell Town is burning, brighter than I have ever seen them!',
        'And Morwenna Quell is back where she belongs. Keeper of Words, at the Town Hall, as of tonight. I have already written it down. Twice. In ink.',
        '$NAME, on behalf of every person in Spell Town: thank you. This is the Crystal Wand of the Lexicon. It was carved from a shard of the stone in our fountain, and it has waited a hundred years for a speller like you.',
        'The town is yours to explore. There are still four thousand words out there, and shops full of wonders. And I hear Wynn has a hippogriff with your name on it, for a price.' ] },
    ], reward: { coins: 100, items: ['w_crystal', 'n_hero'] } },

  // ======================================================================== SIDE QUESTS
  s_alphabet: { name: 'The Runaway Alphabet', kind: 'side', giver: 'folio', req: ['m2'], blurb: 'All 26 letters of the old town alphabet have scattered across Spell Town. Some are on the ground, some in the canal, some up in the sky.',
    offer: ['The runaway letters gave me an idea. The *old town alphabet*, the golden one that hung over our door, ran away years ago. Twenty-six letters, scattered everywhere. On rooftops. In the lake. Up on the sky islands, I suspect.', 'Will you find them for me? Take your time. Years, if you like. I am very patient.'],
    steps: [ { t: 'collect', text: 'Find all 26 golden letters, anywhere in Spell Town', alphabet: true, color: '#ffd977',
        charms: { 3: { spell: 2, title: '🔠 A shy letter', scene: 'It has been hiding a long time. Spell the words to coax it out.' }, 9: { spell: 2, title: '🔠 A proud letter', scene: 'It will only come home with a proper speller. Show it!' }, 15: { spell: 2, title: '🔠 A sleepy letter', scene: 'It is fast asleep. Spell the words to wake it gently.' }, 21: { spell: 2, title: '🔠 A tangled letter', scene: 'It is caught on its own curls. Spell the words to set it loose.' }, 26: { spell: 2, title: '🔠 The very last letter', scene: 'Twenty-five letters are waiting for this one. Spell it home!' } } },
      { t: 'talk', who: 'folio', text: 'Bring the alphabet home to *Mistress Folio*', say: ['A, B, C... all the way to Z! Every one of them! I may weep. I am weeping. The cat is concerned.', 'Here. This is the Alphabet Halo. The letters wanted to stay close to you, I think. They have grown fond of you.'] } ],
    reward: { coins: 100, items: ['a_alphabet'] } },

  s_scoop: { name: 'Pip’s Big Scoop', kind: 'side', giver: 'pip', req: ['m1'], blurb: 'Help Pip get three quotes for the Gazette.',
    offer: ['Extra! Extra! Well, not yet. I need a story for tomorrow’s Gazette and I’ve got nothing! Editor Inkwhistle says one more empty front page and I’m back to sweeping the press.', 'Can you get me three quotes? Ask Marigold at the bakery, Mr. Hatter at Hatter’s Heights, and Old Salt down at the harbor what they think of all these goings-on.'],
    steps: [
      { t: 'talk', who: 'marigold', text: 'Get a quote from *Marigold* at the bakery', say: ['A quote? For the Gazette? Oh, how {exceedingly} exciting! Write this down: “Marigold’s buns are still the best in town, letters or no letters.”', 'Was that a good quote? Should I say something about the mystery? No? Buns it is.'] },
      { t: 'talk', who: 'hatter', text: 'Get a quote from *Mr. Hatter* at Hatter’s Heights', say: ['A quote. Very well. “In uncertain times, a person needs a good hat.” There. Profound. {Unabridged}.', 'You may also mention we have a sale on {fez} hats. Several fezzes. A fezzes sale. A fez-tival.', 'One moment. This label has faded clean away. Would you?', { spell: 2, title: '🎩 The faded label', scene: 'Spell the words to write Mr. Hatter’s label again.' }, 'Beautiful penmanship.'] },
      { t: 'talk', who: 'salt', text: 'Get a quote from *Old Salt* at the harbor', say: ['Quote, is it? Here’s yer quote: “The fish have been whispering. Whispering about a lady in silver ink.” Ha! Put that on yer front page.', 'Heh. Course, the fish whisper about everything. Mostly worms.'] },
      { t: 'talk', who: 'pip', text: 'Bring the quotes back to *Pip*', say: ['These are AMAZING! “A lady in silver ink”! That’s my headline! Editor Inkwhistle is going to faint. In a good way.', 'Quick, help me set the type before the press starts!', { spell: 3, title: '🗞️ Set the front page', scene: 'Every word you spell drops into place in tomorrow’s headline.', done: 'The press goes CLUNK, and tomorrow’s Gazette rolls out!' }, 'Here, my whole week’s tips. You earned them. And if you ever want a real job, the Gazette always needs typesetters!'] },
    ], reward: { coins: 15 } },

  s_pies: { name: 'Hot Pies, Fast!', kind: 'side', giver: 'marigold', req: ['m1'], blurb: 'Deliver three hot pies before they go cold.',
    offer: ['Oh, love, you are just in time! Three pies, piping hot, and my delivery boy has a cold. One to the Owl Post, one to the Boathouse at the harbor, one to Starburst & Daughters on Tailor Lane.', 'They will be cold in two minutes, and a cold pie is a {travesty}. Run!'],
    steps: [
      { t: 'collect', text: 'Deliver the pies before they go cold!', timer: 120, icons: ['🥧', '🥧', '🥧'], color: '#ffb870', places: ['post', 'boathouse', 'fireworks'], deliver: true,
        charms: { 2: { spell: 2, title: '🥧 A warming charm', scene: 'This pie is cooling! Spell the words to warm it up again. (The clock is waiting for you.)' } } },
      { t: 'talk', who: 'marigold', text: 'Tell *Marigold* the pies arrived hot', say: ['All three, still steaming? You are a marvel, love. A {miraculous} marvel.', 'Here: a Tall Panettone, fresh out of the oven. Eat it and you will grow so tall you can see over the roofs!'] },
    ], fail: 'Oh no, the pies went cold! Talk to *Marigold* to try again.', reward: { coins: 20, items: ['f_panettone'] } },

  s_ponies: { name: 'The Great Pony Stampede', kind: 'side', giver: 'barnaby', req: ['m1'], blurb: 'Four ponies have escaped from Barnaby Stables.',
    offer: ['Well, I’ll be a {pedigree} pony! Someone left the paddock gate open and four of my ponies are galloping about Barnaby Meadows.', 'They are not wicked, just full of beans. Catch all four and I’ll make it worth your while.'],
    steps: [ { t: 'collect', text: 'Catch the four escaped ponies in *Barnaby Meadows* (east of town)', icons: ['🐴', '🐴', '🐴', '🐴'], color: '#ffd0a0', flee: 7.5, charms: { 1: { spell: 2, title: '🐴 Easy now', scene: 'The pony is all snorts and stamping. Spell the words, nice and calm.' }, 3: { spell: 2, title: '🐴 The cheeky one', scene: 'This pony wants to hear some good spelling before it goes anywhere.' } }, spots: [[150, 50], [182, 30], [176, 60], [140, 30]], area: [125, 15, 205, 75] },
      { t: 'talk', who: 'barnaby', text: 'Tell *Barnaby* the ponies are home', say: ['All four! Not a scratch on them, and they look very pleased with themselves.', 'Thank you, $NAME. If you ever want a horse of your own, you know where to find me. Pony, horse or the Moonlit Unicorn. She is very fussy, mind.'] } ],
    reward: { coins: 30 } },

  s_fish: { name: 'Whispers from the Deep', kind: 'side', giver: 'salt', req: ['m1'], blurb: 'Old Salt wants to know what the fish of Lake Lumen are saying.',
    offer: ['Ahoy, young speller. You look like someone who can keep a secret. The fish of Lake Lumen have been whispering, and I am too old to listen properly.', 'Take this rod. Catch me three fish off the end of the pier and listen to what they say. Then come back and tell me.'],
    start: 'giveRod',
    steps: [ { t: 'event', ev: 'fish', count: 3, text: 'Catch 3 fish off the *Harbor Pier* (use the Willow Fishing Rod from your bag)' },
      { t: 'talk', who: 'salt', text: 'Tell *Old Salt* what the fish said', say: ['Go on, then. Fish-talk is all bubbles. You will have to turn it into words.', { spell: 2, title: '🐟 Turn bubbles into words', scene: 'Spell the words to work out what the fish were whispering.' }, ['you', 'They kept saying the same thing. “The Keeper of Words is lonely.”'], 'Is that so. The Keeper of Words... Now there’s a name I haven’t heard in a long time.', 'Keep the rod. You’ve got the touch. And here’s a little something for yer trouble.'] } ],
    reward: { coins: 20 } },

  s_moss: { name: 'Moonmoss for Hester', kind: 'side', giver: 'hester', req: ['m3'], blurb: 'Gather glowing moonmoss mushrooms from the Moonwood.',
    offer: ['You there! Yes, you. You have the look of someone who does not mind getting their boots muddy.', 'I need six moonmoss mushrooms from the Moonwood for my Moonjump Draught. They glow blue. Do not lick them. I cannot stress that enough.'],
    steps: [ { t: 'collect', text: 'Gather 6 glowing *moonmoss* mushrooms in the Moonwood (west of town)', icons: ['🍄', '🍄', '🍄', '🍄', '🍄', '🍄'], color: '#7ad8ff', charms: { 2: { spell: 2, title: '🍄 A stubborn mushroom', scene: 'It will not budge. Spell the words, and it will pop right out.' }, 5: { spell: 2, title: '🍄 It blinked!', scene: 'This one is shy, and it has shut its light off. Spell the words to make it glow.' } }, spots: [[-170, -30], [-190, 20], [-210, -40], [-235, 25], [-200, -70], [-160, 30]] },
      { t: 'talk', who: 'hester', text: 'Bring the moonmoss to *Hester*', say: ['Six! And you did not lick a single one. I can tell. Your tongue is not blue.', 'Now, a brew needs words as well as mushrooms. I stir, you spell.', { spell: 3, title: '🧪 Brew the Moonjump Draught', scene: 'Every word you spell makes the cauldron glow a little bluer.' }, 'Here, one Moonjump Draught, the very first of the batch. Drink it and you will jump like the moon is pulling you up by your ears.'] } ],
    reward: { coins: 20, items: ['f_moon'] } },

  s_books: { name: 'Overdue!', kind: 'side', giver: 'folio', req: ['m1'], blurb: 'Six library books have flown off and refuse to come back.',
    offer: ['The Hushless Library has a problem. Six books were not returned on time, and books in Spell Town take that very personally. They have flown off in a huff.', 'They are fluttering about Lantern Row. They will fly away when you come near. Books are {elusive} when they sulk.'],
    steps: [ { t: 'collect', text: 'Catch the 6 sulking books flying around *Lantern Row* (north of the square)', icons: ['📕', '📗', '📘', '📙', '📓', '📔'], color: '#ffd977', flee: 4.5, fly: 2.5, charms: { 3: { spell: 2, title: '📙 A sulking book', scene: 'It has snapped itself shut. Spell the words to make it open up.' }, 6: { spell: 2, title: '📔 The grumpiest book', scene: 'It is flapping at you! Spell it something lovely.' } }, spots: [[4, -34], [-4, -48], [5, -62], [-5, -78], [4, -94], [-3, -108]], area: [-7, -118, 7, -30] },
      { t: 'talk', who: 'folio', text: 'Return the books to *Mistress Folio*', say: ['Oh, look at them, all sheepish. There, there. Back on the shelf you go.', 'Here is a copy of the Spell Town Compendium, with my thanks. Every page of our history. The cat has only sat on some of it.'] } ],
    reward: { coins: 25, items: ['k_compendium'] } },

  s_mouse: { name: 'Tick, Tock, Catch the Clock!', kind: 'side', giver: 'tock', req: ['m1'], blurb: 'Gideon Tock’s clockwork mouse has wound itself up and run away.',
    offer: ['Tick-tock, tick-tock! Oh, it is terrible! My clockwork mouse, Sprocket, wound himself up and ran off down Wandwright Way!', 'He is very fast and very silly. If you can catch him, I will give you something bouncy.'],
    steps: [ { t: 'collect', text: 'Catch *Sprocket* the clockwork mouse on Wandwright Way', icons: ['🐭'], color: '#ffd977', flee: 8, charms: { 1: { spell: 3, title: '🐭 Wind him down', scene: 'His key is still spinning! Each word you spell slows it down.' } }, spots: [[-52, -30]], area: [-58, -100, -46, 40] },
      { t: 'talk', who: 'tock', text: 'Return Sprocket to *Mr. Tock*', say: ['Sprocket! You naughty little gizmo! Back in your box.', 'Here, the bounciest ball I have ever made. Kick it anywhere. It will come back. Eventually.'] } ],
    reward: { coins: 15, items: ['t_ball'] } },

  s_festival: { name: 'A Festival of Light', kind: 'side', giver: 'starburst', req: ['m1'], blurb: 'Hilde wants to see a firework go up over Lantern Square.',
    offer: ['Oh ho! A customer! Or a {bystander}! Either way, listen.', 'The town has been so gloomy with all these dark lanterns. Buy any firework from my shop, set it off in Lantern Square, and cheer everybody up!'],
    steps: [ { t: 'event', ev: 'firework', near: [0, 0, 32], count: 1, text: 'Launch a firework in *Lantern Square* (buy one at Starburst & Daughters on Tailor Lane)' },
      { t: 'talk', who: 'starburst', text: 'Tell *Hilde* about your firework', say: ['I SAW IT! Everybody saw it! Did you hear the whole square go “ooooh”? That is the best sound in the world.', 'I have two Peony Shells here with no spark in them. Lend me some words?', { spell: 2, title: '🎆 Pack the sparks', scene: 'Every word you spell goes into the shell, and comes out as a colour.' }, 'Here, two Peony Shells on the house. Go and make more people go “ooooh”.'] } ],
    reward: { coins: 10, items: ['t_peony', 't_peony'] } },

  s_ladder: { name: 'The Duelling Ladder', kind: 'side', giver: 'ilse', req: ['m3'], blurb: 'Climb the ladder of friendly duels at the Duelling Green.',
    offer: ['You have the makings of a true duellist, $NAME. Five spellers in this town would love a friendly match. Beat all five, and I will make you a Champion of the Green.', 'Each one is harder than the last. I am the fifth. I do not go easy.'],
    steps: [ { t: 'ladder', text: 'Win the friendly duels on the Duelling Green' },
      { t: 'talk', who: 'ilse', text: 'Claim your title from *Ilse*', say: ['Five for five. Even me. I have not lost a duel in eleven years, you know. You {flabbergast} me.', 'Champion of the Green. Take this wand: Ebony and Starlight. You have earned it.'] } ],
    reward: { coins: 40, items: ['w_ebony'] } },

  s_teacups: { name: 'Teacups Adrift', kind: 'side', giver: 'tibby', req: ['m1'], blurb: 'Five of Tibby’s teacups floated away down the canal.',
    offer: ['Oh, dear, oh dear. I was washing the teacups in the canal, as one does, and five of them floated right away.', 'They are bobbing about the canal somewhere. Go down the stone steps, the ones with the blue lamps, and swim! The water is warm. Mostly.'],
    steps: [ { t: 'collect', text: 'Fish 5 teacups out of the *canal* (walk down the stone steps with blue lamps, then swim!)', icons: ['☕', '☕', '☕', '☕', '☕'], color: '#ffe0b0', charms: { 2: { spell: 2, title: '☕ A spinning teacup', scene: 'It is twirling round and round. Spell the words to steady it.' }, 4: { spell: 2, title: '☕ A cup full of canal', scene: 'It is about to sink! Spell the words to float it back up.' } }, spots: [[-100, 60, -0.4], [-30, 58, -0.4], [30, 63, -0.4], [90, 59, -0.4], [108, 61, -0.4]] },
      { t: 'talk', who: 'tibby', text: 'Bring the teacups back to *Mrs. Teaspoon*', say: ['All five! And not a chip on them. You are a treasure, dear.', 'Sit, sit. Have a cup of Gyokuro on the house. It makes your feet quick as anything.'] } ],
    reward: { coins: 15, items: ['f_gyokuro'] } },

  s_cat: { name: 'Where’s Marmalade?', kind: 'side', giver: 'whisker', req: ['m1'], blurb: 'Pim Whisker’s cat has wandered off into the Moonwood.',
    offer: ['Have you seen Marmalade? Orange, round, very opinionated? She went chasing a moth into the Moonwood and has not come back.', 'Moths are her weakness. Her other weakness is sardines. And naps. She has many weaknesses.'],
    steps: [ { t: 'collect', text: 'Find *Marmalade* the cat somewhere in the Moonwood', icons: ['🐈'], color: '#ffb050', charms: { 1: { spell: 3, title: '🐈 Here, Marmalade!', scene: 'She is up a tree and pretending not to see you. Spell the words to coax her down.' } }, spots: [[-238, -60]] },
      { t: 'talk', who: 'whisker', text: 'Bring Marmalade home to *Pim*', say: ['MARMALADE! You silly, round, orange thing! Look at the leaves in your fur.', 'Thank you, $NAME. She had kittens last spring, you know. Would you like one? She would like you to have one. She says so with her eyes.'] } ],
    reward: { coins: 10, items: ['pet_cat'] } },

  s_crystals: { name: 'Star Crystals', kind: 'side', giver: 'gilt', req: ['m6'], blurb: 'Collect star crystals from Starfall Garden, up in the sky.',
    offer: ['Ah, a flyer! Or soon to be. Up on Starfall Garden, the sky island over the west of town, star crystals grow like flowers.', 'Bring me five, and I will make you something {opulent}. You will need something with wings, of course.'],
    steps: [ { t: 'collect', text: 'Gather 5 star crystals on *Starfall Garden* (a sky island: you need to fly)', icons: ['💎', '💎', '💎', '💎', '💎'], color: '#a8e8ff', charms: { 2: { spell: 2, title: '💎 A sleeping crystal', scene: 'Spell the words, and it will let go of the rock with a tiny chime.' }, 4: { spell: 2, title: '💎 A singing crystal', scene: 'It is humming a tune. Spell the words to join in.' } }, spots: [[-156, 58, 75.5], [-142, 70, 75.5], [-160, 72, 75.5], [-146, 56, 75.5], [-150, 66, 76.5]] },
      { t: 'talk', who: 'gilt', text: 'Bring the crystals to *Mr. Gilt*', say: ['Exquisite. Look at the way they glisten! Every one is a tiny star that fell asleep.', 'A stone like this will only sit still for a careful speller. If you please?', { spell: 2, title: '💍 Set the sapphire', scene: 'Mr. Gilt holds the silver. Spell the words to fix the stone in place.' }, 'As promised: a Sapphire Pendant, set by my own hands. Wear it well.'] } ],
    reward: { coins: 30, items: ['n_sapphire'] } },

  s_lighthouse: { name: 'Light the Lumen Light', kind: 'side', giver: 'keeper', req: ['m1'], blurb: 'The lighthouse on Lake Lumen needs a speller to wake its great lamp.',
    offer: ['Ahoy! You made it across. Swim, boat or broom? Never mind, never mind. The Lumen Light has been dim for a week. The great lamp needs words, and my spelling is not what it was.', 'Eight good words, spelled right up there at the top, and every boat on the lake will find its way home again.'],
    steps: [ { t: 'spell', at: [92, 196], r: 8, n: 8, text: 'Spell the great lamp awake at *the Lumen Light* (the lighthouse on the lake)', title: '🗼 The Lumen Light', scene: 'Eight words to wake the great lamp. Its beam will sweep the whole lake.' },
      { t: 'talk', who: 'keeper', text: 'Talk to *Morrow* the lighthouse keeper', say: ['Look at that beam! All the way across the lake and halfway to the stars.', 'Thank you, young speller. Here: Lumens from the boat-folk. They chipped in.'] } ],
    reward: { coins: 30 } },

  s_race: { name: 'The Broom Trial', kind: 'side', giver: 'zephyr', req: ['m1'], blurb: 'Fly through the Broom Race Rings over Barnaby Meadows.',
    offer: ['Hey hey! You look like a flyer. Every flyer in Spell Town has flown the Broom Trial: twelve glowing rings over Barnaby Meadows, and a clock ticking.', 'No broom yet? I will lend you my old one for the trial. Fly through all twelve rings, in order, before time runs out!'],
    steps: [ { t: 'race', text: 'Fly through all the rings at *the Broom Race Rings* (east of town, over the meadows)' },
      { t: 'talk', who: 'zephyr', text: 'Tell *Zephyr* your time', say: ['Ooh, not bad, not bad at all! You hugged those turns like a {starling}.', 'A time like that goes up on the Flyers’ Board. In letters of fire, naturally.', { spell: 3, title: '🔥 Letters of fire', scene: 'Spell the words to burn your name into the Flyers’ Board.' }, 'Keep the racing goggles. Come back any time to beat your record. The rings are always lit.'] } ],
    reward: { coins: 30, items: ['t_racebroom'] } },

  s_wren: { name: 'A Star-Clip Quill', kind: 'side', giver: 'wren', req: ['m1'], blurb: 'Wren, visiting from Quillmoor, lost something on the Observatory path.',
    offer: [['wren', 'Oh! Hello! I’m Wren, and this is Ada. We’re visiting from Quillmoor. That’s a school. A spelling school. A magic spelling school.'], ['ada', 'She’s nervous because she lost her quill. Her favourite one, with the little star clip.'], ['wren', 'I think I dropped it on the path up to the Observatory. I was looking at the stars and not at my feet. Again.'], ['ada', 'She does that a lot.']],
    steps: [ { t: 'collect', text: 'Find Wren’s star-clip quill on the *Observatory path* (north, up the hill)', icons: ['🪶'], color: '#ffe8a0', charms: { 1: { spell: 3, title: '🪶 A quill with ideas', scene: 'It is a Quillmoor quill, so it is writing in the air! Spell the words back to it, and it will come to you.' } }, spots: [[4, -160]] },
      { t: 'talk', who: 'wren', text: 'Give the quill back to *Wren*', say: [['wren', 'My quill! You found it! Thank you, thank you, thank you!'], ['ada', 'We should give them something. Wren. Give them something.'], ['wren', 'Oh! Right! Here, this is Quillmoor money, but I think it works here too. Lumens are Lumens.'], ['ada', 'It does not work the same here. But it is the thought that counts.']] } ],
    reward: { coins: 20 } },

  s_kite: { name: 'Kite on the Wind', kind: 'side', giver: 'juniper', req: ['m6'], blurb: 'Juniper’s kite blew all the way up to Lantern Isle.',
    offer: ['You can FLY now? Okay, okay, okay. My dragon kite blew away. Not just away. UP. It’s stuck on Lantern Isle, way up there.', 'If you get it back, you can keep it! I’ll make another one. I make the best kites. My mum says so.'],
    steps: [ { t: 'collect', text: 'Rescue Juniper’s kite from *Lantern Isle* (the sky island north-west of the square)', icons: ['🪁'], color: '#ff8a7a', charms: { 1: { spell: 3, title: '🪁 A terrible tangle', scene: 'Knots on top of knots! Each word you spell undoes one.' } }, spots: [[-80, -146, 66]] },
      { t: 'talk', who: 'juniper', text: 'Give *Juniper* the good news', say: ['You got it! Is it okay? Is the tail okay? The tail is the most important part.', 'Keep it! Really! Use it from your bag and it’ll fly above you wherever you go.'] } ],
    reward: { coins: 10, items: ['t_kite'] } },

  // ======================================================================== FAR AND WIDE (made for portals)
  s_letters: { name: 'Sixty Winters Late', kind: 'side', giver: 'hollis', req: ['m1'], blurb: 'Postmaster Pell has found five lost letters, sixty years old. Every one still needs to be delivered.',
    offer: [
      'Oh! You startled me. Sorry. I have had a bit of a day.',
      'I finally moved the big sorting desk, the one nobody has moved since my father was Postmaster. And behind it, all over dust, was a mailbag.',
      'Five letters. Sixty winters late. Every one of them was written, and stamped, and sent. And not one of them ever arrived.',
      ['you', 'Can we still deliver them?'],
      'My father used to say a letter is a promise. He was a serious man, always {earnestly} working. We hardly ever talked. But I do remember that.',
      'They are for the farthest corners of the valley, and my owls are far too young to know the old addresses. On foot it would take you all night.',
      'But you can open Spell Portals, can you not? Look for *🌀 Portal* beside your compass. Tap it, spell a few words, and step straight through. Will you be my postmaster, just for tonight?' ],
    steps: [
      { t: 'talk', who: 'wynn', text: 'Deliver the first letter to *the Aerie*, on the hill far to the east (tap 🌀 Portal!)', say: [
        'A letter? For me? Nobody writes to me. Mostly I get feathers.',
        '“To whoever looks after the hippogriffs when I am too old to climb the hill.” That is my great-grandmother’s name at the bottom! She built the Aerie!',
        'The rest has faded. Sixty winters! Can your spelling bring the ink back?',
        { spell: 3, title: '✉️ Faded ink', scene: 'Spell the words, and the old letter will darken, line by line.' },
        '“The one with the crooked beak pretends to be fierce. He is not. He is afraid of thunder. When it storms, sit beside him and sing, and he will put his head in your lap.”',
        ['you', 'Do you know the one with the crooked beak?'],
        'That is Biscuit’s great-grandfather. And Biscuit is scared of thunder too! I never knew what to do. I just used to stand there and feel useless.',
        'She wrote the song down. Look, it is a whole {serenade}. I am going to learn it before the next storm.' ] },
      { t: 'talk', who: 'fenna', text: 'Deliver the second letter to *Fenna*, deep in the Moonwood', say: [
        'Paper. How curious. Trees do not usually get their own cousins in the post.',
        '“Dear Lady of the Wood. Thank you for the little light that walked in front of me until I got home. I am not scared of the dark any more. From Bartholomew, aged six.”',
        'I remember him. A very small boy with very muddy knees. He had lost his way in the snow. I sent a glow-moth to lead him, and I never found out if he was all right.',
        ['you', 'Bartholomew... that’s Mr. Wick! He grew up. He lights all the lanterns in town!'],
        'Does he? Every night? So that nobody has to walk home in the dark.',
        'Oh, little speller. What a {delectable} thing to find out, after sixty winters.' ] },
      { t: 'talk', who: 'keeper', text: 'Deliver the third letter to *Morrow* at the lighthouse, out on Lake Lumen', say: [
        'The post never comes out this far. Is it a bill? I do not want it if it is a bill.',
        'Hm. That is my brother’s writing. Tobias. We had a terrible quarrel the summer he went to sea. It was over a kite. We were only boys.',
        'Oh, bother. The sea air has glued it shut. Would you?',
        { spell: 2, title: '✉️ A stubborn seal', scene: 'Spell the words to melt the old wax.' },
        '“Dear Morrow. I am sorry about the kite. It was my fault. I will look for your light every time we sail past. If it is lit, I will know you are not cross with me. Your brother, Tobias.”',
        'He wrote it the very next day. All these years, I thought he never said sorry. I have been a stubborn old goose.',
        ['you', 'Was the light lit?'],
        'Every night. Every single night. So he knew. He comes for his supper on Sundays, you know, and neither of us has ever mentioned that kite. This Sunday, I believe I will.' ] },
      { t: 'talk', who: 'orrin', text: 'Deliver the fourth letter to *the Observatory*, high on the north hill', say: [
        'For me? No, look here. It is not addressed to me at all. It says: “To the Stars. Care of the Observatory.”',
        'Well. They are not in at the moment. I suppose I had better open it for them.',
        '“Dear Stars. Are you lonely up there? If you are, please write back, and I will come and sit with you. From Orrin, aged seven.”',
        ['you', 'Orrin... that’s you!'],
        'I had forgotten. I waited all winter for an answer. When none came I thought, well, perhaps they cannot write. So I climbed up here to ask them myself. And do you know, I never really went back down.',
        ['you', 'Were they lonely?'],
        'I have sat with them every night for sixty years. I do not believe that any of us has been lonely since. It is a very {celestial} sort of friendship.' ] },
      { t: 'collect', text: 'The last letter has blown away! Catch it on *Harbor Road*', icons: ['✉️'], color: '#fff4d0', flee: 5.4, charms: { 1: { spell: 2, title: '✉️ Caught in the wind', scene: 'You have it by one corner! Spell the words to calm the wind.' } }, spots: [[-24, 76]], area: [-56, 72, 78, 80] },
      { t: 'talk', who: 'hollis', text: 'Look at the name on the last letter, and take it to *Postmaster Pell*', say: [
        'You are back! Did they all... wait. You still have one. Is there no address on it?',
        ['you', 'There is. It says: “Hollis Pell, aged seven. The Owl Post.”'],
        'That is... that is my father’s handwriting.',
        '“Dear Hollis. Today you asked me why the post matters so much, when it is only paper. I was too busy to answer you, and I have been sorry all day. So here is my answer, in the post, where it belongs.”',
        '“A letter means that somebody thought of you. That is all it is. That is everything. If this place is ever yours, run it kindly. I am already so proud of you. Dad.”',
        ['you', 'He did say it. It just got stuck behind the desk.'],
        'Sixty winters behind a desk. And do you know, I think it came on exactly the right day.',
        'Here. This was his satchel. It has been waiting for somebody who keeps a promise. Thank you, Postmaster.' ] },
    ], reward: { coins: 40, items: ['b_satchel'] } },

  s_star: { name: 'The Littlest Star', kind: 'side', giver: 'orrin', req: ['m1'], blurb: 'A very small star has fallen out of the sky, and it would like to go home.',
    offer: [
      'Shh. Listen. Can you hear a sort of... tinkling?',
      'Last night a star fell. Not a {meteor}, a proper star. A very, very small one. I watched it come down through my telescope. It bounced.',
      ['you', 'It bounced?'],
      'Four times. And it left a piece of itself every place it landed. Moonwood. The lake. The canal. The meadows. The last piece flew right up onto the Wordmill, on its island in the sky.',
      'A star in pieces cannot shine, and a star that cannot shine cannot find its way home. They are scattered to every corner of the valley. You would need a great deal of {perseverance}. Or a few good portals.',
      'Tap *🌀 Portal* beside your compass and it will take you to the nearest piece. Will you gather them up? Gently? I think it is frightened.' ],
    steps: [
      { t: 'collect', text: 'Gather the 5 pieces of *the littlest star*, all over the valley (tap 🌀 Portal for the nearest)', icons: ['⭐', '⭐', '⭐', '⭐', '⭐'], color: '#fff2a8', charms: { 2: { spell: 2, title: '⭐ A frightened little piece', scene: 'It is trembling. Spell the words softly, so it knows you are kind.' }, 4: { spell: 2, title: '⭐ It has gone out!', scene: 'This piece is quite dark. Spell the words to wake its glow.' } }, spots: [[-200, 24], [100, 190, 0.5], [32, 60.5, -0.4], [176, 48], [126, -120, 86.6]] },
      { t: 'talk', who: 'orrin', text: 'Bring the five pieces to *Orrin* at the Observatory', say: [
        'All five! Put them on the table. Careful, careful. Look, they are leaning toward each other.',
        ['A very small voice', 'Hello? Is it dark? I do not like the dark.'],
        'Good heavens. A star that is afraid of the dark.',
        ['A very small voice', 'That is WHY I shine.'],
        ['you', 'How did you fall, little one?'],
        ['The Littlest Star', 'I was looking at your town. All the tiny lights. I wanted to see who was inside them. I leaned out too far.'],
        'It needs mending, and I only know how to look at stars, not how to light them. But I know somebody who has spent his whole life with light. Take it to Mr. Wick.' ] },
      { t: 'talk', who: 'wick', text: 'Carry the star to *Mr. Wick* at the Lamplighters’ Guild', say: [
        'What have you got there, wrapped up in your scarf? Is that... oh. Oh, my word.',
        ['The Littlest Star', 'Are you in charge of all the tiny lights?'],
        'I am. I light every one of them, every night. I have done it for longer than I care to count.',
        ['The Littlest Star', 'Are they brave? I am not very brave.'],
        'I will tell you a secret about lamps. A lamp is not for being brave. A lamp is for somebody else, who is out in the dark and trying to get home. You only have to think about them. The shining part does itself.',
        ['The Littlest Star', 'I can do that. I can think about somebody.'],
        'Then let us put you back together. I will hold the pieces. $NAME, you do the words.' ] },
      { t: 'spell', at: 'guild', r: 7, n: 5, auto: true, text: 'Spell the star back together at *the Lamplighters’ Guild*', title: '⭐ Mend the littlest star', scene: 'Mr. Wick holds the pieces very still. Spell each word to join two edges with light.' },
      { t: 'spell', island: 'crown', r: 13, n: 5, text: 'Carry the star up to *the Cloud Crown*, the highest island in the sky (a portal will take you there!)', title: '🌟 Send it home', scene: 'The whole sky is waiting. Spell the words to lift the littlest star back to its place.', after: 'starHome' },
      { t: 'talk', who: 'orrin', text: 'Tell *Orrin* the star is home', say: [
        'I saw it! I saw the whole thing! Straight up, like a cork out of a bottle, and then, *pop*. There it was. Right in the gap.',
        ['you', 'It said it would think about somebody. So it can shine.'],
        'I know. I have been watching it. Do you know which way it is facing? Not east. Not west. It is pointing straight at your window, at the Inkpot Inn.',
        'I have written it into the {celestial} ledger. Every star must have a name. This one is called *$NAME’s Star*. Look north, any night, over my hill. It is the one that twinkles twice.',
        'And this was all over my floor. Stardust. It seems to want to stay with you.' ] },
    ], reward: { coins: 40, items: ['a_stardust'] } },

  // ======================================================================== GIVING
  s_hazel: { name: 'The Schoolhouse Lamp', kind: 'side', giver: 'theo', req: ['m1'], blurb: 'Theo is saving up to mend his Nana’s old schoolroom and light its lamp again.',
    offer: [
      'Oh! Hello. Sorry, I was counting. Thirty-five, thirty-six... thirty-seven Lumens.',
      'This is my Nana’s schoolroom. Nana Hazel. She was the teacher here for fifty years. Almost everybody in Spell Town learned to spell right there, at those little desks. Even the Mayor! Even Mr. Wick, and he is really old.',
      'But last winter was so {tempestuous}. The roof started leaking right over her desk, and the Schoolhouse Lamp went out. Now there is a {tarpaulin} on the roof and the windows are dark.',
      'Nana says she is fine. She says nobody needs a little schoolroom anymore.',
      ['you', 'But you don’t believe her.'],
      'At night I hear her sitting by the dark window, reading her old class lists out loud. All the names. One by one. Like she is checking that nobody got lost.',
      'Mending the roof and relighting the lamp costs four hundred Lumens. I am kind of {impecunious}. I have thirty-seven.',
      'Will you help me fill the jar? You could put some Lumens in, or ask people who knew her. I bet lots of people remember her. I just do not know how to ask them.' ],
    steps: [
      { t: 'fund', jar: 'Theo’s jar', start: 37, goal: 400, text: 'Fill *Theo’s jar* for Nana Hazel’s schoolroom. Give Lumens, work shifts for the jar, or ask people who knew her',
        ask: {
          mayor: { give: 30, word: 'mayor', say: [
            'Hazel? Hazel Hazelby? Oh, my goodness. Sit down, I have to tell you something.',
            'When I was nine, I told Miss Hazel I wanted to be Mayor one day. Everyone laughed. She did not. She wrote MAYOR on my slate in big round letters and said, then you had better be able to spell it.',
            'I practised it every night for a month. And here I am. Put this in the jar, and tell Theo the Mayor says thank you.' ] },
          marigold: { give: 30, word: 'flour', say: [
            'Miss Hazel? Oh, love. Oh, my heart.',
            'When I was seven I could not tell flour from flower. My first birthday cake for my mum said HAPPY BIRTHDAY in pressed daisies. I cried my eyes out.',
            'Miss Hazel did not laugh. She stayed after school with me every day for a week, with a sack of flour and a jar of daisies, until I never mixed them up again.',
            'Every loaf I have ever labelled, I labelled because of her. Here. Into the jar it goes, and do not you dare give it back.' ] },
          tock: { give: 30, word: 'gear', say: [
            'Hazel? Ha! She caught me taking her classroom clock apart when I was eight. Every last spring and cog, all over her desk.',
            'Anyone else would have sent me home. She handed me a pencil and said, you may put it back together when you can spell the name of every single piece.',
            'Took me three weeks. I have been building things with names ever since. Tick, tock, into the jar.' ] },
          folio: { give: 30, word: 'book', say: [
            'Miss Hazel. Oh. I was the most {timorous} little girl in Spell Town, you know. I hid at the back of her schoolroom and did not say a single word for a whole year.',
            'She never once made me speak. She just left a book on my desk every Monday morning, with one word gently underlined.',
            'That is how I fell in love with words. That is why there is a library. Please, take this for Theo’s jar.' ] },
          wick: { give: 30, word: 'lamp', say: [
            'Every lantern in this town has a word on its glass, and who do you suppose taught forty years of lamplighters to spell? Hazel did. Under her {tutelage}, not one of us ever lit a lamp with a spelling mistake.',
            'And now her own lamp is dark. That will not do. That will not do at all.' ] },
        } },
      { t: 'talk', who: 'theo', text: 'Tell *Theo* the jar is full', say: [
        'It’s full? It is FULL! Four hundred Lumens! I counted twice. Three times.',
        'The roofer says he can mend the roof tomorrow, and Mr. Wick says he will relight the Schoolhouse Lamp himself.',
        'Will you help me write the thank-you list? I want every name spelled right. Nana would notice.',
        { spell: 3, title: '📝 Theo’s thank-you list', scene: 'Spell the words neatly, one for each line.' },
        'And... I had an idea. A secret one. Everyone you talked to wants to help with it too. We have been planning it very {discreetly}.',
        ['you', 'What kind of idea?'],
        'You will see. Meet me here tomorrow night. And please, please do not tell Nana.' ] },
      { t: 'run', fn: 'hazelNight', text: 'Lantern night on Starling Street' },
    ], reward: { items: ['t_slate', 'a_thanks'] } },

  s_barn: { name: 'The Winter Barn', kind: 'side', giver: 'barnaby', req: ['m1'], blurb: 'Barnaby’s rescued ponies have no roof over their heads, and the first snow is coming.',
    offer: [
      'Evening. Mind the mud. And mind the little grey one by the fence. She will not let you near.',
      'Six ponies. I found them in the autumn, left behind when a travelling fair packed up and rolled away. Thin as rakes, every one of them, and {apprehensive} of everybody.',
      'They are getting braver. Bramble lets me brush him now. Pepper eats from my hand.',
      'But the old pony shed was {derelict} before they ever came, and last week’s storm finished it off. Half the roof is lying in the {pasture}. They sleep out in the rain, huddled together.',
      'And the first snow is coming. I can smell it.',
      ['you', 'How much would a new barn cost?'],
      'Three hundred Lumens, for timber and a proper roof. I have put in everything I had. Twenty-four.',
      'It is Thistle I worry about. The little grey. She has never let anybody touch her. Not once. Every night she stands at that fence, looking down the road the fair went.',
      'Will you help? Fill the feed bucket by the paddock gate. Folk in town might help too, if somebody asked them.' ],
    steps: [
      { t: 'fund', jar: 'the feed bucket', jarIcon: '🪣', start: 24, goal: 300, text: 'Fill *the feed bucket* at Barnaby’s paddock for a winter barn. Give Lumens, work shifts for the bucket, or ask people who love animals',
        ask: {
          whisker: { give: 30, word: 'brave', say: [
            'Barnaby’s ponies? Oh, the poor loves. I saw them come in, all ribs and nerves.',
            'Do you know what a frightened animal needs most? Not a fancy barn. A dry place, and somebody who comes back every single day. Barnaby does that part. The barn, we can do.',
            'Here. And tell Thistle that Pim says hello. She will pretend not to care. She will care.' ] },
          wynn: { give: 20, word: 'share', say: [
            'My hippogriffs have a whole aerie and they complain about it all day long. The ponies have NOTHING.',
            'This is my fish money. The hippogriffs can eat sardines for a week. They will be very {capricious} about it. Too bad!' ] },
          juniper: { give: 15, word: 'kite', say: [
            'The ponies! I visit them every Saturday. Clover likes my kite. Well. Clover tried to eat my kite.',
            'Here is all my kite money. Fifteen. Is that enough? That is not enough. Tell Barnaby it is from Juniper AND Clover.' ] },
          ladle: { give: 30, word: 'carrot', say: [
            'A barn for the ponies? Now that is a soup I can stir.',
            'Every carrot too knobbly for my stew goes up to Barnaby. Those ponies have eaten better than the Mayor this year. Into the bucket with this.' ] },
          quill: { give: 30, word: 'home', say: [
            'I found that fair’s last campsite myself, you know. Wagons gone, fires cold. Just six ponies tied to a fence, waiting for somebody to come back for them.',
            'Somebody did. Barnaby walked all six into town through the rain, talking to them the whole way. Put this toward the roof, and tell him the constable said thank you.' ] },
        } },
      { t: 'talk', who: 'barnaby', text: 'Tell *Barnaby* the bucket is full', say: [
        'Three hundred? Three hundred and MORE? Well I never. I never did.',
        'Now, a proper stable has a name over every stall. I can hammer. I cannot spell. Lend a hand?',
        { spell: 3, title: '🐴 Names for the stalls', scene: 'Every word you spell carves a little deeper into the wood.' },
        'The carpenters can raise it tomorrow. With half the town pulling, the roof will be on by dark.',
        'Come back tomorrow night. The sky says snow. I want you here when they go in.' ] },
      { t: 'run', fn: 'barnNight', text: 'First snow at Barnaby’s paddock' },
    ], reward: { items: ['m_thistle'] } },

  s_kingfisher: { name: 'Kingfisher Two', kind: 'side', giver: 'salt', req: ['m1'], blurb: 'Old Salt’s boat sank at her mooring in the storm. The town has a secret plan.',
    offer: [
      'Mornin’. Or evenin’. When you have fished as long as I have, it is all one long tide.',
      'Out along Harbor Steps there is a mooring post with nothing tied to it. That was the Kingfisher’s. Sixty years she carried me. Went down in last week’s storm, right beside the pier. You can still see her bow sticking up out of the water.',
      'I am too old to build another. Too {impecunious} to buy one, and that is the truth of it.',
      ['you', 'What will you do now?'],
      'Oh, I will sit here. I sit here every mornin’ anyway.',
      'It is the children I miss. Every Saturday for sixty years I took the harbor children out in the Kingfisher. Taught them knots, and rowing, and how to be quiet enough to hear a fish think. Half this town learned to row in that boat.',
      'Well. That is enough of that. Go on, the day is wasting.' ],
    start: 'saltWhisper',
    steps: [
      { t: 'fund', jar: 'the harbor tin', jarIcon: '🥫', start: 16, goal: 280, text: 'Secretly fill *the harbor tin* on the pier for a new boat for Old Salt. Give Lumens, work shifts for the tin, or ask people he taught to row',
        ask: {
          otis: { give: 15, word: 'oar', say: [
            'A new boat for Grandpa Salt? Shh! Shh. He hears everything. He can hear a fish think.',
            'He taught me to row when I was five. I rowed in a circle for a whole hour and he said that was the best circle he had ever seen.',
            'Here. That is everything from my skiff fares. Do not tell him. I am very bad at secrets. I might burst.' ] },
          starburst: { give: 30, word: 'spark', say: [
            'Old Salt? He rowed me out to the middle of the lake for my very first fireworks show, when I was ten. Held the boat so still I could light the fuses.',
            'Afterwards he said I would have the whole town looking up one day. Look at me now. Put this in the tin, and I will make the launch go BANG.' ] },
          tibby: { give: 30, word: 'kettle', say: [
            'Every single morning for thirty years, he has had a cup of tea on my front step before the sun comes up. Two sugars. Never misses.',
            'Since the storm he still comes. But he just holds the cup and looks at the harbor. Here. For a boat with a little stove in it, if you can manage.' ] },
          gilt: { give: 40, word: 'gold', say: [
            'Mr. Salt pulled me out of the canal when I was six. I had fallen in chasing a gold coin. I did not catch the coin.',
            'I have been chasing gold ever since, and I catch it rather well now. He can have some of it. Into the tin.' ] },
          hester: { give: 30, word: 'brew', say: [
            'The Kingfisher? I learned to row in that boat! Well. I learned to fall out of that boat. Eleven times. He fished me out every time and never once raised his voice.',
            'He said, the water is only teaching you, Hester. Here. For the new one.' ] },
        } },
      { t: 'talk', who: 'otis', text: 'Tell *Otis* the tin is full', say: [
        'It is FULL? Yes! Yes yes yes. Okay. Okay, I am calm. I am very calm.',
        'The boatwrights are building her tonight, in secret, in the Boathouse. Hilde is bringing fireworks. Mrs. Teaspoon is bringing tea.',
        'We have to paint something on her bow, too! You spell, I will hold the brush.',
        { spell: 3, title: '🛶 Paint the new boat', scene: 'Spell the words, and Otis will paint them. Mostly on the boat.' },
        'And YOU have to get Grandpa Salt down to the pier tomorrow night without him guessing. You can do it. You are better at secrets than me. Everybody is better at secrets than me.' ] },
      { t: 'run', fn: 'saltLaunch', text: 'The launch at Harbor Steps' },
    ], reward: { coins: 40, items: ['t_boat'] } },

  s_wim: { name: 'Wim’s Birthday', kind: 'side', giver: 'pip', req: ['m1'], blurb: 'Pip’s little brother has a broken leg and is going to miss the Spring Fair, on his birthday.',
    offer: [
      'Extra, extra! No. Sorry. No extras today.',
      'It is my little brother, Wim. He fell out of the apple tree and broke his leg, and now he has a big plaster cast and he has to sit in a chair for six weeks.',
      'And the Spring Fair is on Saturday. It is on his BIRTHDAY. He is turning seven. He has been talking about the Spring Fair since he was six.',
      'He keeps saying it is fine. He sits by our door and watches everybody walk past to the fair field, and he says it is fine.',
      ['you', 'It is not fine.'],
      'It is not fine! So I had an idea. If Wim cannot go to the fair, maybe the fair could come to Wim?',
      'I made a list of the presents he would love most. I only have eleven Lumens. And we would need people to come, too. Real fair people.',
      'Will you help me? Buy the presents in the shops and give them to Wim, and ask some fair people to come. But do not tell him it is a party. Tell him... tell him they are get-well presents.' ],
    steps: [
      { t: 'gifts', to: 'wim', text: 'Buy Wim’s presents in the shops and give them to him, and invite the fair folk',
        gifts: [
          { item: 't_yoyo', say: ['A glow yo-yo! Look, it lights up when it spins. LOOK. Pip! Pip, look!'] },
          { item: 'f_cocoa', say: ['Cocoa! With the marshmallow island in the middle? Mum says I am only allowed one mug a day. This is my mug today.'] },
          { item: 'k_lexicon', say: ['A dictionary? For me? Pip says you know all the long words. Now I can learn them too.', 'I am going to start with the longest one. {Kaleidoscope}. K, A, L... I will practise.'] },
          { item: 't_rocket', say: ['A real sky rocket! I cannot even light it. I am going to keep it on my windowsill and look at it.'] } ],
        invite: {
          juniper: ['The Kite Club? Bring the whole Kite Club? To Wim’s house? YES. Seven kites. Eight. As many as I can carry!'],
          marigold: ['A birthday cake for a little boy who cannot get to the fair? Oh, my heart. I will ice his name on it myself, love.'],
          tock: ['A party at Wim’s? I will bring the clockwork band. It plays three songs, and one of them is almost in tune.'],
          starburst: ['Fireworks for a seven-year-old? I have been saving a very special one. It is called the Kaleidoscope. Do not tell him.'] } },
      { t: 'talk', who: 'pip', text: 'Tell *Pip* everything is ready', say: [
        'They are all coming? ALL of them? Juniper and the Kite Club and Marigold and Mr. Tock and HILDE?',
        'He does not suspect a thing. He thinks the presents are because of his leg. He has been holding the dictionary all day.',
        'We still need invitations! Quick, before he looks over here!',
        { spell: 3, title: '💌 Secret invitations', scene: 'Spell the words in your very best writing. Shh!' },
        'Tomorrow evening. Come to our door. And look surprised, too, even though you are not surprised. That is the rule.' ] },
      { t: 'run', fn: 'wimFair', text: 'Wim’s birthday, at Pip and Wim’s front door' },
    ], reward: { coins: 20, items: ['t_drawing'] } },
};
export const ISLAND = isl;
