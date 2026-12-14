/**
 * Awards. Each one is checked against the save after every battle (engine/progress.ts) and
 * gives Battle Tokens and XP for the insect that earned it.
 */

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  tokens: number;
  xp: number;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-win', name: 'First Victory', description: 'Win your first battle.', icon: 'trophy', tokens: 30, xp: 40 },
  { id: 'wins-10', name: 'Getting Good', description: 'Win 10 battles.', icon: 'trophy', tokens: 60, xp: 80 },
  { id: 'wins-25', name: 'Garden Hero', description: 'Win 25 battles.', icon: 'trophy', tokens: 100, xp: 150 },
  { id: 'wins-50', name: 'Bug Legend', description: 'Win 50 battles.', icon: 'trophy', tokens: 150, xp: 250 },
  { id: 'first-champion', name: 'Champion Beater', description: 'Beat your first champion.', icon: 'crown', tokens: 80, xp: 120 },
  { id: 'all-champions', name: 'Ultimate Bug Champion', description: 'Beat the five champions of the backyard.', icon: 'crown', tokens: 300, xp: 400 },
  { id: 'grand-champion', name: 'Moonlight Legend', description: 'Beat all eight champions.', icon: 'moon', tokens: 400, xp: 500 },
  { id: 'perfect', name: 'Untouchable', description: 'Win a battle without losing any health.', icon: 'shield', tokens: 60, xp: 80 },
  { id: 'combo-master', name: 'Combo Master', description: 'Land 25 combo finishers.', icon: 'combo', tokens: 80, xp: 100 },
  { id: 'level-10', name: 'Trained Up', description: 'Get an insect to level 10.', icon: 'star', tokens: 60, xp: 0 },
  { id: 'level-20', name: 'Elite Trainer', description: 'Get an insect to level 20.', icon: 'star', tokens: 120, xp: 0 },
  { id: 'level-30', name: 'Max Power', description: 'Get an insect to level 30.', icon: 'star', tokens: 250, xp: 0 },
  { id: 'level-40', name: 'Bug Legend Level', description: 'Get an insect to level 40.', icon: 'star', tokens: 350, xp: 0 },
  { id: 'collect-4', name: 'Little Team', description: 'Collect 4 insects.', icon: 'bug', tokens: 50, xp: 60 },
  { id: 'collect-10', name: 'Big Team', description: 'Collect 10 insects.', icon: 'bug', tokens: 120, xp: 120 },
  { id: 'collect-all', name: 'Complete Collection', description: 'Collect every insect.', icon: 'bug', tokens: 300, xp: 300 },
  { id: 'discover-10', name: 'Bug Spotter', description: 'Discover 10 opponents for the Bug Book.', icon: 'book', tokens: 60, xp: 80 },
  { id: 'discover-all', name: 'Bug Expert', description: 'Discover every opponent.', icon: 'book', tokens: 200, xp: 200 },
  { id: 'all-classes', name: 'Team Player', description: 'Win a battle with all six classes.', icon: 'formation', tokens: 150, xp: 150 },
  { id: 'dresser', name: 'Looking Good', description: 'Own 10 cosmetics.', icon: 'hat', tokens: 50, xp: 0 },
  { id: 'helpers', name: 'Never Alone', description: 'Call 20 helpers.', icon: 'ants', tokens: 60, xp: 80 },
  { id: 'healer', name: 'Sweet Healer', description: 'Heal 5,000 health in total.', icon: 'heart', tokens: 60, xp: 80 },
  { id: 'dodger', name: 'Can\'t Catch Me', description: 'Dodge 100 attacks.', icon: 'dash', tokens: 60, xp: 80 },
  { id: 'big-hit', name: 'Mega Hit', description: 'Land a single hit of 400 or more.', icon: 'power', tokens: 60, xp: 80 },
  { id: 'buddies', name: 'Best Buddies', description: 'Win 3 Bug Buddies battles.', icon: 'swap', tokens: 80, xp: 100 },
  { id: 'versus', name: 'Good Friends', description: 'Play a two-player match.', icon: 'heart', tokens: 40, xp: 40 },
  { id: 'derby-win', name: 'Roll Model', description: 'Win a Dung Ball Derby.', icon: 'ball', tokens: 60, xp: 80 },
  { id: 'climb-10', name: 'High Climber', description: 'Reach leaf 10 on the Beanstalk.', icon: 'leaf', tokens: 80, xp: 120 },
  { id: 'climb-25', name: 'Above the Clouds', description: 'Reach leaf 25 on the Beanstalk.', icon: 'wing', tokens: 200, xp: 250 },
];

export const ACHIEVEMENT_BY_ID = new Map(ACHIEVEMENTS.map((a) => [a.id, a]));
