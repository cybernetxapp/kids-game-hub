import { useEffect, useMemo, useState } from 'react';
import { ACHIEVEMENT_BY_ID } from '../data/achievements';
import type { Sfx } from '../audio/Sound';
import { BATTLES, TIERS, type BattleDef } from '../data/campaign';
import { COSMETIC_BY_ID } from '../data/cosmetics';
import { opponentById } from '../data/opponents';
import { SPECIES_BY_ID } from '../data/species';
import { MAX_LEVEL } from '../engine/rules';
import { battleOpen, type BugSave, type Reward } from '../progress/save';
import { InsectPic } from './art';
import { Icon, TokenIcon } from './icons';
import { Bar, Btn, ClassBadge, RarityBadge } from './kit';

type Overlay = { kind: 'level'; level: number; unlocks: string[] } | { kind: 'insect'; id: string } | { kind: 'tier'; tier: number };

export interface Outcome {
  title: string;
  kind?: string;
  /** The small line above the rewards. */
  line: string;
  /** Who to show (defaults to the child's own bug). */
  species?: string;
  /** Derby scores, best first. */
  table?: { name: string; you: boolean; size: number; bonus: number; score: number }[];
  again: string;
}

export function ResultsScreen({
  reward,
  save,
  insect,
  def,
  foes,
  calm,
  sfx,
  outcome,
  shown = 0,
  revisit = false,
  onShown,
  onSkills,
  onNext,
  onRetry,
  onEasier,
  onMap,
  onTryBug,
  onBook,
}: {
  reward: Reward;
  save: BugSave;
  insect: string;
  def: BattleDef | null;
  foes: { opp: string; level: number }[];
  calm: boolean;
  sfx: (s: Sfx) => void;
  /** The other ways to play say how it went in their own words. */
  outcome?: Outcome;
  /** Celebrations already seen, when coming back from another screen. */
  shown?: number;
  /** Coming back from another screen: don't count everything up again. */
  revisit?: boolean;
  onShown?: (n: number) => void;
  onSkills: () => void;
  onNext: (b: BattleDef) => void;
  onRetry: () => void;
  onEasier: () => void;
  onMap: () => void;
  onTryBug: (id: string) => void;
  onBook: (id: string) => void;
}) {
  const sp = SPECIES_BY_ID.get(insect)!;
  const r = reward;
  const overlays = useMemo<Overlay[]>(() => {
    const out: Overlay[] = [];
    const mine = r.levelUps.filter((l) => l.insect === insect);
    if (mine.length) {
      const unlocks = [...new Set(mine.flatMap((l) => l.unlocks))];
      out.push({ kind: 'level', level: mine[mine.length - 1].level, unlocks: unlocks.filter((u) => !u.startsWith('Stronger')).concat('Stronger health, attack and defence') });
    }
    if (r.tierUp) out.push({ kind: 'tier', tier: r.tierUp });
    for (const id of r.newInsects) out.push({ kind: 'insect', id });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r]);
  const [step, setStep] = useState(shown);
  const overlay = overlays[step] ?? null;
  const advance = () => {
    setStep(step + 1);
    onShown?.(step + 1);
  };
  const [count, setCount] = useState(calm || revisit ? 1 : 0);
  useEffect(() => {
    if (calm || revisit) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / 1100);
      setCount(1 - Math.pow(1 - k, 3));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const t = window.setTimeout(() => sfx('coins'), 500);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
    // counts up once, when the screen opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calm, sfx]);
  useEffect(() => {
    if (!overlay) return;
    sfx(overlay.kind === 'level' ? 'levelup' : 'unlock');
  }, [overlay, sfx]);

  const next = def && r.win ? BATTLES.find((b) => battleOpen(save, b) && !save.cleared[b.id]) : null;
  const mainFoe = opponentById(foes[foes.length - 1]?.opp ?? 'garden-ant');
  const friendly = !!r.mode && r.mode.kind !== 'buddies';
  const happy = r.win || friendly;
  const hero = outcome?.species ?? insect;
  return (
    <div className={`bb-results${happy ? ' is-win' : ' is-loss'}`}>
      <div className="bb-results__card">
        <div className="bb-results__left">
          <h2 className="bb-results__title">{outcome?.title ?? (r.win ? (def?.boss ? 'Champion beaten!' : 'Victory!') : 'Nice try!')}</h2>
          {r.newBest && <p className="bb-results__best">New personal best!</p>}
          {outcome?.kind && <p className="bb-results__kind">{outcome.kind}</p>}
          {friendly && !r.stars ? null : happy ? (
            <div className="bb-results__stars" aria-label={`${r.stars} of 3 stars`}>
              {[1, 2, 3].map((k) => (
                <Icon key={k} name="star" size={40} className={k <= r.stars ? 'is-on' : ''} style={{ animationDelay: `${0.2 + k * 0.25}s` }} />
              ))}
            </div>
          ) : outcome?.kind ? null : (
            <p className="bb-results__kind">Your {sp.name} got a bit dizzy and went for a rest. Nothing is lost. You still earned XP!</p>
          )}
          <InsectPic species={hero} size={250} height={170} animate={!calm} look={save.insects[hero]?.look} pose={(t) => (happy ? { victory: t } : { dizzy: true })} fit />
          <div className="bb-results__lvl">
            <span className="bb-lvlnum">Lv {r.levelAfter}</span>
            <div>
              <Bar value={r.levelAfter >= MAX_LEVEL ? 1 : r.xpInto * count} max={r.levelAfter >= MAX_LEVEL ? 1 : r.xpNeed} color="#8A5AE0" label="Experience" />
            </div>
          </div>
        </div>
        <div className="bb-results__right">
          {outcome?.table && (
            <ol className="bb-scores">
              {outcome.table.map((row, i) => (
                <li key={i} className={row.you ? 'is-you' : ''}>
                  <b>{i + 1}</b>
                  <span>{row.name}</span>
                  <small>
                    {row.size} cm + {row.bonus}
                  </small>
                  <b>{row.score}</b>
                </li>
              ))}
            </ol>
          )}
          {outcome && !outcome.table && outcome.line && (
            <p className="bb-results__line">
              {outcome.line}
            </p>
          )}
          {!outcome && (<div className="bb-results__vs">
            <InsectPic species={mainFoe.species} size={90} height={62} flip pose={() => ({ dizzy: r.win })} />
            <span>
              {r.win ? 'Beat' : 'Fought'} <b>{foes.length > 1 ? `${foes.length} opponents` : mainFoe.name}</b>
            </span>
          </div>)}
          <div className="bb-rewards">
            <div className="bb-rewards__xp">
              <Icon name="xp" size={34} />
              <b>+{Math.round(r.xp * count)}</b>
              <small>XP</small>
            </div>
            <div className="bb-rewards__tokens">
              <TokenIcon size={34} />
              <b>+{Math.round(r.tokens * count)}</b>
              <small>Battle Tokens</small>
            </div>
          </div>
          {(r.discovered.length > 0 || r.newCosmetics.length > 0 || r.achievements.length > 0 || r.bossBeaten) && (
            <div className="bb-unlocks">
              {r.discovered.map((id) => (
                <button key={id} type="button" className="bb-unlock" onClick={() => onBook(id)}>
                  <InsectPic species={id} size={54} height={36} flip />
                  <span>
                    <small>New in your Bug Book</small>
                    <b>{SPECIES_BY_ID.get(id)?.name}</b>
                  </span>
                </button>
              ))}
              {r.newCosmetics.map((id) => (
                <div key={id} className="bb-unlock">
                  <span className="bb-unlock__icon">
                    <Icon name="hat" size={22} />
                  </span>
                  <span>
                    <small>New cosmetic</small>
                    <b>{COSMETIC_BY_ID.get(id)?.name}</b>
                  </span>
                </div>
              ))}
              {r.achievements.map((id) => (
                <div key={id} className="bb-unlock bb-unlock--award">
                  <span className="bb-unlock__icon">
                    <Icon name="trophy" size={22} />
                  </span>
                  <span>
                    <small>Award earned</small>
                    <b>{ACHIEVEMENT_BY_ID.get(id)?.name}</b>
                  </span>
                </div>
              ))}
            </div>
          )}
          <div className="bb-results__actions">
            {r.win && next && (
              <Btn kind="go" icon="play" onClick={() => onNext(next)}>
                Next battle
              </Btn>
            )}
            {outcome && (
              <Btn kind="go" icon="retry" onClick={onRetry}>
                {outcome.again}
              </Btn>
            )}
            {!outcome && !r.win && (
              <Btn kind="go" icon="retry" onClick={onRetry}>
                Try again
              </Btn>
            )}
            {!r.win && def && (
              <Btn kind="blue" icon="training" onClick={onEasier}>
                Practice
              </Btn>
            )}
            {!outcome && r.win && !next && (
              <Btn kind="go" icon="retry" onClick={onRetry}>
                Fight again
              </Btn>
            )}
            <Btn kind="plain" icon={outcome ? 'two' : 'map'} onClick={onMap}>
              {outcome ? 'More games' : def ? 'Map' : 'Training'}
            </Btn>
          </div>
        </div>
      </div>
      {overlay && <CelebrationOverlay o={overlay} insect={insect} save={save} calm={calm} onDone={advance} onTry={onTryBug} onSkills={onSkills} />}
    </div>
  );
}

function CelebrationOverlay({ o, insect, save, calm, onDone, onTry, onSkills }: { o: Overlay; insect: string; save: BugSave; calm: boolean; onDone: () => void; onTry: (id: string) => void; onSkills: () => void }) {
  if (o.kind === 'level') {
    const sp = SPECIES_BY_ID.get(insect)!;
    const skill = o.unlocks.some((u) => u.startsWith('Choose a skill'));
    return (
      <div className="bb-celebrate" role="dialog" aria-modal="true" aria-label="Level up">
        {!calm && <Confetti />}
        <div className="bb-celebrate__card">
          <p className="bb-celebrate__kicker">Level up!</p>
          <h2 className="bb-celebrate__big">Level {o.level}</h2>
          <InsectPic species={insect} size={220} height={140} animate={!calm} look={save.insects[insect]?.look} pose={(t) => ({ victory: t })} fit />
          <p>
            Your <b>{sp.name}</b> got stronger!
          </p>
          <ul className="bb-celebrate__list">
            {o.unlocks.map((u) => (
              <li key={u}>
                <Icon name="sparkle" size={16} /> {u}
              </li>
            ))}
          </ul>
          <div className="bb-modal__actions">
            <Btn kind={skill ? 'soft' : 'gold'} onClick={onDone}>
              {skill ? 'Later' : 'Awesome!'}
            </Btn>
            {skill && (
              <Btn
                kind="gold"
                onClick={() => {
                  onDone();
                  onSkills();
                }}
              >
                Choose a skill
              </Btn>
            )}
          </div>
        </div>
      </div>
    );
  }
  if (o.kind === 'tier') {
    const t = TIERS[o.tier - 1];
    return (
      <div className="bb-celebrate" role="dialog" aria-modal="true" aria-label="New tier">
        {!calm && <Confetti />}
        <div className="bb-celebrate__card" style={{ ['--tier' as string]: t.color }}>
          <p className="bb-celebrate__kicker">New tier unlocked!</p>
          <h2 className="bb-celebrate__big">
            Tier {t.tier}: {t.name}
          </h2>
          <p>{t.subtitle}</p>
          <ul className="bb-celebrate__list">
            {t.unlocks.map((u) => (
              <li key={u}>
                <Icon name="sparkle" size={16} /> {u}
              </li>
            ))}
          </ul>
          <Btn kind="gold" onClick={onDone}>
            Let's go!
          </Btn>
        </div>
      </div>
    );
  }
  const sp = SPECIES_BY_ID.get(o.id)!;
  return (
    <div className="bb-celebrate" role="dialog" aria-modal="true" aria-label="New bug">
      {!calm && <Confetti />}
      <div className="bb-celebrate__card">
        <p className="bb-celebrate__kicker">A new bug joined your team!</p>
        <h2 className="bb-celebrate__big">{sp.name}</h2>
        <div className="bb-celebrate__badges">
          <ClassBadge cls={sp.cls} small />
          <RarityBadge rarity={sp.rarity} />
          <span className="bb-lvlnum bb-lvlnum--small">Lv {save.insects[o.id]?.level ?? 1}</span>
        </div>
        <InsectPic species={o.id} size={240} height={150} animate={!calm} fit />
        <p>{sp.description}</p>
        <div className="bb-celebrate__fact">
          <b>Did you know?</b> {sp.facts[0]}
        </div>
        <div className="bb-modal__actions">
          <Btn kind="soft" onClick={onDone}>
            Later
          </Btn>
          <Btn
            kind="gold"
            onClick={() => {
              onDone();
              onTry(o.id);
            }}
          >
            Meet {sp.name.split(' ').slice(-1)[0]}!
          </Btn>
        </div>
      </div>
    </div>
  );
}

function Confetti() {
  const bits = useMemo(() => Array.from({ length: 36 }, (_, i) => ({ left: (i * 37) % 100, delay: (i % 9) * 0.12, hue: (i * 47) % 360, size: 6 + (i % 4) * 2 })), []);
  return (
    <div className="bb-confetti" aria-hidden="true">
      {bits.map((b, i) => (
        <span key={i} style={{ left: `${b.left}%`, animationDelay: `${b.delay}s`, background: `hsl(${b.hue},90%,62%)`, width: b.size, height: b.size * 0.5 }} />
      ))}
    </div>
  );
}
