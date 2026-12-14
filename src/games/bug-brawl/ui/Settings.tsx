import { ACHIEVEMENTS } from '../data/achievements';
import type { BugSave } from '../progress/save';
import { Icon, TokenIcon } from './icons';
import { Btn, Screen, Toggle } from './kit';

export function SettingsScreen({
  save,
  hubMusic,
  hubSound,
  onBack,
  onEasy,
  onMusic,
  onSound,
  onHowTo,
}: {
  save: BugSave;
  hubMusic: boolean;
  hubSound: boolean;
  onBack: () => void;
  onEasy: (v: boolean) => void;
  onMusic: (v: boolean) => void;
  onSound: (v: boolean) => void;
  onHowTo: () => void;
}) {
  return (
    <Screen title="Settings" onBack={onBack} className="bb-settings">
      <div className="bb-panel bb-settings__list">
        <Toggle label="Easy Mode" hint="Gentler opponents, and your bug slowly heals." on={save.easy} onChange={onEasy} />
        <Toggle label="Music" on={save.musicOn && hubMusic} onChange={onMusic} disabled={!hubMusic} hint={hubMusic ? undefined : 'Music is turned off by a grown-up.'} />
        <Toggle label="Sound effects" on={save.soundOn && hubSound} onChange={onSound} disabled={!hubSound} hint={hubSound ? undefined : 'Sound is turned off by a grown-up.'} />
        <Btn kind="plain" icon="help" onClick={onHowTo}>
          How to play
        </Btn>
      </div>
    </Screen>
  );
}

export function AwardsScreen({ save, onBack }: { save: BugSave; onBack: () => void }) {
  // the ones already won come first
  const list = [...ACHIEVEMENTS].sort((a, b) => Number(save.achievements.includes(b.id)) - Number(save.achievements.includes(a.id)));
  return (
    <Screen title="Awards" subtitle={`${save.achievements.length} of ${ACHIEVEMENTS.length} earned`} onBack={onBack} className="bb-awards">
      <div className="bb-awardgrid">
        {list.map((a) => {
          const got = save.achievements.includes(a.id);
          return (
            <div key={a.id} className={`bb-award${got ? ' is-got' : ''}`}>
              <span className="bb-award__icon">
                <Icon name={a.icon} size={28} />
              </span>
              <span className="bb-award__text">
                <b>{a.name}</b>
                <small>{a.description}</small>
              </span>
              {got ? (
                <Icon name="check" size={24} className="bb-award__check" />
              ) : (
                <span className="bb-award__prize" aria-label={`Prize: ${a.tokens} Battle Tokens`}>
                  <TokenIcon size={18} /> {a.tokens}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </Screen>
  );
}

export function HowToPlay({ onClose }: { onClose: () => void }) {
  return (
    <div className="bb-modal" role="dialog" aria-modal="true" aria-label="How to play">
      <div className="bb-modal__card bb-howto">
        <h3 className="bb-modal__title">How to brawl</h3>
        <div className="bb-howto__grid">
          <div>
            <span className="bb-howto__pic bb-howto__pic--stick" />
            <b>Move</b>
            <small>Drag on the left side (or use the arrow keys).</small>
          </div>
          <div>
            <span className="bb-howto__pic">
              <Icon name="power" size={26} />
            </span>
            <b>Attack</b>
            <small>Tap the big button (or Space). Hold it for a big hit!</small>
          </div>
          <div>
            <span className="bb-howto__pic">
              <Icon name="dash" size={26} />
            </span>
            <b>Dodge</b>
            <small>Zip out of the way (or Shift).</small>
          </div>
          <div>
            <span className="bb-howto__pic">
              <Icon name="sparkle" size={26} />
            </span>
            <b>Specials</b>
            <small>Your bug learns these as it grows (Q, E and R).</small>
          </div>
          <div>
            <span className="bb-howto__pic bb-howto__pic--warn">!</span>
            <b>Watch out!</b>
            <small>Red on the ground? Move out of it!</small>
          </div>
          <div>
            <span className="bb-howto__pic">
              <Icon name="heart" size={26} />
            </span>
            <b>No worries</b>
            <small>A dizzy bug just has a rest. You never lose anything!</small>
          </div>
        </div>
        <div className="bb-modal__actions">
          <Btn kind="go" icon="play" onClick={onClose}>
            Let's brawl!
          </Btn>
        </div>
      </div>
    </div>
  );
}
