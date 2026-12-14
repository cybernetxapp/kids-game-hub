import type { ReactNode } from 'react';
import { arenaById, type ArenaDef } from '../data/arenas';
import type { Look } from '../data/cosmetics';
import { SPECIES_BY_ID } from '../data/species';
import type { BugSave } from '../progress/save';
import { InsectPic } from './art';
import { Icon } from './icons';

/**
 * The pieces every "get ready" screen is made of (championship, training and the Ways to Play):
 * arrows in the top bar, a big picture of who is playing, and one row of choices. The only
 * reading a child has to do is the two names and the big button.
 */

/** "‹ Name ›" in the top bar. Leave an arrow's handler out to turn it off. */
export function TopNav({ label, badge, color, children, onPrev, onNext, prevLabel, nextLabel, nextLocked }: { label: string; badge?: ReactNode; color?: string; children: ReactNode; onPrev?: () => void; onNext?: () => void; prevLabel: string; nextLabel: string; nextLocked?: boolean }) {
  return (
    <nav className="bb-topnav" aria-label={label} style={color ? { ['--tier' as string]: color } : undefined}>
      <button type="button" className="bb-round" onClick={onPrev} disabled={!onPrev} aria-label={prevLabel}>
        <Icon name="back" />
      </button>
      <h3>
        {badge !== undefined && <span>{badge}</span>}
        {children}
      </h3>
      <button type="button" className="bb-round bb-topnav__next" onClick={onNext} disabled={!onNext} aria-label={nextLabel}>
        <Icon name={nextLocked ? 'lock' : 'back'} />
      </button>
    </nav>
  );
}

/** Steps through the places a child has reached, round and round. */
export function PlaceNav({ arenas, value, onPick, label = 'Place' }: { arenas: ArenaDef[]; value: string; onPick: (id: string) => void; label?: string }) {
  const i = arenas.findIndex((a) => a.id === value);
  const go = (d: number) => () => onPick(arenas[(i + d + arenas.length) % arenas.length].id);
  const many = arenas.length > 1;
  return (
    <TopNav label={label} prevLabel={`${label} before`} nextLabel={`Next ${label.toLowerCase()}`} onPrev={many ? go(-1) : undefined} onNext={many ? go(1) : undefined}>
      {arenaById(value).name}
    </TopNav>
  );
}

/** The big picture: two sides standing in the place they'll play. */
export function Stage({ arena, boss, mid, children }: { arena: string; boss?: boolean; mid?: string; children: [ReactNode, ReactNode] }) {
  const a = arenaById(arena);
  return (
    <div className={`bb-duel${boss ? ' bb-duel--boss' : ''}`} style={{ ['--arena' as string]: a.ground[0], ['--sky' as string]: a.sky[1] }}>
      {children[0]}
      <span className={mid ? 'bb-duel__vs' : undefined} aria-hidden="true">
        {mid}
      </span>
      {children[1]}
    </div>
  );
}

export function StageBugs({ bugs, flip }: { bugs: { species: string; look?: Look }[]; flip?: boolean }) {
  return (
    <span className="bb-fitpic" data-count={bugs.length}>
      {bugs.map((b, i) => (
        <InsectPic key={i} species={b.species} size={380} height={270} look={b.look} flip={flip} fit />
      ))}
    </span>
  );
}

/** The child's own bug on the left of the stage. Tapping it opens My Bugs. */
export function MyBugSide({ save, onChange }: { save: BugSave; onChange: () => void }) {
  const sp = SPECIES_BY_ID.get(save.selected)!;
  const ins = save.insects[sp.id];
  return (
    <button type="button" className="bb-duel__side" onClick={onChange} aria-label={`Playing with ${sp.name}, level ${ins.level}. Change bug`}>
      <StageBugs bugs={[{ species: sp.id, look: ins.look }]} />
      <b>{sp.name}</b>
      <span className="bb-duel__change">Change bug</span>
    </button>
  );
}

/** One row of bugs to pick from: pictures only, the chosen one's name is on the stage. */
export function BugStrip({ items, value, onPick, label }: { items: { id: string; species: string; name: string; look?: Look }[]; value: string; onPick: (id: string) => void; label: string }) {
  return (
    <div className="bb-setup__path bb-strip" role="group" aria-label={label}>
      {items.map((it) => (
        <button key={it.id} type="button" className={`bb-node${value === it.id ? ' is-selected' : ''}`} aria-pressed={value === it.id} aria-label={it.name} onClick={() => onPick(it.id)}>
          <InsectPic species={it.species} size={60} height={46} look={it.look} fit />
        </button>
      ))}
    </div>
  );
}
