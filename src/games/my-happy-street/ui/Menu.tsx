import { useMemo, useState } from 'react';
import { Character, CharacterPicture } from '../character/Character';
import { randomOutfit } from '../character/catalog';
import { randomLook } from '../character/random';
import type { Anim } from '../character/types';
import { useGame } from '../state/context';
import { MAX_RESIDENTS } from '../state/types';
import { newHouse } from '../state/world';
import { HouseArt, HouseDefs, Tree } from '../world/exterior';
import { PetArt, type Pet } from '../world/pets';
import { Icon } from './icons';
import { Dialog, PillBtn, RoundBtn } from './kit';

/** Bubbly game logo, drawn in SVG. */
export function Logo() {
  return (
    <svg className="mhs-logo" viewBox="0 0 620 210" role="img" aria-label="My Happy Street">
      <defs>
        <linearGradient id="mhs-logo-g" x1={0} y1={0} x2={0} y2={1}>
          <stop offset={0} stopColor="#FF8FC2" />
          <stop offset={1} stopColor="#9C6BFF" />
        </linearGradient>
      </defs>
      <g fontFamily="Fredoka Variable, Fredoka, sans-serif" fontWeight={800} textAnchor="middle">
        <text x={310} y={78} fontSize={64} fill="#FFFFFF" stroke="#5A3D8A" strokeWidth={14} strokeLinejoin="round" paintOrder="stroke">
          My Happy
        </text>
        <text x={310} y={78} fontSize={64} fill="url(#mhs-logo-g)">
          My Happy
        </text>
        <text x={310} y={170} fontSize={92} fill="#FFFFFF" stroke="#5A3D8A" strokeWidth={16} strokeLinejoin="round" paintOrder="stroke">
          Street
        </text>
        <text x={310} y={170} fontSize={92} fill="#FFD54F" stroke="#F2A33A" strokeWidth={2}>
          Street
        </text>
      </g>
      <g transform="translate(118 34)">
        <path d="M 0,-14 L 4,-4 L 14,-3 L 6,4 L 9,14 L 0,8 L -9,14 L -6,4 L -14,-3 L -4,-4 Z" fill="#FFE14D" stroke="#5A3D8A" strokeWidth={3} strokeLinejoin="round" className="mhs-twinkle" />
      </g>
      <g transform="translate(520 120)">
        <path d="M 0,12 C -20,0 -16,-16 -7,-15 C -3,-15 0,-11 0,-8 C 0,-11 3,-15 7,-15 C 16,-16 20,0 0,12 Z" fill="#FF7FB0" stroke="#5A3D8A" strokeWidth={3} className="mhs-bob" />
      </g>
    </svg>
  );
}

