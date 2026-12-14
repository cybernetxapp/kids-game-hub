/**
 * Short illustrated story moments and "something new!" explanations. Kept to a sentence or two:
 * the story is told mostly by the island itself changing.
 */

export type StoryScene = 'arrival' | 'hatch' | 'castle' | 'harbour' | 'emberfall' | 'frostmoon' | 'skyhaven' | 'legend' | 'tip' | 'clear' | 'finale';

export interface StoryDef {
  id: string;
  title: string;
  text: string;
  scene: StoryScene;
  /** For tips: which button or place to look at. */
  icon?: 'egg' | 'build' | 'food' | 'brush' | 'map' | 'book' | 'heart' | 'magic' | 'leaf';
  /** Species shown in the picture (legendary moments). */
  species?: string;
}

export const STORIES: Record<string, StoryDef> = {
  intro: {
    id: 'intro',
    title: 'Lost Dragon Island',
    text: 'Long ago, dragons lived on this island. One day they all flew away… but look! A tiny egg is still glowing in the Old Nest.',
    scene: 'arrival',
  },
  firstHatch: {
    id: 'firstHatch',
    title: 'Your first dragon!',
    text: 'Your new friend wants to help bring the island back to life. Let’s build it a cosy home!',
    scene: 'hatch',
  },
  firstClear: {
    id: 'firstClear',
    title: 'The path is open!',
    text: 'Dragons can help clear the way. Some jobs need a special dragon: Fire burns vines, Earth moves boulders, Water cools lava.',
    scene: 'clear',
  },
  castle1: {
    id: 'castle1',
    title: 'The castle wakes up!',
    text: 'Flags are flying again! Now you can decorate your island any way you like.',
    scene: 'castle',
  },
  harbour: {
    id: 'harbour',
    title: 'Boats are ready!',
    text: 'An old map shows other lost dragon islands across the sea. Tap the Map to sail away!',
    scene: 'harbour',
  },
  'arrive-emberfall': {
    id: 'arrive-emberfall',
    title: 'Emberfall Island',
    text: 'A warm island of glowing lava and fire crystals. Fire dragons once lived here. Can you wake the Blazing Monument?',
    scene: 'emberfall',
  },
  'arrive-frostmoon': {
    id: 'arrive-frostmoon',
    title: 'Frostmoon Island',
    text: 'Sparkling snow and frozen waterfalls. Ice dragons are hiding somewhere here!',
    scene: 'frostmoon',
  },
  'arrive-skyhaven': {
    id: 'arrive-skyhaven',
    title: 'Skyhaven',
    text: 'Islands that float on the wind! Their rainbow bridges have lost their colours. Can you light them again?',
    scene: 'skyhaven',
  },
  'legend-skycrown': {
    id: 'legend-skycrown',
    title: 'Skycrown has landed!',
    text: 'The keeper of Skyhaven bows its golden head. Every cloud in the sky turns pink to say thank you.',
    scene: 'legend',
    species: 'skycrown',
  },
  'legend-dawndragon': {
    id: 'legend-dawndragon',
    title: 'The Ancient Dawn Dragon!',
    text: 'The oldest dragon of all has returned. It remembers when the island first bloomed, and it’s so happy to be home.',
    scene: 'legend',
    species: 'dawndragon',
  },
  'legend-blazeheart': {
    id: 'legend-blazeheart',
    title: 'Blazeheart has returned!',
    text: 'The guardian of Emberfall spreads its sunrise wings. The volcano glows warm and happy again.',
    scene: 'legend',
    species: 'blazeheart',
  },
  'legend-auroraveil': {
    id: 'legend-auroraveil',
    title: 'Auroraveil is here!',
    text: 'The spirit of Frostmoon dances like the northern lights. Every dragon looks up and smiles.',
    scene: 'legend',
    species: 'auroraveil',
  },
  castle4: {
    id: 'castle4',
    title: 'A dragon paradise!',
    text: 'The castle shines like new. Dragons from all over the sea have come home, thanks to you.',
    scene: 'finale',
  },
  // ---- tips: new things to try -------------------------------------------------------------
  'tip-hatchery': { id: 'tip-hatchery', title: 'New: Find eggs!', text: 'Tap the Hatchery to look for new eggs. Choose an element and see who hatches!', scene: 'tip', icon: 'egg' },
  'tip-farm': { id: 'tip-farm', title: 'New: The Farm!', text: 'Plant seeds, tap them to help them grow, then pick the food. Every dragon has a favourite food.', scene: 'tip', icon: 'leaf' },
  'tip-workshop': { id: 'tip-workshop', title: 'New: The Workshop!', text: 'Turn stone and wood into crystals and gold. Bigger upgrades need the Workshop too.', scene: 'tip', icon: 'build' },
  'tip-storage': { id: 'tip-storage', title: 'New: The Storehouse!', text: 'It holds your wood, stone, crystals and food. Upgrade it to store more.', scene: 'tip', icon: 'build' },
  'tip-library': { id: 'tip-library', title: 'New: The Library!', text: 'The Dragon Book now shows clues about where to find every dragon.', scene: 'tip', icon: 'book' },
  'tip-sanctuary': { id: 'tip-sanctuary', title: 'New: Play Time!', text: 'Tap the Sanctuary for Dragon Play Time. All your dragons grow a little together.', scene: 'tip', icon: 'heart' },
  'tip-decor': { id: 'tip-decor', title: 'New: Decorate!', text: 'Pick trees, flowers and more from the tray. Drag them around, change colours, and tap Undo anytime.', scene: 'tip', icon: 'brush' },
  'tip-wish': { id: 'tip-wish', title: 'New: Dragon wishes!', text: 'A thought bubble means a dragon is wishing for something. Tap it to help. There’s no hurry, wishes wait for you.', scene: 'tip', icon: 'heart' },
  'tip-evening': { id: 'tip-evening', title: 'Evening is here!', text: 'The lanterns are lit and the fireflies are out. Sleepy dragons nap, and night dragons come out to play.', scene: 'tip', icon: 'magic' },
  'tip-cave': { id: 'tip-cave', title: 'A mysterious cave!', text: 'Caves need a dragon of the right element. Who knows what’s hidden inside?', scene: 'tip', icon: 'magic' },
};
