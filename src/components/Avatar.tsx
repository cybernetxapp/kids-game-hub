import { getAvatar } from '../profiles/avatars';

export function Avatar({ avatarId, size = 56, label }: { avatarId: string; size?: number; label?: string }) {
  const avatar = getAvatar(avatarId);
  return (
    <span
      className="avatar"
      role="img"
      aria-label={label ?? avatar.label}
      style={{ width: size, height: size, background: avatar.color, fontSize: size * 0.58 }}
    >
      <span aria-hidden="true">{avatar.emoji}</span>
    </span>
  );
}
