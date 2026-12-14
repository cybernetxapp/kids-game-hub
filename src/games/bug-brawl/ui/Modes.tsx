import { useState, type ReactNode } from 'react';
import { ARENAS } from '../data/arenas';
import { SPECIES_BY_ID } from '../data/species';
import { VERSUS_LEVEL, derbyTracks, versusBugs } from '../engine/modes';
import { openArenas, type BugSave } from '../progress/save';
import { InsectPic } from './art';
import { Icon } from './icons';
import { Btn, ClassBadge, Screen } from './kit';

export type ModeId = 'buddies' | 'versus' | 'derby' | 'climb';
export type ModePick = { mode: 'buddies'; buddy: string } | { mode: 'versus'; one: string; two: string; arena: string } | { mode: 'derby'; track: string } | { mode: 'climb' };

/**
 * Ways to Play: the four extra games beside the championship, each with one small setup page
 * (pick a buddy, pick two bugs, pick a track) before it starts.
 */
export function ModesScreen({ save, open, onOpen, onBack, onStart, onChangeBug }: { save: BugSave; open: ModeId | null; onOpen: (m: ModeId | null) => void; onBack: () => void; onStart: (p: ModePick) => void; onChangeBug: () => void }) {
  const team = Object.keys(save.insects);
  const back = () => onOpen(null);
  if (open === 'buddies') return <BuddySetup save={save} onBack={back} onStart={onStart} onChangeBug={onChangeBug} />;
  if (open === 'versus') return <VersusSetup save={save} onBack={back} onStart={onStart} />;
  if (open === 'derby') return <DerbySetupPage save={save} onBack={back} onStart={onStart} onChangeBug={onChangeBug} />;
  const bestDerby = Math.max(0, ...Object.values(save.derbyBest));
  return (
    <Screen title="Ways to Play" subtitle="Four more games for your bugs" onBack={onBack} right={<BugChip save={save} onClick={onChangeBug} />}>
      <div className="bb-modes">
        <ModeCard
          title="Bug Buddies"
          text="Bring two bugs and swap between them any time. One rests while the other fights!"
          note={team.length < 2 ? 'Win 5 battles to get a second bug' : save.stats.buddyWins ? `Won ${save.stats.buddyWins}` : undefined}
          locked={team.length < 2}
          from="#8AD86A"
          to="#3E9A4A"
          onClick={() => onOpen('buddies')}
        >
          <InsectPic species={team.find((id) => id !== save.selected) ?? 'honeybee'} size={84} height={58} look={save.insects[team.find((id) => id !== save.selected) ?? '']?.look} />
          <InsectPic species={save.selected} size={104} height={70} look={save.insects[save.selected].look} />
        </ModeCard>
        <ModeCard title="Two Players" text="A friendly match for two on one screen. Both bugs are evened out, so it's fair." note={save.stats.versus ? `Played ${save.stats.versus}` : undefined} from="#7FD6FF" to="#FF8ABF" onClick={() => onOpen('versus')}>
          <InsectPic species={save.selected} size={96} height={66} />
          <b className="bb-mode__vs">VS</b>
          <InsectPic species="european-mantis" size={96} height={66} flip />
        </ModeCard>
        <ModeCard title="Dung Ball Derby" text="A race with no fighting. Roll over clumps to grow your ball, but a big one is slower!" note={bestDerby ? `Best ${bestDerby}` : undefined} from="#FFD27A" to="#D8843A" onClick={() => onOpen('derby')}>
          <InsectPic species={save.selected} size={104} height={70} look={save.insects[save.selected].look} pose={() => ({ moving: 1, walk: 1 })} />
          <span className="bb-mode__ball" />
        </ModeCard>
        <ModeCard title="Beanstalk Climb" text="One quick fight on every leaf, then up you go. How high can you get?" note={save.climbBest ? `Best: leaf ${save.climbBest}` : undefined} from="#8CD0FA" to="#3E8AD8" onClick={() => onStart({ mode: 'climb' })}>
          <InsectPic species={save.selected} size={104} height={70} look={save.insects[save.selected].look} />
          <span className="bb-mode__leaf" />
        </ModeCard>
      </div>
    </Screen>
  );
}

