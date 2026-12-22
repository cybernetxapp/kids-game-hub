import { useEffect, useMemo, type ReactNode } from 'react';
import type { Sound } from '../audio/Sound';
import { abilityById, type AbilityId } from '../data/abilities';
import { bossById } from '../data/creatures';
import { critterById } from '../data/critters';
import { DIFFICULTIES, type DifficultyId } from '../data/difficulty';
import { WORLD_IDS, worldById, type WorldId } from '../data/worlds';
import type { RunConfig, RunSummary } from '../engine/sim';
import { clock, critterLevel, newsBetween, newsText, worldUnlocked, type CritterSave, type News } from '../progress/save';
import { AbilityIcon, CoinIcon, CreatureArt, CritterView, PassiveIcon, WorldPic } from './art';
import { Btn, Icon, Meter } from './kit';

export interface RunOutcome {
  cfg: RunConfig;
  summary: RunSummary;
  before: CritterSave;
  after: CritterSave;
}

/** Victory, or "good try": what happened, what you earned and anything new that opened up. */
export function Results({ out, sound, onAgain, onMenu, onWorld }: { out: RunOutcome; sound: Sound; /** Same run again, or at another difficulty. */ onAgain: (d?: DifficultyId) => void; onMenu: () => void; onWorld: (w: WorldId) => void }) {
  const { cfg, summary: s, before, after } = out;
  const won = s.result === 'victory';
  const news = useMemo(() => newsBetween(before, after), [before, after]);
  const c = critterById(cfg.critter);
  const rec = after.critters[cfg.critter];
  const lv = critterLevel(rec.xp);
  const best = cfg.mode === 'endless' && s.time > (before.endless[cfg.world] ?? 0);
  const bestPops = !best && before.stats.runs > 0 && s.pops > (before.bestPops[cfg.world] ?? 0);
  const star = (Object.entries(s.dealt) as [AbilityId, number][]).sort((a, b) => b[1] - a[1])[0]?.[0];
  const next = WORLD_IDS[WORLD_IDS.indexOf(cfg.world) + 1];
  const fresh = won && next && !worldUnlocked(before, next) ? next : null;
  const bosses = worldById(cfg.world).bosses;
  const happy = won || best || s.result === 'quit';
  useEffect(() => {
    if (!news.some((n) => n.kind === 'critter' || n.kind === 'world' || n.kind === 'ability')) return;
    const t = setTimeout(() => sound.play('unlock'), 700);
    return () => clearTimeout(t);
  }, [news, sound]);
  const easier = s.result === 'defeat' && cfg.mode === 'adventure' ? DIFFICULTIES[DIFFICULTIES.findIndex((d) => d.id === cfg.difficulty) - 1] : undefined;
  const title = won ? 'You did it!' : best ? 'New record!' : s.result === 'quit' ? 'Nice run!' : 'Good try!';
  return (
    <section className={`cc-results${won || best ? ' is-won' : ''}`} aria-label={won ? 'Victory' : 'Game over'}>
      <div className="cc-results__hero">
        <div className="cc-rays" aria-hidden="true" />
        <CritterView id={cfg.critter} size={190} hat={rec.hat} outfit={rec.outfit} win={happy} sleepy={!happy} />
        <div className="cc-results__lv">
          <b>
            {c.name} level {lv.level}
          </b>
          <Meter k={lv.into / lv.need} color="#ffc93c" />
        </div>
      </div>
      <div className="cc-results__main">
        <h2>{title}</h2>
        <p>{won ? `${bossById(bosses[bosses.length - 1].id).name} has been bonked!` : s.result === 'quit' ? 'Everything you found is yours to keep.' : goodTry(cfg, s, after)}</p>
        <div className="cc-results__stats">
          <Stat icon={<Icon name="clock" size={24} />} v={clock(s.time)} label="time" badge={best} />
          <Stat icon={<Icon name="pop" size={24} />} v={s.pops.toLocaleString('en')} label="pops" badge={bestPops} />
          <Stat icon={<Icon name="star" size={24} />} v={String(s.level)} label="level" />
          <Stat icon={<CoinIcon size={28} />} v={`+${after.coins - before.coins}`} label="acorns" />
        </div>
        {news.length > 0 && (
          <ul className="cc-news" aria-label="New!">
            {news.map((n, i) => (
              <NewsRow key={i} n={n} i={i} />
            ))}
          </ul>
        )}
        <div className="cc-results__build">
          {s.build.abilities.map((a) => (
            <span key={a.id} className={`cc-slot${a.evolved ? ' is-evo' : ''}`}>
              <AbilityIcon id={a.id} evolved={a.evolved} size={42} />
            </span>
          ))}
          {s.build.passives.map((p) => (
            <span key={p.id} className="cc-slot">
              <PassiveIcon id={p.id} size={28} />
            </span>
          ))}
        </div>
        {star && (
          <p className="cc-results__star">
            <Icon name="star" size={18} /> Star of the run: <b>{s.evolutions.includes(star) ? abilityById(star).evo.name : abilityById(star).name}</b>
          </p>
        )}
      </div>
      <div className="cc-results__btns">
        {fresh ? (
          <Btn kind="go" icon="play" onClick={() => onWorld(fresh)}>
            {worldById(fresh).name}
          </Btn>
        ) : (
          <Btn kind="go" icon="replay" onClick={() => onAgain()}>
            Play again
          </Btn>
        )}
        {easier && <Btn onClick={() => onAgain(easier.id)}>Try {easier.name}</Btn>}
        <Btn icon="home" onClick={onMenu}>
          Menu
        </Btn>
      </div>
    </section>
  );
}

