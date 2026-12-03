import type { ReactNode } from 'react';

export function ImageFxIconButton({
  title,
  disabled,
  variant = 'default',
  onClick,
  children,
}: {
  readonly title: string;
  readonly disabled?: boolean;
  readonly variant?: 'default' | 'remove';
  readonly onClick?: () => void;
  readonly children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={[
        'btn-ghost',
        'dz-fximg-btn',
        'dz-fximg-icon-btn',
        variant === 'remove' ? 'dz-fximg-btn-remove btn-danger' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function imagePasteShortcutLabel(): string {
  if (typeof navigator === 'undefined') return 'Ctrl+V';
  return /Mac|iPhone|iPad|iPod/.test(navigator.userAgent) ? '⌘V' : 'Ctrl+V';
}
