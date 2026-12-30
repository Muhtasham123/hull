import { useSettingsStore } from '@/stores/settings-store';
import { connectSettings } from './connect-settings';

function find<Kind extends HTMLElement>(selector: string): Kind {
  const element = document.querySelector<Kind>(selector);
  if (element === null) {
    throw new Error(`There is no ${selector}.`);
  }
  return element;
}

function choose(name: string, value: string): void {
  const select = find<HTMLSelectElement>(`[name="${name}"]`);
  select.value = value;
  select.dispatchEvent(new Event('change'));
}

beforeEach(() => {
  document.body.innerHTML = `
    <button data-open-settings hidden>Settings</button>
    <dialog data-settings>
      <select name="font-size"><option>13</option><option>15</option><option>22</option></select>
      <select name="motion">
        <option value="system"></option><option value="reduced"></option><option value="full"></option>
      </select>
    </dialog>`;
  // jsdom has the element, but not its methods.
  find<HTMLDialogElement>('dialog').showModal = vi.fn();
  useSettingsStore.setState({ terminalFontSize: 22, motion: 'reduced' });
  connectSettings(document);
});

describe('connectSettings', () => {
  it('shows the button, and opens with the current choices', () => {
    const button = find<HTMLButtonElement>('[data-open-settings]');
    expect(button).toBeVisible();
    button.click();
    expect(find<HTMLSelectElement>('[name="font-size"]').value).toBe('22');
    expect(find<HTMLSelectElement>('[name="motion"]').value).toBe('reduced');
  });

  it('changes the settings at once', () => {
    choose('font-size', '13');
    choose('motion', 'full');
    expect(useSettingsStore.getState()).toMatchObject({ terminalFontSize: 13, motion: 'full' });
  });
});
