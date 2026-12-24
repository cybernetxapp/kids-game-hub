import { useEffect, useState } from 'react';
import { ToyCharacter } from '../art/Characters';
import { DieFace, HatIcon, LockIcon, StarIcon, ToyIcon } from '../art/Icons';
import { ACHIEVEMENT_BY_ID } from '../data/achievements';
import { CHARACTER_BY_ID } from '../data/characters';
import { COSMETIC_BY_ID, SHOP, type ShopCategory, type ShopEntry } from '../data/shop';
import { TOY_BY_ID } from '../data/toys';
import { owns, type AwardResult, type ToySave } from '../progress/save';
import { NewAwards, VictoryEffect } from './Results';
import { Btn, Dialog, Screen, Stars } from './kit';

/**
 * The Toy Shop: everything costs stars earned by playing. No money, no adverts, nothing random.
 * Every purchase is confirmed first; owned items show "Yours!" and can be put on (equipped).
 */

const TABS: { id: ShopCategory; label: string }[] = [
  { id: 'character', label: 'Toys to play' },
  { id: 'dice', label: 'Dice' },
  { id: 'hat', label: 'Hats' },
  { id: 'effect', label: 'Victory' },
  { id: 'toy', label: 'Collectibles' },
];

export function ItemPicture({ entry, size = 72, locked }: { entry: Pick<ShopEntry, 'id' | 'category'>; size?: number; locked?: boolean }) {
  switch (entry.category) {
    case 'character':
      return <ToyCharacter id={entry.id} size={size} locked={locked} />;
    case 'dice':
      return <DieFace value={5} skin={entry.id} size={size} />;
    case 'hat':
      return <HatIcon id={entry.id} size={size} />;
    case 'toy':
      return <ToyIcon id={entry.id} size={size} />;
    case 'effect':
      return (
        <span className={`tt-effect-swatch tt-effect-swatch--${entry.id.replace('fx-', '')}`} style={{ width: size, height: size }}>
          {(COSMETIC_BY_ID.get(entry.id)?.colors ?? []).map((c, i) => (
            <i key={i} style={{ background: c, ['--i' as string]: i }} />
          ))}
        </span>
      );
  }
}

export function describeItem(id: string): string {
  return CHARACTER_BY_ID.get(id)?.about ?? COSMETIC_BY_ID.get(id)?.blurb ?? TOY_BY_ID.get(id)?.blurb ?? '';
}

interface Props {
  save: ToySave;
  /** Returns any awards the purchase earned, or null if it didn't go through. */
  onBuy: (id: string) => AwardResult[] | null;
  onEquip: (id: string, slot: 'character' | 'dice' | 'hat' | 'effect') => void;
  onSeen: (ids: string[]) => void;
  onBack: () => void;
  motion: 'lively' | 'calm' | 'off';
}

