import { TIERS } from '../data/campaign';
import { CLASSES } from '../data/classes';
import { PLAYABLE, SPECIES_BY_ID } from '../data/species';
import { trainerProgress } from '../engine/rules';
import { currentTier, nextBattle, skillWaiting, type BugSave } from '../progress/save';
import { InsectPic } from './art';
import { Icon } from './icons';
import { Bar, Tokens } from './kit';

export function MainMenu({
  save,
  nickname,
  calm,
  onPlay,
  onModes,
  onBugs,
  onTraining,
  onWardrobe,
  onShop,
  onBook,
  onSettings,
  onAwards,
}: {
  save: BugSave;
  nickname: string;
  calm: boolean;
  onPlay: () => void;
  onModes: () => void;
  onBugs: () => void;
  onTraining: () => void;
  onWardrobe: () => void;
  onShop: () => void;
  onBook: () => void;
  onSettings: () => void;
  onAwards: () => void;
}) {
  const sp = SPECIES_BY_ID.get(save.selected)!;
  const ins = save.insects[save.selected];
  const tr = trainerProgress(save.trainerXp);
  const tier = TIERS[currentTier(save) - 1];
  const next = nextBattle(save);
  const owned = Object.keys(save.insects).length;
  return (
    <div className="bb-menu">
      <div className="bb-menu__top">
        <div className="bb-trainer" aria-label={`Trainer level ${tr.level}`}>
          <span className="bb-trainer__lvl">
            <small>Trainer</small>
            {tr.level}
          </span>
          <div className="bb-trainer__info">
            <b>{nickname ? `${nickname}` : 'Bug Trainer'}</b>
            <Bar value={tr.into} max={tr.need} color="#FFC23A" thin label="Trainer level progress" />
          </div>
        </div>
        <div className="bb-menu__right">
          {save.easy && <span className="bb-pill">Easy Mode</span>}
          <Tokens n={save.tokens} big />
          <button type="button" className="bb-round" onClick={onSettings} aria-label="Settings">
            <Icon name="settings" />
          </button>
        </div>
      </div>
      <div className="bb-menu__main">
        <div className="bb-menu__hero">
          <h1 className="bb-logo" aria-label="Bug Brawl: Backyard Champions">
            <span className="bb-logo__bug">Bug</span>
            <span className="bb-logo__brawl">Brawl</span>
            <span className="bb-logo__sub">Backyard Champions</span>
          </h1>
          <button type="button" className="bb-menu__pet" onClick={onBugs} aria-label={`Your bug: ${sp.name}, level ${ins.level}. Open My Bugs`}>
            <InsectPic species={sp.id} size={300} height={200} animate={!calm} look={ins.look} pose={(t) => ({ moving: 0, windup: Math.sin(t * 0.8) > 0.92 ? 0.5 : 0 })} fit />
            <span className="bb-menu__petname">
              {sp.name} <b>Lv {ins.level}</b>
            </span>
          </button>
        </div>
        <div className="bb-menu__side">
          <div className="bb-menu__play">
          <button type="button" className="bb-play" onClick={onPlay}>
            <Icon name="play" size={34} />
            <span>
              Play
              <small>{next ? `Tier ${tier.tier}: ${tier.name}` : 'All champions beaten!'}</small>
            </span>
          </button>
          <button type="button" className="bb-waysbtn" onClick={onModes}>
            <Icon name="two" size={28} />
            <span>Ways to Play</span>
          </button>
          </div>
          <div className="bb-menu__grid">
            <MenuTile icon="bug" label="My Bugs" note={`${owned}/${PLAYABLE.length}`} color={CLASSES.attacker.color} onClick={onBugs} badge={save.fresh.length > 0 ? 'New!' : skillWaiting(save, save.selected) ? 'Skill!' : undefined} />
            <MenuTile icon="training" label="Training" color={CLASSES.scout.color} onClick={onTraining} />
            <MenuTile icon="hat" label="Dress Up" color={CLASSES.ranged.color} onClick={onWardrobe} />
            <MenuTile icon="shop" label="Shop" color={CLASSES.support.color} onClick={onShop} />
            <MenuTile icon="book" label="Bug Book" color={CLASSES.tank.color} onClick={onBook} />
            <MenuTile icon="trophy" label="Awards" color={CLASSES.tactician.color} onClick={onAwards} />
          </div>
        </div>
      </div>
    </div>
  );
}

function MenuTile({ icon, label, note, color, onClick, badge }: { icon: string; label: string; note?: string; color: string; onClick: () => void; badge?: string }) {
  return (
    <button type="button" className="bb-tile" onClick={onClick} style={{ ['--tile' as string]: color }}>
      <span className="bb-tile__icon">
        <Icon name={icon} size={30} />
      </span>
      <span className="bb-tile__label">{label}</span>
      {note && !badge && <span className="bb-tile__note">{note}</span>}
      {badge && <span className="bb-new">{badge}</span>}
    </button>
  );
}