/** After a defeat: how far it went, because "nearly!" is the best reason to have another go. */
function goodTry(cfg: RunConfig, s: RunSummary, after: CritterSave): string {
  const w = worldById(cfg.world);
  const last = w.bosses[w.bosses.length - 1].id;
  if (cfg.mode === 'adventure') {
    const boss = after.book[last] === undefined ? 'the big boss' : bossById(last).name.replace(/^The /, 'the ');
    const k = s.time / (w.minutes * 60);
    if (k >= 1) return `So close! You got all the way to ${boss}.`;
    if (k >= 0.6) return `Nearly there! You were not far from ${boss}.`;
  }
  if (s.bosses.length) return `You beat ${s.bosses.length === 1 ? 'a boss' : `${s.bosses.length} bosses`}! Every run makes you stronger.`;
  return 'You were super brave. Every run makes you stronger!';
}

function Stat({ icon, v, label, badge }: { icon: ReactNode; v: string; label: string; badge?: boolean }) {
  return (
    <div className="cc-stat">
      {icon}
      <b>{v}</b>
      <small>{label}</small>
      {badge && <span className="cc-stat__best">Best!</span>}
    </div>
  );
}

function newsPic(n: News): ReactNode {
  switch (n.kind) {
    case 'critter':
    case 'critterLevel':
      return <CritterView id={n.id} size={52} still />;
    case 'ability':
      return <AbilityIcon id={n.id} size={46} />;
    case 'evolution':
      return <AbilityIcon id={n.id} evolved size={46} />;
    case 'world':
      return (
        <span className="cc-news__world">
          <WorldPic id={n.id} w={60} h={44} />
        </span>
      );
    case 'endless':
      return <CreatureArt id="grumpymoon" size={46} />;
    case 'achievement':
      return <Icon name="cup" size={34} />;
  }
}

function NewsRow({ n, i }: { n: News; i: number }) {
  const { title, text } = newsText(n);
  return (
    <li className={`cc-news__row cc-news__row--${n.kind}`} style={{ animationDelay: `${0.3 + i * 0.14}s` }}>
      <span className="cc-news__pic">{newsPic(n)}</span>
      <div>
        <b>{title}</b>
        <small>{text}</small>
      </div>
    </li>
  );
}
