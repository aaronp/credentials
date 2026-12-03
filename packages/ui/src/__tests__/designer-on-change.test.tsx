import { GlobalRegistrator } from '@happy-dom/global-registrator';
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

beforeAll(() => GlobalRegistrator.register());
afterAll(() => GlobalRegistrator.unregister());

describe('CredentialDesigner', () => {
  test('emits the full design on edit, not on mount', async () => {
    // setup: imports after DOM globals exist; render a blank design with no schemas
    const { act } = await import('react');
    const { createRoot } = await import('react-dom/client');
    const { CredentialDesigner, blankDesign } = await import('../index.js');
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const start = blankDesign();
    const changes: ReturnType<typeof blankDesign>[] = [];
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(<CredentialDesigner defaultValue={start} onChange={(d) => changes.push(d)} schemas={[]} />);
    });
    expect(changes).toHaveLength(0);

    // call our method under test: add a field through the UI
    const add = host.querySelector<HTMLButtonElement>('button[title="Add a field"]');
    await act(async () => add!.click());

    // the host receives the whole design with the new field, schema unchanged
    const last = changes.at(-1)!;
    expect(last.display.fields).toHaveLength(start.display.fields.length + 1);
    expect(last.schemaId).toBeNull();

    // bind the new (selected) field to an issuance source: switch to Dynamic, then pick from the <select>
    const dynamic = [...host.querySelectorAll('button')].find((b) => b.textContent === 'Dynamic');
    await act(async () => dynamic!.click());
    const option = host.querySelector<HTMLOptionElement>('option[value="issuance:holder.name"]');
    const select = option!.closest('select')!;
    await act(async () => {
      select.value = option!.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });

    // the field is stored as an issuance binding, not misread as a schema path
    const added = changes.at(-1)!.display.fields.at(-1)!;
    expect(added.value).toEqual({ kind: 'issuance', path: 'holder.name' });
    await act(async () => root.unmount());
  });
});