export function Menu() {
  const g = useGame();
  const [settings, setSettings] = useState(false);
  const w = g.world;
  // Show the child's own friends on the menu; invent a few if the street is still empty.
  const demo = useMemo(() => {
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    return [0, 1, 2].map((i) => ({ look: randomLook(rnd), outfit: randomOutfit(rnd), pet: i === 1 ? ({ kind: 'puppy', v: 0, collar: 0 } as Pet) : undefined }));
  }, []);
  const people = w.residents.length ? w.residents.slice(0, 4).map((r) => ({ look: r.look, outfit: r.outfit, pet: r.pet })) : demo;
  const houses = useMemo(() => (w.houses.length >= 3 ? w.houses.slice(0, 3).map((h) => h.ext) : [0, 1, 2].map((i) => newHouse(i, i).ext)), [w.houses]);
  const anims: Anim[] = ['wave', 'dance', 'idle', 'cheer'];

  return (
    <div className="mhs-menu mhs-screen-in">
      <svg className="mhs-menu__scene" viewBox="-700 -560 1400 760" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <HouseDefs />
        <defs>
          <linearGradient id="mhs-menu-sky" x1={0} y1={0} x2={0} y2={1}>
            <stop offset={0} stopColor="#B6E2FF" />
            <stop offset={1} stopColor="#FFE9F4" />
          </linearGradient>
        </defs>
        <rect x={-1400} y={-1400} width={2800} height={1700} fill="url(#mhs-menu-sky)" />
        {[
          [-520, -440],
          [80, -480],
          [520, -400],
        ].map(([x, y], i) => (
          <g key={x} className="mhs-cloud" style={{ animationDelay: `${-i * 6}s` }} transform={`translate(${x} ${y})`}>
            <ellipse rx={90} ry={34} fill="#FFFFFF" />
            <circle cx={-34} cy={-22} r={34} fill="#FFFFFF" />
            <circle cx={26} cy={-30} r={42} fill="#FFFFFF" />
          </g>
        ))}
        <ellipse cx={-400} cy={20} rx={600} ry={160} fill="#BDE8B0" />
        <ellipse cx={500} cy={30} rx={600} ry={170} fill="#A9DE9C" />
        <rect x={-1400} y={-10} width={2800} height={400} fill="#8FD67E" />
        <g transform="translate(-470 10) scale(0.8)">
          <HouseArt ext={houses[0]} garden={false} />
        </g>
        <g transform="translate(470 10) scale(0.8)">
          <HouseArt ext={houses[2]} garden={false} />
        </g>
        <Tree kind="blossom" x={-200} />
        <Tree kind="apple" x={220} />
        <rect x={-1400} y={70} width={2800} height={300} fill="#EDE6F2" />
        {people.map((p, i) => (
          <g key={i} transform={`translate(${(i - (people.length - 1) / 2) * Math.min(260, 900 / people.length)} 160) scale(0.62)`}>
            <Character look={p.look} outfit={p.outfit} anim={g.calm ? 'idle' : anims[i % anims.length]} />
            {p.pet && (
              <g transform="translate(112 10) scale(0.8)">
                <PetArt pet={p.pet} />
              </g>
            )}
          </g>
        ))}
      </svg>
      <div className="mhs-menu__content">
        <Logo />
        <div className="mhs-menu__buttons">
          <button type="button" className="mhs-play" onClick={() => { g.sfx('yay'); g.go({ name: 'street' }); }} aria-label="Play">
            <Icon name="play" />
            <span>Play</span>
          </button>
          <div className="mhs-menu__row">
            <PillBtn icon="person-plus" tone="pink" disabled={w.residents.length >= MAX_RESIDENTS} onClick={() => g.go({ name: 'studio', residentId: null, back: { name: 'menu' } })}>
              New friend
            </PillBtn>
            <PillBtn icon="shirt" tone="purple" onClick={() => (w.residents.length ? g.go({ name: 'pick-resident', purpose: 'wardrobe' }) : g.go({ name: 'studio', residentId: null, back: { name: 'menu' } }))}>
              Wardrobe
            </PillBtn>
          </div>
        </div>
      </div>
      <div className="mhs-menu__corner">
        <RoundBtn icon="gear" label="Settings" onClick={() => setSettings(true)} />
      </div>
      {settings && <SettingsDialog onClose={() => setSettings(false)} />}
    </div>
  );
}

function SettingsDialog({ onClose }: { onClose: () => void }) {
  const g = useGame();
  const hub = g.sdk.settings.get();
  const { music, sound } = g.world.prefs;
  const toggle = (k: 'music' | 'sound') => g.update((w) => ({ ...w, prefs: { ...w.prefs, [k]: !w.prefs[k] } }));
  return (
    <Dialog onClose={onClose}>
      <h2>Settings</h2>
      <div className="mhs-settings">
        <button type="button" className={`mhs-toggle${music ? ' is-on' : ''}`} aria-pressed={music} onClick={() => toggle('music')}>
          <Icon name="music" />
          <span>Music</span>
          <i />
        </button>
        <button type="button" className={`mhs-toggle${sound ? ' is-on' : ''}`} aria-pressed={sound} onClick={() => toggle('sound')}>
          <Icon name="sound" />
          <span>Sounds</span>
          <i />
        </button>
      </div>
      {(!hub.musicEnabled || !hub.soundEnabled) && <p className="mhs-note">A grown-up has turned some sound off in the Grown-ups area.</p>}
      <div className="mhs-dialog__row">
        <PillBtn icon="check" tone="green" onClick={onClose}>
          OK
        </PillBtn>
      </div>
    </Dialog>
  );
}

/** Choose whose wardrobe to open. */
export function PickResident({ purpose }: { purpose: 'wardrobe' | 'edit' }) {
  const g = useGame();
  return (
    <div className="mhs-pick mhs-screen-in">
      <div className="mhs-topbar">
        <RoundBtn icon="home" label="Main menu" onClick={() => g.go({ name: 'menu' })} />
      </div>
      <h1 className="mhs-pick__title">Who’s getting dressed?</h1>
      <div className="mhs-pick__grid">
        {g.world.residents.map((r) => (
          <button key={r.id} type="button" className="mhs-pick__card" onClick={() => { g.sfx('hello'); g.go({ name: 'studio', residentId: r.id, tab: purpose === 'wardrobe' ? 'tops' : 'hair', back: { name: 'pick-resident', purpose } }); }}>
            <CharacterPicture look={r.look} outfit={r.outfit} anim="idle" />
            <span>{r.name}</span>
          </button>
        ))}
        {g.world.residents.length < MAX_RESIDENTS && (
          <button type="button" className="mhs-pick__card is-new" onClick={() => g.go({ name: 'studio', residentId: null, back: { name: 'pick-resident', purpose } })}>
            <Icon name="person-plus" />
            <span>New friend</span>
          </button>
        )}
      </div>
    </div>
  );
}
