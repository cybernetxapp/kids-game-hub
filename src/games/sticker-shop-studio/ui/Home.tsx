import { useState } from 'react';
import { artOf } from '../art';
import { TOTAL_STARS } from '../data/challenges';
import { nextSet, SETS } from '../data/sets';
import { shopById, SHOPS } from '../data/shops';
import type { ShopId } from '../data/types';
import type { Scene } from '../engine/scene';
import { ALBUM_MAX, starsOf, type Creation, type StudioSave } from '../progress/save';
import { Icon, Logo } from './icons';
import { Btn, Dialog, ScenePicture } from './kit';

/** The front page: pick a shop, carry on, try an idea, or look through saved creations. */
interface Props {
  save: StudioSave;
  nickname: string;
  /** What each shop looks like now (its ready-made layout until it has been opened). */
  sceneOf: (shop: ShopId) => Scene;
  onOpen: (shop: ShopId) => void;
  onIdeas: () => void;
  onReuse: (c: Creation) => void;
  onDelete: (id: number) => void;
}

export function Home({ save, nickname, sceneOf, onOpen, onIdeas, onReuse, onDelete }: Props) {
  const [view, setView] = useState<Creation | null>(null);
  const [sure, setSure] = useState(false);
  const stars = starsOf(save);
  const next = nextSet(stars);
  const close = () => {
    setView(null);
    setSure(false);
  };
  return (
    <div className="sss-home">
      <header className="sss-home__head">
        <Logo />
        <p>Hi {nickname}! Which shop shall we decorate?</p>
      </header>

      {save.last && (
        <Btn kind="go" icon="play" className="sss-continue" onClick={() => onOpen(save.last!)}>
          Continue decorating
        </Btn>
      )}

      <ul className="sss-shops" aria-label="Shops">
        {SHOPS.map((s) => (
          <li key={s.id}>
            <button type="button" className="sss-shop" style={{ '--shop': s.color, '--shop-soft': s.soft } as React.CSSProperties} aria-label={`Decorate the ${s.name}`} onClick={() => onOpen(s.id)}>
              <ScenePicture shop={s.id} scene={sceneOf(s.id)} alt="" />
              <span>{s.name}</span>
            </button>
          </li>
        ))}
      </ul>

      <button type="button" className="sss-ideas-door" onClick={onIdeas} aria-label={`Decorating ideas. You have ${stars} of ${TOTAL_STARS} stars`}>
        <img src={artOf(next ? next.face : 'rainbow').url} alt="" />
        <span>
          <b>Decorating ideas</b>
          <small>{next ? `${next.stars - stars} more ${next.stars - stars === 1 ? 'star opens' : 'stars open'} ${next.name}` : `All ${SETS.length} special collections are open!`}</small>
        </span>
        <span className="sss-count"><Icon name="star" size={26} />{stars}</span>
      </button>

      <section className="sss-album" aria-label="My Creations">
        <h2><Icon name="album" size={30} /> My Creations {save.album.length > 0 && <small>{save.album.length} of {ALBUM_MAX}</small>}</h2>
        {save.album.length === 0 ? (
          <p className="sss-empty">Tap the camera while you decorate to keep a picture here.</p>
        ) : (
          <ul>
            {save.album.map((c) => (
              <li key={c.id}>
                <button type="button" className="sss-photo" aria-label={`Look at ${shopById(c.shop).name}, creation ${c.id}`} onClick={() => setView(c)}>
                  <ScenePicture shop={c.shop} scene={c.stickers} alt="" width={260} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {view && (
        <Dialog
          title={sure ? 'Throw this one away?' : `My ${shopById(view.shop).name}`}
          className="sss-dialog--photo"
          onClose={close}
          actions={
            sure ? (
              <>
                <Btn onClick={() => setSure(false)}>Keep it</Btn>
                <Btn kind="pink" icon="bin" onClick={() => { onDelete(view.id); close(); }}>Throw away</Btn>
              </>
            ) : (
              <>
                <Btn kind="go" icon="play" onClick={() => { close(); onReuse(view); }}>Decorate this again</Btn>
                <Btn icon="bin" label="Throw this creation away" onClick={() => setSure(true)} />
              </>
            )
          }
        >
          <ScenePicture shop={view.shop} scene={view.stickers} alt={`Your saved ${shopById(view.shop).name}`} width={760} />
        </Dialog>
      )}
    </div>
  );
}