function ModeCard({ title, text, note, locked, from, to, children, onClick }: { title: string; text: string; note?: string; locked?: boolean; from: string; to: string; children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" className="bb-mode" disabled={locked} onClick={onClick}>
      <span className="bb-mode__pic" style={{ background: `linear-gradient(160deg, ${from}, ${to})` }} aria-hidden="true">
        {children}
      </span>
      <span className="bb-mode__text">
        <b>{title}</b>
        <small>{text}</small>
        {note && (
          <em>
            {locked && <Icon name="lock" size={14} />} {note}
          </em>
        )}
      </span>
    </button>
  );
}

function BugChip({ save, onClick }: { save: BugSave; onClick: () => void }) {
  const sp = SPECIES_BY_ID.get(save.selected)!;
  const ins = save.insects[save.selected];
  return (
    <button type="button" className="bb-chip" onClick={onClick} aria-label={`Playing with ${sp.name}. Change bug`}>
      <InsectPic species={sp.id} size={54} height={40} look={ins.look} />
      <span>
        <b>{sp.name}</b>
        <small>Lv {ins.level} · Change</small>
      </span>
    </button>
  );
}

function BugPicker({ ids, value, onPick, save, showLevel = true, label }: { ids: string[]; value: string; onPick: (id: string) => void; save: BugSave; showLevel?: boolean; label: string }) {
  return (
    <div className="bb-partners" role="group" aria-label={label}>
      {ids.map((id) => {
        const sp = SPECIES_BY_ID.get(id)!;
        const ins = save.insects[id];
        return (
          <button key={id} type="button" className={`bb-partner${value === id ? ' is-on' : ''}`} aria-pressed={value === id} onClick={() => onPick(id)}>
            <InsectPic species={id} size={84} height={56} look={ins?.look} />
            <span>{sp.name}</span>
            {showLevel && ins ? <small>Lv {ins.level}</small> : <ClassBadge cls={sp.cls} small />}
          </button>
        );
      })}
    </div>
  );
}

function ArenaPicker({ ids, value, onPick, note }: { ids: string[]; value: string; onPick: (id: string) => void; note?: (id: string) => string | undefined }) {
  return (
    <div className="bb-arenas">
      {ARENAS.filter((a) => ids.includes(a.id)).map((a) => (
        <button key={a.id} type="button" className={`bb-arena${value === a.id ? ' is-on' : ''}`} aria-pressed={value === a.id} onClick={() => onPick(a.id)} style={{ background: `linear-gradient(180deg, ${a.sky[0]}, ${a.sky[2]} 55%, ${a.ground[0]} 56%, ${a.ground[1]})` }}>
          <span>
            {a.name}
            {note?.(a.id) && <small> {note(a.id)}</small>}
          </span>
        </button>
      ))}
    </div>
  );
}

function BuddySetup({ save, onBack, onStart, onChangeBug }: { save: BugSave; onBack: () => void; onStart: (p: ModePick) => void; onChangeBug: () => void }) {
  const others = Object.keys(save.insects)
    .filter((id) => id !== save.selected)
    .sort((a, b) => save.insects[b].level - save.insects[a].level);
  const [buddy, setBuddy] = useState(others.includes(save.buddy) ? save.buddy : others[0]);
  return (
    <Screen title="Bug Buddies" subtitle="Three rounds, two bugs. Swap any time!" onBack={onBack} right={<BugChip save={save} onClick={onChangeBug} />}>
      <div className="bb-setup">
        <Btn kind="go" icon="play" className="bb-fight" onClick={() => onStart({ mode: 'buddies', buddy })}>
          Start with {SPECIES_BY_ID.get(buddy)?.name}
        </Btn>
        <p className="bb-note">
          <Icon name="help" size={14} /> The bug that's resting slowly feels better. If one gets dizzy, its buddy jumps in.
        </p>
      </div>
      <h3 className="bb-h3">Pick a buddy for {SPECIES_BY_ID.get(save.selected)?.name}</h3>
      <BugPicker ids={others} value={buddy} onPick={setBuddy} save={save} label="Buddies" />
    </Screen>
  );
}

