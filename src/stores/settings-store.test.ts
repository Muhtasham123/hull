import type * as SettingsStoreModule from './settings-store';

async function visitSite(): Promise<(typeof SettingsStoreModule)['useSettingsStore']> {
  vi.resetModules();
  return (await import('./settings-store')).useSettingsStore;
}

const DEFAULTS = { speed: 1, isStepMode: false, terminalFontSize: 15, motion: 'system' };

beforeEach(() => {
  localStorage.clear();
});

describe('the settings store', () => {
  it('starts with the usual settings and remembers each change', async () => {
    const first = await visitSite();
    expect(first.getState()).toMatchObject(DEFAULTS);
    first.getState().setSpeed('instant');
    first.getState().setStepMode(true);
    first.getState().setTerminalFontSize(20);
    first.getState().setMotion('reduced');
    expect((await visitSite()).getState()).toMatchObject({
      speed: 'instant',
      isStepMode: true,
      terminalFontSize: 20,
      motion: 'reduced',
    });
  });

  it.each(['nonsense', '{"version":1,"data":{"speed":9}}'])(
    'uses the usual settings in place of damaged ones: %s',
    async (text) => {
      localStorage.setItem('hull:settings', text);
      const store = await visitSite();
      expect(store.getState()).toMatchObject(DEFAULTS);
      store.getState().setSpeed(2);
      expect((await visitSite()).getState().speed).toBe(2);
    },
  );
});
