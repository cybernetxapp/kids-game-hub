import { useEffect, useRef, type CSSProperties } from 'react';
import { fishById } from '../data/fish';
import { PIECES_PER_MAP, PLACES, type PlaceDef } from '../data/places';
import { describeWish, wishCoins, type WishInfo } from '../data/wishes';
import type { PlaceId } from '../data/zones';
import { itemById } from '../data/equipment';
import { gearOf, wishElsewhere, type DeepSeaSave } from '../progress/save';
import { drawFish, fishPicture } from '../render/fishArt';
import { TAU, vgrad, type Draw } from '../render/drawKit';
import type { Ctx } from '../render/fishKit';
import { citySky, frozenSky, iceberg, ruin } from '../render/placeArt';
import { bottle, chest, clam, coralGarden, mapPiece } from '../render/props';
import { CheckIcon, CloseIcon, CoinIcon, HookIcon, LockIcon } from './icons';

/** The map of places to sail to, and Captain Pip's wish list. */

/** A still picture of a treasure (or anything drawn about 1 unit wide). */
export function PropPicture({ draw, size = 72 }: { draw: Draw; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext('2d');
    if (!c) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, size * 2, size * 2);
    c.translate(size, size);
    c.scale(size * 1.75, size * 1.75);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    draw(c, 1);
  }, [draw, size]);
  return <canvas ref={ref} width={size * 2} height={size * 2} style={{ width: size, height: size }} aria-hidden="true" />;
}

export const PROPS = { chest: ((c, t) => chest(c, t)) as Draw, clam: ((c, t) => clam(c, t)) as Draw, bottle, mapPiece };

function WishPicture({ info }: { info: WishInfo }) {
  if (info.fish) return <img src={fishPicture(info.fish, 110)} alt="" draggable={false} />;
  if (info.prop === 'chest') return <PropPicture draw={PROPS.chest} size={58} />;
  return <HookIcon size={40} />;
}

export function WishPanel(props: { save: DeepSeaSave; onClose(): void }) {
  const { save } = props;
  const reach = itemById(gearOf(save).line)?.depth ?? 100;
  return (
    <div className="dsc-overlay dsc-dim" onPointerDown={(e) => e.target === e.currentTarget && props.onClose()}>
      <div className="dsc-sheet dsc-wishes" role="dialog" aria-modal="true" aria-labelledby="dsc-wish-title">
        <h2 id="dsc-wish-title" className="dsc-panel__title">
          Captain Pip’s wish list
        </h2>
        <ul>
          {save.wishes.map((w, i) => {
            const info = describeWish(w.key);
            if (!info) return null;
            const where = wishElsewhere(save, w.key);
            return (
              <li key={`${w.key}-${i}`}>
                <span className="dsc-wishes__pic">
                  <WishPicture info={info} />
                </span>
                <span className="dsc-wishes__text">
                  <b>{info.text}</b>
                  {where && <small className="dsc-wishes__where">Sail to {where.name}</small>}
                  <span className="dsc-wishes__dots" role="img" aria-label={`${w.have} of ${info.goal} done`}>
                    {Array.from({ length: info.goal }, (_, k) => (
                      <i key={k} className={k < w.have ? 'on' : ''}>
                        {k < w.have && <CheckIcon size={14} />}
                      </i>
                    ))}
                  </span>
                </span>
                <span className="dsc-wishes__coins" aria-label={`${wishCoins(w.key, reach)} Shell Coins`}>
                  <CoinIcon size={20} /> {wishCoins(w.key, reach).toLocaleString('en-GB')}
                </span>
              </li>
            );
          })}
        </ul>
        <div className="dsc-sheet__row">
          <span className="dsc-wishes__done">{save.wishesDone > 0 ? `${save.wishesDone} ${save.wishesDone === 1 ? 'wish' : 'wishes'} granted so far!` : 'Take your time. Wishes never run out.'}</span>
          {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
          <button type="button" className="dsc-btn dsc-btn--go" autoFocus onClick={props.onClose}>
            <CheckIcon /> OK
          </button>
        </div>
      </div>
    </div>
  );
}

function drawPlace(c: Ctx, id: PlaceId, w: number, h: number) {
  const sea = h * 0.45;
  const u = h / 4.4;
  if (id === 'frozen') frozenSky(c, w, sea, u, 3);
  else if (id === 'city') citySky(c, w, sea, u, 3);
  else {
    c.fillStyle = vgrad(c, 0, sea, '#5EC2FF', '#E4F7FF');
    c.fillRect(0, 0, w, sea + 2);
    c.fillStyle = '#FFE680';
    c.beginPath();
    c.arc(w * 0.8, sea * 0.42, u * 0.42, 0, TAU);
    c.fill();
    c.fillStyle = '#7CC7A6';
    c.beginPath();
    c.ellipse(w * 0.2, sea, w * 0.17, u * 0.42, 0, Math.PI, 0);
    c.fill();
  }
  const water = { ocean: ['#43D3F2', '#1477BF'], frozen: ['#92DEF0', '#22659E'], city: ['#45BDB8', '#115064'] }[id];
  c.fillStyle = vgrad(c, sea, h, water[0], water[1]);
  c.fillRect(0, sea, w, h - sea);
  c.strokeStyle = 'rgba(255,255,255,.9)';
  c.lineWidth = 3;
  c.beginPath();
  for (let x = 0; x <= w + 8; x += 8) c.lineTo(x, sea + Math.sin(x * 0.05) * 2.5);
  c.stroke();
  const put = (f: (c: Ctx) => void, x: number, y: number, s: number, dir = 1) => {
    c.save();
    c.translate(x * w, y * h);
    c.scale(s * u * dir, s * u);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    f(c);
    c.restore();
    c.globalAlpha = 1;
  };
  const fish = (fid: string, x: number, y: number, s: number, dir = 1) => {
    const def = fishById(fid);
    if (def) put((q) => drawFish(q, def, { t: 1, still: true }), x, y, s, dir);
  };
  if (id === 'frozen') {
    put((q) => iceberg(q, 1), 0.12, 0.8, 0.9);
    fish('baby-narwhal', 0.55, 0.75, 2);
    fish('diving-penguin', 0.87, 0.62, 0.9, -1);
  } else if (id === 'city') {
    put((q) => ruin(q, 1), 0.13, 1, 1.5);
    put((q) => ruin(q, 1), 0.9, 1, 1.1);
    fish('clockwork-carp', 0.55, 0.75, 1.75);
    fish('nautilus', 0.27, 0.66, 0.8);
  } else {
    put((q) => coralGarden(q, 1), 0.14, 0.9, 1.2);
    fish('clownfish', 0.42, 0.68, 0.9);
    fish('sea-turtle', 0.7, 0.75, 1.5, -1);
  }
}

function PlacePicture({ id }: { id: PlaceId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext('2d');
    if (!c) return;
    c.setTransform(2, 0, 0, 2, 0, 0);
    drawPlace(c, id, 300, 170);
  }, [id]);
  return <canvas ref={ref} width={600} height={340} aria-hidden="true" />;
}

