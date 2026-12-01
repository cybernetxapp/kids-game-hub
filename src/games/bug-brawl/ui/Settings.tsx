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
        <Toggle label="Easy Mode" hint="Opponents hit softer and move slower, attacks are easier to land, and your bug slowly heals." on={save.easy} onChange={onEasy} />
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
  return (
    <Screen title="Awards" subtitle={`${save.achievements.length} of ${ACHIEVEMENTS.length} earned`} onBack={onBack} className="bb-awards">
      <div className="bb-awardgrid">
        {ACHIEVEMENTS.map((a) => {
          const got = save.achievements.includes(a.id);
          return (
            <div key={a.id} className={`bb-award${got ? ' is-got' : ''}`}>
              <span className="bb-award__icon">
                <Icon name={got ? a.icon : 'lock'} size={26} />
              </span>
              <span className="bb-award__text">
                <b>{a.name}</b>
                <small>{a.description}</small>
                <small className="bb-award__prize">
                  <TokenIcon size={14} /> {a.tokens}
                  {a.xp > 0 && ` · ${a.xp} XP`}
                </small>
              </span>
              {got && <Icon name="check" size={20} className="bb-award__check" />}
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
            <small>Drag on the left side of the screen (or WASD / arrow keys).</small>
          </div>
          <div>
            <span className="bb-howto__pic">
              <Icon name="power" size={26} />
            </span>
            <b>Attack</b>
            <small>Tap the big button (Space). Three taps make a combo! Hold it for a heavy attack.</small>
          </div>
          <div>
            <span className="bb-howto__pic">
              <Icon name="dash" size={26} />
            </span>
            <b>Dodge</b>
            <small>Zip out of the way (Shift). Beetles brace in their shell instead.</small>
          </div>
          <div>
            <span className="bb-howto__pic">
              <Icon name="sparkle" size={26} />
            </span>
            <b>Specials</b>
            <small>Your bug learns special moves as it levels up (Q, E and R).</small>
          </div>
          <div>
            <span className="bb-howto__pic bb-howto__pic--warn">!</span>
            <b>Watch out!</b>
            <small>A red circle or arrow on the ground means a big attack is coming. Move out of it!</small>
          </div>
          <div>
            <span className="bb-howto__pic">
              <Icon name="heart" size={26} />
            </span>
            <b>No worries</b>
            <small>If your bug gets dizzy, it just rests. You never lose bugs, levels or tokens.</small>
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
