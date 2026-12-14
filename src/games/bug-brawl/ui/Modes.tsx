import { useState, type ReactNode } from 'react';
import { SPECIES_BY_ID } from '../data/species';
import { derbyTracks, versusBugs } from '../engine/modes';
import { openArenas, type BugSave } from '../progress/save';
import { InsectPic } from './art';
import { Icon } from './icons';
import { Btn, Screen } from './kit';
import { BugStrip, MyBugSide, PlaceNav, Stage, StageBugs } from './Stage';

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
    <Screen title="Ways to Play" onBack={onBack} right={<BugChip save={save} onClick={onChangeBug} />}>
      <div className="bb-modes">
        <ModeCard
          title="Bug Buddies"
          text="Two bugs, one team. Swap any time!"
          note={team.length < 2 ? 'Win 5 battles to get a second bug' : save.stats.buddyWins ? `Won ${save.stats.buddyWins}` : undefined}
          locked={team.length < 2}
          from="#8AD86A"
          to="#3E9A4A"
          onClick={() => onOpen('buddies')}
        >
          <InsectPic species={team.find((id) => id !== save.selected) ?? 'honeybee'} size={84} height={58} look={save.insects[team.find((id) => id !== save.selected) ?? '']?.look} fit />
          <InsectPic species={save.selected} size={104} height={70} look={save.insects[save.selected].look} fit />
        </ModeCard>
        <ModeCard title="Two Players" text="A fair match for two, side by side." note={save.stats.versus ? `Played ${save.stats.versus}` : undefined} from="#7FD6FF" to="#FF8ABF" onClick={() => onOpen('versus')}>
          <InsectPic species={save.selected} size={96} height={66} fit />
          <b className="bb-mode__vs">VS</b>
          <InsectPic species="european-mantis" size={96} height={66} flip fit />
        </ModeCard>
        <ModeCard title="Dung Ball Derby" text="Roll a giant ball to the finish!" note={bestDerby ? `Best ${bestDerby}` : undefined} from="#FFD27A" to="#D8843A" onClick={() => onOpen('derby')}>
          <InsectPic species={save.selected} size={104} height={70} look={save.insects[save.selected].look} pose={() => ({ moving: 1, walk: 1 })} fit />
          <span className="bb-mode__ball" />
        </ModeCard>
        <ModeCard title="Beanstalk Climb" text="A fight on every leaf. How high can you go?" note={save.climbBest ? `Best: leaf ${save.climbBest}` : undefined} from="#8CD0FA" to="#3E8AD8" onClick={() => onStart({ mode: 'climb' })}>
          <InsectPic species={save.selected} size={104} height={70} look={save.insects[save.selected].look} fit />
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
      <InsectPic species={sp.id} size={54} height={40} look={ins.look} fit />
      <span>
        <b>{sp.name}</b>
        <small>Lv {ins.level} · Change</small>
      </span>
    </button>
  );
}

const bugItems = (ids: string[], save: BugSave) => ids.map((id) => ({ id, species: id, name: SPECIES_BY_ID.get(id)!.name, look: save.insects[id]?.look }));

function BuddySetup({ save, onBack, onStart, onChangeBug }: { save: BugSave; onBack: () => void; onStart: (p: ModePick) => void; onChangeBug: () => void }) {
  const others = Object.keys(save.insects)
    .filter((id) => id !== save.selected)
    .sort((a, b) => save.insects[b].level - save.insects[a].level);
  const [buddy, setBuddy] = useState(others.includes(save.buddy) ? save.buddy : others[0]);
  const arenas = openArenas(save);
  return (
    <Screen title="Bug Buddies" onBack={onBack} className="bb-setup">
      <div className="bb-setup__wrap">
        <Stage arena={arenas[arenas.length - 1].id} mid="&">
          <MyBugSide save={save} onChange={onChangeBug} />
          <div className="bb-duel__side">
            <StageBugs bugs={[{ species: buddy, look: save.insects[buddy]?.look }]} flip />
            <b>{SPECIES_BY_ID.get(buddy)?.name}</b>
            <span className="bb-duel__note">Level {save.insects[buddy]?.level}</span>
          </div>
        </Stage>
        <p className="bb-setup__tip">Swap any time! The bug that's resting slowly feels better.</p>
        <div className="bb-setup__foot">
          <BugStrip items={bugItems(others, save)} value={buddy} onPick={setBuddy} label="Pick a buddy" />
          <Btn kind="go" icon="play" className="bb-fight" onClick={() => onStart({ mode: 'buddies', buddy })}>
            Let's go!
          </Btn>
        </div>
      </div>
    </Screen>
  );
}

