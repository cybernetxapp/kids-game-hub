import type { GameSettings as HubSettings } from '@game-sdk';
import type { GameSettings, Motion } from '../progress/save';
import { Screen, UiIcon } from './kit';

/** Sound and animation settings for this game (saved per child). */
export function Settings({ settings, hub, onChange, onBack }: { settings: GameSettings; hub: HubSettings; onChange: (s: Partial<GameSettings>) => void; onBack: () => void }) {
  const motions: { id: Motion; label: string; blurb: string }[] = [
    { id: 'lively', label: 'Lively', blurb: 'Bouncy toys and full celebrations' },
    { id: 'calm', label: 'Calm', blurb: 'Gentler movement, fewer sparkles' },
    { id: 'off', label: 'Off', blurb: 'Toys jump straight to their square' },
  ];
  return (
    <Screen title="Settings" onBack={onBack} className="tt-settings">
      <div className="tt-card">
        <h3>Sound</h3>
        {!hub.soundEnabled && <p className="tt-note">Sound effects are switched off in the Grown-ups area.</p>}
        {!hub.musicEnabled && <p className="tt-note">Music is switched off in the Grown-ups area.</p>}
        <button type="button" className={`tt-toggle${settings.muted ? ' tt-toggle--on' : ''}`} aria-pressed={settings.muted} onClick={() => onChange({ muted: !settings.muted })}>
          <UiIcon name={settings.muted ? 'mute' : 'sound'} size={28} /> {settings.muted ? 'Muted: tap to turn sound on' : 'Mute all sound'}
        </button>
        <label className="tt-slider">
          <span>Music volume</span>
          <input type="range" min={0} max={100} step={10} value={Math.round(settings.music * 100)} onChange={(e) => onChange({ music: Number(e.target.value) / 100 })} aria-label="Music volume" disabled={settings.muted} />
          <b>{Math.round(settings.music * 100)}%</b>
        </label>
        <label className="tt-slider">
          <span>Sound effects volume</span>
          <input type="range" min={0} max={100} step={10} value={Math.round(settings.sfx * 100)} onChange={(e) => onChange({ sfx: Number(e.target.value) / 100 })} aria-label="Sound effects volume" disabled={settings.muted} />
          <b>{Math.round(settings.sfx * 100)}%</b>
        </label>
      </div>
      <div className="tt-card">
        <h3>Animations</h3>
        {hub.reducedMotion && settings.motion === 'lively' && <p className="tt-note">Calm animations are switched on in the Grown-ups area, so the game plays calmly.</p>}
        <div className="tt-pills tt-pills--wide" role="radiogroup" aria-label="Animations">
          {motions.map((m) => (
            <button key={m.id} type="button" role="radio" aria-checked={settings.motion === m.id} className={`tt-pill${settings.motion === m.id ? ' tt-pill--on' : ''}`} onClick={() => onChange({ motion: m.id })}>
              <b>{m.label}</b>
              <small>{m.blurb}</small>
            </button>
          ))}
        </div>
      </div>
    </Screen>
  );
}
