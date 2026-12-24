import { useState } from 'react';
import { ToyCharacter } from '../art/Characters';
import { ToyKindIcon } from '../art/Icons';
import { ACHIEVEMENTS } from '../data/achievements';
import { CHARACTERS } from '../data/characters';
import { TOYS } from '../data/toys';
import { freshCounts, type ToySave } from '../progress/save';
import { Guide } from './Guide';
import { Btn, Dialog, Stars, UiIcon } from './kit';

const BLOCK_COLORS = ['#E8434A', '#FF8A3D', '#FFC21A', '#5FC46A', '#3E7FE0', '#9B6CF0'];

/** The game title as a row of toy blocks. */
export function Logo() {
  return (
    <h1 className="tt-logo" aria-label="Toybox Trouble">
      <span className="tt-logo__blocks" aria-hidden>
        {'TOYBOX'.split('').map((ch, i) => (
          <span key={i} className="tt-logo__block" style={{ background: BLOCK_COLORS[i], ['--i' as string]: i }}>
            {ch}
          </span>
        ))}
      </span>
      <span className="tt-logo__trouble" aria-hidden>
        Trouble!
      </span>
    </h1>
  );
}

interface Props {
  save: ToySave;
  nickname: string;
  onContinue: () => void;
  onNew: () => void;
  onShop: () => void;
  onCollection: () => void;
  onAwards: () => void;
  onSettings: () => void;
}

export function Menu({ save, nickname, onContinue, onNew, onShop, onCollection, onAwards, onSettings }: Props) {
  const [guide, setGuide] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const hero = save.equipped.character;
  const friends = CHARACTERS.filter((c) => c.id !== hero && save.characters.includes(c.id)).slice(0, 2);
  const { collection: freshCount, shop: freshShop } = freshCounts(save);
  const m = save.match;

  return (
    <section className="tt-menu" aria-label="Toybox Trouble menu">
      <div className="tt-menu__decor" aria-hidden>
        <span className="tt-float tt-float--1">
          <ToyKindIcon kind="blocks" color="#FFB547" color2="#5FC46A" size="100%" />
        </span>
        <span className="tt-float tt-float--2">
          <ToyKindIcon kind="rocket" color="#F2F4FA" color2="#E8434A" size="100%" />
        </span>
        <span className="tt-float tt-float--3">
          <ToyKindIcon kind="duck" color="#FFD23F" color2="#FF8A3D" size="100%" />
        </span>
        <span className="tt-float tt-float--4">
          <ToyKindIcon kind="car" color="#3E7FE0" color2="#FFFFFF" size="100%" />
        </span>
        <span className="tt-float tt-float--5">
          <ToyKindIcon kind="ball" color="#FF6F8E" color2="#5EA8E8" size="100%" />
        </span>
      </div>

      <div className="tt-menu__top">
        <Stars n={save.stars} big label={`${nickname} has ${save.stars} stars`} />
        <button type="button" className="tt-round" onClick={onSettings} aria-label="Settings">
          <UiIcon name="gear" />
        </button>
      </div>

      <div className="tt-menu__main">
        <div className="tt-menu__hero">
          <Logo />
          <div className="tt-menu__cast">
            {friends[0] && <ToyCharacter id={friends[0].id} size={90} anim="idle" className="tt-menu__friend" />}
            <ToyCharacter id={hero} hat={save.equipped.hat} size={140} anim="happy" expression="happy" title={`Your toy`} />
            {friends[1] && <ToyCharacter id={friends[1].id} size={90} anim="idle" className="tt-menu__friend" />}
          </div>
          <p className="tt-menu__hello">Hi {nickname}! Race to the Golden Star!</p>
        </div>

        <nav className="tt-menu__buttons" aria-label="Menu">
          {m ? (
            <>
              <Btn kind="go" big icon="play" onClick={onContinue} label="Continue match">
                <span>
                  Continue match
                  <small>
                    {m.players.length} players · {m.players.find((p) => p.home)?.name ?? 'you'} on square {m.players.find((p) => p.home)?.pos}
                  </small>
                </span>
              </Btn>
              <Btn kind="blue" onClick={() => setConfirmNew(true)}>
                New match
              </Btn>
            </>
          ) : (
            <Btn kind="go" big icon="play" onClick={onNew}>
              Play!
            </Btn>
          )}
          <div className="tt-menu__row">
            <Btn kind="gold" icon="shop" onClick={onShop} label={`Toy Shop${freshShop ? `, ${freshShop} new` : ''}`}>
              Toy Shop
              {freshShop > 0 && <span className="tt-dot">{freshShop}</span>}
            </Btn>
            <Btn kind="pink" icon="book" onClick={onCollection} label={`My Collection${freshCount ? `, ${freshCount} new` : ''}`}>
              Collection
              {freshCount > 0 && <span className="tt-dot">{freshCount}</span>}
            </Btn>
          </div>
          <div className="tt-menu__row">
            <Btn kind="plain" icon="trophy" onClick={onAwards} label={`Awards, ${save.achievements.length} of ${ACHIEVEMENTS.length}`}>
              Awards {save.achievements.length}/{ACHIEVEMENTS.length}
            </Btn>
            <Btn kind="plain" icon="help" onClick={() => setGuide(true)}>
              How to play
            </Btn>
          </div>
          <p className="tt-menu__count">
            {save.characters.length}/{CHARACTERS.length} characters · {save.toys.length}/{TOYS.length} toys
          </p>
        </nav>
      </div>

      {guide && (
        <Dialog title="How to play" onClose={() => setGuide(false)} className="tt-dialog--wide" actions={<Btn kind="go" onClick={() => setGuide(false)}>Got it!</Btn>}>
          <Guide />
        </Dialog>
      )}
      {confirmNew && (
        <Dialog
          title="Start a new match?"
          onClose={() => setConfirmNew(false)}
          actions={
            <>
              <Btn kind="soft" onClick={() => setConfirmNew(false)}>
                Keep my match
              </Btn>
              <Btn
                kind="pink"
                onClick={() => {
                  setConfirmNew(false);
                  onNew();
                }}
              >
                Yes, new match
              </Btn>
            </>
          }
        >
          <p>Your saved match will end with no stars. Toys you found in it are yours to keep.</p>
        </Dialog>
      )}
    </section>
  );
}
