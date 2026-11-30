import { useId, useState, type FormEvent } from 'react';
import { AVATARS, DEFAULT_AVATAR } from './avatars';
import { MAX_NICKNAME_LENGTH, type ProfileInput } from './profileStore';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { uiSounds } from '../launcher/uiSounds';

interface ProfileFormProps {
  initial?: ProfileInput;
  submitLabel: string;
  /** Return an error message to show, or null on success. */
  onSubmit: (input: ProfileInput) => string | null;
  onCancel?: () => void;
}

export function ProfileForm({ initial, submitLabel, onSubmit, onCancel }: ProfileFormProps) {
  const [nickname, setNickname] = useState(initial?.nickname ?? '');
  const [avatarId, setAvatarId] = useState(initial?.avatarId ?? DEFAULT_AVATAR.id);
  const [error, setError] = useState<string | null>(null);
  const nameId = useId();
  const errorId = useId();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const problem = onSubmit({ nickname, avatarId });
    setError(problem);
    if (problem) uiSounds.nope();
  };

  return (
    <form className="profile-form" onSubmit={submit} noValidate>
      <div className="profile-form__preview">
        <Avatar avatarId={avatarId} size={96} />
      </div>

      <label htmlFor={nameId} className="field-label">
        Nickname
      </label>
      <input
        id={nameId}
        className="text-input"
        value={nickname}
        maxLength={MAX_NICKNAME_LENGTH}
        autoComplete="off"
        autoCapitalize="words"
        spellCheck={false}
        enterKeyHint="done"
        placeholder="e.g. Super Sam"
        aria-invalid={!!error}
        aria-describedby={error ? errorId : undefined}
        onChange={(e) => setNickname(e.target.value)}
      />
      <p className="field-hint">Use a nickname, not a full name. Nothing leaves this phone.</p>

      <fieldset className="avatar-picker">
        <legend className="field-label">Pick an avatar</legend>
        <div className="avatar-picker__grid">
          {AVATARS.map((a) => (
            <label key={a.id} className="avatar-picker__option">
              <input
                type="radio"
                name="avatar"
                value={a.id}
                checked={avatarId === a.id}
                onChange={() => {
                  setAvatarId(a.id);
                  uiSounds.tap();
                }}
              />
              <Avatar avatarId={a.id} size={60} />
            </label>
          ))}
        </div>
      </fieldset>

      {error && (
        <p id={errorId} className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="profile-form__actions">
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant="success" size="lg" icon="check" sound={false}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
