/**
 * The championship: nine tiers of battles. Battles in a tier unlock one after another; beating
 * the last battle of a tier (its champion, from tier 2 on) opens the next tier.
 *
 * A battle has one or more waves. Each wave is a list of opponents that fight together.
 */

export interface Foe {
  opp: string;
  level: number;
}

export interface BattleDef {
  id: string;
  tier: number;
  name: string;
  arena: string;
  waves: Foe[][];
  /** Shown before the fight: what this battle teaches or why it's special. */
  hint?: string;
  boss?: boolean;
}

export interface TierDef {
  tier: number;
  name: string;
  subtitle: string;
  color: string;
  /** What finishing the previous tier gives you (shown on the map). */
  unlocks: string[];
}

export const TIERS: TierDef[] = [
  { tier: 1, name: 'Backyard Rookie', subtitle: 'Learn to fight in the garden', color: '#5FAE40', unlocks: ['Backyard Garden'] },
  { tier: 2, name: 'Garden Fighter', subtitle: 'Tougher bugs and your first champion', color: '#E8A030', unlocks: ['Forest Floor', 'Honeybee'] },
  { tier: 3, name: 'Forest Challenger', subtitle: 'Teams of opponents in the forest', color: '#8A6A3E', unlocks: ['Azure Damselfly', 'New cosmetics'] },
  { tier: 4, name: 'Meadow Elite', subtitle: 'Flyers and sprayers in the meadow', color: '#E86AA8', unlocks: ['Flower Meadow', 'New cosmetics'] },
  { tier: 5, name: 'Jungle Champion', subtitle: 'Elite bugs and giant bosses', color: '#2EA84A', unlocks: ['Jungle Clearing', 'Bulldog Ant'] },
  { tier: 6, name: 'Ultimate Bug Champion', subtitle: 'The strongest insects of all', color: '#7A5ADF', unlocks: ['Ancient Hollow', "Devil's Flower Mantis"] },
  { tier: 7, name: 'Pond Explorer', subtitle: 'Splashy battles on a giant lily pad', color: '#2FA8C8', unlocks: ['Lily Pond', 'Pond Skater'] },
  { tier: 8, name: 'Dune Ranger', subtitle: 'Speedy bugs and slippery sand', color: '#E8964A', unlocks: ['Sunny Dunes', 'New cosmetics'] },
  { tier: 9, name: 'Moonlight Legend', subtitle: 'The garden again, after dark', color: '#5A6AD8', unlocks: ['Moonlit Garden', 'Luna Moth'] },
];

const f = (opp: string, level: number): Foe => ({ opp, level });

