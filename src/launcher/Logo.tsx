import logoUrl from './assets/logo.svg';

export function Logo({ size = 44 }: { size?: number }) {
  return <img src={logoUrl} width={size} height={size} alt="" className="logo" draggable={false} />;
}
