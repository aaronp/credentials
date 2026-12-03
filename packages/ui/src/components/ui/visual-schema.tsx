import { useEffect, useState } from 'react';
import { generateSchemaSvg, toKindMarkBytes } from './visual-mark-svg.js';

export type VisualSchemaProps = {
  readonly value: string | Uint8Array;
  readonly size?: number;
  readonly className?: string;
};

export function VisualSchema({ value, size = 48, className }: VisualSchemaProps) {
  const [svgHtml, setSvgHtml] = useState('');

  useEffect(() => {
    let cancelled = false;
    void toKindMarkBytes('schema', value).then((bytes) => {
      if (cancelled) return;
      setSvgHtml(generateSchemaSvg(bytes, { size }));
    });
    return () => {
      cancelled = true;
    };
  }, [value, size]);

  // biome-ignore lint/security/noDangerouslySetInnerHtml: SVG is generated from our own pure function, not user HTML
  return <div className={className} data-testid="visual-schema" dangerouslySetInnerHTML={{ __html: svgHtml }} />;
}
