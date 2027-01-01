// The map of Spell Town. x runs east, z runs south; Lantern Square is the origin.
// Streets are straight segments; shops and workplaces sit on "lots" along a street side, and the builder
// fills the rest of every street front with houses.

export const STREETS = {
  lantern: { a: [0, -122], b: [0, 50], w: 9, name: 'Lantern Row' },
  market: { a: [-122, 0], b: [122, 0], w: 9, name: 'Market Row' },
  starling: { a: [-96, -58], b: [96, -58], w: 7, name: 'Starling Street' },
  canalwalk: { a: [-118, 47], b: [118, 47], w: 7, name: 'Canal Walk' },
  tailor: { a: [52, -104], b: [52, 44], w: 7, name: 'Tailor Lane' },
  wand: { a: [-52, -104], b: [-52, 44], w: 7, name: 'Wandwright Way' },
  harbor: { a: [-70, 76], b: [96, 76], w: 7, name: 'Harbor Road' },
  pier: { a: [0, 66], b: [0, 100], w: 9, name: 'Harbor Steps' },
};
export const SQUARE_R = 27;
export const CANAL = { z0: 54, z1: 67, x0: -150, x1: 150, water: -0.75, bed: -2.4 };
// stone steps down into the canal, with a gap in the railing: [x, side] (1 = the north bank, -1 = the harbor bank). One at least in every stretch between bridges
export const CANAL_STEPS = [[-96, 1], [-30, 1], [32, 1], [98, 1], [-34, -1], [34, -1], [92, -1]];
export const BRIDGES = [{ x: 0, w: 10, name: 'Gargoyle Bridge' }, { x: -62, w: 6, name: 'Willow Bridge' }, { x: 66, w: 6, name: 'Lantern Bridge' }];
export const LAKE = { cx: 10, cz: 168, rx: 118, rz: 64, water: -0.55 };
export const TOWN_R = 120;

// Hills, a forest, islands in the sky
export const HILLS = [
  { id: 'obs', x: 0, z: -222, r: 78, h: 28 },
  { id: 'aerie', x: 182, z: -78, r: 58, h: 20 },
  { id: 'west', x: -250, z: -120, r: 90, h: 16 },
  { id: 'east', x: 250, z: 120, r: 90, h: 14 },
];
export const ISLANDS = [
  { id: 'lantern', name: 'Lantern Isle', x: -86, z: -150, y: 64, r: 22 },
  { id: 'wordmill', name: 'The Wordmill', x: 132, z: -126, y: 86, r: 20 },
  { id: 'starfall', name: 'Starfall Garden', x: -150, z: 64, y: 74, r: 24 },
  { id: 'crown', name: 'The Cloud Crown', x: 30, z: -40, y: 118, r: 16 },
];

// Districts, for the place name at the top of the screen and the map
export const DISTRICTS = [
  { name: 'Lantern Square', x: 0, z: 0, r: 30 },
  { name: 'Market Row', x: 75, z: 0, r: 45, box: [28, -14, 122, 14] },
  { name: 'Hatter’s End', x: -75, z: 0, r: 45, box: [-122, -14, -28, 14] },
  { name: 'Wandwright Way', x: -52, z: -40, r: 40, box: [-70, -104, -36, 44] },
  { name: 'Tailor Lane', x: 52, z: -40, r: 40, box: [36, -104, 70, 44] },
  { name: 'Lantern Row', x: 0, z: -80, box: [-14, -122, 14, -28] },
  { name: 'Starling Street', x: 0, z: -58, box: [-96, -68, 96, -48] },
  { name: 'Canal Walk', x: 0, z: 50, box: [-130, 40, 130, 70] },
  { name: 'The Harbor', x: 0, z: 85, box: [-90, 68, 110, 104] },
  { name: 'Lake Lumen', x: 10, z: 168, r: 110 },
  { name: 'Moonwood', x: -215, z: 0, r: 95 },
  { name: 'Observatory Hill', x: 0, z: -222, r: 80 },
  { name: 'The Aerie', x: 182, z: -78, r: 55 },
  { name: 'Barnaby Meadows', x: 170, z: 40, r: 60 },
];

