import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ToyCharacter, type Anim, type Expression } from '../art/Characters';
import { DieFace, EventIcon, KeyIcon, ShieldIcon, StarIcon, ToyIcon } from '../art/Icons';
import type { Sfx, Sound } from '../audio/Sound';
import { CHARACTER_BY_ID } from '../data/characters';
import { TOY_BY_ID } from '../data/toys';
import { FINISH } from '../engine/board';
import type { MatchController } from '../engine/controller';
import { EVENTS } from '../engine/events';
import { currentPlayer, mapOf, type MatchState, type Step } from '../engine/match';
import type { Motion } from '../progress/save';
import { Board, describeSquare, type TokenView } from './Board';
import { Clock } from './clock';
import { Guide } from './Guide';
import { Btn, Dialog, UiIcon } from './kit';

/**
 * The match screen. It shows the controller's state and plays each turn's script step by step
 * (dice, walking, ramps, slides, surprises), then tells the controller it's done so the next
 * player can go. All waiting goes through a pausable Clock.
 */

interface Timing {
  roll: number;
  step: number;
  ramp: number;
  slide: number;
  event: number;
  overshoot: number;
  next: number;
  bonus: number;
  win: number;
}

export const TIMING: Record<Motion, Timing> = {
  lively: { roll: 750, step: 250, ramp: 950, slide: 1050, event: 2000, overshoot: 1400, next: 500, bonus: 1100, win: 2600 },
  calm: { roll: 450, step: 300, ramp: 900, slide: 900, event: 2000, overshoot: 1400, next: 400, bonus: 1000, win: 1800 },
  off: { roll: 120, step: 0, ramp: 0, slide: 0, event: 1700, overshoot: 1200, next: 200, bonus: 900, win: 900 },
};

/** Computer turns play a little faster, so children spend less time watching and more time rolling. */
export function brisk(t: Timing): Timing {
  return { ...t, roll: t.roll * 0.75, step: t.step * 0.75, ramp: t.ramp * 0.8, slide: t.slide * 0.8, event: t.event * 0.85, next: t.next * 0.75 };
}

const EVENT_SFX: Record<string, Sfx> = {
  jack: 'pop',
  treasure: 'chest',
  rocket: 'rocket',
  windup: 'key',
  tumble: 'tumble',
  bouncy: 'boing',
  gift: 'chest',
  train: 'train',
  slippery: 'slide',
  golden: 'star',
  bubble: 'bubble',
};

type EventStep = Extract<Step, { t: 'event' }>;

/** What a player is carrying, as shown in the standings. */
interface Held {
  key: boolean;
  shield: boolean;
  stars: number;
}
const heldBy = (state: MatchState): Held[] => state.players.map(({ key, shield, stars }) => ({ key, shield, stars }));

interface Props {
  controller: MatchController;
  motion: Motion;
  sound: Sound;
  dice: string;
  hat: string | null;
  /** Hub pause (pause menu, app in background). */
  hubPaused: boolean;
  onFinished: (state: MatchState) => void;
  onRestart: () => void;
  onLeave: () => void;
}

