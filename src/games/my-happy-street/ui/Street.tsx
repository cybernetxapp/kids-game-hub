import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Character, CharacterPicture, PORTRAIT_VIEWBOX } from '../character/Character';
import type { Anim, Expression } from '../character/types';
import { PERSONALITIES } from '../character/random';
import { useGame } from '../state/context';
import { MAX_RESIDENTS, PLOTS, type House, type Resident } from '../state/types';
import { freePlots, houseLabel, moveResident, newHouse, plotX, removeResident, residentOf, STREET, STREET_W } from '../state/world';
import { Deco, HouseArt, HouseDefs, styleDef, Tree } from '../world/exterior';
import { PHRASES, pickOne, useReactions, useSize } from './hooks';
import { Dialog, HoldButton, PillBtn, RoundBtn } from './kit';
import { Confetti, PhotoFlash, Placed, SvgBubble } from './scene';

const CHAR_S = 0.56;
type Sel = { kind: 'resident'; id: string } | { kind: 'house'; id: string } | { kind: 'plot'; plot: number } | null;

const laneY = (r: Resident, list: Resident[]) => STREET.walkMin + ((list.indexOf(r) * 23) % (STREET.walkMax - STREET.walkMin));

export function Street({ focusX, celebrate }: { focusX?: number; celebrate?: string }) {
  const g = useGame();
  const w = g.world;
  const [ref, size] = useSize<HTMLDivElement>();
  const scale = Math.min(size.h / STREET.h, size.w / (size.w < size.h ? 540 : 720));
  const viewW = size.w / scale;
  const viewH = size.h / scale;
  const top = STREET.h - viewH;
  const maxCam = Math.max(0, STREET_W - viewW);
  const firstPlot = focusX ?? w.residents.map((r) => w.houses.find((h) => h.id === r.houseId)?.plot ?? 0).sort((a, b) => a - b)[0] ?? 0;
  const [cam, setCam] = useState(() => plotX(firstPlot) - 400);
  const camC = Math.max(0, Math.min(maxCam, cam));
  const [sel, setSel] = useState<Sel>(null);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null);
  const [walking, setWalking] = useState<Record<string, number>>({});
  const [doorOpen, setDoorOpen] = useState<string | null>(null);
  const [party, setParty] = useState(false);
  const [photo, setPhoto] = useState(false);
  const [confetti, setConfetti] = useState(!!celebrate);
  const [bye, setBye] = useState<Resident | null>(null);
  const { reactions, react } = useReactions();
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Centre the camera on a plot when asked (e.g. after moving in).
  useEffect(() => {
    if (focusX !== undefined) setCam(plotX(focusX) - viewW / 2);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusX, size.w]);

  // Welcome party for a new resident.
  useEffect(() => {
    if (!celebrate) return;
    const r = w.residents.find((x) => x.name === celebrate && x.at.place === 'street');
    if (r) {
      later(() => {
        g.sfx('yay');
        react(r.id, { anim: 'cheer', expr: 'love', bubble: pickOne(PHRASES.home) }, 2600);
        const others = w.residents.filter((o) => o.id !== r.id && o.at.place === 'street');
        others.slice(0, 3).forEach((o, i) => later(() => react(o.id, { anim: 'wave', expr: 'happy', bubble: pickOne(PHRASES.welcome(r.name)) }, 2200), 500 + i * 400));
      }, 400);
    }
    later(() => setConfetti(false), 3200);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const outside = w.residents.filter((r) => r.at.place === 'street');
  const insideOf = (h: House) => w.residents.filter((r) => r.at.place === 'house' && r.at.houseId === h.id);

  // ---- Pointer handling ----------------------------------------------------------------------
  const svgRef = useRef<SVGSVGElement>(null);
  const toWorld = (cx: number, cy: number) => {
    const rect = svgRef.current!.getBoundingClientRect();
    return { x: camC + (cx - rect.left) / scale, y: top + (cy - rect.top) / scale };
  };
  const pan = useRef<{ startX: number; cam: number; moved: boolean; vx: number; lastX: number; lastT: number; target: Element | null } | null>(null);
  const inertia = useRef(0);

  const onBgDown = (e: React.PointerEvent) => {
    cancelAnimationFrame(inertia.current);
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    const target = (e.target as Element).closest?.('[data-house],[data-plot]') ?? null;
    pan.current = { startX: e.clientX, cam: camC, moved: false, vx: 0, lastX: e.clientX, lastT: performance.now(), target };
  };
  const onBgMove = (e: React.PointerEvent) => {
    const p = pan.current;
    if (!p) return;
    const dx = e.clientX - p.startX;
    if (Math.abs(dx) > 6) p.moved = true;
    const now = performance.now();
    p.vx = (e.clientX - p.lastX) / Math.max(1, now - p.lastT);
    p.lastX = e.clientX;
    p.lastT = now;
    if (p.moved) setCam(Math.max(0, Math.min(maxCam, p.cam - dx / scale)));
  };
  const onBgUp = (e: React.PointerEvent) => {
    const p = pan.current;
    pan.current = null;
    if (!p) return;
    if (p.moved) {
      if (!g.calm && Math.abs(p.vx) > 0.2) {
        let v = (-p.vx / scale) * 16;
        const step = () => {
          v *= 0.92;
          setCam((c) => Math.max(0, Math.min(maxCam, c + v)));
          if (Math.abs(v) > 0.5) inertia.current = requestAnimationFrame(step);
        };
        inertia.current = requestAnimationFrame(step);
      }
      return;
    }
    // A tap on a house or empty lot selects it.
    const hid = p.target?.getAttribute('data-house');
    const plot = p.target?.getAttribute('data-plot');
    if (hid) {
      g.sfx('tap');
      setSel({ kind: 'house', id: hid });
      return;
    }
    if (plot) {
      g.sfx('tap');
      setSel({ kind: 'plot', plot: Number(plot) });
      return;
    }
    // A tap on the street: walk the selected resident there.
    const pt = toWorld(e.clientX, e.clientY);
    if (sel?.kind === 'resident' && pt.y > STREET.ground + 20) walkTo(sel.id, pt.x);
    else setSel(null);
  };

  const onResidentDown = (r: Resident) => (e: React.PointerEvent) => {
    e.stopPropagation();
    cancelAnimationFrame(inertia.current);
    const start = { x: e.clientX, y: e.clientY, t: performance.now() };
    let dragging = false;
    const move = (ev: PointerEvent) => {
      if (!dragging && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 10) {
        dragging = true;
        setSel({ kind: 'resident', id: r.id });
      }
      if (dragging) {
        const p = toWorld(ev.clientX, ev.clientY);
        setDrag({ id: r.id, x: Math.max(40, Math.min(STREET_W - 40, p.x)), y: Math.max(STREET.walkMin - 20, Math.min(STREET.walkMax + 30, p.y)) });
      }
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (dragging) {
        const p = toWorld(ev.clientX, ev.clientY);
        dropResident(r.id, p.x, p.y);
        setDrag(null);
      } else tapResident(r);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  // ---- Actions ------------------------------------------------------------------------------
  const tapResident = (r: Resident) => {
    setSel({ kind: 'resident', id: r.id });
    const p = PERSONALITIES.find((x) => x.id === r.personality) ?? PERSONALITIES[0];
    g.sfx('hello');
    react(r.id, { anim: 'wave', expr: 'happy', bubble: pickOne(p.hello) }, 2000);
  };

  const greetNearby = (r: Resident, x: number) => {
    const near = outside.filter((o) => o.id !== r.id && o.at.place === 'street' && Math.abs(o.at.x - x) < 140);
    if (!near.length) return;
    const o = near[0];
    g.sfx('hello');
    react(r.id, { anim: 'wave', expr: 'happy', bubble: pickOne(PHRASES.greet(o.name)) }, 2200);
    later(() => react(o.id, { anim: 'wave', expr: 'love', bubble: pickOne(PHRASES.greet(r.name)) }, 2200), 600);
  };

  const houseAt = (x: number) => w.houses.find((h) => Math.abs(plotX(h.plot) - x) < styleDef(h.ext.style).W / 2 - 10);

  const dropResident = (id: string, x: number, y: number) => {
    const r = w.residents.find((q) => q.id === id);
    if (!r) return;
    // Dropped onto a house: go inside.
    const h = y < STREET.ground - 20 ? houseAt(x) : undefined;
    if (h) {
      enterHouse(r, h, x);
      return;
    }
    g.update((wd) => moveResident(wd, id, { place: 'street', x }));
    g.sfx('place');
    greetNearby(r, x);
  };

  const walkTo = (id: string, x: number) => {
    const r = w.residents.find((q) => q.id === id);
    if (!r || r.at.place !== 'street') return;
    const dist = Math.abs(r.at.x - x);
    const ms = Math.min(4000, Math.max(400, dist * 3.2));
    setWalking((m) => ({ ...m, [id]: ms }));
    react(id, { anim: 'walk', expr: 'happy' }, ms);
    g.update((wd) => moveResident(wd, id, { place: 'street', x }));
    later(() => {
      setWalking((m) => {
        const n = { ...m };
        delete n[id];
        return n;
      });
      greetNearby(r, x);
    }, ms);
  };

  const enterHouse = (r: Resident, h: House, fromX?: number, follow = false) => {
    const owner = residentOf(w, h);
    const visiting = owner && owner.id !== r.id;
    g.update((wd) => moveResident(wd, r.id, { place: 'street', x: fromX ?? (r.at.place === 'street' ? r.at.x : plotX(h.plot)) }));
    const doorX = plotX(h.plot);
    const ms = r.at.place === 'street' ? Math.min(2500, Math.max(300, Math.abs(r.at.x - doorX) * 3)) : 300;
    setWalking((m) => ({ ...m, [r.id]: ms }));
    react(r.id, { anim: 'walk', expr: 'happy', bubble: visiting ? pickOne(PHRASES.visit(owner!.name)) : pickOne(PHRASES.home) }, ms + 400);
    later(() => g.update((wd) => moveResident(wd, r.id, { place: 'street', x: doorX })), 30);
    later(() => {
      setDoorOpen(h.id);
      g.sfx('doorbell');
    }, ms);
    later(() => {
      g.update((wd) => moveResident(wd, r.id, { place: 'house', houseId: h.id, room: 'living', x: 450 + Math.random() * 300, y: 640 }));
      setWalking((m) => {
        const n = { ...m };
        delete n[r.id];
        return n;
      });
      setSel(null);
      if (follow) g.go({ name: 'house', houseId: h.id, room: 'living' });
    }, ms + 500);
    later(() => setDoorOpen(null), ms + 1300);
  };

  const everyoneOut = () => {
    g.sfx('whoosh');
    g.update((wd) => ({
      ...wd,
      residents: wd.residents.map((r) => {
        const h = wd.houses.find((x) => x.id === r.houseId)!;
        return r.at.place === 'street' ? r : { ...r, at: { place: 'street', x: plotX(h.plot) + 140 + (Math.random() * 80 - 40) } };
      }),
    }));
  };

  const doParty = () => {
    setParty(true);
    setConfetti(true);
    g.sfx('cheer');
    outside.forEach((r, i) => later(() => react(r.id, { anim: i % 3 === 2 ? 'spin' : 'dance', expr: i % 2 ? 'laugh' : 'happy', bubble: i % 2 ? undefined : pickOne(PHRASES.dance) }, 4200), i * 120));
    later(() => {
      setParty(false);
      setConfetti(false);
    }, 4400);
  };

  const doPhoto = () => {
    outside.forEach((r) => react(r.id, { anim: 'cheer', expr: 'happy', bubble: r === outside[0] ? pickOne(PHRASES.photo) : undefined }, 2400));
    later(() => {
      setPhoto(true);
      g.sfx('camera');
    }, 900);
    later(() => setPhoto(false), 2600);
  };

  const buildHouse = (plot: number) => {
    g.update((wd) => ({ ...wd, houses: [...wd.houses, newHouse(plot, plot + wd.houses.length)] }));
    g.sfx('build');
    setConfetti(true);
    later(() => setConfetti(false), 2400);
    setSel(null);
  };

  // ---- Rendering -----------------------------------------------------------------------------
  const visible = (x: number, pad = 400) => x > camC - pad && x < camC + viewW + pad;
  const plotsFree = new Set(freePlots(w));

  const residentNode = (r: Resident) => {
    const isDrag = drag?.id === r.id;
    const x = isDrag ? drag.x : r.at.place === 'street' ? r.at.x : 0;
    const y = isDrag ? drag.y : laneY(r, w.residents);
    if (!visible(x, 200)) return null;
    const re = reactions[r.id];
    const anim: Anim = isDrag ? 'jump' : re?.anim ?? (party ? 'dance' : 'idle');
    const expr: Expression = isDrag ? 'surprised' : re?.expr ?? 'happy';
    return (
      <Placed key={r.id} x={x} y={y} s={CHAR_S} look={r.look} outfit={r.outfit} anim={anim} expr={expr} selected={sel?.kind === 'resident' && sel.id === r.id} walkMs={isDrag ? undefined : walking[r.id]} onPointerDown={onResidentDown(r)} label={r.name}>
        {re?.bubble && <SvgBubble x={0} y={-330} text={re.bubble} size={40} />}
        <g transform="translate(0 30)" pointerEvents="none">
          <rect x={-r.name.length * 11 - 16} y={-4} width={r.name.length * 22 + 32} height={40} rx={20} fill="#FFFFFFdd" />
          <text x={0} y={26} textAnchor="middle" fontSize={30} fontWeight={700} fill="#5A3D8A" fontFamily="Fredoka Variable, Fredoka, sans-serif">
            {r.name}
          </text>
        </g>
      </Placed>
    );
  };

  const selResident = sel?.kind === 'resident' ? w.residents.find((r) => r.id === sel.id) : undefined;
  const selHouse = sel?.kind === 'house' ? w.houses.find((h) => h.id === sel.id) : undefined;

  const sorted = useMemo(() => [...outside].sort((a, b) => laneY(a, w.residents) - laneY(b, w.residents)), [outside, w.residents]);

  return (
    <div className="mhs-street mhs-screen-in" ref={ref}>
      <svg
        ref={svgRef}
        className="mhs-street__svg"
        viewBox={`${camC} ${top} ${viewW} ${viewH}`}
        preserveAspectRatio="xMidYMax slice"
        onPointerDown={onBgDown}
        onPointerMove={onBgMove}
        onPointerUp={onBgUp}
        onPointerCancel={() => {
          pan.current = null;
          setDrag(null);
        }}
        role="application"
        aria-label="Your street. Drag to look around."
      >
        <HouseDefs />
        <defs>
          <linearGradient id="mhs-sky" x1={0} y1={0} x2={0} y2={1}>
            <stop offset={0} stopColor="#8FD0FF" />
            <stop offset={1} stopColor="#E3F5FF" />
          </linearGradient>
          <pattern id="mhs-grass" width={60} height={30} patternUnits="userSpaceOnUse">
            <rect width={60} height={30} fill="#8FD67E" />
            <path d="M 10,22 l 3,-8 l 3,8 M 40,12 l 3,-8 l 3,8" stroke="#79C46A" strokeWidth={2.4} fill="none" />
          </pattern>
        </defs>
        <rect x={camC - 10} y={top - 10} width={viewW + 20} height={viewH + 20} fill="url(#mhs-sky)" />
        <Sky camX={camC} top={top} w={viewW} />
        {/* distant hills (parallax) */}
        <g transform={`translate(${camC * 0.6} 0)`}>
          {Array.from({ length: 14 }, (_, i) => (
            <ellipse key={i} cx={i * 520 - 200} cy={STREET.ground + 10} rx={360} ry={150} fill={i % 2 ? '#BDE8B0' : '#A9DE9C'} />
          ))}
        </g>
        <rect x={-50} y={STREET.ground - 50} width={STREET_W + 100} height={150} fill="url(#mhs-grass)" />
        {/* houses & plots */}
        {Array.from({ length: PLOTS }, (_, plot) => {
          const cx = plotX(plot);
          if (!visible(cx, 500)) return null;
          const h = w.houses.find((x) => x.plot === plot);
          if (!h || plotsFree.has(plot)) return <EmptyPlot key={plot} plot={plot} x={cx} selected={sel?.kind === 'plot' && sel.plot === plot} />;
          const inside = insideOf(h);
          const faces: ReactNode[] = inside.slice(0, styleDef(h.ext.style).windows.length).map((r) => (
            <g key={r.id} transform="translate(0 96) scale(0.4)" className="mhs-static">
              <Character look={r.look} outfit={r.outfit} anim="none" />
            </g>
          ));
          const owner = residentOf(w, h);
          return (
            <g
              key={h.id}
              transform={`translate(${cx} ${STREET.ground})`}
              className={`mhs-house-hit${sel?.kind === 'house' && sel.id === h.id ? ' is-selected' : ''}`}
              data-house={h.id}
              role="button"
              aria-label={houseLabel(w, h)}
            >
              <HouseArt ext={h.ext} name={h.name || (owner ? owner.name : undefined)} doorOpen={doorOpen === h.id} faces={faces} />
            </g>
          );
        })}
        {/* sidewalk & road */}
        <rect x={-50} y={STREET.ground + 64} width={STREET_W + 100} height={84} fill="#EDE6F2" />
        <path d={`M -50,${STREET.ground + 64} L ${STREET_W + 50},${STREET.ground + 64}`} stroke="#D8CFE2" strokeWidth={6} />
        {Array.from({ length: Math.ceil(STREET_W / 80) }, (_, i) => (
          <path key={i} d={`M ${i * 80},${STREET.ground + 66} L ${i * 80 - 16},${STREET.ground + 146}`} stroke="#DED5E8" strokeWidth={3} />
        ))}
        <rect x={-50} y={STREET.ground + 148} width={STREET_W + 100} height={14} fill="#C9BFD6" />
        <rect x={-50} y={STREET.ground + 162} width={STREET_W + 100} height={200} fill="#8D88A6" />
        <path d={`M -50,${STREET.ground + 220} L ${STREET_W + 50},${STREET.ground + 220}`} stroke="#FFF3B0" strokeWidth={8} strokeDasharray="50 40" />
        {/* lamp posts between plots */}
        {Array.from({ length: PLOTS + 1 }, (_, i) => {
          const x = STREET.margin + STREET.plotW * i;
          return visible(x) ? (
            <g key={i} transform={`translate(${x} ${STREET.ground + 80})`}>
              <Deco kind="lamp" x={0} />
            </g>
          ) : null;
        })}
        {/* street ends */}
        <g transform={`translate(0 ${STREET.ground})`}>
          <Tree kind="round" x={STREET.margin - 260} />
        </g>
        <g transform={`translate(${STREET.margin - 160} ${STREET.ground + 30})`}>
          <WelcomeSign />
        </g>
        <g transform={`translate(0 ${STREET.ground})`}>
          <Tree kind="blossom" x={STREET_W - STREET.margin + 200} />
        </g>
        {/* residents */}
        {sorted.map(residentNode)}
      </svg>

      {confetti && <Confetti />}
      {photo && <PhotoFlash />}

      {/* top bar */}
      <div className="mhs-topbar">
        <RoundBtn icon="home" label="Main menu" onClick={() => g.go({ name: 'menu' })} />
        <div className="mhs-topbar__spacer" />
        <RoundBtn icon="person-plus" label="Make a new friend" tone="pink" disabled={w.residents.length >= MAX_RESIDENTS} onClick={() => g.go({ name: 'studio', residentId: null, back: { name: 'street' } })} />
        <RoundBtn icon="people" label="Everyone come outside" tone="blue" onClick={everyoneOut} />
        <RoundBtn icon="party" label="Street party" tone="yellow" disabled={!outside.length || party} sfx={null} onClick={doParty} />
        <RoundBtn icon="camera" label="Take a photo" tone="purple" disabled={!outside.length} sfx={null} onClick={doPhoto} />
      </div>
      <div className="mhs-pan">
        <RoundBtn icon="left" label="Look left" size="s" onClick={() => setCam(Math.max(0, camC - viewW * 0.6))} />
        <RoundBtn icon="right" label="Look right" size="s" onClick={() => setCam(Math.min(maxCam, camC + viewW * 0.6))} />
      </div>

      {!w.residents.length && !sel && (
        <div className="mhs-hint">
          <PillBtn icon="person-plus" tone="pink" onClick={() => g.go({ name: 'studio', residentId: null, back: { name: 'street' } })}>
            Make your first friend!
          </PillBtn>
        </div>
      )}

      {/* selection bars */}
      {selResident && (
        <div className="mhs-actionbar" key={selResident.id}>
          <div className="mhs-actionbar__who">
            <CharacterPicture className="mhs-static" look={selResident.look} outfit={selResident.outfit} anim="none" viewBox={PORTRAIT_VIEWBOX} />
            <span>{selResident.name}</span>
          </div>
          <div className="mhs-actionbar__btns">
            {(
              [
                ['wave', 'wave', 'happy', 'Wave', PHRASES.wave],
                ['dance', 'dance', 'happy', 'Dance', PHRASES.dance],
                ['jump', 'jump', 'surprised', 'Jump', PHRASES.jump],
                ['laugh', 'laugh', 'laugh', 'Laugh', PHRASES.laugh],
                ['spin', 'spin', 'love', 'Spin', PHRASES.spin],
                ['clap', 'clap', 'proud', 'Clap', PHRASES.clap],
              ] as const
            ).map(([icon, anim, expr, label, phrases]) => (
              <RoundBtn
                key={icon}
                icon={icon}
                label={label}
                size="s"
                sfx={anim === 'laugh' ? 'giggle' : anim === 'jump' ? 'boing' : 'pop'}
                onClick={() => react(selResident.id, { anim, expr, bubble: pickOne(phrases) }, 2400)}
              />
            ))}
            <RoundBtn icon="smile" label="Smile" size="s" sfx="sparkle" onClick={() => react(selResident.id, { anim: 'idle', expr: 'love', bubble: 'Hee hee!' }, 1800)} />
            <span className="mhs-actionbar__sep" />
            <RoundBtn
              icon="house"
              label={`Go home`}
              size="s"
              tone="green"
              onClick={() => {
                const h = w.houses.find((x) => x.id === selResident.houseId);
                if (h) enterHouse(selResident, h);
              }}
            />
            <RoundBtn icon="shirt" label="Change clothes" size="s" tone="pink" onClick={() => g.go({ name: 'studio', residentId: selResident.id, tab: 'tops', back: { name: 'street', focusX: w.houses.find((h) => h.id === selResident.houseId)?.plot } })} />
            <RoundBtn icon="face" label="Change looks" size="s" tone="purple" onClick={() => g.go({ name: 'studio', residentId: selResident.id, tab: 'hair', back: { name: 'street', focusX: w.houses.find((h) => h.id === selResident.houseId)?.plot } })} />
            <RoundBtn icon="trash" label={`Say goodbye to ${selResident.name}`} size="s" tone="ghost" onClick={() => setBye(selResident)} />
          </div>
          <RoundBtn icon="close" label="Close" size="s" tone="ghost" onClick={() => setSel(null)} />
        </div>
      )}
      {selHouse && (
        <HouseBar
          house={selHouse}
          onClose={() => setSel(null)}
          onEnter={() => {
            const owner = residentOf(w, selHouse);
            if (owner && owner.at.place === 'street') enterHouse(owner, selHouse, undefined, true);
            else {
              g.sfx('doorbell');
              setDoorOpen(selHouse.id);
              later(() => g.go({ name: 'house', houseId: selHouse.id, room: 'living' }), 450);
            }
          }}
        />
      )}
      {sel?.kind === 'plot' && (
        <div className="mhs-actionbar">
          <div className="mhs-actionbar__who">
            <span>Empty lot</span>
          </div>
          <div className="mhs-actionbar__btns">
            <PillBtn icon="house" tone="green" sfx={null} onClick={() => buildHouse(sel.plot)}>
              Build a house here
            </PillBtn>
          </div>
          <RoundBtn icon="close" label="Close" size="s" tone="ghost" onClick={() => setSel(null)} />
        </div>
      )}

      {bye && (
        <Dialog onClose={() => setBye(null)}>
          <div className="mhs-dialog__pic">
            <CharacterPicture className="mhs-static" look={bye.look} outfit={bye.outfit} anim="none" expression="shy" viewBox={PORTRAIT_VIEWBOX} />
          </div>
          <h2>Say goodbye to {bye.name}?</h2>
          <p>
            {bye.name} will move away and can’t come back. Their house stays on your street with all its furniture, ready for a new friend.
          </p>
          <div className="mhs-dialog__row">
            <PillBtn tone="green" icon="heart" onClick={() => setBye(null)}>
              Keep {bye.name}
            </PillBtn>
            <HoldButton
              label="Goodbye"
              onConfirm={() => {
                g.update((wd) => removeResident(wd, bye.id));
                setBye(null);
                setSel(null);
              }}
            />
          </div>
        </Dialog>
      )}
    </div>
  );
}

function HouseBar({ house, onClose, onEnter }: { house: House; onClose: () => void; onEnter: () => void }) {
  const g = useGame();
  const owner = residentOf(g.world, house);
  return (
    <div className="mhs-actionbar">
      <div className="mhs-actionbar__who">
        {owner && <CharacterPicture className="mhs-static" look={owner.look} outfit={owner.outfit} anim="none" viewBox={PORTRAIT_VIEWBOX} />}
        <span>{houseLabel(g.world, house)}</span>
      </div>
      <div className="mhs-actionbar__btns">
        <PillBtn icon="door" tone="green" sfx={null} onClick={onEnter}>
          Go inside
        </PillBtn>
        <PillBtn icon="brush" tone="purple" onClick={() => g.go({ name: 'exterior', houseId: house.id, back: { name: 'street', focusX: house.plot } })}>
          Decorate outside
        </PillBtn>
        {!owner && (
          <PillBtn icon="person-plus" tone="pink" disabled={g.world.residents.length >= MAX_RESIDENTS} onClick={() => g.go({ name: 'studio', residentId: null, back: { name: 'street', focusX: house.plot } })}>
            New friend
          </PillBtn>
        )}
      </div>
      <RoundBtn icon="close" label="Close" size="s" tone="ghost" onClick={onClose} />
    </div>
  );
}

function EmptyPlot({ x, plot, selected }: { x: number; plot: number; selected: boolean }) {
  return (
    <g
      transform={`translate(${x} ${STREET.ground})`}
      className={`mhs-house-hit${selected ? ' is-selected' : ''}`}
      data-plot={plot}
      role="button"
      aria-label="Empty lot. Build a house here."
    >
      <rect x={-220} y={-60} width={440} height={100} rx={30} fill="#9EDB8A" opacity={0.6} />
      <g className="mhs-bob">
        <rect x={-6} y={-150} width={12} height={150} fill="#B97A4E" />
        <rect x={-90} y={-200} width={180} height={90} rx={16} fill="#FFF6E0" stroke="#B97A4E" strokeWidth={6} />
        <circle cx={0} cy={-170} r={20} fill="#7ED97E" stroke="#4FA66A" strokeWidth={4} />
        <path d="M -10,-170 L 10,-170 M 0,-180 L 0,-160" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" />
        <text x={0} y={-124} textAnchor="middle" fontSize={22} fontWeight={700} fill="#8B5A3C" fontFamily="Fredoka Variable, Fredoka, sans-serif">
          Build here!
        </text>
      </g>
      <Deco kind="mushrooms" x={140} />
      <path d="M -170,0 q 10,-30 20,0 M -130,0 q 10,-24 20,0" stroke="#5DBB6E" strokeWidth={5} fill="none" />
    </g>
  );
}

function WelcomeSign() {
  return (
    <g>
      <rect x={-6} y={-150} width={12} height={150} fill="#9C6B45" />
      <rect x={6 - 130} y={-230} width={240} height={100} rx={20} fill="#FF7FB0" stroke="#C2306A" strokeWidth={5} />
      <text x={-10} y={-190} textAnchor="middle" fontSize={26} fontWeight={800} fill="#FFFFFF" fontFamily="Fredoka Variable, Fredoka, sans-serif">
        Welcome to
      </text>
      <text x={-10} y={-155} textAnchor="middle" fontSize={28} fontWeight={800} fill="#FFF3B0" fontFamily="Fredoka Variable, Fredoka, sans-serif">
        Happy Street
      </text>
    </g>
  );
}

function Sky({ camX, top, w }: { camX: number; top: number; w: number }) {
  // Sun and clouds move slower than the street (parallax) and drift gently.
  return (
    <g>
      <g transform={`translate(${camX + w - 160} ${Math.max(top + 120, 120)})`}>
        <circle r={70} fill="#FFE97A" opacity={0.4} />
        <circle r={52} fill="#FFE14D" />
      </g>
      <g transform={`translate(${camX * 0.85} 0)`}>
        {Array.from({ length: 12 }, (_, i) => (
          <g key={i} className="mhs-cloud" style={{ animationDelay: `${-i * 3}s` }} transform={`translate(${i * 640 + (i % 3) * 120} ${110 + (i % 3) * 70})`}>
            <ellipse cx={0} cy={0} rx={70} ry={30} fill="#FFFFFF" />
            <circle cx={-28} cy={-18} r={28} fill="#FFFFFF" />
            <circle cx={20} cy={-26} r={34} fill="#FFFFFF" />
          </g>
        ))}
      </g>
      <g className="mhs-birds" transform={`translate(${camX * 0.9 + 300} 220)`}>
        <path d="M 0,0 q 10,-10 20,0 q 10,-10 20,0" stroke="#5A4E78" strokeWidth={4} fill="none" strokeLinecap="round" />
        <path d="M 60,30 q 8,-8 16,0 q 8,-8 16,0" stroke="#5A4E78" strokeWidth={3.4} fill="none" strokeLinecap="round" />
      </g>
    </g>
  );
}
