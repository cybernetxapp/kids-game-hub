import { artOf } from '../art';
import { CHALLENGES, TOTAL_STARS } from '../data/challenges';
import { SETS } from '../data/sets';
import { SHOPS } from '../data/shops';
import { STICKERS } from '../data/stickers';
import { starsOf, type StudioSave } from '../progress/save';
import { Icon } from './icons';
import { Btn, Stars } from './kit';

/** Creative challenges, and the special collections their stars open. */
export function Ideas({ save, onStart, onBack }: { save: StudioSave; onStart: (id: string) => void; onBack: () => void }) {
  const stars = starsOf(save);
  return (
    <div className="sss-page">
      <header className="sss-page__head">
        <Btn icon="back" label="Back" onClick={onBack} />
        <h1>Decorating ideas</h1>
        <span className="sss-count" role="img" aria-label={`${stars} of ${TOTAL_STARS} stars`}><Icon name="star" size={26} />{stars}</span>
      </header>
      <ul className="sss-sets" aria-label="Special collections">
        {SETS.map((s) => {
          const open = stars >= s.stars;
          return (
            <li key={s.id} className={open ? 'is-open' : ''} aria-label={open ? `${s.name}, open` : `${s.name}, opens with ${s.stars} stars`}>
              <img src={artOf(s.face).url} alt="" />
              <b>{s.name}</b>
              <small>{open ? `${STICKERS.filter((d) => d.set === s.id).length} stickers` : <><Icon name="star" size={18} /> {s.stars}</>}</small>
              {open && <Icon name="tick" size={26} />}
            </li>
          );
        })}
      </ul>
      {SHOPS.map((shop) => (
        <section key={shop.id} style={{ '--shop': shop.color, '--shop-soft': shop.soft } as React.CSSProperties} className="sss-idea-group" aria-label={shop.name}>
          <h2>{shop.name}</h2>
          <ul className="sss-ideas">
            {CHALLENGES.filter((c) => c.shop === shop.id).map((c) => (
              <li key={c.id}>
                <button type="button" className="sss-idea-card" onClick={() => onStart(c.id)}>
                  <img src={artOf(c.goals[0].hint).url} alt="" />
                  <span>{c.name}</span>
                  <Stars n={save.done.includes(c.id) ? c.stars : 0} of={c.stars} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