export function GameScreen({ controller, motion, sound, dice, hat, hubPaused, onFinished, onRestart, onLeave }: Props) {
  const subscribe = useCallback((fn: () => void) => controller.subscribe(fn), [controller]);
  // Re-render whenever the controller changes (phase, state, pause).
  const version = useSyncExternalStore(
    subscribe,
    () => `${controller.scriptId}:${controller.phase}:${controller.paused}`,
    () => '',
  );
  const state = controller.state;

  const [shown, setShown] = useState<number[]>(() => state.players.map((p) => p.pos));
  const [moveMs, setMoveMs] = useState<number[]>(() => state.players.map(() => 0));
  const [anims, setAnims] = useState<Anim[]>(() => state.players.map(() => 'idle'));
  const [exprs, setExprs] = useState<Expression[]>(() => state.players.map(() => 'idle'));
  // The saved state is already the finished turn, so these change only as the script reveals them.
  const [held, setHeld] = useState<Held[]>(() => heldBy(state));
  const [active, setActive] = useState(() => currentPlayer(state));
  const [die, setDie] = useState<{ value: number; rolling: boolean }>({ value: state.lastRoll ?? 1, rolling: false });
  const [popup, setPopup] = useState<EventStep | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  /** false: the camera follows the toy close up. true: the whole board fits on screen. */
  const [overview, setOverview] = useState(false);
  const [menu, setMenu] = useState<'none' | 'pause' | 'restart' | 'leave' | 'guide' | 'pause-guide'>('none');
  const [useKey, setUseKey] = useState(false);
  const [explain, setExplain] = useState<string | null>(null);
  const [won, setWon] = useState<number | null>(null);

  // While the die tumbles, flick through faces (just for show: the real roll is already decided).
  const [spinFace, setSpinFace] = useState(1);
  useEffect(() => {
    if (!die.rolling) return;
    const h = setInterval(() => setSpinFace((f) => (f % 6) + 1), 90);
    return () => clearInterval(h);
  }, [die.rolling]);

  const clock = useRef(new Clock()).current;
  const popupTimer = useRef<number | null>(null);
  const playing = useRef(0);

  // Pausing: hub pause or our own pause menu freezes animations and the computer players.
  const paused = hubPaused || menu !== 'none';
  useEffect(() => {
    if (paused) {
      clock.pause();
      controller.pause();
    } else {
      clock.resume();
      controller.resume();
    }
  }, [paused, clock, controller]);

  useEffect(() => () => clock.clear(), [clock]);

  const setOne = <T,>(setter: React.Dispatch<React.SetStateAction<T[]>>, i: number, v: NoInfer<T>) => setter((arr) => arr.map((x, j) => (j === i ? v : x)));

  const mood = useCallback((who: number, anim: Anim, expr: Expression) => {
    setOne(setAnims, who, motion === 'off' && anim !== 'victory' ? 'none' : anim);
    setOne(setExprs, who, expr);
  }, [motion]);

  const play = useCallback(
    async (script: Step[], id: number) => {
      const run = ++playing.current;
      const T = controller.state.players[script[0].player].kind === 'ai' ? brisk(TIMING[motion]) : TIMING[motion];
      const hold = (who: number, change: (h: Held) => Partial<Held>) => setHeld((all) => all.map((h, i) => (i === who ? { ...h, ...change(h) } : h)));
      const alive = () => run === playing.current;
      const wait = (ms: number) => clock.wait(ms);
      for (const s of script) {
        if (!alive()) return;
        switch (s.t) {
          case 'roll': {
            setActive(s.player);
            setBanner(null);
            if (s.usedKey) {
              hold(s.player, () => ({ key: false }));
              sound.play('key');
              setToast('Wind-Up Key used: an extra roll after this one!');
            }
            if (T.roll > 200) {
              sound.play('roll');
              setDie({ value: s.value, rolling: true });
              mood(s.player, 'idle', 'surprised');
              await wait(T.roll);
            }
            if (!alive()) return;
            setDie({ value: s.value, rolling: false });
            sound.play('land');
            mood(s.player, 'idle', 'idle');
            await wait(T.roll > 200 ? 250 : 100);
            setToast(null);
            break;
          }
          case 'walk': {
            mood(s.player, 'walk', 'happy');
            if (T.step === 0) {
              setOne(setMoveMs, s.player, 0);
              setOne(setShown, s.player, s.path[s.path.length - 1]);
              sound.play('step');
              await wait(250);
            } else {
              setOne(setMoveMs, s.player, T.step * 0.9);
              for (let i = 0; i < s.path.length; i++) {
                if (!alive()) return;
                setOne(setShown, s.player, s.path[i]);
                sound.play('step', { pitch: 1 + (i % 2) * 0.12 });
                await wait(T.step);
              }
            }
            mood(s.player, 'idle', 'idle');
            break;
          }
          case 'overshoot':
            mood(s.player, 'sad', 'sad');
            sound.play('nope');
            setToast(`Oh no! You need exactly ${s.need} to reach the Golden Star. Stay put!`);
            await wait(T.overshoot);
            setToast(null);
            mood(s.player, 'idle', 'idle');
            break;
          case 'ramp':
            mood(s.player, 'happy', 'happy');
            sound.play('ramp');
            setToast(`Toy ramp! Up to ${s.to}!`);
            setOne(setMoveMs, s.player, T.ramp * 0.85);
            setOne(setShown, s.player, s.to);
            await wait(Math.max(T.ramp, 500));
            setToast(null);
            mood(s.player, 'idle', 'idle');
            break;
          case 'slide':
            mood(s.player, 'sad', 'surprised');
            sound.play('slide');
            setToast(`Wheee... a slide! Down to ${s.to}.`);
            setOne(setMoveMs, s.player, T.slide * 0.85);
            setOne(setShown, s.player, s.to);
            await wait(Math.max(T.slide, 500));
            setToast(null);
            mood(s.player, 'idle', 'sad');
            break;
          case 'shield':
            mood(s.player, 'happy', 'happy');
            sound.play('shield');
            hold(s.player, () => ({ shield: false }));
            setToast('Pop! Your Bubble Shield kept you safe!');
            await wait(1100);
            setToast(null);
            mood(s.player, 'idle', 'idle');
            break;
          case 'event': {
            const def = EVENTS[s.kind];
            // A backwards surprise that moved nobody was stopped by a Bubble Shield.
            const safe = s.to !== undefined && s.to === s.at;
            const good = s.empty || safe ? true : def.good === 'mixed' ? s.dir !== 'back' : def.good;
            mood(s.player, s.kind === 'jack' || s.kind === 'rocket' ? 'surprised' : good ? 'happy' : 'sad', s.kind === 'jack' ? 'surprised' : good ? 'happy' : 'sad');
            sound.play(EVENT_SFX[s.kind] ?? 'pop');
            if (s.stars) clock.after(400, () => sound.play('star'));
            setPopup(s);
            hold(s.player, (h) => ({ key: h.key || s.gained === 'key', shield: h.shield || s.gained === 'shield', stars: h.stars + (s.stars ?? 0) }));
            await new Promise<void>((res) => {
              popupTimer.current = clock.after(T.event, res);
            });
            popupTimer.current = null;
            setPopup(null);
            if (!alive()) return;
            if (s.to !== undefined && s.to !== s.at) {
              const ms = T.step === 0 ? 0 : Math.min(900, Math.abs(s.to - s.at) * 160);
              setOne(setMoveMs, s.player, ms);
              setOne(setShown, s.player, s.to);
              sound.play(s.to > s.at ? 'boing' : 'tumble');
              await wait(Math.max(ms, 300));
            }
            mood(s.player, 'idle', good ? 'idle' : 'sad');
            break;
          }
          case 'win':
            setWon(s.player);
            sound.play('win');
            clock.after(700, () => sound.play('cheer'));
            setAnims((a) => a.map((_, j) => (j === s.player ? 'victory' : motion === 'off' ? 'none' : 'surprised')));
            setExprs((e) => e.map((_, j) => (j === s.player ? 'victory' : 'surprised')));
            await wait(T.win);
            break;
          case 'bonus':
            sound.play('key');
            setBanner('Extra roll!');
            await wait(T.bonus);
            break;
          case 'next':
            setActive(s.player);
            setExprs((e) => e.map((x) => (x === 'sad' ? 'idle' : x)));
            sound.play('turn');
            await wait(T.next);
            break;
        }
      }
      if (!alive()) return;
      // Make sure what's shown matches the saved state exactly.
      const st = controller.state;
      setShown(st.players.map((p) => p.pos));
      setMoveMs(st.players.map(() => 0));
      setHeld(heldBy(st));
      controller.finishAnimation(id);
    },
    [clock, controller, mood, motion, sound],
  );

  // Play every new turn.
  const lastPlayed = useRef(-1);
  useEffect(() => {
    if (controller.phase === 'animating' && controller.script && controller.scriptId !== lastPlayed.current) {
      lastPlayed.current = controller.scriptId;
      void play(controller.script, controller.scriptId);
    }
  }, [version, controller, play]);

  useEffect(
    () => () => {
      // Stop the running animation. If the screen mounts again (React StrictMode does this in
      // development), the turn that was playing is replayed from the start instead of freezing.
      playing.current++;
      lastPlayed.current = -1;
    },
    [],
  );

  // Match over: give the celebration a moment, then the results screen.
  const finishedOnce = useRef(false);
  const finish = useCallback(() => {
    if (finishedOnce.current) return;
    finishedOnce.current = true;
    onFinished(controller.state);
  }, [controller, onFinished]);
  useEffect(() => {
    if (controller.phase === 'over') finish();
  }, [version, controller, finish]);

  // Show whose turn it is when a turn starts.
  const cur = currentPlayer(state);
  const curP = state.players[cur];
  const ready = controller.phase === 'ready';
  useEffect(() => {
    if (!ready) return;
    setActive(cur);
    setUseKey(false);
    const p = state.players[cur];
    const toGo = FINISH - p.pos;
    if (p.kind === 'human' && toGo <= 6) setBanner(`${p.name}: roll a ${toGo} to win!`);
    else setBanner(state.bonusRoll ? `${p.name}: extra roll!` : p.kind === 'ai' ? `${p.name} is thinking...` : `${p.name}, your turn!`);
  }, [ready, cur, state]);

  const explainTimer = useRef<number | null>(null);
  const onExplain = useCallback(
    (sq: number) => {
      sound.play('tap');
      setExplain(describeSquare(sq, mapOf(controller.state)));
      if (explainTimer.current) clock.skip(explainTimer.current);
      explainTimer.current = clock.after(3200, () => setExplain(null));
    },
    [clock, controller, sound],
  );

  const tokens: TokenView[] = useMemo(
    () =>
      state.players.map((p, i) => ({
        player: i,
        character: p.character,
        pos: shown[i] ?? p.pos,
        hat: p.home ? hat : null,
        anim: anims[i] ?? 'idle',
        expr: exprs[i] ?? 'idle',
        current: i === active && won === null,
        color: CHARACTER_BY_ID.get(p.character)?.color ?? '#fff',
        moveMs: moveMs[i] ?? 0,
        label: `Player ${i + 1}, ${p.name} (${CHARACTER_BY_ID.get(p.character)?.name}), on square ${shown[i] ?? p.pos}`,
      })),
    [state.players, shown, hat, anims, exprs, active, won, moveMs],
  );

  const order = useMemo(() => [...state.players.keys()].sort((a, b) => (won === a ? -1 : won === b ? 1 : (shown[b] ?? 0) - (shown[a] ?? 0))), [state.players, shown, won]);

  // The winning roll is already saved and paid, so there's no match left to restart or come back to.
  const decided = state.winner !== null;
  const canRoll = ready && !paused && curP.kind === 'human';
  const roll = () => {
    if (!canRoll) return;
    sound.play('tap');
    controller.roll(cur, useKey);
  };

  const closeGuide = () => setMenu(menu === 'pause-guide' ? 'pause' : 'none');

  const skipPopup = () => {
    if (popupTimer.current !== null) clock.skip(popupTimer.current);
  };

  const activeP = state.players[active] ?? curP;
  const activeChar = CHARACTER_BY_ID.get(activeP.character);

  return (
    <section className={`tt-game tt-motion-${motion}${paused ? ' tt-game--paused' : ''}`} aria-label="Toybox Trouble match">
      <Board tokens={tokens} overview={overview} focus={shown[active] ?? 1} map={mapOf(state)} onExplain={onExplain} />

      <div className="tt-hud tt-hud--tools" data-hud="tools">
        <button type="button" className="tt-round" onClick={() => setOverview((o) => !o)} aria-label={overview ? 'Follow the toys' : 'See the whole board'} aria-pressed={overview}>
          <UiIcon name={overview ? 'zoom-in' : 'zoom-out'} />
        </button>
        <button type="button" className="tt-round" onClick={() => setMenu('guide')} aria-label="How to play">
          <UiIcon name="help" />
        </button>
        <button type="button" className="tt-round" onClick={() => setMenu('pause')} aria-label="Match menu">
          <UiIcon name="menu" />
        </button>
      </div>

      <div className="tt-hud tt-hud--panel">
        <ol className="tt-standings" aria-label="Standings" data-hud="lead">
          {order.map((i, rank) => {
            const p = state.players[i];
            const c = CHARACTER_BY_ID.get(p.character)!;
            return (
              <li key={i} className={`tt-stand${i === active && won === null ? ' tt-stand--active' : ''}`} style={{ ['--ring' as string]: c.color }}>
                <span className="tt-stand__rank">{rank + 1}</span>
                <span className="tt-stand__pic">
                  <ToyCharacter id={p.character} expression={exprs[i] ?? 'idle'} size={34} />
                </span>
                <span className="tt-stand__name">
                  <span className="tt-badge">{i + 1}</span> {p.name}
                  {p.kind === 'ai' && <small> (computer)</small>}
                </span>
                <span className="tt-stand__sq" aria-label={`square ${shown[i] ?? p.pos}`}>
                  {(shown[i] ?? p.pos) === FINISH ? '★' : shown[i] ?? p.pos}
                </span>
                <span className="tt-stand__extras">
                  {held[i].key && <KeyIcon size={18} label="Has a Wind-Up Key" />}
                  {held[i].shield && <ShieldIcon size={18} label="Has a Bubble Shield" />}
                  {p.home && held[i].stars > 0 && (
                    <span className="tt-mini-stars" aria-label={`${held[i].stars} bonus stars`}>
                      <StarIcon size={16} />
                      {held[i].stars}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ol>

        <div className="tt-dock" data-hud="dock">
          {toast && (
            <div className="tt-toast" role="status">
              {toast}
            </div>
          )}
          {explain && !toast && (
            <div className="tt-toast tt-toast--info" role="status">
              {explain}
            </div>
          )}
          <div className="tt-turn" style={{ ['--turn' as string]: activeChar?.color }} aria-live="polite">
            <div className="tt-turn__who">
              <ToyCharacter id={activeP.character} hat={activeP.home ? hat : null} expression={exprs[active] ?? 'idle'} anim={motion === 'off' ? 'none' : 'idle'} size={56} />
              <div>
                <p className="tt-turn__name">
                  <span className="tt-badge">{active + 1}</span> {activeP.name}
                </p>
                <p className="tt-turn__sq">Square {shown[active] ?? activeP.pos}{activeP.kind === 'ai' ? ' · Computer' : ''}</p>
              </div>
            </div>
            <div className="tt-turn__roll">
              <button
                type="button"
                className={`tt-die${die.rolling ? ' tt-die--rolling' : ''}`}
                onClick={roll}
                disabled={!canRoll}
                aria-label={canRoll ? `Roll the dice for ${curP.name}` : `Dice showing ${die.value}`}
              >
                <DieFace value={die.rolling ? spinFace : die.value} skin={dice} size="100%" />
              </button>
              <Btn kind="go" big onClick={roll} disabled={!canRoll} className="tt-roll-btn" label={canRoll ? `Roll! (${curP.name})` : 'Roll (wait)'}>
                {canRoll ? 'Roll!' : curP.kind === 'ai' && ready ? 'Wait...' : '...'}
              </Btn>
            </div>
            {canRoll && curP.key && !state.bonusRoll && (
              <button type="button" className={`tt-keybtn${useKey ? ' tt-keybtn--on' : ''}`} aria-pressed={useKey} onClick={() => setUseKey((v) => !v)}>
                <KeyIcon size={28} /> {useKey ? 'Key ready: extra roll!' : 'Use Wind-Up Key?'}
              </button>
            )}
            {/* Always takes up its space, so the card and the board don't jump about between turns. */}
            <p key={banner} className={`tt-turn__banner${banner ? '' : ' tt-turn__banner--empty'}`}>
              {banner ?? '\u00a0'}
            </p>
          </div>
        </div>
      </div>

      {popup && <EventPopup step={popup} player={state.players[popup.player]} onTap={skipPopup} />}

      {won !== null && <div className="tt-win-flash" aria-live="assertive">{state.players[won].name} wins!</div>}

      {menu === 'pause' && (
        <Dialog
          title="Paused"
          onClose={() => setMenu('none')}
          actions={
            <>
              <Btn kind="go" big icon="play" onClick={() => setMenu('none')}>
                Resume
              </Btn>
              <Btn kind="blue" icon="help" onClick={() => setMenu('pause-guide')}>
                How to play
              </Btn>
              {decided ? (
                <Btn kind="gold" icon="trophy" onClick={finish}>
                  See the results
                </Btn>
              ) : (
                <>
                  <Btn kind="soft" icon="restart" onClick={() => setMenu('restart')}>
                    Restart match
                  </Btn>
                  <Btn kind="soft" icon="home" onClick={() => setMenu('leave')}>
                    Back to game menu
                  </Btn>
                </>
              )}
            </>
          }
        />
      )}
      {menu === 'restart' && (
        <Dialog
          title="Start again?"
          onClose={() => setMenu('pause')}
          actions={
            <>
              <Btn kind="soft" onClick={() => setMenu('pause')}>
                No, keep playing
              </Btn>
              <Btn kind="pink" icon="restart" onClick={onRestart}>
                Yes, start again
              </Btn>
            </>
          }
        >
          <p>This match will end with no stars, and everyone goes back to square 1. Toys you found are yours to keep.</p>
        </Dialog>
      )}
      {menu === 'leave' && (
        <Dialog
          title="Leave the match?"
          onClose={() => setMenu('pause')}
          actions={
            <>
              <Btn kind="soft" onClick={() => setMenu('pause')}>
                Stay
              </Btn>
              <Btn kind="blue" icon="home" onClick={onLeave}>
                Yes, go to menu
              </Btn>
            </>
          }
        >
          <p>Don&rsquo;t worry: your match is saved. Tap Continue on the menu to carry on.</p>
        </Dialog>
      )}
      {(menu === 'guide' || menu === 'pause-guide') && (
        <Dialog title="How to play" onClose={closeGuide} className="tt-dialog--wide" actions={<Btn kind="go" onClick={closeGuide}>Got it!</Btn>}>
          <Guide map={mapOf(state)} />
        </Dialog>
      )}
    </section>
  );
}

function EventPopup({ step, player, onTap }: { step: EventStep; player: { name: string; character: string; home: boolean }; onTap: () => void }) {
  const def = EVENTS[step.kind];
  const toy = step.toy ? TOY_BY_ID.get(step.toy) : null;
  return (
    <div className="tt-event-back" onClick={onTap}>
      <div className={`tt-event tt-event--${def.timing}`} role="alertdialog" aria-label={def.name}>
        <div className="tt-event__icon">
          <EventIcon kind={step.kind} size="100%" />
        </div>
        <p className="tt-event__who">{player.name} found...</p>
        <h3 className="tt-event__name">{def.name}!</h3>
        <p className="tt-event__blurb">{def.blurb}</p>
        <p className="tt-event__result">{step.text}</p>
        {def.timing === 'later' && !step.empty && <p className="tt-event__later">Kept for later</p>}
        {(step.stars ?? 0) > 0 && (
          <p className="tt-event__stars">
            <StarIcon size={28} /> +{step.stars} {player.home ? '' : '(for this match)'}
          </p>
        )}
        {toy && (
          <div className="tt-event__toy">
            <ToyIcon id={toy.id} size={64} />
            <span>{player.home ? `${toy.name} joins your collection!` : toy.name}</span>
          </div>
        )}
        <p className="tt-event__tap">Tap to carry on</p>
      </div>
    </div>
  );
}