export const BATTLES: BattleDef[] = [
  // Tier 1
  { id: 't1-1', tier: 1, name: 'First Steps', arena: 'garden', waves: [[f('garden-ant', 1)]], hint: 'Move with the stick, tap the big button to attack. Three hits in a row make a combo!' },
  { id: 't1-2', tier: 1, name: 'Spotty Surprise', arena: 'garden', waves: [[f('ladybird', 2)]], hint: 'Ladybirds hide in their shell. Wait for them to come out, or hold attack for a heavy hit!' },
  { id: 't1-3', tier: 1, name: 'Hop to It', arena: 'garden', waves: [[f('field-cricket', 2)]], hint: 'Crickets jump about. When you see the warning circle, dodge!' },
  { id: 't1-4', tier: 1, name: 'Ant Patrol', arena: 'garden', waves: [[f('garden-ant', 3), f('garden-ant', 2)]], hint: 'Two at once! Keep moving so they can\'t surround you.' },
  { id: 't1-5', tier: 1, name: 'Smelly Situation', arena: 'garden', waves: [[f('shield-bug', 3)]], hint: 'Step out of the smelly clouds. They slow you down.' },
  { id: 't1-6', tier: 1, name: 'Chafer Charge', arena: 'garden', waves: [[f('garden-chafer', 4)]], hint: 'Chafers charge in a straight line. Step aside, then strike!' },
  // Tier 2
  { id: 't2-1', tier: 2, name: 'Buzz Off', arena: 'garden', waves: [[f('common-wasp', 5)]], hint: 'Wasps dive from the air. Watch for the shadow!' },
  { id: 't2-2', tier: 2, name: 'Click Clack', arena: 'forest', waves: [[f('click-beetle', 5)]], hint: 'Bounce on the mushrooms to fly over attacks!' },
  { id: 't2-3', tier: 2, name: 'Snout Showdown', arena: 'forest', waves: [[f('acorn-weevil', 6)]] },
  { id: 't2-4', tier: 2, name: 'Garden Gang', arena: 'garden', waves: [[f('ladybird', 6), f('field-cricket', 6)]] },
  { id: 't2-5', tier: 2, name: 'Champion: The Great Stag Beetle', arena: 'garden', waves: [[f('great-stag', 8)]], boss: true, hint: 'Champions are huge! When the ground glows red, get out of the way.' },
  // Tier 3
  { id: 't3-1', tier: 3, name: 'Light Show', arena: 'forest', waves: [[f('firefly', 9)]] },
  { id: 't3-2', tier: 3, name: 'May Bug Mayhem', arena: 'forest', waves: [[f('cockchafer', 10)]] },
  { id: 't3-3', tier: 3, name: 'Ant Army', arena: 'forest', waves: [[f('wood-ant', 11)]], hint: 'The sergeant calls helpers. Knock out the sergeant to win!' },
  { id: 't3-4', tier: 3, name: 'Leaf Me Alone', arena: 'forest', waves: [[f('katydid', 11)]] },
  { id: 't3-5', tier: 3, name: 'Forest Patrol', arena: 'forest', waves: [[f('firefly', 12), f('click-beetle', 11)]] },
  { id: 't3-6', tier: 3, name: 'Champion: The Garden Mantis', arena: 'forest', waves: [[f('garden-mantis', 13)]], boss: true },
  // Tier 4
  { id: 't4-1', tier: 4, name: 'Darting Duel', arena: 'meadow', waves: [[f('common-darter', 14)]] },
  { id: 't4-2', tier: 4, name: 'Bumble Rumble', arena: 'meadow', waves: [[f('red-tailed-bumblebee', 15)]], hint: 'This bee heals itself. Use your strongest specials together!' },
  { id: 't4-3', tier: 4, name: 'Paper Cut', arena: 'meadow', waves: [[f('paper-wasp', 16)]] },
  { id: 't4-4', tier: 4, name: 'Shiny Shooter', arena: 'meadow', waves: [[f('rose-chafer', 16)]] },
  { id: 't4-5', tier: 4, name: 'Sky Squadron', arena: 'meadow', waves: [[f('common-darter', 17), f('paper-wasp', 16)]] },
  { id: 't4-6', tier: 4, name: 'Champion: The Crimson Hornet', arena: 'meadow', waves: [[f('crimson-hornet', 19)]], boss: true },
  // Tier 5
  { id: 't5-1', tier: 5, name: 'Spooky Leaf', arena: 'jungle', waves: [[f('ghost-mantis', 20)]] },
  { id: 't5-2', tier: 5, name: 'March of the Army', arena: 'jungle', waves: [[f('army-ant', 21)]] },
  { id: 't5-3', tier: 5, name: 'Whirlybird', arena: 'jungle', waves: [[f('helicopter-damselfly', 22)]] },
  { id: 't5-4', tier: 5, name: 'Heavyweight', arena: 'jungle', waves: [[f('goliath-beetle', 23)]] },
  { id: 't5-5', tier: 5, name: 'Jungle Rumble', arena: 'jungle', waves: [[f('ghost-mantis', 23), f('army-ant', 22)]] },
  { id: 't5-6', tier: 5, name: 'Champion: The Giant Dragonfly', arena: 'jungle', waves: [[f('giant-dragonfly', 25)]], boss: true },
  // Tier 6
  { id: 't6-1', tier: 6, name: 'Dazzle', arena: 'hollow', waves: [[f('jewel-beetle', 26)]] },
  { id: 't6-2', tier: 6, name: 'Spiky Kicks', arena: 'hollow', waves: [[f('giant-weta', 27)]] },
  { id: 't6-3', tier: 6, name: 'Three Horns', arena: 'hollow', waves: [[f('atlas-beetle', 28)]] },
  { id: 't6-4', tier: 6, name: 'Titanic', arena: 'hollow', waves: [[f('titan-beetle', 29)]] },
  { id: 't6-5', tier: 6, name: 'Champion Tournament', arena: 'hollow', waves: [[f('jewel-beetle', 27)], [f('giant-weta', 27)], [f('atlas-beetle', 28)]], hint: 'Three rounds in a row! You get some health back between rounds.' },
  { id: 't6-6', tier: 6, name: 'Legend: The Ancient Rhinoceros Beetle', arena: 'hollow', waves: [[f('ancient-rhino', 30)]], boss: true, hint: 'The guardian of the hollow. It has three phases. Watch for the warnings and never give up!' },
  // Tier 7
  { id: 't7-1', tier: 7, name: 'Row Your Boat', arena: 'pond', waves: [[f('water-boatman', 30)]], hint: 'Ripples roll along in a straight line. Step up or down to let them pass!' },
  { id: 't7-2', tier: 7, name: 'Pond Patrol', arena: 'pond', waves: [[f('broad-chaser', 31)]] },
  { id: 't7-3', tier: 7, name: 'Deep Breath', arena: 'pond', waves: [[f('diving-beetle', 32)]], hint: 'The diving beetle charges like a torpedo. Step aside, then strike!' },
  { id: 't7-4', tier: 7, name: 'Splash Club', arena: 'pond', waves: [[f('water-boatman', 31), f('broad-chaser', 30)]] },
  { id: 't7-5', tier: 7, name: 'Champion: The Giant Water Bug', arena: 'pond', waves: [[f('water-bug', 33)]], boss: true, hint: 'Big waves roll right across the pad. Move out of the glowing lane, or dodge through them!' },
  // Tier 8
  { id: 't8-1', tier: 8, name: 'Long Jump', arena: 'dunes', waves: [[f('desert-locust', 33)]] },
  { id: 't8-2', tier: 8, name: 'Sweeping Up', arena: 'dunes', waves: [[f('sand-wasp', 34)]] },
  { id: 't8-3', tier: 8, name: 'Slip and Slide', arena: 'dunes', waves: [[f('fog-beetle', 34)]], hint: 'Sliding sand pulls you to the middle. Steer around it, or dodge out!' },
  { id: 't8-4', tier: 8, name: 'Silver Sprint', arena: 'dunes', waves: [[f('silver-ant', 35)]] },
  { id: 't8-5', tier: 8, name: 'Desert Dash', arena: 'dunes', waves: [[f('desert-locust', 34), f('sand-wasp', 33)]] },
  { id: 't8-6', tier: 8, name: 'Champion: The Antlion', arena: 'dunes', waves: [[f('antlion', 36)]], boss: true, hint: 'Keep away from the bottom of the sand pits. That is where the jaws are!' },
  // Tier 9
  { id: 't9-1', tier: 9, name: 'Night Light', arena: 'moon', waves: [[f('glow-worm', 36)]], hint: 'Sleepy dust makes you slow and dizzy. Dodge when the glow-worm lights up!' },
  { id: 't9-2', tier: 9, name: 'Midnight Song', arena: 'moon', waves: [[f('green-bush-cricket', 37)]], hint: 'When the big ring grows, get outside it before the song blasts out!' },
  { id: 't9-3', tier: 9, name: 'Purple Prowler', arena: 'moon', waves: [[f('violet-ground-beetle', 37)]] },
  { id: 't9-4', tier: 9, name: 'Moonlit Duel', arena: 'moon', waves: [[f('giant-mantis', 38)]] },
  { id: 't9-5', tier: 9, name: 'Midnight Tournament', arena: 'moon', waves: [[f('glow-worm', 37)], [f('green-bush-cricket', 37)], [f('giant-mantis', 38)]], hint: 'Three rounds in a row! You get some health back between rounds.' },
  { id: 't9-6', tier: 9, name: 'Legend: The Atlas Moth', arena: 'moon', waves: [[f('atlas-moth', 40)]], boss: true, hint: 'The last champion of all. Those snakes are only wingtips... but they can still surprise you!' },
];

export const BATTLE_BY_ID = new Map(BATTLES.map((b) => [b.id, b]));
export const battlesInTier = (tier: number) => BATTLES.filter((b) => b.tier === tier);
export const MAX_TIER = TIERS.length;

/** The level we suggest for a battle: the strongest opponent's level. */
export function recommendedLevel(b: BattleDef): number {
  return Math.max(...b.waves.flat().map((w) => w.level));
}