// Lots: street, side (+1 = right of travel a→b, -1 = left), at (meters from a), width, depth, floors, and what it is.
// kind 'shop' opens SHOPS[id]; 'job' opens JOBS[id]; 'both' does both; 'home' is the player's room; 'hall' etc. are landmarks.
export const LOTS = [
  // Market Row, east
  { id: 'bakery', st: 'market', side: -1, at: 162, w: 11, d: 10, fl: 2, kind: 'both', name: 'Marigold’s Bakery', icon: '🥐', col: '#e8c89a', roof: '#8a3a2a' },
  { id: 'sweets', st: 'market', side: -1, at: 188, w: 10, d: 9, fl: 3, kind: 'shop', name: 'Sugarplum Sweets', icon: '🍭', col: '#f0b8c8', roof: '#6a2a5a' },
  { id: 'post', st: 'market', side: -1, at: 208, w: 12, d: 10, fl: 2, kind: 'job', name: 'The Owl Post', icon: '🦉', col: '#c8d0e0', roof: '#2a3a5a' },
  { id: 'tea', st: 'market', side: 1, at: 162, w: 12, d: 10, fl: 2, kind: 'shop', name: 'The Bubbling Teapot', icon: '🫖', col: '#d8e8c8', roof: '#3a5a3a' },
  { id: 'hearth', st: 'market', side: 1, at: 188, w: 10, d: 9, fl: 2, kind: 'shop', name: 'Hearth & Ladle', icon: '🍲', col: '#e8d0a0', roof: '#6a3a1a' },
  { id: 'gazette', st: 'market', side: 1, at: 208, w: 12, d: 10, fl: 3, kind: 'job', name: 'The Spell Town Gazette', icon: '📰', col: '#e0dcd0', roof: '#3a3a4a' },
  // Market Row, west (Hatter's End)
  { id: 'inn', st: 'market', side: 1, at: 82, w: 14, d: 12, fl: 3, kind: 'home', name: 'The Inkpot Inn', icon: '🛏', col: '#d8b890', roof: '#4a2a5a' },
  { id: 'tailor', st: 'market', side: -1, at: 82, w: 12, d: 10, fl: 3, kind: 'shop', name: 'Velour & Thread', icon: '🧵', col: '#c8b8e8', roof: '#3a2a6a' },
  { id: 'hatter', st: 'market', side: -1, at: 58, w: 10, d: 9, fl: 4, kind: 'shop', name: 'Hatter’s Heights', icon: '🎩', col: '#b8d8e0', roof: '#2a4a5a' },
  { id: 'gilt', st: 'market', side: 1, at: 58, w: 10, d: 9, fl: 2, kind: 'shop', name: 'Glimmer & Gilt', icon: '💎', col: '#f0e0b0', roof: '#5a4a1a' },
  { id: 'nook', st: 'market', side: -1, at: 36, w: 11, d: 9, fl: 2, kind: 'shop', name: 'The Cozy Nook', icon: '🛋', col: '#e8c8a8', roof: '#7a4a2a' },
  { id: 'florist', st: 'market', side: 1, at: 38, w: 11, d: 9, fl: 2, kind: 'job', name: 'Larkspur Blooms', icon: '🌷', col: '#f0d0e0', roof: '#5a2a4a' },
  // Lantern Row, north
  { id: 'guild', st: 'lantern', side: -1, at: 82, w: 13, d: 11, fl: 3, kind: 'job', name: 'The Lamplighters’ Guild', icon: '🏮', col: '#e8c080', roof: '#5a1a1a' },
  { id: 'library', st: 'lantern', side: 1, at: 42, w: 18, d: 14, fl: 3, kind: 'job', name: 'The Hushless Library', icon: '📚', col: '#b8a890', roof: '#2a2a4a', big: true },
  // Wandwright Way
  { id: 'wands', st: 'wand', side: 1, at: 74, w: 10, d: 9, fl: 4, kind: 'shop', name: 'Thornquist Wands', icon: '🪄', col: '#a898c8', roof: '#1a1a3a' },
  { id: 'potions', st: 'wand', side: -1, at: 82, w: 11, d: 9, fl: 3, kind: 'both', name: 'Fennimore’s Potions', icon: '⚗️', col: '#a8d8b8', roof: '#1a4a3a' },
  { id: 'books', st: 'wand', side: 1, at: 30, w: 11, d: 10, fl: 3, kind: 'shop', name: 'Quire & Quill', icon: '📖', col: '#d8c0a0', roof: '#4a2a1a' },
  { id: 'toys', st: 'wand', side: -1, at: 26, w: 12, d: 10, fl: 2, kind: 'both', name: 'Tock’s Toyworks', icon: '🧸', col: '#f0c8a0', roof: '#7a3a2a' },
  // Tailor Lane
  { id: 'pets', st: 'tailor', side: -1, at: 72, w: 12, d: 10, fl: 2, kind: 'shop', name: 'Whisker & Wing', icon: '🐾', col: '#e0d8a8', roof: '#4a5a2a' },
  { id: 'brooms', st: 'tailor', side: 1, at: 76, w: 12, d: 10, fl: 3, kind: 'shop', name: 'Broom & Carpet Co.', icon: '🧹', col: '#c0d8f0', roof: '#2a3a6a' },
  { id: 'wonder', st: 'tailor', side: -1, at: 28, w: 12, d: 10, fl: 3, kind: 'shop', name: 'The Wonder Emporium', icon: '🎲', col: '#d8b8f0', roof: '#5a2a7a' },
  { id: 'fireworks', st: 'tailor', side: 1, at: 26, w: 10, d: 9, fl: 2, kind: 'shop', name: 'Starburst & Daughters', icon: '🎆', col: '#f0c0b0', roof: '#7a2a2a' },
  // Canal Walk. fill: takes over the ordinary house that stands at this spot, so nothing else in town moves
  { id: 'rental', fill: [27.97, 36.85], w: 9.3, d: 10.1, fl: 3, kind: 'shop', name: 'The Borrowing House', icon: '🔑', col: '#b8e0d8', roof: '#1f5a6a' },
  // Starling Street: Nana Hazel's old schoolroom (built by giving.js, so it can change)
  { id: 'school', st: 'starling', side: 1, at: 60, w: 9, d: 8, fl: 1, kind: 'cottage', name: 'Miss Hazel’s Schoolroom', icon: '🔔' },
  // the Harbor
  { id: 'tackle', st: 'harbor', side: 1, at: 34, w: 10, d: 8, fl: 2, kind: 'shop', name: 'Old Salt’s Tackle', icon: '🎣', col: '#b8c8c8', roof: '#2a4a4a' },
  { id: 'boathouse', st: 'harbor', side: 1, at: 110, w: 14, d: 10, fl: 2, kind: 'place', name: 'The Boathouse', icon: '⛵', col: '#c8b898', roof: '#3a3a3a' },
];