function VersusSetup({ save, onBack, onStart }: { save: BugSave; onBack: () => void; onStart: (p: ModePick) => void }) {
  const bugs = versusBugs(save);
  const [one, setOne] = useState(save.selected);
  const [two, setTwo] = useState(bugs.find((id) => id !== save.selected) ?? bugs[0]);
  const [turn, setTurn] = useState<1 | 2>(1);
  const arenas = openArenas(save);
  const [arena, setArena] = useState(arenas[arenas.length - 1].id);
  const side = (n: 1 | 2, id: string) => (
    <button type="button" className={`bb-duel__side bb-duel__side--p${n}${turn === n ? ' is-on' : ''}`} aria-pressed={turn === n} onClick={() => setTurn(n)} aria-label={`Player ${n}: ${SPECIES_BY_ID.get(id)?.name}. Change bug`}>
      <StageBugs bugs={[{ species: id, look: save.insects[id]?.look }]} flip={n === 2} />
      <b>{SPECIES_BY_ID.get(id)?.name}</b>
      <span className="bb-duel__player">Player {n}</span>
    </button>
  );
  return (
    <Screen title="Two Players" onBack={onBack} className="bb-setup" right={<PlaceNav arenas={arenas} value={arena} onPick={setArena} />}>
      <div className="bb-setup__wrap" style={{ ['--tier' as string]: turn === 1 ? '#2a9ae0' : '#f0559c' }}>
        <Stage arena={arena} mid="VS">
          {side(1, one)}
          {side(2, two)}
        </Stage>
        <p className="bb-setup__tip">Player {turn}, pick your bug!</p>
        <div className="bb-setup__foot">
          <BugStrip items={bugItems(bugs, save)} value={turn === 1 ? one : two} onPick={turn === 1 ? setOne : setTwo} label={`Bugs for player ${turn}`} />
          <Btn kind="go" icon="play" className="bb-fight" onClick={() => onStart({ mode: 'versus', one, two, arena })}>
            Fight!
          </Btn>
        </div>
      </div>
    </Screen>
  );
}

function DerbySetupPage({ save, onBack, onStart, onChangeBug }: { save: BugSave; onBack: () => void; onStart: (p: ModePick) => void; onChangeBug: () => void }) {
  const tracks = derbyTracks(save);
  const [track, setTrack] = useState(tracks[tracks.length - 1].id);
  const best = save.derbyBest[track];
  return (
    <Screen title="Dung Ball Derby" onBack={onBack} className="bb-setup" right={<PlaceNav arenas={tracks} value={track} onPick={setTrack} label="Track" />}>
      <div className="bb-setup__wrap">
        <Stage arena={track}>
          <MyBugSide save={save} onChange={onChangeBug} />
          <ul className="bb-derbytips">
            <li>
              <Icon name="ball" size={26} /> Clumps grow your ball
            </li>
            <li>
              <Icon name="flower" size={26} /> Petals push you along
            </li>
            <li>
              <Icon name="wave" size={26} /> Puddles shrink it
            </li>
          </ul>
        </Stage>
        <div className="bb-setup__foot">
          <p className="bb-setup__tip">{best ? `Your best here: ${best}` : 'Biggest, fastest ball wins!'}</p>
          <Btn kind="go" icon="play" className="bb-fight" onClick={() => onStart({ mode: 'derby', track })}>
            Start rolling
          </Btn>
        </div>
      </div>
    </Screen>
  );
}
