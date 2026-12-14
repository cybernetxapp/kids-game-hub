import { useEffect, useRef, useState } from 'react';
import { foodById } from '../data/foods';
import { formatClock } from '../engine/clock';
import { CROPS, CROP_IDS, growth, isThirsty } from '../engine/garden';
import type { Crop, Plot, Season, TinySave } from '../engine/types';
import { GardenScene, type GardenPlay } from '../render/GardenScene';
import { drawCrop } from '../render/gardenArt';
import { Icon } from './icons';
import { ArtCanvas, Btn, FoodPic, Screen, Sheet } from './kit';
import { GAMES, type GameId } from './minigames/games';

/**
 * The garden: grow free food in real time, push the pet on the swing, splash in the pond and play
 * the two garden games. Everything that can be tapped in the picture also has a button.
 */

export interface GardenProps {
  save: TinySave;
  now: number;
  hour: number;
  season: Season;
  calm: boolean;
  paused: boolean;
  toast: { id: number; text: string } | null;
  onBack: () => void;
  onPlant: (plot: number, crop: Crop) => boolean;
  onWater: (plot: number) => boolean;
  onPick: (plot: number) => boolean;
  /** Returns true if the pet was happy to play. */
  onPlay: (kind: 'swing' | 'splash' | 'pet') => boolean;
  onGame: (id: GameId) => void;
  onSfx: (s: 'open' | 'close') => void;
}

type Job = 'plant' | 'water' | 'pick' | 'grow';

function jobFor(plot: Plot | null, now: number): Job {
  if (!plot) return 'plant';
  if (growth(plot, now) >= 1) return 'pick';
  return isThirsty(plot, now) ? 'water' : 'grow';
}
const JOB_TEXT: Record<Job, string> = { plant: 'Plant', water: 'Water', pick: 'Pick!', grow: 'Growing' };

export function GardenScreen(props: GardenProps) {
  const { save, now, calm } = props;
  const pet = save.pet;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<GardenScene | null>(null);
  const [planting, setPlanting] = useState<number | null>(null);
  const out = pet && !pet.asleep && !pet.passed && pet.stage !== 'egg' ? pet : null;

  const react = (k: GardenPlay) => sceneRef.current?.react(k);
  const tend = (i: number) => {
    const job = jobFor(save.garden.plots[i], now);
    if (job === 'plant') {
      props.onSfx('open');
      setPlanting(i);
    } else if ((job === 'pick' && props.onPick(i)) || (job === 'water' && props.onWater(i))) react('cheer');
  };
  const play = (kind: 'swing' | 'splash' | 'pet') => {
    if (props.onPlay(kind)) react(kind);
  };
  const actions = useRef({ tend, play });
  actions.current = { tend, play };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let scene: GardenScene;
    try {
      scene = new GardenScene(canvas, {
        onPlot: (i) => actions.current.tend(i),
        onSwing: () => actions.current.play('swing'),
        onPond: () => actions.current.play('splash'),
        onPet: () => actions.current.play('pet'),
      });
    } catch {
      return;
    }
    sceneRef.current = scene;
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => scene.resize()) : null;
    ro?.observe(canvas);
    if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__tinyGarden = scene;
    return () => {
      ro?.disconnect();
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setInput({
      pet: out ? { species: out.species, stage: out.stage, form: out.form, look: out.look, wear: out.wear } : null,
      expr: !out ? 'normal' : out.sick ? 'sick' : out.needs.happy < 25 || out.needs.fullness < 15 ? 'sad' : out.needs.energy < 25 ? 'sleepy' : 'normal',
      hour: props.hour,
      season: props.season,
      plots: save.garden.plots.map((p) => p && { crop: p.crop, growth: growth(p, now), thirsty: isThirsty(p, now) }),
      calm,
      paused: props.paused,
    });
  });

  const basket = Object.entries(save.garden.basket).filter(([, n]) => n > 0);
  return (
    <Screen
      title="Garden"
      subtitle={`${props.season[0].toUpperCase()}${props.season.slice(1)} · ${formatClock(props.hour)}`}
      onBack={props.onBack}
      className="tt-garden"
      right={
        <span className="tt-basket" aria-label={basket.length ? `Basket: ${basket.map(([id, n]) => `${n} ${foodById(id)?.name}`).join(', ')}` : 'The basket is empty'}>
          {basket.length ? basket.map(([id, n]) => (
            <span key={id}>
              <FoodPic id={id} size={30} />
              {n}
            </span>
          )) : <small>Basket empty</small>}
        </span>
      }
    >
      <div className="tt-garden__view">
        <canvas ref={canvasRef} className="tt-canvas" role="img" aria-label="The garden: a tree with a swing, a vegetable bed and a pond" />
        {props.toast && (
          <div key={props.toast.id} className="tt-toast" role="status" aria-live="polite">
            {props.toast.text}
          </div>
        )}
        {pet && !out && <div className="tt-egghint">{pet.stage === 'egg' ? 'Your egg is keeping warm indoors.' : `${pet.name} is asleep indoors. You can still look after the plants.`}</div>}
      </div>
      <div className="tt-garden__bar">
        <div className="tt-plots" role="group" aria-label="Vegetable plots">
          {save.garden.plots.map((p, i) => {
            const job = jobFor(p, now);
            const g = p ? growth(p, now) : 0;
            return (
              <button key={i} type="button" className={`tt-plot is-${job}`} onClick={() => tend(i)} disabled={job === 'grow'} aria-label={`Plot ${i + 1}: ${p ? `${CROPS[p.crop].name}, ${Math.round(g * 100)}% grown. ` : 'empty. '}${JOB_TEXT[job]}`}>
                {p ? <ArtCanvas size={44} deps={`${p.crop}${Math.round(g * 20)}`} draw={(c) => drawCrop(c, p.crop, g, 22, 40, 0.74)} /> : <Icon name="grow" size={30} />}
                <span className="tt-plot__bar" aria-hidden="true">
                  <span style={{ width: `${g * 100}%` }} />
                </span>
                <b>{JOB_TEXT[job]}</b>
              </button>
            );
          })}
        </div>
        <div className="tt-garden__play">
          <Btn icon="play" onClick={() => play('swing')} disabled={!out}>
            Swing
          </Btn>
          <Btn icon="clean" onClick={() => play('splash')} disabled={!out}>
            Splash
          </Btn>
          {GAMES.filter((g) => g.garden).map((g) => (
            <Btn key={g.id} icon={g.icon} kind="soft" onClick={() => props.onGame(g.id)} disabled={!out}>
              {g.name}
            </Btn>
          ))}
        </div>
      </div>
      {planting !== null && (
        <Sheet
          title="What shall we plant?"
          onClose={() => {
            props.onSfx('close');
            setPlanting(null);
          }}
        >
          <div className="tt-foodgrid">
            {CROP_IDS.map((id) => (
              <button
                key={id}
                type="button"
                className="tt-food"
                onClick={() => {
                  if (props.onPlant(planting, id)) react('cheer');
                  setPlanting(null);
                }}
              >
                <FoodPic id={CROPS[id].food} size={62} />
                <span>{CROPS[id].name}</span>
                <small>About {CROPS[id].hours} hours</small>
              </button>
            ))}
          </div>
          <p className="tt-hint">Seeds are free. Plants keep growing while the game is closed. Watered plants grow faster, and they never wilt, so there's no rush.</p>
        </Sheet>
      )}
    </Screen>
  );
}
