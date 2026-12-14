import type { ElementId, HabitatType } from './elements';
import type { Stage } from './dragons';
import type { IslandId, Reward } from './islands';
import type { FoodId } from './resources';

/**
 * The quest book. Quests unlock in order and up to three are shown at once, so there is
 * always something to do without a wall of tasks. No daily quests, streaks or timers.
 */

export type Goal =
  | { type: 'hatch'; count: number }
  | { type: 'restore'; site: string; island?: IslandId; level?: number }
  | { type: 'clear'; site: string; island?: IslandId }
  | { type: 'habitats'; count: number; habitat?: HabitatType }
  | { type: 'habitatLevel'; level: number }
  | { type: 'assign'; count: number }
  | { type: 'feed'; count: number }
  | { type: 'care'; count: number }
  | { type: 'collect'; count: number }
  | { type: 'harvest'; count: number; food?: FoodId }
  | { type: 'grow'; stage: Stage; count?: number }
  | { type: 'dragons'; count: number }
  | { type: 'species'; count: number }
  | { type: 'element'; element: ElementId }
  | { type: 'decor'; count: number }
  | { type: 'explore'; count: number }
  | { type: 'island'; island: IslandId }
  | { type: 'craft'; count: number }
  | { type: 'findEgg'; count: number }
  | { type: 'wishes'; count: number };

export interface QuestDef {
  id: string;
  title: string;
  /** Short hint shown under the title. */
  hint: string;
  goal: Goal;
  reward: Reward;
  /** Which island this quest happens on (the "Go there" button travels/pans to it). */
  island?: IslandId;
  /** A site the camera can jump to. */
  focus?: string;
}

