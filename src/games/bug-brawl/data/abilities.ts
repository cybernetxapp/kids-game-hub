/**
 * Every special and defensive ability. Abilities are data: the battle engine knows how to run
 * each `kind` (charge, leap, flurry...), and the numbers here decide how strong, fast and big
 * each one is. A new ability is a new entry here; a new kind of ability is one more case in
 * engine/abilities.ts.
 *
 * Numbers: `power` multiplies the user's attack stat, distances are arena units (the arena is
 * 20 wide and 6 deep), times are seconds.
 */

export type AbilityKind =
  | 'charge' // run forward, bashing the first bug in the way
  | 'leap' // jump onto the opponent and land with a splash
  | 'slam' // hit everything around you
  | 'flurry' // several quick hits in front
  | 'projectile' // fire shots
  | 'cloud' // leave a cloud that slows / harms / blinds opponents and may heal friends
  | 'buff' // boost your stats for a while
  | 'shield' // absorb damage
  | 'heal' // heal now and over time
  | 'summon' // call helper bugs
  | 'trap' // place a trap at the opponent's feet
  | 'counter' // a stance: if hit, dodge it and strike back
  | 'dash'; // dash through the opponent

export type FxStyle =
  | 'horn'
  | 'ball'
  | 'jaw'
  | 'blade'
  | 'petal'
  | 'wind'
  | 'spring'
  | 'sting'
  | 'honey'
  | 'pollen'
  | 'nectar'
  | 'mud'
  | 'ants'
  | 'silk'
  | 'leaf'
  | 'spray'
  | 'mist'
  | 'sand'
  | 'ripple'
  | 'smoke'
  | 'bolt'
  | 'shell'
  | 'flash'
  | 'glow'
  | 'stink';

export interface AbilityDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  kind: AbilityKind;
  fx: FxStyle;
  cooldown: number;
  /** Wind-up before it happens. Opponents show a big warning during it. */
  windup: number;
  power?: number;
  /** Charge/leap/dash distance, projectile/trap range. */
  range?: number;
  /** Area radius (slam, leap landing, cloud, trap). */
  radius?: number;
  /** How long a cloud, buff, shield, trap, stance or summon lasts. */
  duration?: number;
  stun?: number;
  knock?: number;
  /** Fraction of speed removed from slowed bugs (0.4 = 40% slower). */
  slow?: number;
  /** Projectiles, flurry hits, dash repeats, helpers. */
  count?: number;
  /** Projectile spread angle in radians. */
  spread?: number;
  speed?: number;
  /** Shield size as a fraction of max health. */
  shield?: number;
  /** Instant heal as a fraction of max health (heal) or per-second heal for friends (cloud). */
  heal?: number;
  /** Stat multipliers while buffed. */
  buff?: Partial<Record<'atk' | 'def' | 'speed' | 'atkSpeed', number>>;
  /** Also applies to helpers (buff, shield). */
  team?: boolean;
  /** Can't be knocked back while doing it. */
  armor?: boolean;
  /** Blinds opponents in a cloud (their attacks wobble off target). */
  blind?: boolean;
  /** Helper strength, as a fraction of the summoner's health / attack. */
  helperHp?: number;
  helperAtk?: number;
  /** Projectile size. */
  size?: number;
  /** Counter / cloud placed at the target instead of at yourself. */
  atTarget?: boolean;
  /** Projectile leaves a little cloud where it lands. */
  splash?: boolean;
}

const A = (a: AbilityDef) => a;

