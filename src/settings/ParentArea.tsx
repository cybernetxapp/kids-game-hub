import { useState, type ReactNode } from 'react';
import type { GameRegistry } from '../game-system/registry';
import { CATEGORIES, SECTIONS, formatAgeRange, sectionOf } from '../game-system/registry';
import {
  clearAllProgress,
  clearProgress,
  clearProgressForGame,
  countPlayersWithProgress,
  listProgressGameIds,
} from '../game-system/progress';
import { defaultStore, type KeyValueStore } from '../storage/keyValueStore';
import {
  MAX_PROFILES,
  ProfileError,
  profileService as defaultProfileService,
  useProfiles,
  type Profile,
  type ProfileService,
} from '../profiles/profileStore';
import { ProfileForm } from '../profiles/ProfileForm';
import { Avatar } from '../components/Avatar';
import { Button, IconButton } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Sheet } from '../components/Sheet';
import { Toggle } from '../components/Toggle';
import { Icon } from '../components/Icon';
import { updateSettings, useSettings } from './settingsStore';
import { pwaStatus, usePwaStatus } from './pwaStatus';

interface ParentAreaProps {
  registry: GameRegistry;
  onDone: () => void;
  kv?: KeyValueStore;
  profiles?: ProfileService;
}

interface PendingConfirm {
  title: string;
  message: string;
  confirmLabel: string;
  action: () => void;
}

export function ParentArea({ registry, onDone, kv = defaultStore, profiles = defaultProfileService }: ParentAreaProps) {
  const [confirm, setConfirm] = useState<PendingConfirm | null>(null);
  // Bumped after progress changes so counts re-read storage.
  const [, setRevision] = useState(0);
  const refresh = () => setRevision((r) => r + 1);
  const ask = (c: PendingConfirm) => setConfirm(c);

  return (
    <div className="parent">
      <header className="parent__topbar">
        <Button variant="secondary" icon="back" onClick={onDone}>
          Back to games
        </Button>
        <h1 className="parent__title">Grown-ups</h1>
      </header>

      <main className="parent__content">
        <PlayersSection kv={kv} service={profiles} registry={registry} ask={ask} onChanged={refresh} />
        <SoundSection />
        <GamesSection kv={kv} registry={registry} ask={ask} onChanged={refresh} />
        <Section title="Saved progress" icon="trash">
          <p className="section__text">Remove every player's saved progress in every game. Players are kept.</p>
          <Button
            variant="danger"
            icon="trash"
            onClick={() =>
              ask({
                title: 'Reset all progress?',
                message: "This deletes every player's saved progress in every game. It can't be undone.",
                confirmLabel: 'Reset everything',
                action: () => clearAllProgress(kv),
              })
            }
          >
            Reset all progress
          </Button>
        </Section>
        <AboutSection gameCount={registry.all.length} />
      </main>

      <ConfirmDialog
        open={!!confirm}
        danger
        title={confirm?.title ?? ''}
        message={confirm?.message ?? ''}
        confirmLabel={confirm?.confirmLabel ?? ''}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          confirm?.action();
          setConfirm(null);
          refresh();
        }}
      />
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon: Parameters<typeof Icon>[0]['name']; children: ReactNode }) {
  return (
    <section className="section">
      <h2 className="section__title">
        <Icon name={icon} size={22} /> {title}
      </h2>
      {children}
    </section>
  );
}