export const QUESTS: readonly QuestDef[] = [
  { id: 'hatch1', title: 'Hatch the mystery egg', hint: 'Tap the glowing egg in the Old Nest.', goal: { type: 'hatch', count: 1 }, reward: { bag: { gold: 30 } }, focus: 'oldnest' },
  { id: 'habitat1', title: 'Build a Fire Habitat', hint: 'Tap an empty plot and choose Fire.', goal: { type: 'habitats', count: 1, habitat: 'fire' }, reward: { bag: { wood: 20, stone: 10 } }, focus: 'plotA' },
  { id: 'assign1', title: 'Move your dragon in', hint: 'Tap the habitat, then tap Add dragon.', goal: { type: 'assign', count: 1 }, reward: { bag: { gold: 30 } } },
  { id: 'feed1', title: 'Feed your dragon', hint: 'Tap your dragon and choose Feed.', goal: { type: 'feed', count: 1 }, reward: { bag: { dragonberry: 6 } } },
  { id: 'grow1', title: 'Help a dragon grow up', hint: 'Feed and pet your baby. Young dragons can help you!', goal: { type: 'grow', stage: 1 }, reward: { bag: { gold: 50, crystals: 5 } } },
  { id: 'rubble', title: 'Clear the fallen rubble', hint: 'A young dragon is strong enough to help.', goal: { type: 'clear', site: 'rubble' }, reward: { bag: { gold: 40 } }, focus: 'rubble' },
  { id: 'collect1', title: 'Collect gold from a habitat', hint: 'Tap a habitat when its coin bubble appears.', goal: { type: 'collect', count: 1 }, reward: { bag: { gold: 30 } } },
  { id: 'hatchery', title: 'Restore the Old Hatchery', hint: 'Tap the Hatchery and choose Restore.', goal: { type: 'restore', site: 'hatchery' }, reward: { eggs: [{ element: 'earth' }], bag: { gold: 20 } }, focus: 'hatchery' },
  { id: 'hatch2', title: 'Hatch a new egg', hint: 'Put an egg in the Hatchery nest and warm it.', goal: { type: 'hatch', count: 2 }, reward: { bag: { gold: 50, wood: 20 } }, focus: 'hatchery' },
  { id: 'farm', title: 'Restore the Dragon Farm', hint: 'The farm is in the Castle Meadow.', goal: { type: 'restore', site: 'farm' }, reward: { bag: { sunfruit: 5, gold: 30 } }, focus: 'farm' },
  { id: 'harvest1', title: 'Grow some Dragonberries', hint: 'Plant seeds on the farm, then pick them.', goal: { type: 'harvest', count: 1, food: 'dragonberry' }, reward: { bag: { gold: 40 } }, focus: 'farm' },
  { id: 'wish1', title: 'Grant a dragon’s wish', hint: 'Tap a dragon with a thought bubble.', goal: { type: 'wishes', count: 1 }, reward: { bag: { gold: 40, dragonberry: 5 } } },
  { id: 'storage', title: 'Fix the Storehouse', hint: 'Store more wood, stone and food.', goal: { type: 'restore', site: 'storage' }, reward: { bag: { wood: 30, stone: 20 } }, focus: 'storage' },
  { id: 'nest2', title: 'Tidy the forgotten nest', hint: 'There’s an old nest near the farm.', goal: { type: 'restore', site: 'nest2' }, reward: { bag: { gold: 30 } }, focus: 'nest2' },
  { id: 'habitat2', title: 'Build 3 habitats', hint: 'Every element needs its own habitat.', goal: { type: 'habitats', count: 3 }, reward: { bag: { gold: 60, stone: 20 } } },
  { id: 'vines', title: 'Clear the thorny vines', hint: 'A Fire dragon can burn them away.', goal: { type: 'clear', site: 'vines' }, reward: { bag: { gold: 40 } }, focus: 'vines' },
  { id: 'workshop', title: 'Repair the Workshop', hint: 'It’s in the Whispering Forest.', goal: { type: 'restore', site: 'workshop' }, reward: { bag: { crystals: 10, gold: 40 } }, focus: 'workshop' },
  { id: 'castle1', title: 'Restore the Dragon Castle', hint: 'The castle is the heart of the island.', goal: { type: 'restore', site: 'castle' }, reward: { bag: { gold: 100 }, eggs: [{ element: 'air' }], decor: ['pumpkin'] }, focus: 'castle' },
  { id: 'decor', title: 'Decorate your island', hint: 'Tap Decorate and place 3 things.', goal: { type: 'decor', count: 3 }, reward: { bag: { gold: 50 } } },
  { id: 'findegg', title: 'Look for a new egg', hint: 'Tap the Hatchery and choose Find an egg.', goal: { type: 'findEgg', count: 1 }, reward: { bag: { dragonberry: 8, gold: 30 } }, focus: 'hatchery' },
  { id: 'bridge', title: 'Repair the old bridge', hint: 'The lagoon is waiting on the other side.', goal: { type: 'clear', site: 'bridge' }, reward: { bag: { gold: 60 } }, focus: 'bridge' },
  { id: 'dragons5', title: 'Have 5 dragons', hint: 'Hatch more eggs!', goal: { type: 'dragons', count: 5 }, reward: { bag: { gold: 80, crystals: 5 } } },
  { id: 'craft', title: 'Make something at the Workshop', hint: 'Tap the Workshop and pick a recipe.', goal: { type: 'craft', count: 1 }, reward: { bag: { gold: 40 } }, focus: 'workshop' },
  { id: 'adult', title: 'Raise a dragon to an adult', hint: 'Adults make more for the island.', goal: { type: 'grow', stage: 2 }, reward: { bag: { gold: 100, crystals: 10 } } },
  { id: 'cave1', title: 'Explore a cave', hint: 'Caves need a dragon with the right element.', goal: { type: 'explore', count: 1 }, reward: { bag: { gold: 60 } } },
  { id: 'wish5', title: 'Grant 5 wishes', hint: 'Dragons think of new wishes as you play.', goal: { type: 'wishes', count: 5 }, reward: { bag: { gold: 80, crystals: 10 } } },
  { id: 'library', title: 'Restore the Ancient Library', hint: 'Learn where every dragon is found.', goal: { type: 'restore', site: 'library' }, reward: { bag: { crystals: 10, gold: 40 } }, focus: 'library' },
  { id: 'upgrade', title: 'Upgrade a habitat', hint: 'Bigger habitats hold more dragons.', goal: { type: 'habitatLevel', level: 2 }, reward: { bag: { gold: 60, wood: 30 } } },
  { id: 'sanctuary', title: 'Restore the Sanctuary', hint: 'A place for all your dragons to play.', goal: { type: 'restore', site: 'sanctuary' }, reward: { bag: { gold: 60 } }, focus: 'sanctuary' },
  { id: 'castle2', title: 'Upgrade the castle', hint: 'Make the castle even grander.', goal: { type: 'restore', site: 'castle', level: 2 }, reward: { bag: { gold: 150, crystals: 10 }, eggs: [{ element: 'light' }] }, focus: 'castle' },
  { id: 'boulder', title: 'Move the giant boulder', hint: 'An Earth dragon is strong enough.', goal: { type: 'clear', site: 'boulder' }, reward: { bag: { gold: 80 } }, focus: 'boulder' },
  { id: 'windmill', title: 'Fix the windmill', hint: 'An Air dragon can spin its sails.', goal: { type: 'restore', site: 'windmill' }, reward: { bag: { gold: 80 } }, focus: 'windmill' },
  { id: 'hatchery2', title: 'Upgrade the Hatchery', hint: 'Two nests hatch two eggs.', goal: { type: 'restore', site: 'hatchery', level: 2 }, reward: { eggs: [{ element: 'lightning' }] }, focus: 'hatchery' },
  { id: 'harbour', title: 'Rebuild the Harbour', hint: 'Boats can sail to other islands!', goal: { type: 'restore', site: 'harbour' }, reward: { bag: { gold: 100 } }, focus: 'harbour' },
  { id: 'emberfall', title: 'Sail to Emberfall Island', hint: 'Tap the Map button.', goal: { type: 'island', island: 'emberfall' }, reward: { eggs: [{ element: 'fire' }], bag: { gold: 60 } } },
  { id: 'forge', title: 'Light the Ember Forge', hint: 'A Fire dragon can light it.', goal: { type: 'restore', site: 'forge', island: 'emberfall' }, reward: { bag: { embers: 20 } }, island: 'emberfall', focus: 'forge' },
  { id: 'lava', title: 'Cool the lava river', hint: 'A Water dragon can turn lava into stone.', goal: { type: 'clear', site: 'lavariver', island: 'emberfall' }, reward: { bag: { gold: 100 } }, island: 'emberfall', focus: 'lavariver' },
  { id: 'species10', title: 'Discover 10 kinds of dragon', hint: 'Look in the Dragon Book for clues.', goal: { type: 'species', count: 10 }, reward: { bag: { gold: 150, crystals: 15 } } },
  { id: 'castle3', title: 'Give the castle golden towers', hint: 'The castle’s third level.', goal: { type: 'restore', site: 'castle', level: 3 }, reward: { bag: { gold: 200 }, eggs: [{ element: 'shadow' }] }, focus: 'castle' },
  { id: 'monument', title: 'Wake the Dawn Monument', hint: 'Something ancient sleeps on the cliffs.', goal: { type: 'restore', site: 'monument' }, reward: { bag: { gold: 200 } }, focus: 'monument' },
  { id: 'emonument', title: 'Wake the Blazing Monument', hint: 'At the top of the volcano.', goal: { type: 'restore', site: 'emonument', island: 'emberfall' }, reward: { bag: { gold: 200 } }, island: 'emberfall', focus: 'emonument' },
  { id: 'harbour2', title: 'Upgrade the Harbour', hint: 'Bigger boats can sail to the frozen north.', goal: { type: 'restore', site: 'harbour', level: 2 }, reward: { bag: { gold: 120 } }, focus: 'harbour' },
  { id: 'frostmoon', title: 'Sail to Frostmoon Island', hint: 'Tap the Map button.', goal: { type: 'island', island: 'frostmoon' }, reward: { eggs: [{ element: 'ice' }], bag: { frost: 20 } } },
  { id: 'mine', title: 'Open the Crystal Mine', hint: 'A Fire dragon can melt the ice at the door.', goal: { type: 'restore', site: 'mine', island: 'frostmoon' }, reward: { bag: { gold: 100 } }, island: 'frostmoon', focus: 'mine' },
  { id: 'icewall', title: 'Melt the ice wall', hint: 'A Fire dragon can melt a doorway.', goal: { type: 'clear', site: 'icewall', island: 'frostmoon' }, reward: { bag: { gold: 120 } }, island: 'frostmoon', focus: 'icewall' },
  { id: 'lighthouse', title: 'Light the Moon Lighthouse', hint: 'A Light dragon can light the lamp.', goal: { type: 'restore', site: 'lighthouse', island: 'frostmoon' }, reward: { bag: { gold: 150 } }, island: 'frostmoon', focus: 'lighthouse' },
  { id: 'fmonument', title: 'Wake the Moon Monument', hint: 'High on Moon Peak.', goal: { type: 'restore', site: 'fmonument', island: 'frostmoon' }, reward: { bag: { gold: 250 } }, island: 'frostmoon', focus: 'fmonument' },
  { id: 'wish15', title: 'Grant 15 wishes', hint: 'You know your dragons so well!', goal: { type: 'wishes', count: 15 }, reward: { bag: { gold: 200, crystals: 20 } } },
  { id: 'harbour3', title: 'Build a sky boat', hint: 'Upgrade the Harbour to level 3.', goal: { type: 'restore', site: 'harbour', level: 3 }, reward: { bag: { gold: 150 } }, focus: 'harbour' },
  { id: 'skyhaven', title: 'Fly up to Skyhaven', hint: 'Tap the Map button.', goal: { type: 'island', island: 'skyhaven' }, reward: { eggs: [{ element: 'air' }], bag: { wind: 30 } } },
  { id: 'rainbow1', title: 'Light the first rainbow', hint: 'A Light dragon can bring its colours back.', goal: { type: 'clear', site: 'rainbow1', island: 'skyhaven' }, reward: { bag: { gold: 150 } }, island: 'skyhaven', focus: 'rainbow1' },
  { id: 'skytemple', title: 'Restore the Sky Temple', hint: 'Listen for the wind in its towers.', goal: { type: 'restore', site: 'skytemple', island: 'skyhaven' }, reward: { bag: { gold: 200 } }, island: 'skyhaven', focus: 'skytemple' },
  { id: 'windcatcher', title: 'Spin the Wind Catcher', hint: 'An Air dragon can start it turning.', goal: { type: 'restore', site: 'windcatcher', island: 'skyhaven' }, reward: { bag: { wind: 30 } }, island: 'skyhaven', focus: 'windcatcher' },
  { id: 'rainbow3', title: 'Light the highest rainbow', hint: 'An Air dragon can blow the clouds away.', goal: { type: 'clear', site: 'rainbow3', island: 'skyhaven' }, reward: { bag: { gold: 200 } }, island: 'skyhaven', focus: 'rainbow3' },
  { id: 'skymonument', title: 'Wake the Crown Monument', hint: 'On the very highest island.', goal: { type: 'restore', site: 'skymonument', island: 'skyhaven' }, reward: { bag: { gold: 300 } }, island: 'skyhaven', focus: 'skymonument' },
  { id: 'castle4', title: 'Make the castle shine', hint: 'The castle’s final level.', goal: { type: 'restore', site: 'castle', level: 4 }, reward: { bag: { gold: 300, crystals: 30 } }, focus: 'castle' },
  { id: 'species20', title: 'Discover 20 kinds of dragon', hint: 'A true dragon keeper!', goal: { type: 'species', count: 20 }, reward: { bag: { gold: 300, crystals: 30 } } },
  { id: 'speciesAll', title: 'Discover every dragon', hint: 'Fill the whole Dragon Book.', goal: { type: 'species', count: 38 }, reward: { bag: { gold: 500, crystals: 50 } } },
];

export const QUEST_BY_ID = new Map(QUESTS.map((q) => [q.id, q]));
export const ACTIVE_QUESTS = 3;
