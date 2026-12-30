import { useSettingsStore } from '@/stores/settings-store';
import type { MotionChoice } from '@/stores/settings-store';

const MOTION_CHOICES: readonly MotionChoice[] = ['system', 'reduced', 'full'];

/**
 * Opens the settings with their button and keeps them in step with the store. The dialog is
 * plain HTML from the page layout, so pages without a shell need no React for it.
 */
export function connectSettings(root: ParentNode): void {
  const dialog = root.querySelector<HTMLDialogElement>('dialog[data-settings]');
  const openButton = root.querySelector<HTMLButtonElement>('[data-open-settings]');
  const fontSize = dialog?.querySelector<HTMLSelectElement>('[name="font-size"]');
  const motion = dialog?.querySelector<HTMLSelectElement>('[name="motion"]');
  if (!dialog || !openButton || !fontSize || !motion) {
    return;
  }
  openButton.hidden = false;
  openButton.addEventListener('click', () => {
    const settings = useSettingsStore.getState();
    fontSize.value = String(settings.terminalFontSize);
    motion.value = settings.motion;
    dialog.showModal();
  });
  fontSize.addEventListener('change', () => {
    useSettingsStore.getState().setTerminalFontSize(Number(fontSize.value));
  });
  motion.addEventListener('change', () => {
    const chosen = MOTION_CHOICES.find((choice) => choice === motion.value);
    useSettingsStore.getState().setMotion(chosen ?? 'system');
  });
}
