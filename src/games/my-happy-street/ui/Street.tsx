import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Character, CharacterPicture, PORTRAIT_VIEWBOX } from '../character/Character';
import type { Anim, Expression } from '../character/types';
import { PERSONALITIES } from '../character/random';
import { useGame } from '../state/context';
import { MAX_RESIDENTS, PLOTS, type House, type Resident } from '../state/types';
import { freePlots, houseLabel, moveResident, newHouse, plotX, removeResident, residentOf, SHOP_X, STREET, STREET_MIN, STREET_W } from '../state/world';
import { Deco, HouseArt, HouseDefs, styleDef, Tree, type Season } from '../world/exterior';
import { Backdrop, Lawn, Pavement, SEASONS, Weather } from '../world/scenery';
import { Bakery, Cone, IceCreamVan } from '../world/shops';
import { PHRASES, pickOne, useAmbient, useDrag, useReactions, useSize, useTimers, useWalks } from './hooks';
import { Dialog, HoldButton, PillBtn, RoundBtn } from './kit';
import { PetBar, PetPicker, PetSprite, usePets } from './pets';
import { Confetti, PhotoFlash, Placed, SvgBubble } from './scene';
import { BakeryShop, IceCreamShop } from './shops';

const CHAR_S = 0.56;
const PET_S = 0.46;
/** Shared empty list, so memoised houses don't redraw while the street is being dragged. */
const NO_FACES: ReactNode[] = [];
type Sel = { kind: 'resident'; id: string } | { kind: 'pet'; id: string } | { kind: 'house'; id: string } | { kind: 'plot'; plot: number } | null;

const laneY = (r: Resident, list: Resident[]) => STREET.walkMin + ((list.indexOf(r) * 23) % (STREET.walkMax - STREET.walkMin));

