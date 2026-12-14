/** Every mischievous creature and boss. The drawings live in render/creatureArt.ts, by id. */

export type Ai =
  /** Squishy hops straight at you. */
  | 'hop'
  /** Wobbles about in odd directions. */
  | 'wander'
  /** Runs straight at you. */
  | 'chase'
  /** Keeps a distance and lobs magic. */
  | 'shoot'
  /** Runs rings around you, then darts in. */
  | 'circle'
  /** Winds up, then rolls in a straight line. */
  | 'charge'
  /** One special trick each: see engine/tricks.ts. */
  | Trick;
export type Trick = 'leap' | 'peek' | 'swoop' | 'march' | 'fluffy' | 'fizz' | 'hide' | 'ink' | 'square' | 'blink' | 'egg';

export type EnemyId =
  | 'slime' | 'mushling' | 'acornling' | 'beetle' | 'snail' | 'bee' | 'goblin' | 'shadow' | 'frog' | 'stump' | 'owl'
  | 'gummy' | 'jellybean' | 'cupcake' | 'lolly' | 'choco' | 'peppermint' | 'ginger' | 'sheep' | 'fizz'
  | 'fish' | 'jelly' | 'crab' | 'puffer' | 'seahorse' | 'shrimp' | 'hermit' | 'octo' | 'turtle'
  | 'spaceblob' | 'sprout' | 'ufo' | 'comet' | 'moonmouse' | 'rocky' | 'bot' | 'star' | 'egg' | 'chick';

export type BossId = 'giantslime' | 'mushking' | 'greatacorn' | 'queenbee' | 'gummygoliath' | 'captainpinch' | 'grandpuffer' | 'cosmicjelly' | 'grumpymoon';
export type CreatureId = EnemyId | BossId;

export interface EnemyDef {
  id: EnemyId;
  name: string;
  ai: Ai;
  hp: number;
  speed: number;
  dmg: number;
  r: number;
  xp: number;
  /** 0 = can't be pushed, 1 = normal, more = flies away. */
  push: number;
  /** Arrives in a bunch of this many. */
  pack?: number;
  /** Leaves a slippery trail. */
  trail?: boolean;
  /** Has a trick of its own. */
  trick?: boolean;
  /** Splits into these when popped. */
  split?: { into: EnemyId; n: number };
  /** Hatches into these when left alone. */
  hatch?: { into: EnemyId; n: number };
  color: string;
  about: string;
}

