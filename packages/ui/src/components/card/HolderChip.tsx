import type { HolderView } from '../../types.js';

type Props = {
  readonly holder: HolderView;
  readonly dark?: boolean;
};

function holderInitials(name: string): string {
  return name
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2);
}

export function HolderChip({ holder, dark = true }: Props) {
  return (
    <div className="cc-holder" data-dark={dark ? '1' : '0'}>
      <div className="cc-av" style={{ background: holder.avatarColor }}>
        {holderInitials(holder.name)}
      </div>
      <div>
        <div className="cc-av-name">{holder.name}</div>
        <div className="cc-av-sub">Cardholder</div>
      </div>
    </div>
  );
}
