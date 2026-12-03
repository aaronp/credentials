import { type ReactNode, useState } from 'react';
import { ACCENT_SWATCHES } from './designer-catalog.js';

export function DzSection({
  label,
  hint,
  children,
  collapsible,
  defaultOpen = true,
}: {
  readonly label: string;
  readonly hint?: string;
  readonly children: ReactNode;
  readonly collapsible?: boolean;
  readonly defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  if (collapsible) {
    return (
      <section className="dz-sec">
        <button type="button" className="dz-sec-h dz-sec-toggle" onClick={() => setOpen((value) => !value)}>
          <svg
            className="dz-sec-chev"
            data-open={open ? '1' : '0'}
            width="10"
            height="10"
            viewBox="0 0 10 10"
            aria-hidden="true"
          >
            <path
              d="M3 1l4 4-4 4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="dz-sec-l">{label}</span>
          {hint && <span className="dz-sec-hint">{hint}</span>}
        </button>
        {open && <div className="dz-sec-body">{children}</div>}
      </section>
    );
  }

  return (
    <section className="dz-sec">
      <div className="dz-sec-h">
        <span className="dz-sec-l">{label}</span>
        {hint && <span className="dz-sec-hint">{hint}</span>}
      </div>
      <div className="dz-sec-body">{children}</div>
    </section>
  );
}

export function DzField({
  label,
  hint,
  children,
}: {
  readonly label: string;
  readonly hint?: string;
  readonly children: ReactNode;
}) {
  return (
    <label className="dz-field">
      <span className="dz-field-l">
        {label}
        {hint && <em>{hint}</em>}
      </span>
      {children}
    </label>
  );
}

export function SwatchRow({ value, onChange }: { readonly value: string; readonly onChange: (value: string) => void }) {
  return (
    <div className="dz-swatches">
      {ACCENT_SWATCHES.map((color) => (
        <button
          key={color}
          type="button"
          className="dz-swatch"
          data-on={value === color ? '1' : '0'}
          style={{ background: color }}
          onClick={() => onChange(color)}
          aria-label={color}
        />
      ))}
      <label
        className="dz-swatch dz-swatch-custom"
        style={{ background: 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)' }}
      >
        <input type="color" value={value} onChange={(event) => onChange(event.target.value)} />
      </label>
    </div>
  );
}