export const ENEMIES: readonly EnemyDef[] = [
  // Whispering Woods
  { id: 'slime', name: 'Bouncy Slime', ai: 'hop', hp: 10, speed: 46, dmg: 8, r: 17, xp: 1, push: 1, color: '#6FD65A', about: 'Boing, boing! It just wants a hug. A very sticky hug.' },
  { id: 'mushling', name: 'Mischievous Mushroom', ai: 'wander', hp: 16, speed: 62, dmg: 8, r: 17, xp: 1, push: 1, color: '#F0626A', about: 'Never walks in a straight line. It gets dizzy a lot.' },
  { id: 'acornling', name: 'Angry Acorn', ai: 'chase', hp: 9, speed: 88, dmg: 6, r: 13, xp: 1, push: 1.3, pack: 5, color: '#C98A48', about: 'Small, fast and always in a hurry with its friends.' },
  { id: 'beetle', name: 'Wobbly Beetle', ai: 'chase', hp: 62, speed: 34, dmg: 13, r: 23, xp: 4, push: 0.35, color: '#5C8FE0', about: 'A tough shell and tiny legs. Tips over on hills.' },
  { id: 'snail', name: 'Sneaky Snail', ai: 'chase', hp: 46, speed: 24, dmg: 9, r: 20, xp: 3, push: 0.5, trail: true, color: '#E8A0C8', about: 'Leaves a slippery trail. Nobody has ever heard it coming.' },
  { id: 'bee', name: 'Buzzing Bee', ai: 'chase', hp: 14, speed: 112, dmg: 7, r: 14, xp: 2, push: 1.4, color: '#FFCF3A', about: 'Zoom! Buzzes fast because it is late for honey time.' },
  { id: 'goblin', name: 'Leaf Goblin', ai: 'shoot', hp: 32, speed: 58, dmg: 8, r: 18, xp: 3, push: 1, color: '#7CBF4A', about: 'Throws sparkly leaf magic, then giggles.' },
  { id: 'shadow', name: 'Shadow Squirrel', ai: 'circle', hp: 30, speed: 128, dmg: 9, r: 17, xp: 3, push: 1, color: '#6E5FA8', about: 'Runs in circles around you. Is it playing tag?' },
  { id: 'frog', name: 'Leap Frog', ai: 'leap', trick: true, hp: 26, speed: 50, dmg: 10, r: 18, xp: 2, push: 0.9, color: '#6CC644', about: 'One huge leap, and it always shows you where. Ribbit!' },
  { id: 'stump', name: 'Peekaboo Stump', ai: 'peek', trick: true, hp: 44, speed: 60, dmg: 10, r: 19, xp: 3, push: 0.5, color: '#B57A48', about: 'Pretends to be a tree stump. The mushroom on top gives it away.' },
  { id: 'owl', name: 'Snoozy Owl', ai: 'swoop', trick: true, hp: 28, speed: 72, dmg: 9, r: 18, xp: 3, push: 1, color: '#A9764E', about: 'One big swoop, then straight back to bed.' },
  // Sugarland
  { id: 'gummy', name: 'Gummy Grump', ai: 'hop', hp: 13, speed: 50, dmg: 9, r: 18, xp: 1, push: 1, color: '#FF5E7E', about: 'A wobbly gummy bear who missed nap time.' },
  { id: 'jellybean', name: 'Jelly Bean Bunch', ai: 'chase', hp: 11, speed: 94, dmg: 6, r: 12, xp: 1, push: 1.4, pack: 7, color: '#59C7F0', about: 'They roll everywhere. Please do not eat them.' },
  { id: 'cupcake', name: 'Cupcake Grouch', ai: 'chase', hp: 88, speed: 34, dmg: 14, r: 24, xp: 4, push: 0.3, color: '#F7A6CF', about: 'Grumpy because somebody licked the icing.' },
  { id: 'lolly', name: 'Lolly Twirler', ai: 'circle', hp: 34, speed: 130, dmg: 9, r: 17, xp: 3, push: 1, color: '#FF8A3D', about: 'Twirls round and round until everyone is dizzy.' },
  { id: 'choco', name: 'Choco Blob', ai: 'wander', hp: 42, speed: 52, dmg: 10, r: 22, xp: 2, push: 0.7, split: { into: 'jellybean', n: 3 }, color: '#8A5232', about: 'Pop it and jelly beans jump out. Surprise!' },
  { id: 'peppermint', name: 'Peppermint Roller', ai: 'charge', hp: 40, speed: 60, dmg: 12, r: 19, xp: 3, push: 0.6, color: '#F04A5A', about: 'Wiggles, then rolls. Step sideways!' },
  { id: 'ginger', name: 'Gingerbread Gang', ai: 'march', trick: true, hp: 17, speed: 80, dmg: 7, r: 14, xp: 1, push: 1.1, pack: 5, color: '#C9803F', about: 'They follow the leader. Pop the leader and nobody knows where to go!' },
  { id: 'sheep', name: 'Candyfloss Sheep', ai: 'fluffy', trick: true, hp: 78, speed: 38, dmg: 10, r: 22, xp: 4, push: 0.7, color: '#FFB3DC', about: 'The less fluff it has, the faster it goes. Baa!' },
  { id: 'fizz', name: 'Fizzy Pop', ai: 'fizz', trick: true, hp: 38, speed: 58, dmg: 11, r: 17, xp: 3, push: 0.8, color: '#FF8A2C', about: 'Somebody shook it. Stay in the middle until the fizz runs out.' },
  // Bubble Bay
  { id: 'fish', name: 'Grumpy Guppy', ai: 'chase', hp: 14, speed: 74, dmg: 9, r: 16, xp: 1, push: 1.2, color: '#FF8E4A', about: 'Swims with its eyebrows down. It is not really cross.' },
  { id: 'jelly', name: 'Wibble Jelly', ai: 'wander', hp: 30, speed: 54, dmg: 9, r: 18, xp: 2, push: 1, color: '#C28BFF', about: 'Wibbles left. Wobbles right. Forgets where it is going.' },
  { id: 'crab', name: 'Sidestep Crab', ai: 'circle', hp: 52, speed: 112, dmg: 11, r: 19, xp: 3, push: 0.6, color: '#F0533E', about: 'Only walks sideways, which makes tag quite tricky.' },
  { id: 'puffer', name: 'Puffed-up Puffer', ai: 'hop', hp: 98, speed: 40, dmg: 14, r: 24, xp: 4, push: 0.3, color: '#FFD15C', about: 'Takes a big breath and forgets to let it out.' },
  { id: 'seahorse', name: 'Squirty Seahorse', ai: 'shoot', hp: 40, speed: 60, dmg: 9, r: 17, xp: 3, push: 1, color: '#4FD0B8', about: 'Squirts magic bubbles and neighs underwater.' },
  { id: 'shrimp', name: 'Zippy Shrimp', ai: 'chase', hp: 13, speed: 100, dmg: 7, r: 12, xp: 1, push: 1.4, pack: 7, color: '#FF9DA8', about: 'A whole school of them, and nobody did the homework.' },
  { id: 'hermit', name: 'Hidey Hermit', ai: 'hide', trick: true, hp: 36, speed: 54, dmg: 9, r: 18, xp: 3, push: 0.8, color: '#8F74E8', about: 'Tonk! Nobody is home. Wait until it peeps out.' },
  { id: 'octo', name: 'Inky Octopus', ai: 'ink', trick: true, hp: 42, speed: 54, dmg: 9, r: 19, xp: 3, push: 1, color: '#FF6FA8', about: 'Paints with ink. Mostly on the floor, and mostly under your feet.' },
  { id: 'turtle', name: 'Turtle Taxi', ai: 'chase', hp: 90, speed: 31, dmg: 12, r: 25, xp: 4, push: 0.25, split: { into: 'shrimp', n: 2 }, color: '#3F9A86', about: 'Next stop: you! Two passengers hop off at the end.' },
  // Starfall Valley
  { id: 'spaceblob', name: 'Space Blob', ai: 'hop', hp: 15, speed: 54, dmg: 10, r: 18, xp: 1, push: 1, color: '#7CF0C0', about: 'Has three eyes and loses every staring contest.' },
  { id: 'sprout', name: 'Alien Sprout', ai: 'shoot', hp: 48, speed: 56, dmg: 10, r: 18, xp: 3, push: 1, color: '#8BE04E', about: 'A plant from far away that spits glitter seeds.' },
  { id: 'ufo', name: 'Mini Saucer', ai: 'circle', hp: 44, speed: 134, dmg: 10, r: 18, xp: 3, push: 1, color: '#A8B8D8', about: 'The driver does not have a licence.' },
  { id: 'comet', name: 'Comet Kid', ai: 'charge', hp: 52, speed: 66, dmg: 13, r: 18, xp: 3, push: 0.6, color: '#FF9A3D', about: 'Warms up, then whooshes past. Wheee!' },
  { id: 'moonmouse', name: 'Moon Mouse', ai: 'chase', hp: 16, speed: 102, dmg: 7, r: 13, xp: 1, push: 1.4, pack: 8, color: '#C9C4E8', about: 'Came for the moon cheese. Stayed for the chasing.' },
  { id: 'rocky', name: 'Rocky Rumbler', ai: 'chase', hp: 140, speed: 33, dmg: 16, r: 26, xp: 5, push: 0.2, color: '#8E7CC0', about: 'A walking space rock with a crystal hairdo.' },
  { id: 'bot', name: 'Bleep Bot', ai: 'square', trick: true, hp: 58, speed: 78, dmg: 12, r: 19, xp: 3, push: 0.4, color: '#8FB4E8', about: 'Only walks in straight lines. Beeps before every corner.' },
  { id: 'star', name: 'Blinky Star', ai: 'blink', trick: true, hp: 36, speed: 52, dmg: 10, r: 18, xp: 3, push: 1, color: '#FFD447', about: 'Now you see it, now you do not. Look for the sparkles!' },
  { id: 'egg', name: 'Surprise Egg', ai: 'egg', trick: true, hp: 60, speed: 46, dmg: 8, r: 19, xp: 4, push: 0.6, hatch: { into: 'chick', n: 3 }, color: '#C8A4FF', about: 'What is inside? Pop it quickly if you would rather not know.' },
  { id: 'chick', name: 'Space Chick', ai: 'chase', hp: 14, speed: 106, dmg: 7, r: 12, xp: 1, push: 1.4, color: '#7CE8D8', about: 'Just hatched, and already in a hurry. Cheep!' },
];

