import { useId } from 'react';
import { uiSounds } from '../launcher/uiSounds';

export function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="toggle-row">
      <label htmlFor={id} className="toggle-row__text">
        <span className="toggle-row__label">{label}</span>
        {description && <span className="toggle-row__desc">{description}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        className="toggle"
        onClick={() => {
          onChange(!checked);
          uiSounds.tap();
        }}
      >
        <span className="toggle__thumb" />
      </button>
    </div>
  );
}
