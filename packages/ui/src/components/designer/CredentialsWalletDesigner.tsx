import type { Schema } from '@credentials/schemas';
import { Plus } from 'lucide-react';
import { type PointerEvent as ReactPointerEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { BackOfCardCredentialData, CredentialDesign, CredentialField, CredentialStyle } from '../../types.js';
import { isLiveArtwork, isPhotoArtwork } from '../../types.js';
import type { ComboboxOption } from '../ui/combobox.js';
import { Combobox } from '../ui/combobox.js';
import { encodeIssuedCredential } from '../../share/credential-link.js';
import { cardPhotoOverlayDefaultOptions, hasCardPhotoImage } from '../card/artwork/card-photo-settings.js';
import { ArtworkOptionsPanel } from '../card/artwork/live/ArtworkOptionsPanel.js';
import { liveArtworkDefaultOptions } from '../card/artwork/live/live-artwork-defaults.js';
import { PhotoArtworkOptionsPanel } from '../card/artwork/PhotoArtworkOptionsPanel.js';
import { photoArtworkDefaultOptions } from '../card/artwork/photo-artwork-defaults.js';
import { StaticArtworkOptionsPanel } from '../card/artwork/StaticArtworkOptionsPanel.js';
import { isStaticArtwork, staticArtworkDefaultOptions } from '../card/artwork/static-artwork-defaults.js';
import type { CardBackSection } from '../card/CardBack.js';
import { CredentialCard } from '../card/CredentialCard.js';
import { EFFECT_CATALOG, EFFECT_SCHEMAS, effectDefaults } from '../effects/effect-defaults.js';
import {
  CARD_CENTER,
  CARD_DESIGN_H,
  CARD_DESIGN_W,
  newCredentialField,
  presetFieldsForStyle,
} from '../fields/field-defs.js';
import { BORDER_CATALOG, defaultVariant, STYLE_CATALOG, STYLE_PICKER, STYLE_VARIANTS } from '../templates/catalogs.js';
import {
  type BadgeStudioMode,
  BadgeStudioWorkspace,
  badgeStudioToRecord,
  defaultBadgeStudioDoc,
  resolveBadgeStudioDoc,
} from './badge-studio/index.js';
import { DzField, DzSection, SwatchRow } from './DesignerFormAtoms.js';
import { ARTWORK_CATALOG } from './designer-catalog.js';
import {
  type DesignerDraft,
  dataFieldSources,
  dataFieldsFromSchema,
  designPreviewHolder,
  draftToDesign,
  designToDesignerDraft,
  draftToPreviewCredential,
  previewBackFromDraft,
} from './designer-draft.js';
import { EffectOptionsPanel } from './EffectOptionsPanel.js';
import { ArtworkThumb, EffectThumb, FieldListRow, FieldSettingsPanel, SettingRow } from './FieldEditor.js';
import { ImageFxIconButton, imagePasteShortcutLabel } from './ImageFxIconButton.js';
import { ImageUploadButton } from './ImageUploadButton.js';
import { handleImagePasteEvent, PasteImageButton } from './PasteImageButton.js';
import { PhotoCaptureModal } from './PhotoCaptureModal.js';
import { ShareMenu } from './ShareMenu.js';
import { TestIssuanceDrawer, type TestIssuancePanel } from './TestIssuanceDrawer.js';

type Props = {
  /** Starting design. The designer is uncontrolled: remount (via `key`) to reset it. */
  readonly defaultValue: CredentialDesign;
  /** Called with the full design after every edit. Persisting it is the host's job. */
  readonly onChange: (design: CredentialDesign) => void;
  /** Schemas the user can bind the design to. */
  readonly schemas: readonly Schema[];
  /** Shows a "+" next to the schema picker. To select the new schema, remount with it in `defaultValue`. */
  readonly onCreateSchema?: () => void;
  /** Makes the bound schema id clickable. */
  readonly onOpenSchema?: (id: string) => void;
  /**
   * Shows a "Share" button: maps an encoded test credential plus view options (see `withShareView`) to a
   * shareable URL that opens `IssuedCredentialView`.
   */
  readonly shareUrl?: (encoded: string) => string;
};

/**
 * Height that fills the window from the element's top edge down, kept current on resize.
 * ponytail: assumes nothing below the designer and that content above doesn't change height; add a ResizeObserver if it does.
 */
function useFillWindowHeight() {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number>();
  useLayoutEffect(() => {
    const measure = () => {
      const top = ref.current?.getBoundingClientRect().top ?? 0;
      setHeight(Math.max(320, window.innerHeight - top));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);
  return { ref, height };
}

function schemaOption(schema: Schema): ComboboxOption {
  const title = typeof schema.schema.title === 'string' ? schema.schema.title : schema.id.slice(0, 18);
  return { value: schema.id, label: title, description: schema.schema.description };
}

export function CredentialsWalletDesigner({
  defaultValue,
  onChange,
  schemas,
  onCreateSchema,
  onOpenSchema,
  shareUrl,
}: Props) {
  const [initial] = useState(() => designToDesignerDraft(defaultValue));
  const shell = useFillWindowHeight();
  const [draft, setDraft] = useState<DesignerDraft>(initial);
  const [flipped, setFlipped] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [photoTarget, setPhotoTarget] = useState<'style' | 'artwork'>('style');
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [photoSelected, setPhotoSelected] = useState(false);
  const [leftTab, setLeftTab] = useState<'layout' | 'fields'>('fields');
  const [badgeMode, setBadgeMode] = useState<BadgeStudioMode>('simple');
  const [badgeSelectedId, setBadgeSelectedId] = useState<string | null>(null);
  const [stageMode, setStageMode] = useState<'design' | 'preview'>('design');
  const [listH, setListH] = useState(236);
  const [filterText, setFilterText] = useState('');
  const [testDrawerOpen, setTestDrawerOpen] = useState(false);
  const [testPanel, setTestPanel] = useState<TestIssuancePanel>('schema');
  const [testIssuanceData, setTestIssuanceData] = useState<Record<string, unknown>>({});
  const [testBackData, setTestBackData] = useState<BackOfCardCredentialData>(() => previewBackFromDraft(initial));
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const schemaOptions = schemas.map(schemaOption);

  // Report every edit (skip the initial render — nothing changed yet).
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  useEffect(() => {
    if (draft !== initial) onChangeRef.current(draftToDesign(draft));
  }, [draft, initial]);

  const schemaId = draft.schemaId;
  const existingDataSchema = draft.existingDataSchema;

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset test panels when schema identity changes
  useEffect(() => {
    setTestIssuanceData({});
    setTestBackData(previewBackFromDraft(draftRef.current));
  }, [schemaId, existingDataSchema]);

  const set = useCallback((patch: Partial<DesignerDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
  }, []);

  const preview = draftToPreviewCredential(draft, testIssuanceData, testBackData);
  const previewHolder = designPreviewHolder(testBackData);

  /** Clicking a part of the card's back opens the Test drawer at the matching input. */
  const editBackSection = (section: CardBackSection) => {
    setTestDrawerOpen(true);
    setTestPanel(section === 'data' ? 'schema' : 'issuance');
    // Click handlers commit synchronously, so the drawer's inputs exist by the next frame.
    requestAnimationFrame(() => {
      const drawer = shell.ref.current?.querySelector('[data-testid="designer-test-issuance-drawer"]');
      const scope = section === 'data' ? drawer : drawer?.querySelector(`[data-back-form="${section}"]`);
      const input = scope?.querySelector<HTMLElement>('input, textarea, select');
      input?.scrollIntoView({ block: 'center' });
      input?.focus({ preventScroll: true });
    });
  };
  const fields = draft.fields;
  const dataSources = dataFieldSources(draft);
  const isDesignStage = stageMode === 'design';

  const fieldById = (id: string): CredentialField | undefined => fields.find((field) => field.id === id);

  // Functional field update — safe under rapid edits (e.g. dragging).
  const updateField = useCallback((id: string, partial: Partial<CredentialField>) => {
    setDraft((current) => ({
      ...current,
      fields: current.fields.map((field) => (field.id === id ? { ...field, ...partial } : field)),
    }));
  }, []);

  const replaceField = (next: CredentialField) => {
    set({ fields: fields.map((field) => (field.id === next.id ? next : field)) });
  };

  const removeField = useCallback((id: string) => {
    setDraft((current) => ({
      ...current,
      fields: current.fields.filter((field) => field.id !== id),
    }));
    setSelectedFieldId((current) => (current === id ? null : current));
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Delete' && event.key !== 'Backspace') return;
      if (stageMode !== 'design' || !selectedFieldId) return;
      const target = event.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) return;
      }
      event.preventDefault();
      removeField(selectedFieldId);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stageMode, selectedFieldId, removeField]);

  const addField = () => {
    const id = `f${Date.now()}`;
    set({ fields: [...fields, newCredentialField(id)] });
    setSelectedFieldId(id);
  };

  const resetFieldPosition = (id: string) => {
    updateField(id, { position: { kind: 'fixed', x: CARD_CENTER.x, y: CARD_CENTER.y } });
  };

  const updateArtworkOptions = useCallback((patch: Record<string, unknown>) => {
    setDraft((current) => ({
      ...current,
      artworkOptions: { ...current.artworkOptions, ...patch },
    }));
  }, []);

  // Drag optional photo overlay on static card artwork.
  const onPhotoDragStart = (event: ReactPointerEvent) => {
    const front = (event.currentTarget as HTMLElement).closest('.cc-front') as HTMLElement | null;
    if (!front) return;
    const rect = front.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const startX = event.clientX;
    const startY = event.clientY;
    const opts = draftRef.current.artworkOptions;
    const ox = typeof opts.x === 'number' ? opts.x : 470;
    const oy = typeof opts.y === 'number' ? opts.y : 190;
    const scaleX = CARD_DESIGN_W / rect.width;
    const scaleY = CARD_DESIGN_H / rect.height;
    const move = (ev: PointerEvent) => {
      const nx = Math.max(0, Math.min(CARD_DESIGN_W, Math.round(ox + (ev.clientX - startX) * scaleX)));
      const ny = Math.max(0, Math.min(CARD_DESIGN_H, Math.round(oy + (ev.clientY - startY) * scaleY)));
      updateArtworkOptions({ x: nx, y: ny });
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  // Drag a field on the freeform card canvas — converts pixel delta to design coords.
  const onCanvasDragStart = (id: string, event: ReactPointerEvent) => {
    const front = (event.currentTarget as HTMLElement).closest('.cc-front') as HTMLElement | null;
    if (!front) return;
    const rect = front.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const base = fieldById(id);
    if (!base || base.position.kind !== 'fixed') return;
    const startX = event.clientX;
    const startY = event.clientY;
    const ox = base.position.x;
    const oy = base.position.y;
    const scaleX = CARD_DESIGN_W / rect.width;
    const scaleY = CARD_DESIGN_H / rect.height;
    const move = (ev: PointerEvent) => {
      const nx = Math.max(-40, Math.min(CARD_DESIGN_W, Math.round(ox + (ev.clientX - startX) * scaleX)));
      const ny = Math.max(-20, Math.min(CARD_DESIGN_H, Math.round(oy + (ev.clientY - startY) * scaleY)));
      updateField(id, { position: { kind: 'fixed', x: nx, y: ny } });
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  // Drag the splitter between the field list and the settings panel.
  const onSplitDown = (event: ReactPointerEvent) => {
    event.preventDefault();
    const startY = event.clientY;
    const startH = listH;
    const move = (ev: PointerEvent) => {
      setListH(Math.max(96, Math.min(560, Math.round(startH + (ev.clientY - startY)))));
    };
    const up = () => {
      document.body.style.cursor = '';
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    document.body.style.cursor = 'row-resize';
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const filteredFields = fields.filter((field) => {
    const q = filterText.trim().toLowerCase();
    return !q || field.label.toLowerCase().includes(q);
  });
  const selectedField = selectedFieldId ? fieldById(selectedFieldId) : undefined;
  const selectedName = selectedField?.id ?? null;
  const staticPhotoActive =
    draft.style === 'card' && isStaticArtwork(draft.artwork) && hasCardPhotoImage(draft.artworkOptions);
  const datePath =
    selectedField?.value.kind === 'issuance' &&
    (selectedField.value.path === 'issued' || selectedField.value.path === 'expires')
      ? selectedField.value.path
      : null;

  const selectSchema = (id: string) => {
    const schema = (schemas.find((entry) => entry.id === id)?.schema ?? null) as Readonly<Record<string, unknown>> | null;
    set({
      schemaSource: 'existing',
      schemaId: id || null,
      existingDataSchema: schema,
      dataFields: dataFieldsFromSchema(schema),
    });
  };

  const styleVariant = draft.styleVariant || defaultVariant(draft.style);
  const styleVariants = STYLE_VARIANTS[draft.style] ?? [];
  const isBadgeStyle = draft.style === 'badge';
  const badgeDoc = isBadgeStyle ? resolveBadgeStudioDoc(draft.badgeOptions, draft.styleVariant, draft.accent) : null;

  const applyStyle = (style: CredentialStyle) => {
    if (style === draft.style) return;
    const variant = defaultVariant(style);
    set({
      style,
      styleVariant: style === 'badge' ? 'studio' : variant,
      badgeOptions: style === 'badge' ? badgeStudioToRecord(defaultBadgeStudioDoc(draft.accent)) : {},
      fields: presetFieldsForStyle(style),
      ...(style === 'badge'
        ? { effect: 'none' as const, effectOptions: {}, spotlight: { on: false, intensity: 1, radius: 280 } }
        : {}),
    });
    setSelectedFieldId(null);
    setBadgeSelectedId(null);
    setBadgeMode('simple');
    if (style === 'badge') setLeftTab('layout');
  };

  const stylePickerEntries = STYLE_PICKER.some((entry) => entry.id === draft.style)
    ? STYLE_PICKER
    : [
        ...STYLE_PICKER,
        ...(STYLE_CATALOG.find((entry) => entry.id === draft.style)
          ? [STYLE_CATALOG.find((entry) => entry.id === draft.style)!]
          : []),
      ];

  return (
    <div
      ref={shell.ref}
      className="dz-shell dz-shell-page"
      style={shell.height ? { height: shell.height } : undefined}
      data-testid="credentials-designer"
    >
      <div className="dz-chrome-bar">
        <div className="dz-tabs" role="tablist" aria-label="Designer section">
          <button
            type="button"
            className="dz-tab"
            role="tab"
            data-on={leftTab === 'layout' ? '1' : '0'}
            onClick={() => setLeftTab('layout')}
          >
            Layout
          </button>
          <button
            type="button"
            className="dz-tab"
            role="tab"
            data-on={leftTab === 'fields' ? '1' : '0'}
            onClick={() => setLeftTab('fields')}
          >
            Fields
          </button>
        </div>
        <div className="dz-tabs dz-style-pills" role="radiogroup" aria-label="Credential style">
          {stylePickerEntries.map((entry) => (
            // Pill group keeps button chrome; role=radio matches radiogroup for a11y.
            // biome-ignore lint/a11y/useSemanticElements: style picker is a visual pill group, not a native radio list
            <button
              key={entry.id}
              type="button"
              className="dz-tab"
              role="radio"
              title={entry.hint}
              aria-checked={draft.style === entry.id}
              data-on={draft.style === entry.id ? '1' : '0'}
              onClick={() => applyStyle(entry.id)}
            >
              {entry.label}
            </button>
          ))}
        </div>
        {shareUrl && (
          <div className="dz-chrome-end">
            <ShareMenu
              shareUrl={shareUrl}
              encode={() =>
                encodeIssuedCredential({ design: draftToDesign(draft), data: testIssuanceData, back: testBackData })
              }
            />
          </div>
        )}
      </div>

      {isBadgeStyle && leftTab === 'layout' && badgeDoc ? (
        <BadgeStudioWorkspace
          doc={badgeDoc}
          mode={badgeMode}
          onModeChange={(mode) => {
            setBadgeMode(mode);
            if (mode === 'simple') setBadgeSelectedId(null);
          }}
          selectedId={badgeSelectedId}
          onSelect={(id) => {
            setBadgeSelectedId(id);
            if (id) setBadgeMode('layers');
          }}
          onChange={(next) => set({ styleVariant: 'studio', badgeOptions: badgeStudioToRecord(next) })}
        />
      ) : (
        <div className="dz-body">
          <aside className="dz-form dz-form-split">
            {leftTab === 'fields' && (
              <div className="dz-fields-pane">
                <div className="dz-form-top dz-form-schema">
                  <div className="dz-form-schema-block">
                    <div className="dz-schema-row">
                      <span className="dz-schema-label">Schema:</span>
                      <div className="dz-schema-combobox">
                        <Combobox
                          options={schemaOptions}
                          value={draft.schemaId ?? ''}
                          onValueChange={selectSchema}
                          placeholder="Select a schema…"
                          emptyText="No schemas yet."
                          testId="designer-schema-combobox"
                        />
                      </div>
                      {onCreateSchema ? (
                        <button
                          type="button"
                          className="dz-schema-create-btn"
                          aria-label="Create schema"
                          title="Create schema"
                          onClick={onCreateSchema}
                          data-testid="designer-schema-create"
                        >
                          <Plus size={16} aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                    {draft.schemaId ? (
                      <div className="dz-data-hint" data-testid="designer-schema-id">
                        ID:{' '}
                        {onOpenSchema ? (
                          <button type="button" className="hover:underline" onClick={() => onOpenSchema(draft.schemaId!)}>
                            <code>{draft.schemaId}</code>
                          </button>
                        ) : (
                          <code>{draft.schemaId}</code>
                        )}
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="dz-fields-body">
                  <div className="dz-fields-head">
                    <span className="dz-fields-l">Fields</span>
                    <span className="dz-fields-count" data-testid="designer-fields-count">
                      {fields.length} {fields.length === 1 ? 'field' : 'fields'}
                    </span>
                  </div>
                  <div className="dz-fields-tools">
                    <div className="dz-fields-filter">
                      <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true">
                        <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5" fill="none" />
                        <path d="M11 11l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                      <input
                        type="text"
                        value={filterText}
                        placeholder="Filter fields"
                        onChange={(event) => setFilterText(event.target.value)}
                      />
                    </div>
                    <button type="button" className="dz-fields-add" title="Add a field" onClick={addField}>
                      <Plus size={18} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="dz-fieldlist" style={{ height: listH }} data-testid="designer-fieldlist">
                    {filteredFields.map((field) => (
                      <FieldListRow
                        key={field.id}
                        field={field}
                        accent={draft.accent}
                        selected={selectedName === field.id}
                        dataSources={dataSources}
                        onSelect={() => setSelectedFieldId(field.id)}
                      />
                    ))}
                  </div>

                  <div className="dz-split" title="Drag to resize" onPointerDown={onSplitDown}>
                    <i />
                  </div>

                  <div className="dz-fieldsettings">
                    <div className="dz-fs-head">
                      <span className="dz-fs-l">Field settings</span>
                      {selectedField && <span className="dz-fs-sel">· {selectedField.label}</span>}
                      <span className="dz-fl-spacer" />
                      {selectedField && (
                        <button
                          type="button"
                          className="dz-fs-del"
                          data-testid="designer-field-delete"
                          onClick={() => removeField(selectedField.id)}
                        >
                          <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true">
                            <path
                              d="M3 4h10M6.5 4V3a1 1 0 011-1h1a1 1 0 011 1v1M5 4l.5 9a1 1 0 001 1h3a1 1 0 001-1L11 4"
                              stroke="currentColor"
                              strokeWidth="1.3"
                              fill="none"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                          Delete
                        </button>
                      )}
                    </div>
                    {selectedField ? (
                      <FieldSettingsPanel
                        key={selectedField.id}
                        field={selectedField}
                        accent={draft.accent}
                        dataSources={dataSources}
                        dataFields={draft.dataFields}
                        dateControl={
                          datePath ? (
                            <SettingRow label="Date value">
                              <input
                                type="date"
                                className="dz-fe-input"
                                value={draft[datePath] ?? ''}
                                onChange={(event) => set({ [datePath]: event.target.value } as Partial<DesignerDraft>)}
                              />
                            </SettingRow>
                          ) : null
                        }
                        onChange={replaceField}
                        onResetPosition={() => resetFieldPosition(selectedField.id)}
                      />
                    ) : (
                      <div className="dz-fs-empty">
                        Select a field above to edit its value, display options and style. The selected field is
                        highlighted on the card and can be dragged to reposition.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {leftTab === 'layout' && (
              <div className="dz-form-top">
                {draft.style !== 'badge' && styleVariants.length > 0 && (
                  <DzSection label="Variant" hint="Look within this style">
                    <select
                      className="dz-style-select"
                      value={styleVariant}
                      onChange={(event) => set({ styleVariant: event.target.value })}
                    >
                      {styleVariants.map((variant) => (
                        <option key={variant.id} value={variant.id}>
                          {variant.label}
                        </option>
                      ))}
                    </select>
                  </DzSection>
                )}

                {draft.style !== 'card' && !isBadgeStyle && (
                  <div className="dz-row" style={{ marginTop: 10 }}>
                    <DzField label="Border">
                      <select value={draft.borderStyle} onChange={(event) => set({ borderStyle: event.target.value })}>
                        {BORDER_CATALOG.map((border) => (
                          <option key={border.id} value={border.id}>
                            {border.label}
                          </option>
                        ))}
                      </select>
                    </DzField>
                    <DzField label="Status badge">
                      <select
                        value={draft.statusHidden ? 'hidden' : 'shown'}
                        onChange={(event) => set({ statusHidden: event.target.value === 'hidden' })}
                      >
                        <option value="shown">Shown</option>
                        <option value="hidden">Hidden</option>
                      </select>
                    </DzField>
                  </div>
                )}

                {draft.style === 'image' && (
                  <div
                    className="dz-fximg"
                    style={{ marginTop: 10 }}
                    // biome-ignore lint/a11y/noNoninteractiveTabindex: focus target for Cmd/Ctrl+V image paste
                    tabIndex={0}
                    title={`Focus here to paste an image (${imagePasteShortcutLabel()})`}
                    onPaste={(event) => handleImagePasteEvent(event, (dataUrl) => set({ styleImage: dataUrl }))}
                  >
                    {draft.styleImage && <img className="dz-fximg-thumb" src={draft.styleImage} alt="" />}
                    <div className="dz-fximg-actions">
                      <ImageUploadButton
                        hasImage={Boolean(draft.styleImage)}
                        onPick={(dataUrl) => set({ styleImage: dataUrl })}
                      />
                      <PasteImageButton onPick={(dataUrl) => set({ styleImage: dataUrl })} />
                      <ImageFxIconButton
                        title="Take photo"
                        onClick={() => {
                          setPhotoTarget('style');
                          setPhotoOpen(true);
                        }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path
                            d="M4 7h3l2-2h6l2 2h3v12H4z"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinejoin="round"
                          />
                          <circle cx="12" cy="13" r="3.2" stroke="currentColor" strokeWidth="1.6" />
                        </svg>
                      </ImageFxIconButton>
                      {draft.styleImage && (
                        <ImageFxIconButton
                          variant="remove"
                          title="Remove image"
                          onClick={() => set({ styleImage: null })}
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <path
                              d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"
                              stroke="currentColor"
                              strokeWidth="1.6"
                              strokeLinecap="round"
                            />
                            <path
                              d="M6 7l1 13h10l1-13"
                              stroke="currentColor"
                              strokeWidth="1.6"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </ImageFxIconButton>
                      )}
                    </div>
                  </div>
                )}

                {draft.style !== 'card' && !isBadgeStyle && (
                  <DzSection label="Color">
                    <SwatchRow value={draft.accent} onChange={(accent) => set({ accent })} />
                  </DzSection>
                )}

                {draft.style === 'card' && (
                  <DzSection label="Artwork" hint="The card's background" collapsible defaultOpen>
                    <div className="dz-thumbs-scroll">
                      <div className="dz-thumbs dz-thumbs-4rows">
                        {ARTWORK_CATALOG.map((artwork) => (
                          <ArtworkThumb
                            key={artwork.id}
                            kind={artwork.id}
                            accent={draft.accent}
                            label={artwork.label}
                            active={draft.artwork === artwork.id}
                            options={
                              isLiveArtwork(artwork.id)
                                ? {
                                    ...liveArtworkDefaultOptions(artwork.id),
                                    ...(draft.artwork === artwork.id ? draft.artworkOptions : {}),
                                  }
                                : isPhotoArtwork(artwork.id)
                                  ? {
                                      ...photoArtworkDefaultOptions(),
                                      ...(draft.artwork === artwork.id ? draft.artworkOptions : {}),
                                    }
                                  : isStaticArtwork(artwork.id)
                                    ? {
                                        ...staticArtworkDefaultOptions(artwork.id),
                                        ...(draft.artwork === artwork.id ? draft.artworkOptions : {}),
                                      }
                                    : undefined
                            }
                            onClick={() => {
                              if (draft.artwork === artwork.id) return;
                              if (isLiveArtwork(artwork.id)) {
                                set({
                                  artwork: artwork.id,
                                  artworkOptions: liveArtworkDefaultOptions(artwork.id),
                                });
                                return;
                              }
                              if (isPhotoArtwork(artwork.id)) {
                                set({
                                  artwork: artwork.id,
                                  artworkOptions: photoArtworkDefaultOptions(),
                                });
                                return;
                              }
                              if (isStaticArtwork(artwork.id)) {
                                set({
                                  artwork: artwork.id,
                                  artworkOptions: staticArtworkDefaultOptions(artwork.id),
                                });
                                return;
                              }
                              set({ artwork: artwork.id, artworkOptions: {} });
                            }}
                          />
                        ))}
                      </div>
                    </div>
                    {isLiveArtwork(draft.artwork) && (
                      <ArtworkOptionsPanel
                        kind={draft.artwork}
                        values={draft.artworkOptions}
                        onChange={(patch) => set({ artworkOptions: { ...draft.artworkOptions, ...patch } })}
                      />
                    )}
                    {isPhotoArtwork(draft.artwork) && (
                      <PhotoArtworkOptionsPanel
                        values={draft.artworkOptions}
                        onChange={(patch) => set({ artworkOptions: { ...draft.artworkOptions, ...patch } })}
                        onTakePhoto={() => {
                          setPhotoTarget('artwork');
                          setPhotoOpen(true);
                        }}
                      />
                    )}
                    {!isLiveArtwork(draft.artwork) &&
                      !isPhotoArtwork(draft.artwork) &&
                      isStaticArtwork(draft.artwork) && (
                        <StaticArtworkOptionsPanel
                          kind={draft.artwork}
                          accent={draft.accent}
                          values={draft.artworkOptions}
                          onChange={(patch) => set({ artworkOptions: { ...draft.artworkOptions, ...patch } })}
                          onAccentChange={(accent) => set({ accent })}
                          onTakePhoto={() => {
                            setPhotoTarget('artwork');
                            setPhotoOpen(true);
                          }}
                        />
                      )}
                  </DzSection>
                )}

                {!isBadgeStyle && (
                  <DzSection label="Animated effect" hint="An optional overlay" collapsible defaultOpen={false}>
                    <div className="dz-thumbs">
                      {EFFECT_CATALOG.map((entry) => (
                        <EffectThumb
                          key={entry.id}
                          kind={entry.id}
                          accent={draft.accent}
                          label={entry.label}
                          hint={entry.hint}
                          active={draft.effect === entry.id}
                          onClick={() => {
                            const newOpts = entry.id === 'none' ? {} : effectDefaults(entry.id);
                            set({ effect: entry.id, effectOptions: newOpts });
                          }}
                        />
                      ))}
                    </div>

                    {draft.effect !== 'none' && EFFECT_SCHEMAS[draft.effect] && (
                      <EffectOptionsPanel
                        kind={draft.effect}
                        accent={draft.accent}
                        values={{ ...effectDefaults(draft.effect), ...draft.effectOptions }}
                        schema={EFFECT_SCHEMAS[draft.effect]}
                        onChange={(patch) => set({ effectOptions: { ...draft.effectOptions, ...patch } })}
                      />
                    )}
                  </DzSection>
                )}

                {!isBadgeStyle && (
                  <DzSection label="Spotlight" hint="Cursor glow on hover" collapsible defaultOpen={false}>
                    <div className="dz-row" style={{ alignItems: 'center' }}>
                      <span className="dz-fe-l">Enabled</span>
                      <button
                        type="button"
                        className="dz-fe-switch"
                        role="switch"
                        aria-checked={draft.spotlight.on !== false}
                        data-on={draft.spotlight.on !== false ? '1' : '0'}
                        onClick={() => set({ spotlight: { ...draft.spotlight, on: draft.spotlight.on === false } })}
                      >
                        <i />
                      </button>
                    </div>
                    {draft.spotlight.on !== false && (
                      <>
                        <div className="dz-fe-row" style={{ marginTop: 8 }}>
                          <span className="dz-fe-l">Intensity</span>
                          <div className="dz-fe-slider-wrap">
                            <input
                              type="range"
                              min={0}
                              max={2}
                              step={0.05}
                              value={draft.spotlight.intensity}
                              onChange={(event) =>
                                set({ spotlight: { ...draft.spotlight, intensity: Number(event.target.value) } })
                              }
                            />
                            <span className="dz-fe-num">{Math.round(draft.spotlight.intensity * 100)}%</span>
                          </div>
                        </div>
                        <div className="dz-fe-row">
                          <span className="dz-fe-l">Radius</span>
                          <div className="dz-fe-slider-wrap">
                            <input
                              type="range"
                              min={120}
                              max={600}
                              step={20}
                              value={draft.spotlight.radius}
                              onChange={(event) =>
                                set({ spotlight: { ...draft.spotlight, radius: Number(event.target.value) } })
                              }
                            />
                            <span className="dz-fe-num">{draft.spotlight.radius}px</span>
                          </div>
                        </div>
                      </>
                    )}
                  </DzSection>
                )}
              </div>
            )}
          </aside>

          <div className="dz-workspace">
            <main className="dz-preview">
              <div className="dz-preview-bar">
                <div className="dz-preview-modes" role="tablist" aria-label="Preview mode">
                  <button
                    type="button"
                    className="dz-preview-mode"
                    role="tab"
                    data-on={isDesignStage ? '1' : '0'}
                    onClick={() => setStageMode('design')}
                  >
                    Design
                  </button>
                  <button
                    type="button"
                    className="dz-preview-mode"
                    role="tab"
                    data-on={!isDesignStage ? '1' : '0'}
                    onClick={() => setStageMode('preview')}
                  >
                    Preview
                  </button>
                </div>
                <button type="button" className="dz-flip-btn" onClick={() => setFlipped((value) => !value)}>
                  <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M3 8a5 5 0 0 1 9-3M13 8a5 5 0 0 1-9 3"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M12 3v2.5h-2.5M4 13v-2.5h2.5"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  {flipped ? 'Show front' : 'Show back'}
                </button>
              </div>
              <div className="dz-preview-stage">
                <CredentialCard
                  cred={preview}
                  holder={previewHolder}
                  flipped={flipped}
                  onExpand={() => undefined}
                  flipStyle="3d"
                  interactive={!isDesignStage}
                  enableEffects={!isDesignStage}
                  designer={
                    isDesignStage && !flipped
                      ? {
                          selectedId: selectedName,
                          onSelect: (name) => {
                            setPhotoSelected(false);
                            setSelectedFieldId(name);
                            setLeftTab('fields');
                          },
                          onDragStart: onCanvasDragStart,
                        }
                      : undefined
                  }
                  photoDesigner={
                    isDesignStage && !flipped && staticPhotoActive
                      ? {
                          selected: photoSelected,
                          onSelect: () => {
                            setSelectedFieldId(null);
                            setPhotoSelected(true);
                          },
                          onDragStart: onPhotoDragStart,
                        }
                      : undefined
                  }
                  onEditBackSection={isDesignStage && flipped ? editBackSection : undefined}
                  onStagePointerDown={
                    isDesignStage && !flipped
                      ? () => {
                          setSelectedFieldId(null);
                          setPhotoSelected(false);
                        }
                      : undefined
                  }
                />
              </div>
              <div className="dz-preview-meta">
                {isDesignStage && flipped
                  ? 'Click any part of the back to edit its data.'
                  : isDesignStage
                  ? staticPhotoActive
                    ? 'Click the photo to select and drag it, or click a field to edit its settings.'
                    : 'Click a field to select it, then drag to position it on the credential.'
                  : 'Move the cursor over the card to preview spotlight and tilt.'}
              </div>
            </main>

            <TestIssuanceDrawer
              open={testDrawerOpen}
              onOpenChange={setTestDrawerOpen}
              panel={testPanel}
              onPanelChange={setTestPanel}
              schema={draft.existingDataSchema}
              schemaId={draft.schemaId}
              schemaValues={testIssuanceData}
              onSchemaChange={setTestIssuanceData}
              back={testBackData}
              onBackChange={setTestBackData}
              onResetBack={() => setTestBackData(previewBackFromDraft(draft))}
            />
          </div>
        </div>
      )}

      <PhotoCaptureModal
        open={photoOpen}
        onClose={() => setPhotoOpen(false)}
        onCapture={(dataUrl) => {
          if (photoTarget === 'artwork') {
            const seed =
              !hasCardPhotoImage(draft.artworkOptions) && isStaticArtwork(draft.artwork)
                ? cardPhotoOverlayDefaultOptions()
                : !hasCardPhotoImage(draft.artworkOptions) && isPhotoArtwork(draft.artwork)
                  ? photoArtworkDefaultOptions()
                  : {};
            set({
              artworkOptions: { ...seed, ...draft.artworkOptions, imageUrl: dataUrl, imageName: 'Camera' },
            });
            setPhotoSelected(true);
            setSelectedFieldId(null);
            return;
          }
          set({ styleImage: dataUrl });
        }}
      />
    </div>
  );
}
