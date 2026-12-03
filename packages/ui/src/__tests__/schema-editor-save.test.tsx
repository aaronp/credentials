import { GlobalRegistrator } from '@happy-dom/global-registrator';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import type { Schema } from '@credentials/schemas';

beforeAll(() => GlobalRegistrator.register());
afterAll(() => GlobalRegistrator.unregister());

/** Set a controlled input's value the way a user would (React tracks the native setter). */
function typeInto(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  setter.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('SchemaEditor', () => {
  test('saving an edit creates a new schema linked to the original', async () => {
    // setup: an existing schema, rendered in the editor
    const { act } = await import('react');
    const { createRoot } = await import('react-dom/client');
    const { createSchema, verifySchema } = await import('@credentials/schemas');
    const { SchemaEditor } = await import('../index.js');
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const original = await createSchema({
      title: 'Badge',
      type: 'object',
      properties: { name: { type: 'string' } },
      required: ['name'],
    });
    const saved: Schema[] = [];
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(<SchemaEditor defaultValue={original} schemas={[original]} onSave={(s) => saved.push(s)} />);
    });
    const save = () => host.querySelector<HTMLButtonElement>('[data-testid="schema-editor-save"]')!;
    // unchanged schema cannot be saved (it would hash to the same id)
    expect(save().disabled).toBe(true);

    // call our method under test: rename, then save
    await act(async () => typeInto(host.querySelector<HTMLInputElement>('#schema-name')!, 'Staff badge'));
    await act(async () => save().click());

    // a new, valid schema that points back at the original
    expect(saved).toHaveLength(1);
    expect(saved[0]!.id).not.toBe(original.id);
    expect(saved[0]!.previous).toBe(original.id);
    expect(saved[0]!.schema.title).toBe('Staff badge');
    expect(await verifySchema(saved[0]!)).toBe(true);
    await act(async () => root.unmount());
  });
});