function Pieces({ place, found }: { place: PlaceDef; found: number }) {
  const have = Math.max(0, Math.min(PIECES_PER_MAP, found - (place.pieces - PIECES_PER_MAP)));
  return (
    <span className="dsc-place__pieces" role="img" aria-label={`${have} of ${PIECES_PER_MAP} map pieces`}>
      {Array.from({ length: PIECES_PER_MAP }, (_, i) => (
        <i key={i} className={i < have ? 'on' : ''} />
      ))}
      <b>
        {have}/{PIECES_PER_MAP} map pieces
      </b>
    </span>
  );
}

export function MapPanel(props: { save: DeepSeaSave; onSail(id: PlaceId): void; onClose(): void }) {
  const { save } = props;
  return (
    <div className="dsc-overlay dsc-panel dsc-map" role="dialog" aria-modal="true" aria-label="Where to sail">
      <header className="dsc-panel__head">
        <h2 className="dsc-panel__title">Where shall we sail?</h2>
        <button type="button" className="dsc-btn dsc-btn--light dsc-btn--icon dsc-btn--small" onClick={props.onClose} aria-label="Close">
          <CloseIcon />
        </button>
      </header>
      <div className="dsc-places">
        {PLACES.map((p) => {
          const open = save.mapPieces >= p.pieces;
          const here = save.place === p.id;
          return (
            <article key={p.id} className={`dsc-place${open ? '' : ' is-locked'}${here ? ' is-here' : ''}`}>
              <div className="dsc-place__pic">
                <PlacePicture id={p.id} />
                {!open && (
                  <span className="dsc-place__lock">
                    <LockIcon size={34} />
                  </span>
                )}
              </div>
              <h3>{p.name}</h3>
              <p>{open ? p.tagline : 'Find map pieces on your dives to open it.'}</p>
              {open && (
                <span className="dsc-boat__zones" aria-hidden="true">
                  {p.world.zones.map((z) => (
                    <i key={z.id} className={save.zones.includes(z.id) ? 'on' : ''} style={{ '--zc': z.accent } as CSSProperties} />
                  ))}
                </span>
              )}
              {open ? (
                here ? (
                  <span className="dsc-item__using">You are here</span>
                ) : (
                  <button type="button" className="dsc-btn dsc-btn--go dsc-btn--small" onClick={() => props.onSail(p.id)}>
                    Sail here
                  </button>
                )
              ) : (
                <Pieces place={p} found={save.mapPieces} />
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
