import { useCallback, useEffect, useState } from 'react';
import { BadgeStudioCanvas } from './BadgeStudioCanvas.js';
import { type BadgeStudioMode, BadgeStudioPanel } from './BadgeStudioPanel.js';
import type { BadgeStudioDoc } from './badge-studio-model.js';
import { useBadgeStudioHistory } from './use-badge-studio-history.js';

export type BadgeStudioLayout = 'workbench' | 'stage' | 'sheet';

const LAYOUTS: readonly { id: BadgeStudioLayout; label: string }[] = [
  { id: 'workbench', label: 'Workbench' },
  { id: 'stage', label: 'Stage' },
  { id: 'sheet', label: 'Sheet' },
];

function UndoIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </svg>
  );
}

function RedoIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="m15 14 5-5-5-5" />
      <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
    </svg>
  );
}

export function BadgeStudioWorkspace({
  doc,
  onChange,
  mode,
  onModeChange,
  selectedId,
  onSelect,
}: {
  readonly doc: BadgeStudioDoc;
  readonly onChange: (next: BadgeStudioDoc) => void;
  readonly mode: BadgeStudioMode;
  readonly onModeChange: (mode: BadgeStudioMode) => void;
  readonly selectedId: string | null;
  readonly onSelect: (id: string | null) => void;
}) {
  const [layout, setLayout] = useState<BadgeStudioLayout>('workbench');
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1099px)');
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const effectiveLayout: BadgeStudioLayout = layout === 'workbench' && narrow ? 'stage' : layout;

  const applyDoc = useCallback(
    (next: BadgeStudioDoc) => {
      onChange(next);
    },
    [onChange],
  );

  const { undo, redo, canUndo, canRedo, commitNow } = useBadgeStudioHistory(doc, applyDoc);

  const setDoc = (next: BadgeStudioDoc) => {
    onChange(next);
  };

  return (
    <div className="bs-workspace" data-layout={effectiveLayout}>
      <div className="bs-toolbar">
        <input
          className="bs-name"
          value={doc.name}
          aria-label="Badge name"
          onChange={(event) => setDoc({ ...doc, name: event.target.value })}
        />
        <div className="bs-toolbar-group">
          <button
            type="button"
            className="bs-icon-btn"
            title="Undo (Ctrl/⌘ Z)"
            disabled={!canUndo}
            style={{ opacity: canUndo ? 1 : 0.35 }}
            onClick={undo}
          >
            <UndoIcon />
          </button>
          <button
            type="button"
            className="bs-icon-btn"
            title="Redo (Shift Ctrl/⌘ Z)"
            disabled={!canRedo}
            style={{ opacity: canRedo ? 1 : 0.35 }}
            onClick={redo}
          >
            <RedoIcon />
          </button>
        </div>
        <div className="bs-seg">
          {(
            [
              ['simple', 'Simple'],
              ['layers', 'Layers'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" data-on={mode === id ? '1' : '0'} onClick={() => onModeChange(id)}>
              {label}
            </button>
          ))}
        </div>
        <div className="bs-toolbar-spacer" />
        <div className="bs-toolbar-layout">
          <span className="bs-toolbar-layout-label">Layout</span>
          <div className="bs-seg">
            {LAYOUTS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                data-on={layout === entry.id ? '1' : '0'}
                onClick={() => setLayout(entry.id)}
              >
                {entry.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bs-editor">
        <div className="bs-col bs-col-left">
          <BadgeStudioPanel
            doc={doc}
            onChange={setDoc}
            mode={mode}
            selectedId={selectedId}
            onSelect={onSelect}
            pane="left"
          />
        </div>
        <div className="bs-col bs-col-canvas">
          <BadgeStudioCanvas
            doc={doc}
            selectedId={selectedId}
            onSelect={onSelect}
            onChange={(next) => {
              setDoc(next);
              commitNow();
            }}
          />
        </div>
        <div className="bs-col bs-col-right">
          <BadgeStudioPanel
            doc={doc}
            onChange={setDoc}
            mode={mode}
            selectedId={selectedId}
            onSelect={onSelect}
            pane="right"
          />
        </div>
      </div>
    </div>
  );
}
