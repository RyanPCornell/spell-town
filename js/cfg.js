// Shared art (VRoid people, animation clips, Book One's score) lives with Wren Ashby Book One.
// On the web it loads from that site (same address, so a device that played Wren already has it cached);
// on this computer it comes through the `shared` link in this folder.
export const ART = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'shared/' : '../wren-ashby-silent-door/assets/';
export const SAVE_KEY = 'spelltown-save-v1';
