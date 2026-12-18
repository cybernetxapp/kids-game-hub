import { AwardIcon, StarIcon } from '../art/Icons';
import { ACHIEVEMENTS } from '../data/achievements';
import { CHARACTER_BY_ID } from '../data/characters';
import { COSMETIC_BY_ID } from '../data/shop';
import { achievementProgress, type ToySave } from '../progress/save';
import { Progress, Screen, Stars } from './kit';

/** Awards (achievements) with progress, plus this child's match statistics. */
export function Awards({ save, onBack }: { save: ToySave; onBack: () => void }) {
  const st = save.stats;
  const done = save.achievements.length;
  return (
    <Screen title="Awards" onBack={onBack} right={<Stars n={save.stars} />} className="tt-awards">
      <p className="tt-note">
        {done} of {ACHIEVEMENTS.length} awards earned. Each award gives <StarIcon size={16} /> 5 stars once.
      </p>
      <ul className="tt-awards__list">
        {ACHIEVEMENTS.map((a) => {
          const got = save.achievements.includes(a.id);
          const p = achievementProgress(save, a.id);
          const unlocks = a.unlocks.map((u) => CHARACTER_BY_ID.get(u)?.name ?? COSMETIC_BY_ID.get(u)?.name ?? u);
          return (
            <li key={a.id} className={`tt-award${got ? ' tt-award--got' : ''}`} aria-label={`${a.name}: ${got ? 'earned' : 'not earned yet'}`}>
              <AwardIcon icon={a.icon} color={a.color} size={56} locked={!got} />
              <div className="tt-award__text">
                <b>{a.name}</b>
                <span>{a.description}</span>
                {unlocks.length > 0 && <small>Unlocks: {unlocks.join(', ')}</small>}
                {got ? <span className="tt-award__done">Earned! +{a.stars} stars</span> : <Progress value={p.value} goal={p.goal} label={`${a.name} progress`} />}
              </div>
            </li>
          );
        })}
      </ul>

      <h3 className="tt-sub">My stats</h3>
      <dl className="tt-statgrid">
        {(
          [
            ['Matches played', st.matches],
            ['Wins', st.wins],
            ['Wins vs Easy / Normal / Hard', `${st.aiWins.easy} / ${st.aiWins.normal} / ${st.aiWins.hard}`],
            ['Pass & Play matches', st.localMatches],
            ['Dice rolls', st.rolls],
            ['Sixes rolled', st.sixes],
            ['Ramps ridden', st.ramps],
            ['Slides slid', st.slides],
            ['Treasure chests', st.treasures],
            ['Surprises met', `${save.eventsSeen.length} / 11`],
            ['Fastest win', st.fastestWin ? `${st.fastestWin} rolls` : '-'],
            ['Stars earned', st.starsEarned],
            ['Shop purchases', save.purchases.length],
          ] as [string, string | number][]
        ).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </Screen>
  );
}