export const ABILITIES: AbilityDef[] = [
  // ---- Tanks: beetles ---------------------------------------------------------------------
  A({ id: 'ball-roll', name: 'Mud Ball Roll', description: 'Roll a big ball of mud forward, bowling over anything in the way.', icon: 'ball', kind: 'charge', fx: 'ball', cooldown: 6, windup: 0.3, power: 2.4, range: 5, knock: 8, stun: 0.6, armor: true }),
  A({ id: 'ball-lob', name: 'Mud Ball Lob', description: 'Lob a huge mud ball that lands with a splat and makes the opponent dizzy.', icon: 'ball', kind: 'projectile', fx: 'mud', cooldown: 10, windup: 0.45, power: 3.4, range: 8, count: 1, speed: 8, size: 0.6, knock: 6, stun: 1.1, splash: true, radius: 1.3, slow: 0.4, duration: 2.5 }),
  A({ id: 'tough-shell', name: 'Tough Shell', description: 'Harden your shell to soak up damage for a while.', icon: 'shell', kind: 'shield', fx: 'shell', cooldown: 13, windup: 0.15, shield: 0.25, duration: 7, armor: true }),
  A({ id: 'jaw-grapple', name: 'Jaw Grapple', description: 'Rush in, grab the opponent with your giant jaws and flip them over.', icon: 'jaw', kind: 'charge', fx: 'jaw', cooldown: 7, windup: 0.3, power: 2.8, range: 3.5, knock: 9, stun: 1.0, armor: true }),
  A({ id: 'antler-toss', name: 'Antler Sweep', description: 'Swing your antler jaws in a wide circle, knocking back everything nearby.', icon: 'jaw', kind: 'slam', fx: 'jaw', cooldown: 11, windup: 0.5, power: 3.2, radius: 2.6, knock: 9, stun: 0.8 }),
  A({ id: 'iron-shell', name: 'Iron Shell', description: 'Lock your shell like armour: a big shield and no knockback.', icon: 'shell', kind: 'shield', fx: 'shell', cooldown: 14, windup: 0.15, shield: 0.33, duration: 8, armor: true }),
  A({ id: 'horn-charge', name: 'Horn Charge', description: 'Lower your horn and charge across the arena, tossing opponents aside.', icon: 'horn', kind: 'charge', fx: 'horn', cooldown: 6.5, windup: 0.35, power: 2.9, range: 6, knock: 10, stun: 0.8, armor: true }),
  A({ id: 'ground-tremor', name: 'Ground Tremor', description: 'Stomp so hard the ground shakes. Every nearby bug goes dizzy.', icon: 'tremor', kind: 'slam', fx: 'horn', cooldown: 12, windup: 0.6, power: 3.0, radius: 3.4, knock: 6, stun: 1.4 }),
  A({ id: 'titan-charge', name: 'Titan Charge', description: 'An enormous horn charge that nothing can stop.', icon: 'horn', kind: 'charge', fx: 'horn', cooldown: 6.5, windup: 0.35, power: 3.2, range: 6.5, knock: 11, stun: 0.9, armor: true }),
  A({ id: 'pincer-crush', name: 'Pincer Squeeze', description: 'Grab with your long pincer horns and give a mighty squeeze, twice!', icon: 'jaw', kind: 'flurry', fx: 'horn', cooldown: 11, windup: 0.45, power: 2.3, count: 2, range: 1.6, knock: 8, stun: 1.2, armor: true }),

  // ---- Attackers: mantises ----------------------------------------------------------------
  A({ id: 'blade-flurry', name: 'Blade Flurry', description: 'A whirlwind of five lightning-fast claw strikes.', icon: 'blade', kind: 'flurry', fx: 'blade', cooldown: 6, windup: 0.15, power: 0.95, count: 5, range: 1.4, knock: 5, stun: 0.5 }),
  A({ id: 'pounce', name: 'Pounce', description: 'Leap through the air and land right on the opponent.', icon: 'pounce', kind: 'leap', fx: 'blade', cooldown: 8, windup: 0.25, power: 3.0, range: 7, radius: 1.3, knock: 6, stun: 0.6 }),
  A({ id: 'parry', name: 'Parry Stance', description: 'Raise your claws. If you are hit, you dodge it and strike straight back.', icon: 'counter', kind: 'counter', fx: 'blade', cooldown: 9, windup: 0.05, power: 2.6, duration: 1.6, knock: 6, stun: 0.8 }),
  A({ id: 'petal-pounce', name: 'Petal Pounce', description: 'Spring out of a flower and land in a burst of petals.', icon: 'flower', kind: 'leap', fx: 'petal', cooldown: 7, windup: 0.25, power: 2.8, range: 7, radius: 1.6, knock: 5, stun: 0.7 }),
  A({ id: 'flower-disguise', name: 'Flower Disguise', description: 'Pretend to be a flower. Anyone who attacks gets a surprise counter strike.', icon: 'flower', kind: 'counter', fx: 'petal', cooldown: 9, windup: 0.05, power: 2.8, duration: 2.0, knock: 5, stun: 1.0 }),
  A({ id: 'hunting-frenzy', name: 'Hunting Frenzy', description: 'Go super fast! Attack and move much quicker for a while.', icon: 'bolt', kind: 'buff', fx: 'petal', cooldown: 16, windup: 0.2, duration: 6, buff: { atkSpeed: 1.7, speed: 1.3, atk: 1.15 } }),
  A({ id: 'precision-slash', name: 'Precision Slash', description: 'Dash straight through the opponent with one perfect slash.', icon: 'blade', kind: 'dash', fx: 'blade', cooldown: 6.5, windup: 0.3, power: 3.3, range: 5, count: 1, knock: 4, stun: 0.6 }),
  A({ id: 'startle-display', name: 'Startle Display', description: 'Flash your bright front legs. Anyone who attacks is dazzled and hit back.', icon: 'eye', kind: 'counter', fx: 'flash', cooldown: 9, windup: 0.05, power: 2.2, duration: 1.8, knock: 4, stun: 1.6 }),
  A({ id: 'double-strike', name: 'Double Strike', description: 'Two enormous claw strikes in a row.', icon: 'combo', kind: 'flurry', fx: 'blade', cooldown: 10, windup: 0.35, power: 2.9, count: 2, range: 1.6, knock: 7, stun: 0.8 }),

  // ---- Scouts: grasshopper, damselfly, dragonflies ----------------------------------------
  A({ id: 'mega-jump', name: 'Mega Jump', description: 'Spring high into the air and land on the opponent with a bounce.', icon: 'jump', kind: 'leap', fx: 'spring', cooldown: 6, windup: 0.2, power: 2.6, range: 9, radius: 1.7, knock: 6, stun: 0.6 }),
  A({ id: 'kick-volley', name: 'Kick Volley', description: 'Three powerful kicks with your springy back legs.', icon: 'kick', kind: 'flurry', fx: 'spring', cooldown: 10, windup: 0.25, power: 1.7, count: 3, range: 1.5, knock: 9, stun: 0.6 }),
  A({ id: 'lightning-reflexes', name: 'Lightning Reflexes', description: 'Super-fast reactions: zoom around and shrug off stuns for a while.', icon: 'bolt', kind: 'buff', fx: 'bolt', cooldown: 13, windup: 0.1, duration: 5, buff: { speed: 1.45, atkSpeed: 1.35, def: 1.3 }, armor: true }),
  A({ id: 'wind-dash', name: 'Wind Dash', description: 'Zip straight through the opponent on a gust of wind.', icon: 'wind', kind: 'dash', fx: 'wind', cooldown: 5, windup: 0.15, power: 2.2, range: 5.5, count: 1, knock: 3, stun: 0.4 }),
  A({ id: 'wing-gust', name: 'Wing Gust', description: 'Beat your wings to blow a gust that pushes opponents far away.', icon: 'gust', kind: 'projectile', fx: 'wind', cooldown: 9, windup: 0.3, power: 1.8, range: 7, count: 1, speed: 10, size: 1.2, knock: 12, stun: 0.6 }),
  A({ id: 'aerial-dive', name: 'Aerial Dive', description: 'Fly up high, then dive straight down onto the opponent.', icon: 'dive', kind: 'leap', fx: 'wind', cooldown: 7, windup: 0.3, power: 3.1, range: 10, radius: 1.5, knock: 7, stun: 0.8 }),
  A({ id: 'sky-strike', name: 'Sky Strike', description: 'Three dashes in a row, zig-zagging through the opponent.', icon: 'wind', kind: 'dash', fx: 'bolt', cooldown: 11, windup: 0.25, power: 1.7, range: 4.5, count: 3, knock: 3, stun: 0.3 }),

  // ---- Supports: bees ---------------------------------------------------------------------
  A({ id: 'rapid-sting', name: 'Rapid Sting', description: 'Four speedy stings in a row.', icon: 'sting', kind: 'flurry', fx: 'sting', cooldown: 5.5, windup: 0.15, power: 1.05, count: 4, range: 1.3, knock: 4, stun: 0.4 }),
  A({ id: 'honey-shield', name: 'Honey Shield', description: 'Wrap yourself and your helpers in a sticky, protective honey bubble.', icon: 'honey', kind: 'shield', fx: 'honey', cooldown: 12, windup: 0.15, shield: 0.3, duration: 8, team: true }),
  A({ id: 'healing-nectar', name: 'Healing Nectar', description: 'Sip sweet nectar to heal a big chunk of health.', icon: 'nectar', kind: 'heal', fx: 'nectar', cooldown: 15, windup: 0.3, heal: 0.3, duration: 4, buff: { speed: 1.2 } }),
  A({ id: 'pollen-burst', name: 'Pollen Burst', description: 'Burst into a cloud of pollen that slows opponents and heals you.', icon: 'pollen', kind: 'cloud', fx: 'pollen', cooldown: 8, windup: 0.3, power: 0.6, radius: 2.4, duration: 4, slow: 0.4, heal: 0.025 }),
  A({ id: 'fuzzy-cushion', name: 'Fuzzy Cushion', description: 'Fluff up your fuzz into a soft cushion that absorbs hits.', icon: 'shield', kind: 'shield', fx: 'pollen', cooldown: 12, windup: 0.15, shield: 0.34, duration: 8, team: true }),
  A({ id: 'buzz-boost', name: 'Buzz Boost', description: 'A loud happy buzz that makes you and your helpers stronger and faster.', icon: 'buzz', kind: 'buff', fx: 'pollen', cooldown: 15, windup: 0.3, duration: 7, buff: { atk: 1.35, speed: 1.25, atkSpeed: 1.25 }, team: true }),
  A({ id: 'mud-pellet', name: 'Mud Pellets', description: 'Flick three sticky mud pellets that slow the opponent down.', icon: 'mud', kind: 'projectile', fx: 'mud', cooldown: 5.5, windup: 0.2, power: 1.0, range: 7, count: 3, spread: 0.25, speed: 11, size: 0.25, knock: 2, stun: 0.15, splash: true, radius: 0.9, slow: 0.35, duration: 2 }),
  A({ id: 'mud-nest', name: 'Mud Nest', description: 'Build a cosy mud nest around yourself: a shield that also heals.', icon: 'nest', kind: 'heal', fx: 'mud', cooldown: 15, windup: 0.3, heal: 0.18, duration: 5, shield: 0.18 }),

  // ---- Tacticians: ants -------------------------------------------------------------------
  A({ id: 'call-reinforcements', name: 'Call Reinforcements', description: 'Call two little helper ants to join the fight.', icon: 'ants', kind: 'summon', fx: 'ants', cooldown: 11, windup: 0.4, count: 2, duration: 14, helperHp: 0.14, helperAtk: 0.4 }),
  A({ id: 'defensive-formation', name: 'Defensive Formation', description: 'Everyone huddles up: you and your helpers get tougher and shielded.', icon: 'formation', kind: 'shield', fx: 'leaf', cooldown: 13, windup: 0.2, shield: 0.24, duration: 7, team: true, buff: { def: 1.4 } }),
  A({ id: 'coordinated-assault', name: 'Coordinated Assault', description: 'Call one more helper and the whole team charges in, much stronger.', icon: 'combo', kind: 'summon', fx: 'ants', cooldown: 15, windup: 0.4, count: 1, duration: 12, helperHp: 0.14, helperAtk: 0.45, buff: { atk: 1.35, atkSpeed: 1.3 }, team: true }),
  A({ id: 'silk-trap', name: 'Silk Trap', description: 'Throw a sticky silk trap at the opponent\'s feet. They get stuck for a moment.', icon: 'trap', kind: 'trap', fx: 'silk', cooldown: 7, windup: 0.25, power: 1.6, range: 8, radius: 1.0, duration: 8, stun: 1.6 }),
  A({ id: 'weaver-squad', name: 'Leaf Squad', description: 'Call three weaver ants who stitch leaves and help fight.', icon: 'ants', kind: 'summon', fx: 'leaf', cooldown: 13, windup: 0.4, count: 3, duration: 14, helperHp: 0.11, helperAtk: 0.33 }),
  A({ id: 'jaw-snap', name: 'Jaw Snap', description: 'Lunge forward with a giant bite that leaves the opponent dizzy.', icon: 'jaw', kind: 'charge', fx: 'jaw', cooldown: 6, windup: 0.25, power: 2.6, range: 3.2, knock: 5, stun: 1.3 }),
  A({ id: 'strength-boost', name: 'Strength Boost', description: 'Power up! Hit harder and take less damage for a while.', icon: 'power', kind: 'buff', fx: 'glow', cooldown: 13, windup: 0.2, duration: 7, buff: { atk: 1.35, def: 1.45 } }),
  A({ id: 'coordinated-strike', name: 'Coordinated Strike', description: 'Call two helpers and give everyone a burst of speed and strength.', icon: 'combo', kind: 'summon', fx: 'ants', cooldown: 14, windup: 0.4, count: 2, duration: 12, helperHp: 0.12, helperAtk: 0.45, buff: { atk: 1.3, speed: 1.3 }, team: true }),

  // ---- Specialists: bombardier, tiger and whirligig beetles --------------------------------
  A({ id: 'burst-spray', name: 'Burst Spray', description: 'Pop! Fire three colourful bursts of spray.', icon: 'spray', kind: 'projectile', fx: 'spray', cooldown: 5, windup: 0.2, power: 1.25, range: 8, count: 3, spread: 0.22, speed: 13, size: 0.3, knock: 3, stun: 0.25 }),
  A({ id: 'chemical-counter', name: 'Chemical Counter', description: 'Get ready: if anyone attacks, they get a face full of harmless colourful foam.', icon: 'counter', kind: 'counter', fx: 'spray', cooldown: 9, windup: 0.05, power: 2.4, duration: 1.8, knock: 8, stun: 1.0 }),
  A({ id: 'colour-mist', name: 'Colour Mist', description: 'A big rainbow mist on the opponent that slows them and keeps fizzing.', icon: 'mist', kind: 'cloud', fx: 'mist', cooldown: 10, windup: 0.35, power: 1.0, radius: 2.4, duration: 5, slow: 0.5, atTarget: true, range: 9 }),
  A({ id: 'sand-kick', name: 'Sand Kick', description: 'Kick up a spray of sand that makes the opponent\'s eyes water.', icon: 'sand', kind: 'projectile', fx: 'sand', cooldown: 5, windup: 0.15, power: 1.0, range: 6, count: 5, spread: 0.4, speed: 12, size: 0.22, knock: 2, stun: 0.15, splash: true, radius: 1.3, blind: true, duration: 2.5, slow: 0.15 }),
  A({ id: 'sprint-away', name: 'Sprint & Strike', description: 'Sprint away at top speed. If anyone follows, you counterattack.', icon: 'dash', kind: 'counter', fx: 'sand', cooldown: 9, windup: 0.05, power: 2.4, duration: 2.0, knock: 6, stun: 0.8, buff: { speed: 1.6 } }),
  A({ id: 'speed-strike', name: 'Speed Strike', description: 'Tiger beetles are super sprinters! Dash back and forth through the opponent.', icon: 'bolt', kind: 'dash', fx: 'sand', cooldown: 10, windup: 0.3, power: 1.9, range: 5, count: 3, knock: 3, stun: 0.3 }),
  A({ id: 'ripple-ring', name: 'Ripple Ring', description: 'Spin so fast that a ripple rings out, pushing everyone away.', icon: 'ring', kind: 'slam', fx: 'ripple', cooldown: 6.5, windup: 0.3, power: 1.9, radius: 3.0, knock: 9, stun: 0.4 }),
  A({ id: 'smoke-screen', name: 'Smoke Screen', description: 'Puff out a smelly cloud. Opponents inside can\'t aim, and you zoom away.', icon: 'smoke', kind: 'cloud', fx: 'smoke', cooldown: 11, windup: 0.15, power: 0.3, radius: 2.6, duration: 5, slow: 0.25, blind: true, buff: { speed: 1.4 } }),
  A({ id: 'spin-burst', name: 'Spin Burst', description: 'Whirl round and round, firing bubbles in every direction.', icon: 'spin', kind: 'projectile', fx: 'ripple', cooldown: 10, windup: 0.4, power: 1.15, range: 7, count: 8, spread: Math.PI * 2, speed: 9, size: 0.3, knock: 4, stun: 0.3 }),

  // ---- Opponent-only abilities -----------------------------------------------------------
  A({ id: 'stink-puff', name: 'Stink Puff', description: 'A smelly (but harmless) cloud that slows you down.', icon: 'smoke', kind: 'cloud', fx: 'stink', cooldown: 8, windup: 0.5, power: 0.5, radius: 1.8, duration: 4, slow: 0.35, atTarget: true, range: 6 }),
  A({ id: 'spot-shell', name: 'Spotty Shell', description: 'Tuck into a round shell and wait.', icon: 'shell', kind: 'shield', fx: 'shell', cooldown: 12, windup: 0.3, shield: 0.2, duration: 5, armor: true }),
  A({ id: 'cricket-hop', name: 'Cricket Hop', description: 'A big jump onto you.', icon: 'jump', kind: 'leap', fx: 'spring', cooldown: 6, windup: 0.5, power: 1.8, range: 6, radius: 1.2, knock: 4, stun: 0.4 }),
  A({ id: 'ant-bite', name: 'Ant Bite', description: 'A rushing little bite.', icon: 'jaw', kind: 'charge', fx: 'jaw', cooldown: 5, windup: 0.5, power: 1.6, range: 3, knock: 4, stun: 0.3 }),
  A({ id: 'wasp-dive', name: 'Wasp Dive', description: 'A buzzing dive attack.', icon: 'dive', kind: 'leap', fx: 'sting', cooldown: 6, windup: 0.55, power: 2.2, range: 8, radius: 1.2, knock: 5, stun: 0.4 }),
  A({ id: 'click-flip', name: 'Click Flip', description: 'CLICK! Flips into the air and lands on you.', icon: 'jump', kind: 'leap', fx: 'spring', cooldown: 6, windup: 0.5, power: 2.0, range: 7, radius: 1.3, knock: 5, stun: 0.5 }),
  A({ id: 'snout-poke', name: 'Snout Poke', description: 'Three pokes with a long snout.', icon: 'jaw', kind: 'flurry', fx: 'jaw', cooldown: 7, windup: 0.5, power: 1.2, count: 3, range: 1.4, knock: 4, stun: 0.3 }),
  A({ id: 'firefly-flash', name: 'Firefly Flash', description: 'Glowing light bolts.', icon: 'glow', kind: 'projectile', fx: 'glow', cooldown: 5, windup: 0.5, power: 1.3, range: 9, count: 3, spread: 0.3, speed: 9, size: 0.3, knock: 3, stun: 0.3 }),
  A({ id: 'chafer-charge', name: 'Chafer Charge', description: 'A heavy, rumbling charge.', icon: 'horn', kind: 'charge', fx: 'horn', cooldown: 7, windup: 0.7, power: 2.4, range: 6, knock: 7, stun: 0.6, armor: true }),
  A({ id: 'leaf-hide', name: 'Leaf Hide', description: 'Hides like a leaf, then strikes back.', icon: 'leaf', kind: 'counter', fx: 'leaf', cooldown: 9, windup: 0.3, power: 2.0, duration: 1.8, knock: 5, stun: 0.6 }),
  A({ id: 'royal-slam', name: 'Stomp', description: 'A big stomp.', icon: 'tremor', kind: 'slam', fx: 'horn', cooldown: 9, windup: 0.8, power: 2.6, radius: 3, knock: 6, stun: 0.8 }),
  A({ id: 'hornet-volley', name: 'Hornet Volley', description: 'Fires stinger darts.', icon: 'sting', kind: 'projectile', fx: 'sting', cooldown: 6, windup: 0.6, power: 1.3, range: 10, count: 5, spread: 0.5, speed: 10, size: 0.25, knock: 3, stun: 0.25 }),
  A({ id: 'hornet-dive', name: 'Crimson Dive', description: 'A fiery-red dive from high above.', icon: 'dive', kind: 'leap', fx: 'sting', cooldown: 7, windup: 0.8, power: 3.0, range: 12, radius: 2.0, knock: 8, stun: 0.8 }),
  A({ id: 'giant-gust', name: 'Giant Gust', description: 'A wind wall from huge wings.', icon: 'gust', kind: 'projectile', fx: 'wind', cooldown: 8, windup: 0.8, power: 1.8, range: 14, count: 3, spread: 0.6, speed: 9, size: 1.3, knock: 10, stun: 0.5 }),
  A({ id: 'storm-dash', name: 'Storm Dash', description: 'Three lightning dashes across the arena.', icon: 'wind', kind: 'dash', fx: 'bolt', cooldown: 9, windup: 0.9, power: 2.0, range: 9, count: 3, knock: 5, stun: 0.4 }),
  A({ id: 'ancient-quake', name: 'Ancient Quake', description: 'An earth-shaking stomp across the whole hollow.', icon: 'tremor', kind: 'slam', fx: 'horn', cooldown: 10, windup: 1.0, power: 2.7, radius: 4.0, knock: 9, stun: 1.0 }),
  A({ id: 'ancient-charge', name: 'Ancient Charge', description: 'A thundering horn charge.', icon: 'horn', kind: 'charge', fx: 'horn', cooldown: 6, windup: 0.9, power: 3.0, range: 12, knock: 12, stun: 0.9, armor: true }),
  A({ id: 'boss-guard', name: 'Champion Guard', description: 'A tough champion shield.', icon: 'shell', kind: 'shield', fx: 'shell', cooldown: 16, windup: 0.5, shield: 0.12, duration: 6, armor: true }),
  A({ id: 'army-call', name: 'March!', description: 'Calls a column of soldier ants.', icon: 'ants', kind: 'summon', fx: 'ants', cooldown: 13, windup: 0.8, count: 2, duration: 14, helperHp: 0.12, helperAtk: 0.35 }),
  A({ id: 'wasp-call', name: 'Wasp Call', description: 'Calls two wasp friends.', icon: 'sting', kind: 'summon', fx: 'sting', cooldown: 14, windup: 0.9, count: 2, duration: 12, helperHp: 0.07, helperAtk: 0.3 }),
  A({ id: 'nectar-sip', name: 'Nectar Sip', description: 'Heals itself.', icon: 'nectar', kind: 'heal', fx: 'nectar', cooldown: 14, windup: 0.6, heal: 0.18, duration: 3 }),
  A({ id: 'jewel-beam', name: 'Jewel Shine', description: 'Shiny beams of reflected light.', icon: 'glow', kind: 'projectile', fx: 'glow', cooldown: 5, windup: 0.6, power: 1.5, range: 11, count: 4, spread: 0.35, speed: 11, size: 0.3, knock: 3, stun: 0.3 }),
];

export const ABILITY_BY_ID = new Map(ABILITIES.map((a) => [a.id, a]));
export function abilityById(id: string): AbilityDef {
  const a = ABILITY_BY_ID.get(id);
  if (!a) throw new Error(`Unknown ability ${id}`);
  return a;
}
