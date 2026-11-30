import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import { uiSounds } from '../launcher/uiSounds';

type Variant = 'primary' | 'secondary' | 'success' | 'danger' | 'ghost';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: 'md' | 'lg';
  icon?: IconName;
  block?: boolean;
  children?: ReactNode;
  /** Play the tap sound (respects the sound setting). Default true. */
  sound?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  block,
  className = '',
  children,
  sound = true,
  onClick,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`btn btn--${variant} btn--${size}${block ? ' btn--block' : ''} ${className}`.trim()}
      onClick={(e) => {
        if (sound) uiSounds.tap();
        onClick?.(e);
      }}
      {...rest}
    >
      {icon && <Icon name={icon} size={size === 'lg' ? 28 : 22} />}
      {children && <span>{children}</span>}
    </button>
  );
}

export function IconButton({
  icon,
  label,
  className = '',
  onClick,
  ...rest
}: { icon: IconName; label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`icon-btn ${className}`.trim()}
      onClick={(e) => {
        uiSounds.tap();
        onClick?.(e);
      }}
      {...rest}
    >
      <Icon name={icon} size={26} />
    </button>
  );
}