export type BossMove =
  /** Big leap onto a marked circle. */
  | 'leap'
  /** Calls little helpers. */
  | 'minions'
  /** A ring of slow magic balls with gaps to slip through. */
  | 'rings'
  /** A twirling spray of magic balls. */
  | 'spiral'
  /** Zooms along a marked line, a few times. */
  | 'dash'
  /** Rolls along a marked line and bounces off the edges. */
  | 'roll'
  /** Lobs things onto marked circles. */
  | 'lob';

export interface BossDef {
  id: BossId;
  name: string;
  /** Shown under the name in the boss introduction. */
  title: string;
  hp: number;
  speed: number;
  dmg: number;
  r: number;
  moves: BossMove[];
  minion: EnemyId;
  color: string;
  about: string;
}

export const BOSSES: readonly BossDef[] = [
  { id: 'giantslime', name: 'The Giant Slime', title: 'King of the Boing', hp: 270, speed: 40, dmg: 15, r: 58, moves: ['leap', 'minions', 'leap', 'leap'], minion: 'slime', color: '#6FD65A', about: 'A hundred slimes having one very big cuddle.' },
  { id: 'mushking', name: 'Mushroom King', title: 'Ruler of the Ring', hp: 1260, speed: 34, dmg: 17, r: 60, moves: ['rings', 'minions', 'rings', 'lob'], minion: 'mushling', color: '#F0626A', about: 'Wears a crown on his hat, which is also his head.' },
  { id: 'greatacorn', name: 'The Great Acorn', title: 'He Is Nuts', hp: 3900, speed: 42, dmg: 19, r: 62, moves: ['roll', 'lob', 'minions', 'roll', 'rings'], minion: 'acornling', color: '#C98A48', about: 'One day he will be a mighty oak. Today he just rolls.' },
  { id: 'queenbee', name: 'Queen Bee', title: 'Her Royal Buzzness', hp: 780, speed: 62, dmg: 17, r: 52, moves: ['dash', 'minions', 'dash', 'spiral'], minion: 'bee', color: '#FFCF3A', about: 'Flies first class. Wants all the sugar in Sugarland.' },
  { id: 'gummygoliath', name: 'Gummy Goliath', title: 'The Biggest Bear', hp: 5100, speed: 40, dmg: 20, r: 66, moves: ['leap', 'lob', 'minions', 'leap', 'rings'], minion: 'gummy', color: '#FF5E7E', about: 'Takes nine hours to chew. Nobody has finished.' },
  { id: 'captainpinch', name: 'Captain Pinch', title: 'Scourge of the Sandpit', hp: 960, speed: 58, dmg: 18, r: 58, moves: ['dash', 'lob', 'minions', 'dash', 'rings'], minion: 'shrimp', color: '#F0533E', about: 'Snip snap! He is looking for his buried snacks.' },
  { id: 'grandpuffer', name: 'Grand Puffer', title: 'Full of Hot Water', hp: 6300, speed: 38, dmg: 21, r: 68, moves: ['spiral', 'leap', 'minions', 'rings', 'roll'], minion: 'puffer', color: '#FFD15C', about: 'So puffed up that he cannot see his own tail.' },
  { id: 'cosmicjelly', name: 'Cosmic Jelly', title: 'The Wobble from Beyond', hp: 1200, speed: 48, dmg: 19, r: 60, moves: ['spiral', 'minions', 'rings', 'dash'], minion: 'spaceblob', color: '#7C8BFF', about: 'Travelled a million miles just to wobble at you.' },
  { id: 'grumpymoon', name: 'The Grumpy Moon', title: 'Up Past His Bedtime', hp: 7800, speed: 40, dmg: 22, r: 72, moves: ['roll', 'rings', 'lob', 'minions', 'spiral', 'leap'], minion: 'moonmouse', color: '#E8DDA8', about: 'He shines all night, so please let him nap.' },
];

const ENEMY_BY_ID = new Map(ENEMIES.map((e) => [e.id, e]));
const BOSS_BY_ID = new Map(BOSSES.map((b) => [b.id, b]));
export const enemyById = (id: EnemyId): EnemyDef => ENEMY_BY_ID.get(id)!;
export const bossById = (id: BossId): BossDef => BOSS_BY_ID.get(id)!;
export const isBossId = (id: string): id is BossId => BOSS_BY_ID.has(id as BossId);
export const CREATURE_IDS: readonly CreatureId[] = [...ENEMIES.map((e) => e.id), ...BOSSES.map((b) => b.id)];