function VersusSetup({ save, onBack, onStart }: { save: BugSave; onBack: () => void; onStart: (p: ModePick) => void }) {
  const bugs = versusBugs(save);
  const [one, setOne] = useState(save.selected);
  const [two, setTwo] = useState(bugs.find((id) => id !== save.selected) ?? bugs[0]);
  const [turn, setTurn] = useState<1 | 2>(1);
  const arenas = openArenas(save).map((a) => a.id);
  const [arena, setArena] = useState(arenas[arenas.length - 1]);
  const side = (n: 1 | 2, id: string) => (
    <button type="button" className={`bb-vs__side bb-vs__side--${n}${turn === n ? ' is-on' : ''}`} aria-pressed={turn === n} onClick={() => setTurn(n)}>
      <small>Player {n}</small>
      <InsectPic species={id} size={120} height={76} flip={n === 2} look={save.insects[id]?.look} />
      <b>{SPECIES_BY_ID.get(id)?.name}</b>
    </button>
  );
  return (
    <Screen title="Two Players" subtitle={`Sit side by side. Both bugs fight at level ${VERSUS_LEVEL}.`} onBack={onBack}>
      <div className="bb-vs">
        {side(1, one)}
        <Btn kind="go" icon="play" onClick={() => onStart({ mode: 'versus', one, two, arena })}>
          Fight!
        </Btn>
        {side(2, two)}
      </div>
      <p className="bb-note bb-turn">
        <Icon name="help" size={14} /> Turn your screen sideways so you both have room.
      </p>
      <h3 className="bb-h3">Player {turn}, pick a bug</h3>
      <BugPicker ids={bugs} value={turn === 1 ? one : two} onPick={turn === 1 ? setOne : setTwo} save={save} showLevel={false} label={`Bugs for player ${turn}`} />
      <h3 className="bb-h3">Pick a place</h3>
      <ArenaPicker ids={arenas} value={arena} onPick={setArena} />
    </Screen>
  );
}

function DerbySetupPage({ save, onBack, onStart, onChangeBug }: { save: BugSave; onBack: () => void; onStart: (p: ModePick) => void; onChangeBug: () => void }) {
  const tracks = derbyTracks(save).map((a) => a.id);
  const [track, setTrack] = useState(tracks[tracks.length - 1]);
  return (
    <Screen title="Dung Ball Derby" subtitle="Roll it big, roll it fast!" onBack={onBack} right={<BugChip save={save} onClick={onChangeBug} />}>
      <div className="bb-setup">
        <Btn kind="go" icon="play" className="bb-fight" onClick={() => onStart({ mode: 'derby', track })}>
          Start rolling
        </Btn>
      </div>
      <ul className="bb-derbyhelp">
        <li>
          <Icon name="ball" size={22} /> Roll over clumps and your ball grows. Bigger balls score more, but roll slower.
        </li>
        <li>
          <Icon name="flower" size={22} /> Pink petals give you a push. Mushrooms bounce you over stones.
        </li>
        <li>
          <Icon name="wave" size={22} /> Puddles wash a little of your ball away. Stones go bonk!
        </li>
      </ul>
      <h3 className="bb-h3">Pick a track</h3>
      <ArenaPicker ids={tracks} value={track} onPick={setTrack} note={(id) => (save.derbyBest[id] ? `· best ${save.derbyBest[id]}` : undefined)} />
    </Screen>
  );
}
