import { EventIcon, RampIcon, SlideIcon, StarIcon } from '../art/Icons';
import type { BoardMap } from '../engine/board';
import { EVENT_KINDS, EVENTS } from '../engine/events';

/** How to play, with every square type and exactly what each surprise can do. */
export function Guide({ map }: { map?: BoardMap }) {
  const where = (kind: string) =>
    Object.entries(map?.events ?? {})
      .filter(([, k]) => k === kind)
      .map(([sq]) => sq)
      .join(', ');
  return (
    <div className="tt-guide">
      <ul className="tt-guide__rules">
        <li>Take turns to roll the dice. Your toy walks that many squares.</li>
        <li>Rolling a 6 is lucky, but it doesn&rsquo;t give an extra turn.</li>
        <li>
          Land <b>exactly</b> on square 100, the Golden Star, to win. Roll too high and you stay where you are.
        </li>
        <li>Every toy is just as fast: characters only change how you look.</li>
        <li>Pick &ldquo;Surprise map&rdquo; when you start a match and the ramps, slides and surprises move to new squares every game.</li>
      </ul>
      <ul className="tt-guide__list">
        <li>
          <RampIcon size={44} />
          <div>
            <b>Toy ramp{map ? ` (${map.ramps.length})` : 's'}</b>
            <span>Land on the orange start (▲) and ride up to the green end.</span>
          </div>
        </li>
        <li>
          <SlideIcon size={44} />
          <div>
            <b>Slide{map ? ` (${map.slides.length})` : 's'}</b>
            <span>Land on the top (▼) and slide down to the arrow.</span>
          </div>
        </li>
        <li>
          <StarIcon size={44} />
          <div>
            <b>Golden Star</b>
            <span>Square 100: the finish!</span>
          </div>
        </li>
        {EVENT_KINDS.map((k) => (
          <li key={k}>
            <EventIcon kind={k} size={44} />
            <div>
              <b>
                {EVENTS[k].name}
                {EVENTS[k].timing === 'later' && <em className="tt-later-tag">for later</em>}
              </b>
              <span>{EVENTS[k].odds}</span>
              {map && <small>Square {where(k)}</small>}
            </div>
          </li>
        ))}
      </ul>
      <p className="tt-guide__tip">Tip: tap any special square on the board to see what it does.</p>
    </div>
  );
}
