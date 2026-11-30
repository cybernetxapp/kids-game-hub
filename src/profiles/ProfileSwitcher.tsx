import { Sheet } from '../components/Sheet';
import { Avatar } from '../components/Avatar';
import { profileService, useProfiles } from './profileStore';
import { uiSounds } from '../launcher/uiSounds';

export function ProfileSwitcher({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { profiles, activeId } = useProfiles();
  return (
    <Sheet open={open} title="Who's playing?" onClose={onClose}>
      <ul className="player-grid">
        {profiles.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              className="player-tile"
              aria-pressed={p.id === activeId}
              onClick={() => {
                profileService.setActive(p.id);
                uiSounds.success();
                onClose();
              }}
            >
              <Avatar avatarId={p.avatarId} size={84} label="" />
              <span className="player-tile__name">{p.nickname}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="sheet-note">Grown-ups can add more players in the Grown-ups area.</p>
    </Sheet>
  );
}