export function Shop({ save, onBuy, onEquip, onSeen, onBack, motion }: Props) {
  const [tab, setTab] = useState<ShopCategory>('character');
  const [confirm, setConfirm] = useState<ShopEntry | null>(null);
  const [thanks, setThanks] = useState<{ entry: ShopEntry; awards: AwardResult[] } | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const items = SHOP.filter((s) => s.category === tab);

  // Things on this tab stop being "New!" once they've been on screen for a moment.
  useEffect(() => {
    const ids = SHOP.filter((s) => s.category === tab && save.fresh.includes(s.id)).map((s) => s.id);
    if (!ids.length) return;
    const h = setTimeout(() => onSeen(ids), 2500);
    return () => clearTimeout(h);
  }, [tab, save.fresh, onSeen]);

  const equippedId = (e: ShopEntry) =>
    e.category === 'character' ? save.equipped.character === e.id : e.category === 'dice' ? save.equipped.dice === e.id : e.category === 'hat' ? save.equipped.hat === e.id : e.category === 'effect' ? save.equipped.effect === e.id : false;

  return (
    <Screen title="Toy Shop" onBack={onBack} right={<Stars n={save.stars} big />} className="tt-shop">
      <div className="tt-tabs" role="tablist" aria-label="Shop sections">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={`tt-tab${tab === t.id ? ' tt-tab--on' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
            {tab !== t.id && SHOP.some((s) => s.category === t.id && save.fresh.includes(s.id)) && <span className="tt-tab__new">New!</span>}
          </button>
        ))}
      </div>
      {tab === 'dice' || tab === 'hat' || tab === 'effect' ? (
        <p className="tt-note">Already yours: {tab === 'dice' ? 'Classic Dice' : tab === 'effect' ? 'Confetti' : 'no hat'}. Tap &ldquo;Use&rdquo; to switch.</p>
      ) : null}
      <ul className="tt-shop__grid" role="tabpanel">
        {tab !== 'character' && tab !== 'toy' && (
          <li className="tt-shop__item tt-shop__item--owned">
            <ItemPicture entry={{ id: tab === 'dice' ? 'dice-classic' : tab === 'effect' ? 'fx-confetti' : 'hat-none', category: tab }} />
            <b>{tab === 'dice' ? 'Classic Dice' : tab === 'effect' ? 'Confetti' : 'No hat'}</b>
            {(tab === 'dice' ? save.equipped.dice === 'dice-classic' : tab === 'effect' ? save.equipped.effect === 'fx-confetti' : save.equipped.hat === null) ? (
              <span className="tt-shop__state tt-shop__state--using">Using</span>
            ) : (
              <Btn kind="blue" onClick={() => (tab === 'hat' ? onEquip('', 'hat') : onEquip(tab === 'dice' ? 'dice-classic' : 'fx-confetti', tab))}>
                Use
              </Btn>
            )}
          </li>
        )}
        {items.map((e) => {
          const have = owns(save, e.id);
          const award = e.award ? ACHIEVEMENT_BY_ID.get(e.award) : undefined;
          const afford = e.price !== null && save.stars >= e.price;
          const isNew = save.fresh.includes(e.id);
          return (
            <li key={e.id} className={`tt-shop__item${have ? ' tt-shop__item--owned' : ''}`}>
              {isNew && <span className="tt-new">New!</span>}
              <button type="button" className="tt-shop__pic" onClick={() => e.category === 'effect' && setPreview(e.id)} aria-label={e.category === 'effect' ? `Preview ${e.name}` : e.name} tabIndex={e.category === 'effect' ? 0 : -1}>
                <ItemPicture entry={e} />
                {!have && e.price === null && (
                  <span className="tt-shop__lock">
                    <LockIcon size={24} />
                  </span>
                )}
              </button>
              <b>{e.name}</b>
              <small>{describeItem(e.id)}</small>
              {have ? (
                e.category === 'toy' ? (
                  <span className="tt-shop__state">Yours!</span>
                ) : equippedId(e) ? (
                  <span className="tt-shop__state tt-shop__state--using">Using</span>
                ) : (
                  <Btn kind="blue" onClick={() => onEquip(e.id, e.category as 'character' | 'dice' | 'hat' | 'effect')}>
                    Use
                  </Btn>
                )
              ) : e.price !== null ? (
                <Btn kind={afford ? 'gold' : 'soft'} onClick={() => setConfirm(e)} label={`Buy ${e.name} for ${e.price} stars`}>
                  <StarIcon size={20} /> {e.price}
                </Btn>
              ) : (
                <span className="tt-shop__award">Award: {award?.name}</span>
              )}
            </li>
          );
        })}
      </ul>

      {confirm && (
        <Dialog
          title={save.stars >= (confirm.price ?? 0) ? `Buy ${confirm.name}?` : 'Not enough stars yet'}
          onClose={() => setConfirm(null)}
          actions={
            save.stars >= (confirm.price ?? 0) ? (
              <>
                <Btn kind="soft" onClick={() => setConfirm(null)}>
                  No thanks
                </Btn>
                <Btn
                  kind="gold"
                  onClick={() => {
                    const awards = onBuy(confirm.id);
                    setConfirm(null);
                    if (awards) setThanks({ entry: confirm, awards });
                  }}
                >
                  Yes, buy it!
                </Btn>
              </>
            ) : (
              <Btn kind="go" onClick={() => setConfirm(null)}>
                OK
              </Btn>
            )
          }
        >
          <div className="tt-confirm">
            <ItemPicture entry={confirm} size={96} />
            {save.stars >= (confirm.price ?? 0) ? (
              <p>
                It costs <b>{confirm.price} stars</b>. You have {save.stars}, so you&rsquo;ll have {save.stars - (confirm.price ?? 0)} left.
              </p>
            ) : (
              <p>
                It costs {confirm.price} stars and you have {save.stars}. Play a match to earn {(confirm.price ?? 0) - save.stars} more!
              </p>
            )}
          </div>
        </Dialog>
      )}
      {thanks && (
        <Dialog title={`${thanks.entry.name} is yours!`} onClose={() => setThanks(null)} actions={<Btn kind="go" onClick={() => setThanks(null)}>Yay!</Btn>}>
          <div className="tt-confirm">
            <ItemPicture entry={thanks.entry} size={110} />
            {thanks.entry.category !== 'toy' && <p>Tap &ldquo;Use&rdquo; to take it to your next match.</p>}
            {thanks.awards.length > 0 && <NewAwards awards={thanks.awards} />}
          </div>
        </Dialog>
      )}
      {preview && (
        <div className="tt-preview" onClick={() => setPreview(null)} role="dialog" aria-label="Victory effect preview">
          <VictoryEffect effect={preview} motion={motion === 'off' ? 'calm' : motion} />
          <p>{COSMETIC_BY_ID.get(preview)?.name}: tap to close</p>
        </div>
      )}
    </Screen>
  );
}