export function Street({ focusX, celebrate }: { focusX?: number; celebrate?: string }) {
  const g = useGame();
  const w = g.world;
  const [ref, size] = useSize<HTMLDivElement>();
  const scale = Math.min(size.h / STREET.h, size.w / (size.w < size.h ? 540 : 720));
  const viewW = size.w / scale;
  const viewH = size.h / scale;
  const top = STREET.h - viewH;
  const maxCam = Math.max(STREET_MIN, STREET_W - viewW);
  const clampCam = (x: number) => Math.max(STREET_MIN, Math.min(maxCam, x));
  const firstPlot = focusX ?? w.residents.map((r) => w.houses.find((h) => h.id === r.houseId)?.plot ?? 0).sort((a, b) => a - b)[0] ?? 0;
  const [cam, setCam] = useState(() => plotX(firstPlot) - 400);
  const camC = clampCam(cam);
  const [sel, setSel] = useState<Sel>(null);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null);
  const [doorOpen, setDoorOpen] = useState<string | null>(null);
  const [party, setParty] = useState(false);
  const [photo, setPhoto] = useState(false);
  const [confetti, setConfetti] = useState(!!celebrate);
  const [bye, setBye] = useState<Resident | null>(null);
  const [shop, setShop] = useState<'bakery' | 'van' | null>(null);
  const [cones, setCones] = useState<Record<string, string>>({});
  const [petFor, setPetFor] = useState<string | null>(null);
  const { reactions, react } = useReactions();
  const { feelings, act: petAct } = usePets();
  const season = w.season;
  const { after } = useTimers();
  const { walking, walk, halt, nowAt, after: afterWalk } = useWalks();
  const startDrag = useDrag();
  const camRef = useRef(camC);
  camRef.current = camC;
  /** the child has moved the camera themselves: stop re-centring it when the screen changes size */
  const steered = useRef(false);
  /** the house the child asked to see inside, once its owner has walked in */
  const following = useRef<string | null>(null);

  // Centre the camera on a plot when asked (e.g. after moving in).
  useEffect(() => {
    if (focusX !== undefined && !steered.current) setCam(plotX(focusX) - viewW / 2);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusX, size.w]);

  // Welcome party for a new resident.
  useEffect(() => {
    if (!celebrate) return;
    const r = [...w.residents].reverse().find((x) => x.name === celebrate && x.at.place === 'street');
    if (r) {
      after(400, () => {
        g.sfx('yay');
        react(r.id, { anim: 'cheer', expr: 'love', bubble: pickOne(PHRASES.home) }, 2600);
        const others = w.residents.filter((o) => o.id !== r.id && o.at.place === 'street');
        others.slice(0, 3).forEach((o, i) => after(500 + i * 400, () => react(o.id, { anim: 'wave', expr: 'happy', bubble: pickOne(PHRASES.welcome(r.name)) }, 2200)));
      });
    }
    after(3200, () => setConfetti(false), 'confetti');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const outside = w.residents.filter((r) => r.at.place === 'street');
  const insideOf = (h: House) => w.residents.filter((r) => r.at.place === 'house' && r.at.houseId === h.id);

  // ---- Pointer handling ----------------------------------------------------------------------
  const svgRef = useRef<SVGSVGElement>(null);
  const toWorld = (cx: number, cy: number) => {
    const rect = svgRef.current!.getBoundingClientRect();
    return { x: camRef.current + (cx - rect.left) / scale, y: top + (cy - rect.top) / scale };
  };
  const pan = useRef<{ id: number; startX: number; cam: number; moved: boolean; vx: number; lastX: number; lastT: number; target: Element | null } | null>(null);
  const inertia = useRef(0);

  const onBgDown = (e: React.PointerEvent) => {
    if (pan.current && !e.isPrimary && pan.current.id !== e.pointerId) return; // a second finger
    steered.current = true;
    cancelAnimationFrame(inertia.current);
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    const target = (e.target as Element).closest?.('[data-house],[data-plot],[data-shop]') ?? null;
    pan.current = { id: e.pointerId, startX: e.clientX, cam: camC, moved: false, vx: 0, lastX: e.clientX, lastT: performance.now(), target };
  };
  const onBgMove = (e: React.PointerEvent) => {
    const p = pan.current;
    if (!p || p.id !== e.pointerId) return;
    const dx = e.clientX - p.startX;
    if (Math.abs(dx) > 6) p.moved = true;
    const now = performance.now();
    p.vx = (e.clientX - p.lastX) / Math.max(1, now - p.lastT);
    p.lastX = e.clientX;
    p.lastT = now;
    if (p.moved) setCam(clampCam(p.cam - dx / scale));
  };
  const onBgUp = (e: React.PointerEvent) => {
    const p = pan.current;
    if (!p || p.id !== e.pointerId) return;
    pan.current = null;
    if (p.moved) {
      if (!g.calm && Math.abs(p.vx) > 0.2) {
        let v = (-p.vx / scale) * 16;
        const step = () => {
          v *= 0.92;
          setCam((c) => clampCam(c + v));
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
    const shopId = p.target?.getAttribute('data-shop');
    if (shopId) {
      openShop(shopId as 'bakery' | 'van');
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

  const inStreet = (x: number) => Math.max(STREET_MIN + 40, Math.min(STREET_W - 40, x));
  const onResidentDown = (r: Resident) => (e: React.PointerEvent) => {
    e.stopPropagation();
    cancelAnimationFrame(inertia.current);
    let last = { x: e.clientX, y: e.clientY };
    let edge = 0;
    const carry = () => {
      const p = toWorld(last.x, last.y);
      setDrag({ id: r.id, x: inStreet(p.x), y: Math.max(STREET.walkMin - 20, Math.min(STREET.walkMax + 30, p.y)) });
    };
    // Carrying someone to the edge of the screen slides the street along, so they can visit far houses.
    let before = 0;
    const slide = (now: number) => {
      const dt = before ? Math.min(50, now - before) : 16; // the same speed on 60 and 120 Hz screens
      before = now;
      const rect = svgRef.current?.getBoundingClientRect();
      if (rect && rect.width > 0) {
        const near = Math.min(90, rect.width * 0.12);
        const push = last.x < rect.left + near ? (last.x - rect.left - near) / near : last.x > rect.right - near ? (last.x - rect.right + near) / near : 0;
        if (push) {
          camRef.current = clampCam(camRef.current + Math.max(-1, Math.min(1, push)) * dt * 0.8);
          setCam(camRef.current);
          carry();
        }
      }
      edge = requestAnimationFrame(slide);
    };
    const end = () => {
      cancelAnimationFrame(edge);
      setDrag(null);
    };
    startDrag(e, {
      onStart: () => {
        steered.current = true;
        // Picked up in the middle of a stroll: they stop where they are.
        const x = r.at.place === 'street' ? nowAt(r.id, r.at.x) : 0;
        halt(r.id); // also when they are already at an open door
        if (walking[r.id] !== undefined && r.at.place === 'street') g.update((wd) => moveResident(wd, r.id, { place: 'street', x }));
        setSel({ kind: 'resident', id: r.id });
        inertia.current = edge = requestAnimationFrame(slide);
      },
      onMove: (x, y) => {
        last = { x, y };
        carry();
      },
      onDrop: (x, y) => {
        const p = toWorld(x, y);
        end();
        dropResident(r.id, inStreet(p.x), p.y);
      },
      onCancel: end,
      onTap: () => tapResident(r),
    });
  };

  // ---- Actions ------------------------------------------------------------------------------
  /** Glides the camera so that `x` is in the middle. */
  const glideTo = (x: number) => {
    cancelAnimationFrame(inertia.current);
    steered.current = true;
    const to = clampCam(x - viewW / 2);
    if (g.calm) {
      setCam(to);
      return;
    }
    const from = camC;
    const t0 = performance.now();
    const ms = Math.min(1100, 350 + Math.abs(to - from) * 0.25);
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / ms);
      setCam(from + (to - from) * (1 - (1 - t) ** 3));
      if (t < 1) inertia.current = requestAnimationFrame(step);
    };
    inertia.current = requestAnimationFrame(step);
  };

  const openShop = (id: 'bakery' | 'van') => {
    g.sfx(id === 'van' ? 'jingle' : 'doorbell');
    following.current = null;
    setSel(null);
    setShop(id);
  };

  /** Everyone with a cone strolls over to the van to enjoy it. */
  const closeVan = () => {
    setShop(null);
    const eaters = outside.filter((r) => cones[r.id]);
    if (!eaters.length) return;
    eaters.forEach((r, i) => {
      const x = SHOP_X.van + 225 + i * 128;
      const from = nowAt(r.id, r.at.place === 'street' ? r.at.x : x);
      const ms = Math.min(2600, Math.max(300, Math.abs(from - x) * 1.6));
      react(r.id, { anim: 'walk', expr: 'happy' }, ms);
      g.update((wd) => moveResident(wd, r.id, { place: 'street', x }));
      walk(r.id, from, x, ms, () => react(r.id, { anim: 'idle', expr: 'love', bubble: pickOne(PHRASES.eat) }, 2600));
    });
    glideTo(SHOP_X.van + 120 + eaters.length * 64);
    after(45000, () => setCones({}), 'cones');
  };

  const nextSeason = () => {
    const i = SEASONS.findIndex((x) => x.id === season);
    const next = SEASONS[(i + 1) % SEASONS.length].id;
    g.sfx(next === 'winter' || next === 'night' ? 'sparkle' : 'whoosh');
    g.update((wd) => ({ ...wd, season: next }));
  };

  const openPet = (r: Resident) => {
    if (r.pet) setSel({ kind: 'pet', id: r.id });
    else setPetFor(r.id);
  };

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
    after(600, () => react(o.id, { anim: 'wave', expr: 'love', bubble: pickOne(PHRASES.greet(r.name)) }, 2200));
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

  const walkTo = (id: string, to: number) => {
    const r = w.residents.find((q) => q.id === id);
    if (!r || r.at.place !== 'street') return;
    const x = inStreet(to);
    const from = nowAt(id, r.at.x);
    const ms = Math.min(4000, Math.max(400, Math.abs(from - x) * 3.2));
    react(id, { anim: 'walk', expr: 'happy' }, ms);
    g.update((wd) => moveResident(wd, id, { place: 'street', x }));
    walk(id, from, x, ms, () => greetNearby(r, x));
  };

  /** Walks to the door, rings the bell and goes in. Picking them up on the way calls it off. */
  const enterHouse = (r: Resident, h: House, fromX?: number, follow = false) => {
    const owner = residentOf(w, h);
    const visiting = owner && owner.id !== r.id;
    const doorX = plotX(h.plot);
    const from = fromX ?? nowAt(r.id, r.at.place === 'street' ? r.at.x : doorX);
    const ms = Math.min(2500, Math.max(300, Math.abs(from - doorX) * 3));
    following.current = follow ? h.id : null;
    react(r.id, { anim: 'walk', expr: 'happy', bubble: visiting ? pickOne(PHRASES.visit(owner!.name)) : pickOne(PHRASES.home) }, ms + 400);
    g.update((wd) => moveResident(wd, r.id, { place: 'street', x: doorX }));
    walk(r.id, from, doorX, ms, () => {
      setDoorOpen(h.id);
      g.sfx('doorbell');
      after(1300, () => setDoorOpen(null), 'door');
      afterWalk(
        500,
        () => {
          g.update((wd) => moveResident(wd, r.id, { place: 'house', houseId: h.id, room: 'living', x: 450 + Math.random() * 300, y: 640 }));
          setSel((cur) => (cur && ((cur.kind === 'resident' && cur.id === r.id) || (cur.kind === 'house' && cur.id === h.id)) ? null : cur));
          if (following.current === h.id) g.go({ name: 'house', houseId: h.id, room: 'living' });
        },
        r.id,
      );
    });
  };

  const everyoneOut = () => {
    g.sfx('whoosh');
    following.current = null;
    w.residents.forEach((r) => halt(r.id));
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
    outside.forEach((r) => petAct(r, 'party'));
    outside.forEach((r, i) => after(i * 120, () => react(r.id, { anim: i % 3 === 2 ? 'spin' : 'dance', expr: i % 2 ? 'laugh' : 'happy', bubble: i % 2 ? undefined : pickOne(PHRASES.dance) }, 4200)));
    after(4400, () => setParty(false), 'party');
    after(4400, () => setConfetti(false), 'confetti');
  };

  const doPhoto = () => {
    outside.forEach((r) => react(r.id, { anim: 'cheer', expr: 'happy', bubble: r === outside[0] ? pickOne(PHRASES.photo) : undefined }, 2400));
    // PhotoFlash waits for everyone to smile before it flashes
    setPhoto(true);
    after(900, () => g.sfx('camera'), 'snap');
    after(2600, () => setPhoto(false), 'photo');
  };

  const buildHouse = (plot: number) => {
    g.update((wd) => ({ ...wd, houses: [...wd.houses, newHouse(plot, plot + wd.houses.length)] }));
    g.sfx('build');
    setConfetti(true);
    after(2400, () => setConfetti(false), 'confetti');
    setSel(null);
  };

  // Now and then someone on screen hums, waves or says hello to a neighbour.
  useAmbient(!g.calm && !g.paused && !g.resting && !party && !photo && !shop && !drag && !bye && !petFor, () => {
    const about = outside.filter((r) => r.at.place === 'street' && visible(r.at.x, -40) && !reactions[r.id] && walking[r.id] === undefined);
    if (!about.length) return;
    const r = pickOne(about);
    const friend = about.find((o) => o.id !== r.id && o.at.place === 'street' && r.at.place === 'street' && Math.abs(o.at.x - r.at.x) < 170);
    if (friend) {
      react(r.id, { anim: 'wave', expr: 'happy', bubble: pickOne(PHRASES.greet(friend.name)) }, 2200);
      after(700, () => react(friend.id, { anim: pickOne(['wave', 'laugh', 'clap'] as const), expr: 'love' }, 2000));
    } else react(r.id, { anim: pickOne(['wave', 'idle', 'twirl', 'clap'] as const), expr: pickOne(['happy', 'wink', 'sing'] as const), bubble: pickOne(PHRASES.quiet) }, 2000);
  });

  // ---- Rendering -----------------------------------------------------------------------------
  const visible = (x: number, pad = 400) => x > camC - pad && x < camC + viewW + pad;
  const plotsFree = new Set(freePlots(w));
  // Kept between renders so houses don't redraw on every step of a drag.
  const facesOf = useMemo(() => {
    const m = new Map<string, ReactNode[]>();
    for (const r of w.residents) {
      if (r.at.place !== 'house') continue;
      const list = m.get(r.at.houseId) ?? [];
      list.push(
        <g key={r.id} transform="translate(0 96) scale(0.4)" className="mhs-static">
          <Character look={r.look} outfit={r.outfit} anim="none" />
        </g>,
      );
      m.set(r.at.houseId, list);
    }
    return m;
  }, [w.residents]);

  const residentNode = (r: Resident) => {
    const isDrag = drag?.id === r.id;
    const x = isDrag ? drag.x : r.at.place === 'street' ? r.at.x : 0;
    const y = isDrag ? drag.y : laneY(r, w.residents);
    if (!visible(x, 200)) return null;
    const re = reactions[r.id];
    const anim: Anim = isDrag ? 'jump' : re?.anim ?? (party ? 'dance' : 'idle');
    const expr: Expression = isDrag ? 'surprised' : re?.expr ?? 'happy';
    return (
      <Placed key={r.id} x={x} y={y} s={CHAR_S} look={r.look} outfit={r.outfit} anim={anim} expr={expr} selected={sel?.kind === 'resident' && sel.id === r.id} walkMs={isDrag ? undefined : walking[r.id]} onPointerDown={onResidentDown(r)} label={r.name} held={cones[r.id] ? <HeldCone id={cones[r.id]} /> : undefined}>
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

  const petNode = (r: Resident) => {
    if (!r.pet) return null;
    const isDrag = drag?.id === r.id;
    const x = (isDrag ? drag.x : r.at.place === 'street' ? r.at.x : 0) + 62;
    if (!visible(x, 200)) return null;
    const moving = walking[r.id] !== undefined && reactions[r.id]?.anim === 'walk';
    return (
      <PetSprite
        key={`pet-${r.id}`}
        r={r}
        x={x}
        y={laneY(r, w.residents) + 7}
        s={PET_S}
        feeling={feelings[r.id]}
        mood={moving ? 'walk' : undefined}
        walkMs={walking[r.id]}
        selected={sel?.kind === 'pet' && sel.id === r.id}
        onTap={() => {
          setSel({ kind: 'pet', id: r.id });
          petAct(r, 'stroke');
        }}
      />
    );
  };

  const petOwner = sel?.kind === 'pet' ? w.residents.find((r) => r.id === sel.id && r.pet) : undefined;
  const petBuyer = petFor ? w.residents.find((r) => r.id === petFor) : undefined;
  const night = season === 'night';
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
        <Backdrop season={season} camX={camC} top={top} w={viewW} h={viewH} />
        <Lawn season={season} camX={camC} w={viewW} />
        {/* the shops */}
        {visible(SHOP_X.bakery) && (
          <g className="mhs-house-hit" data-shop="bakery" role="button" aria-label="Bakery" transform={`translate(${SHOP_X.bakery} ${STREET.ground})`}>
            <Bakery />
          </g>
        )}
        {/* houses & plots */}
        {Array.from({ length: PLOTS }, (_, plot) => {
          const cx = plotX(plot);
          if (!visible(cx)) return null;
          const h = w.houses.find((x) => x.plot === plot);
          if (!h || plotsFree.has(plot)) return <EmptyPlot key={plot} plot={plot} x={cx} season={season} selected={sel?.kind === 'plot' && sel.plot === plot} />;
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
              <HouseArt ext={h.ext} name={h.name || (owner ? owner.name : undefined)} doorOpen={doorOpen === h.id} faces={facesOf.get(h.id) ?? NO_FACES} season={season} />
            </g>
          );
        })}
        {/* street ends */}
        <g transform={`translate(0 ${STREET.ground})`}>
          <Tree kind="round" x={STREET_MIN + 10} season={season} />
          <Tree kind="apple" x={STREET.margin - 290} season={season} />
          <Tree kind="blossom" x={STREET_W - STREET.margin + 200} season={season} />
        </g>
        <g transform={`translate(${STREET.margin - 130} ${STREET.ground + 30})`}>
          <WelcomeSign />
        </g>
        <Pavement season={season} camX={camC} w={viewW} />
        {visible(SHOP_X.van) && (
          <g className="mhs-house-hit" data-shop="van" role="button" aria-label="Ice cream van" transform={`translate(${SHOP_X.van} ${STREET.ground + 78})`}>
            <IceCreamVan />
          </g>
        )}
        {/* night falls over the houses, then their windows light up */}
        {night && (
          <g pointerEvents="none">
            {/* the shade has a hole where the moon is, so it stays bright */}
            <path
              fillRule="evenodd"
              d={`M ${camC - 10},${top - 10} h ${viewW + 20} v ${viewH + 20} h ${-viewW - 20} Z M ${camC + viewW - 224},${Math.max(top + 130, 130)} a 62 62 0 1 0 124 0 a 62 62 0 1 0 -124 0 Z`}
              fill="#1C2260"
              opacity={0.36}
            />
            {w.houses.map((h) => {
              const st = styleDef(h.ext.style);
              const cx = plotX(h.plot);
              if (!visible(cx)) return null;
              return st.windows.map(([wx, wy], k) => {
                const z = 33 * (st.ws ?? 1);
                return (
                  <g key={`${h.id}${k}`} transform={`translate(${cx + wx} ${STREET.ground + wy})`}>
                    <circle r={z * 2.5} fill="url(#mhs-lamp-glow)" />
                    <rect x={-z} y={-z} width={z * 2} height={z * 2} rx={z * 0.4} fill="#FFE48A" opacity={insideOf(h)[k] ? 0.32 : 0.55} />
                  </g>
                );
              });
            })}
            <rect x={SHOP_X.bakery - 150} y={STREET.ground - 150} width={176} height={100} rx={6} fill="#FFE48A" opacity={0.5} />
            <circle cx={SHOP_X.bakery - 62} cy={STREET.ground - 100} r={170} fill="url(#mhs-lamp-glow)" />
          </g>
        )}
        {/* lamp posts between plots */}
        {Array.from({ length: PLOTS + 1 }, (_, i) => {
          const x = STREET.margin + STREET.plotW * i;
          return visible(x) ? (
            <g key={i} transform={`translate(${x} ${STREET.ground + 80})`}>
              <Deco kind="lamp" x={0} />
              {night && <circle cy={-134} r={110} fill="url(#mhs-lamp-glow)" pointerEvents="none" />}
            </g>
          ) : null;
        })}
        {/* residents */}
        {sorted.flatMap((r) => [residentNode(r), petNode(r)])}
      </svg>
      <Weather season={season} />

      {confetti && <Confetti />}
      {photo && <PhotoFlash />}

      {/* top bar */}
      <div className="mhs-topbar">
        <RoundBtn icon="home" label="Main menu" onClick={() => g.go({ name: 'menu' })} />
        <RoundBtn icon="shop" label="Go to the shops" onClick={() => { following.current = null; setSel(null); glideTo((SHOP_X.bakery + SHOP_X.van) / 2); }} />
        <div className="mhs-topbar__spacer" />
        <RoundBtn icon={SEASONS.find((x) => x.id === season)!.icon} label={`Change the weather (${SEASONS.find((x) => x.id === season)!.name})`} tone="green" sfx={null} onClick={nextSeason} />
        <RoundBtn icon="person-plus" label="Make a new friend" tone="pink" disabled={w.residents.length >= MAX_RESIDENTS} onClick={() => g.go({ name: 'studio', residentId: null, back: { name: 'street' } })} />
        <RoundBtn icon="people" label="Everyone come outside" tone="blue" onClick={everyoneOut} />
        <RoundBtn icon="party" label="Street party" tone="yellow" disabled={!outside.length || party} sfx={null} onClick={doParty} />
        <RoundBtn icon="camera" label="Take a photo" tone="purple" disabled={!outside.length || photo} sfx={null} onClick={doPhoto} />
      </div>
      <div className="mhs-pan">
        <RoundBtn icon="left" label="Look left" size="s" onClick={() => setCam(clampCam(camC - viewW * 0.6))} />
        <RoundBtn icon="right" label="Look right" size="s" onClick={() => setCam(clampCam(camC + viewW * 0.6))} />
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
            <RoundBtn icon="paw" label={selResident.pet ? 'Pet' : 'Choose a pet'} size="s" tone="yellow" onClick={() => openPet(selResident)} />
            <RoundBtn icon="shirt" label="Change clothes" size="s" tone="pink" onClick={() => g.go({ name: 'studio', residentId: selResident.id, tab: 'tops', back: { name: 'street', focusX: w.houses.find((h) => h.id === selResident.houseId)?.plot } })} />
            <RoundBtn icon="face" label="Change looks" size="s" tone="purple" onClick={() => g.go({ name: 'studio', residentId: selResident.id, tab: 'hair', back: { name: 'street', focusX: w.houses.find((h) => h.id === selResident.houseId)?.plot } })} />
            <RoundBtn icon="trash" label={`Say goodbye to ${selResident.name}`} size="s" tone="ghost" onClick={() => setBye(selResident)} />
          </div>
          <RoundBtn icon="close" label="Close" size="s" tone="ghost" onClick={() => setSel(null)} />
        </div>
      )}
      {petOwner && <PetBar r={petOwner} napping={feelings[petOwner.id]?.mood === 'nap'} onAct={(a) => petAct(petOwner, a)} onChange={() => setPetFor(petOwner.id)} onClose={() => setSel(null)} />}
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
              after(450, () => g.go({ name: 'house', houseId: selHouse.id, room: 'living' }), 'enter');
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

      {petBuyer && <PetPicker r={petBuyer} onClose={() => setPetFor(null)} />}
      {shop === 'bakery' && <BakeryShop onClose={() => setShop(null)} />}
      {shop === 'van' && <IceCreamShop friends={outside} cones={cones} onGive={(id, f) => setCones((c) => ({ ...c, [id]: f }))} onCallOut={everyoneOut} onDone={closeVan} />}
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

/** An ice cream held out to the side: the arm is raised, so the cone is turned back upright. */
const HeldCone = ({ id }: { id: string }) => (
  <g transform="translate(0 70) rotate(66) translate(0 8) scale(1.25)">
    <Cone id={id} />
  </g>
);

function EmptyPlot({ x, plot, selected, season }: { x: number; plot: number; selected: boolean; season: Season }) {
  return (
    <g
      transform={`translate(${x} ${STREET.ground})`}
      className={`mhs-house-hit${selected ? ' is-selected' : ''}`}
      data-plot={plot}
      role="button"
      aria-label="Empty lot. Build a house here."
    >
      <rect x={-220} y={-60} width={440} height={100} rx={30} fill={season === 'winter' ? '#D9E8F8' : season === 'autumn' ? '#D8CF7E' : '#A8E394'} opacity={0.75} />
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
