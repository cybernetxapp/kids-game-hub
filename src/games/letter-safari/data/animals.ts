/**
 * The 26 safari animals, one per letter.
 *
 * Each animal's name begins with its letter's MAIN sound (X is the exception: fox ENDS with /ks/).
 * Facts are short, true and checked against reliable sources; keep new ones that way.
 * The artwork for each animal is in art/animals.tsx under the same id.
 */

export type EnvironmentId = 'savannah' | 'jungle' | 'ocean' | 'woodland';

export interface AnimalDef {
  id: string;
  name: string;
  letter: string;
  /** The safari environment where the child discovers it. */
  environment: EnvironmentId;
  /** Where it really lives, in child-friendly words. */
  habitat: string;
  facts: string[];
  /** Sentence spoken on discovery ("You discovered an elephant!"). Article chosen by sound. */
  article: 'a' | 'an';
  /** Little extra note for visitors who do not really live in that environment. */
  visitor?: string;
}

const a = (d: AnimalDef) => d;

export const ANIMALS: AnimalDef[] = [
  a({ id: 'ant', name: 'Ant', letter: 'a', environment: 'savannah', article: 'an', habitat: 'Almost everywhere on land, in nests under the ground', facts: ['Ants live together in big groups called colonies.', 'Ants can carry things much heavier than themselves.'] }),
  a({ id: 'bear', name: 'Bear', letter: 'b', environment: 'woodland', article: 'a', habitat: 'Forests and mountains', facts: ['Bears have a very good sense of smell.', 'Many bears sleep through the cold winter.'] }),
  a({ id: 'crocodile', name: 'Crocodile', letter: 'c', environment: 'jungle', article: 'a', habitat: 'Warm rivers and swamps', facts: ['Baby crocodiles hatch from eggs.', 'Crocodiles can stay underwater for a long time.'] }),
  a({ id: 'dolphin', name: 'Dolphin', letter: 'd', environment: 'ocean', article: 'a', habitat: 'Oceans all around the world, including New Zealand', facts: ['Dolphins breathe air through a blowhole on top of their head.', 'Dolphins live and play in groups called pods.'] }),
  a({ id: 'elephant', name: 'Elephant', letter: 'e', environment: 'savannah', article: 'an', habitat: 'Grasslands and forests in Africa and Asia', facts: ['Elephants use their long trunk to drink, eat and say hello.', 'Elephants flap their big ears to keep cool.'] }),
  a({ id: 'frog', name: 'Frog', letter: 'f', environment: 'jungle', article: 'a', habitat: 'Ponds, rainforests and wet places', facts: ['Frogs start life as tadpoles in the water.', 'Many frogs catch bugs with their long, sticky tongue.'] }),
  a({ id: 'gorilla', name: 'Gorilla', letter: 'g', environment: 'jungle', article: 'a', habitat: 'Rainforests in Africa', facts: ['Gorillas live in family groups.', 'Gorillas make a new bed of leaves every night.'] }),
  a({ id: 'hippo', name: 'Hippo', letter: 'h', environment: 'savannah', article: 'a', habitat: 'Rivers and lakes in Africa', facts: ['Hippos spend most of the day in water to keep cool.', 'A baby hippo can drink milk underwater.'] }),
  a({ id: 'iguana', name: 'Iguana', letter: 'i', environment: 'jungle', article: 'an', habitat: 'Warm rainforests in Central and South America', facts: ['Iguanas sit in the sun to warm up.', 'Green iguanas are good climbers and swimmers.'] }),
  a({ id: 'jellyfish', name: 'Jellyfish', letter: 'j', environment: 'ocean', article: 'a', habitat: 'Oceans all around the world', facts: ['Jellyfish have no bones and no brain.', 'Jellyfish are not really fish.'] }),
  a({ id: 'kiwi', name: 'Kiwi', letter: 'k', environment: 'woodland', article: 'a', habitat: 'Forests in New Zealand', facts: ['Kiwi are birds that cannot fly. They live only in New Zealand.', 'Kiwi have nostrils at the very tip of their long beak.'] }),
  a({ id: 'lion', name: 'Lion', letter: 'l', environment: 'savannah', article: 'a', habitat: 'Grasslands in Africa', facts: ['Lions live in family groups called prides.', 'A lion\'s roar can be heard a long way away.'] }),
  a({ id: 'monkey', name: 'Monkey', letter: 'm', environment: 'jungle', article: 'a', habitat: 'Forests and jungles in warm places', facts: ['Some monkeys can hold on to branches with their tails.', 'Monkeys live in groups called troops.'] }),
  a({ id: 'narwhal', name: 'Narwhal', letter: 'n', environment: 'ocean', article: 'a', habitat: 'Cold Arctic seas', facts: ['A narwhal\'s long tusk is really a tooth.', 'Narwhals live in very cold seas near the North Pole.'] }),
  a({ id: 'octopus', name: 'Octopus', letter: 'o', environment: 'ocean', article: 'an', habitat: 'Oceans all around the world', facts: ['An octopus has eight arms.', 'An octopus has three hearts.'] }),
  a({ id: 'penguin', name: 'Penguin', letter: 'p', environment: 'ocean', article: 'a', habitat: 'Cold coasts in the south, including New Zealand', facts: ['Penguins are birds that swim instead of fly.', 'The little blue penguin lives in New Zealand.'] }),
  a({ id: 'quokka', name: 'Quokka', letter: 'q', environment: 'ocean', article: 'a', habitat: 'Islands and bush in Western Australia', facts: ['Quokkas carry their babies in a pouch, like kangaroos.', 'Quokkas are about as big as a cat.'], visitor: 'A visitor at the coastal camp' }),
  a({ id: 'rabbit', name: 'Rabbit', letter: 'r', environment: 'woodland', article: 'a', habitat: 'Fields and woods, in underground burrows', facts: ['Rabbits live in burrows under the ground.', 'A rabbit\'s front teeth never stop growing.'] }),
  a({ id: 'seal', name: 'Seal', letter: 's', environment: 'ocean', article: 'a', habitat: 'Cold coasts and oceans, including New Zealand', facts: ['Seals have a thick layer of fat called blubber to keep warm.', 'New Zealand fur seals rest on rocky beaches.'] }),
  a({ id: 'tiger', name: 'Tiger', letter: 't', environment: 'jungle', article: 'a', habitat: 'Forests and jungles in Asia', facts: ['Every tiger has its own pattern of stripes.', 'Tigers like to swim.'] }),
  a({ id: 'umbrellabird', name: 'Umbrellabird', letter: 'u', environment: 'jungle', article: 'an', habitat: 'Rainforests in Central and South America', facts: ['Umbrellabirds have feathers on their head that look like an umbrella.', 'Umbrellabirds live high up in rainforest trees.'] }),
  a({ id: 'vulture', name: 'Vulture', letter: 'v', environment: 'savannah', article: 'a', habitat: 'Open grasslands and mountains', facts: ['Vultures can glide for hours without flapping.', 'Vultures help keep places clean by eating leftovers.'] }),
  a({ id: 'wolf', name: 'Wolf', letter: 'w', environment: 'woodland', article: 'a', habitat: 'Forests and mountains in cold places', facts: ['Wolves live in family groups called packs.', 'Wolves howl to talk to each other.'] }),
  a({ id: 'fox', name: 'Fox', letter: 'x', environment: 'woodland', article: 'a', habitat: 'Woods and fields', facts: ['Foxes have big bushy tails.', 'Foxes wrap their tail around themselves to keep warm.'] }),
  a({ id: 'yak', name: 'Yak', letter: 'y', environment: 'woodland', article: 'a', habitat: 'High, cold mountains in Asia', facts: ['Yaks have long, shaggy hair to keep warm.', 'Yaks live high up in the mountains where it is very cold.'], visitor: 'A visitor from the mountains' }),
  a({ id: 'zebra', name: 'Zebra', letter: 'z', environment: 'savannah', article: 'a', habitat: 'Grasslands in Africa', facts: ['Every zebra has its own pattern of stripes.', 'Zebras live in groups called herds.'] }),
];

export const ANIMAL_BY_ID: Record<string, AnimalDef> = Object.fromEntries(ANIMALS.map((x) => [x.id, x]));
export const ANIMAL_BY_LETTER: Record<string, AnimalDef> = Object.fromEntries(ANIMALS.map((x) => [x.letter, x]));