// Places that are not on a street: built by their own makers in world.js
export const LANDMARKS = {
  clock: { name: 'The Lantern Clock', x: 15, z: -15 },
  hall: { name: 'Town Hall', x: -27, z: -27, rot: Math.PI / 4 },
  fountain: { name: 'The Lexicon Fountain', x: 0, z: 0 },
  observatory: { id: 'observatory', name: 'The Observatory', x: 0, z: -228, kind: 'job', icon: '🔭' },
  stables: { id: 'stables', name: 'Barnaby Stables', x: 168, z: 34, kind: 'both', icon: '🐴' },
  aerie: { id: 'aerie', name: 'The Aerie', x: 182, z: -80, kind: 'shop', icon: '🦅' },
  grove: { id: 'grove', name: 'Fenna’s Grove', x: -222, z: -8, kind: 'shop', icon: '🌿' },
  lighthouse: { name: 'Lumen Light', x: 92, z: 196 },
  hollow: { name: 'The Hush Hollow', x: -250, z: 70 },
  arena: { name: 'The Duelling Green', x: -100, z: -86 },
  racecourse: { name: 'Broom Race Rings', x: 150, z: 100 },
};

// Lantern Coach stops (fast travel, 2 Lumens a ride)
export const COACH = [
  { name: 'Lantern Square', x: 8, z: 22 }, { name: 'Market Row', x: 100, z: 8 }, { name: 'Hatter’s End', x: -100, z: 8 },
  { name: 'The Harbor', x: 20, z: 84 }, { name: 'Observatory Hill', x: 10, z: -190 }, { name: 'Barnaby Meadows', x: 142, z: 22 },
  { name: 'Moonwood Edge', x: -150, z: 0 }, { name: 'The Aerie', x: 160, z: -64 },
];