function PlayersSection({
  kv,
  service,
  registry,
  ask,
  onChanged,
}: {
  kv: KeyValueStore;
  service: ProfileService;
  registry: GameRegistry;
  ask: (c: PendingConfirm) => void;
  onChanged: () => void;
}) {
  const { profiles } = useProfiles(service);
  const [editing, setEditing] = useState<Profile | 'new' | null>(null);
  const [progressFor, setProgressFor] = useState<Profile | null>(null);

  const save = (input: { nickname: string; avatarId: string }) => {
    try {
      if (editing === 'new') service.create(input);
      else if (editing) service.update(editing.id, input);
      setEditing(null);
      return null;
    } catch (e) {
      return e instanceof ProfileError ? e.message : 'Something went wrong. Please try again.';
    }
  };

  const savedGames = progressFor ? listProgressGameIds(kv, progressFor.id) : [];

  return (
    <Section title="Players" icon="edit">
      <ul className="row-list">
        {profiles.map((p) => {
          const saved = listProgressGameIds(kv, p.id).length;
          return (
            <li key={p.id} className="row">
              <Avatar avatarId={p.avatarId} size={52} label="" />
              <div className="row__text">
                <span className="row__title">{p.nickname}</span>
                <span className="row__sub">
                  {saved === 0 ? 'No saved games yet' : `Progress saved in ${saved} game${saved === 1 ? '' : 's'}`}
                </span>
              </div>
              <div className="row__actions">
                <IconButton icon="refresh" label={`Saved progress for ${p.nickname}`} onClick={() => setProgressFor(p)} />
                <IconButton icon="edit" label={`Edit ${p.nickname}`} onClick={() => setEditing(p)} />
                <IconButton
                  icon="trash"
                  label={`Delete ${p.nickname}`}
                  className="icon-btn--danger"
                  onClick={() =>
                    ask({
                      title: `Delete ${p.nickname}?`,
                      message: `This removes ${p.nickname} and all of their saved game progress. It can't be undone.`,
                      confirmLabel: 'Delete player',
                      action: () => service.remove(p.id),
                    })
                  }
                />
              </div>
            </li>
          );
        })}
      </ul>
      {profiles.length < MAX_PROFILES ? (
        <Button variant="primary" icon="plus" onClick={() => setEditing('new')}>
          Add player
        </Button>
      ) : (
        <p className="section__text">You've reached the maximum of {MAX_PROFILES} players.</p>
      )}

      <Sheet open={editing !== null} title={editing === 'new' ? 'New player' : 'Edit player'} onClose={() => setEditing(null)}>
        {editing !== null && (
          <ProfileForm
            key={editing === 'new' ? 'new' : editing.id}
            initial={editing === 'new' ? undefined : editing}
            submitLabel={editing === 'new' ? 'Add player' : 'Save'}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        )}
      </Sheet>

      <Sheet
        open={progressFor !== null}
        title={progressFor ? `${progressFor.nickname}'s progress` : ''}
        onClose={() => setProgressFor(null)}
      >
        {savedGames.length === 0 ? (
          <p className="sheet-note">No saved progress yet.</p>
        ) : (
          <ul className="row-list">
            {savedGames.map((gameId) => {
              const game = registry.get(gameId);
              return (
                <li key={gameId} className="row">
                  {game ? <img className="row__thumb" src={game.thumbnail} alt="" /> : <span className="row__thumb" />}
                  <div className="row__text">
                    <span className="row__title">{game?.title ?? gameId}</span>
                    {!game && <span className="row__sub">Game no longer installed</span>}
                  </div>
                  <Button
                    variant="danger"
                    onClick={() =>
                      ask({
                        title: 'Reset this game?',
                        message: `Delete ${progressFor!.nickname}'s saved progress in ${game?.title ?? gameId}?`,
                        confirmLabel: 'Reset progress',
                        action: () => {
                          clearProgress(kv, progressFor!.id, gameId);
                          onChanged();
                        },
                      })
                    }
                  >
                    Reset
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </Sheet>
    </Section>
  );
}

function SoundSection() {
  const settings = useSettings();
  return (
    <Section title="Sound & screen" icon="sound">
      <Toggle
        label="Sound effects"
        description="Taps and game sound effects"
        checked={settings.soundEnabled}
        onChange={(v) => updateSettings({ soundEnabled: v })}
      />
      <Toggle
        label="Music"
        description="Background music in games"
        checked={settings.musicEnabled}
        onChange={(v) => updateSettings({ musicEnabled: v })}
      />
      <Toggle
        label="Calm animations"
        description="Less movement. Also on automatically if your phone asks for reduced motion."
        checked={settings.motion === 'reduced'}
        onChange={(v) => updateSettings({ motion: v ? 'reduced' : 'system' })}
      />
      <Toggle
        label="Full-screen games"
        description="Hide the phone's top bar and buttons while playing (where supported)"
        checked={settings.fullScreenGames}
        onChange={(v) => updateSettings({ fullScreenGames: v })}
      />
    </Section>
  );
}

const STATUS_LABEL = { available: 'Available', 'coming-soon': 'Coming soon', hidden: 'Hidden' } as const;

function GamesSection({
  kv,
  registry,
  ask,
}: {
  kv: KeyValueStore;
  registry: GameRegistry;
  ask: (c: PendingConfirm) => void;
  onChanged: () => void;
}) {
  return (
    <Section title={`Installed games (${registry.all.length})`} icon="play">
      {registry.all.length === 0 ? (
        <p className="section__text">
          No games installed yet. New games appear here automatically when they are added to the app.
        </p>
      ) : (
        <ul className="row-list">
          {registry.all.map((g) => {
            const players = countPlayersWithProgress(kv, g.id);
            const age = formatAgeRange(g.ageRange);
            return (
              <li key={g.id} className="row row--game">
                <img className="row__thumb" src={g.thumbnail} alt="" style={{ background: g.theme?.background }} />
                <div className="row__text">
                  <span className="row__title">{g.title}</span>
                  <span className="row__sub">
                    v{g.version} · {SECTIONS[sectionOf(g)].label} · {CATEGORIES[g.category].label}
                    {age ? ` · ${age}` : ''} · {STATUS_LABEL[g.status]}
                  </span>
                  <span className="row__sub">
                    {players === 0 ? 'No saved progress' : `Saved by ${players} player${players === 1 ? '' : 's'}`}
                  </span>
                </div>
                {players > 0 && (
                  <Button
                    variant="danger"
                    onClick={() =>
                      ask({
                        title: `Reset ${g.title}?`,
                        message: `This deletes every player's saved progress in ${g.title}.`,
                        confirmLabel: 'Reset progress',
                        action: () => clearProgressForGame(kv, g.id),
                      })
                    }
                  >
                    Reset
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {registry.errors.length > 0 && (
        <div className="notice notice--warn" role="status">
          <strong>Some games could not be added:</strong>
          <ul>
            {registry.errors.map((e) => (
              <li key={e}>
                <code>{e}</code>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}

function AboutSection({ gameCount }: { gameCount: number }) {
  const pwa = usePwaStatus();
  const [updating, setUpdating] = useState(false);
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);

  return (
    <Section title="About this app" icon="info">
      <dl className="about">
        <div>
          <dt>Version</dt>
          <dd>{__APP_VERSION__}</dd>
        </div>
        <div>
          <dt>Games installed</dt>
          <dd>{gameCount}</dd>
        </div>
        <div>
          <dt>Works offline</dt>
          <dd>{pwa.offlineReady || pwa.installed ? 'Yes' : 'Getting ready…'}</dd>
        </div>
        <div>
          <dt>Installed on home screen</dt>
          <dd>{pwa.installed ? 'Yes' : 'No'}</dd>
        </div>
      </dl>

      {pwa.updateAvailable && (
        <div className="notice">
          <p>A new version of Kids Game Hub is ready.</p>
          <Button
            variant="primary"
            icon="download"
            disabled={updating}
            onClick={() => {
              setUpdating(true);
              void pwaStatus.applyUpdate();
            }}
          >
            {updating ? 'Updating…' : 'Update now'}
          </Button>
        </div>
      )}

      {!pwa.installed &&
        (pwa.canPromptInstall ? (
          <Button variant="primary" icon="download" onClick={() => void pwaStatus.promptInstall()}>
            Install on this phone
          </Button>
        ) : (
          <p className="section__text">
            {isIos
              ? 'To install: open this page in Safari, tap the Share button, then “Add to Home Screen”.'
              : 'To install: open your browser menu (⋮) and choose “Install app” or “Add to Home screen”.'}
          </p>
        ))}

      <p className="section__text section__text--small">
        Kids Game Hub has no ads, no purchases, no accounts and no tracking. Player nicknames and game progress are stored
        only on this device. Clearing the browser's data for this app will remove them.
      </p>
    </Section>
  );
}
