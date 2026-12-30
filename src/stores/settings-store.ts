import { z } from 'astro/zod';
import { create } from 'zustand';
import { TERMINAL_FONT_SIZE } from '@/config/terminal-font-size';
import { loadSaved, save } from '@/lib/storage';
import type { SavedFormat } from '@/lib/storage';

/*
 * How the student wants the workspace to behave. Saved in this browser only. Settings that
 * cannot be read are replaced by the defaults, because they are quickly chosen again.
 */

const KEY = 'settings';

const settingsSchema = z.object({
  speed: z.union([z.literal(0.5), z.literal(1), z.literal(2), z.literal('instant')]),
  isStepMode: z.boolean(),
  terminalFontSize: z
    .number()
    .int()
    .min(TERMINAL_FONT_SIZE.smallest)
    .max(TERMINAL_FONT_SIZE.largest),
  motion: z.enum(['system', 'reduced', 'full']),
});

type Settings = z.infer<typeof settingsSchema>;
export type Speed = Settings['speed'];
/** "system" follows the setting of the computer. */
export type MotionChoice = Settings['motion'];

const FORMAT: SavedFormat<Settings> = { version: 1, schema: settingsSchema };
const DEFAULT_SETTINGS: Settings = {
  speed: 1,
  isStepMode: false,
  terminalFontSize: TERMINAL_FONT_SIZE.usual,
  motion: 'system',
};

interface SettingsState extends Settings {
  setSpeed: (speed: Speed) => void;
  /** Step mode waits after every step that has something to explain. */
  setStepMode: (isStepMode: boolean) => void;
  setTerminalFontSize: (terminalFontSize: number) => void;
  setMotion: (motion: MotionChoice) => void;
}

export const useSettingsStore = create<SettingsState>()((set, get) => {
  function change(changed: Partial<Settings>): void {
    set(changed);
    const { speed, isStepMode, terminalFontSize, motion } = get();
    save(KEY, FORMAT, { speed, isStepMode, terminalFontSize, motion });
  }

  const saved = loadSaved(KEY, FORMAT);
  return {
    ...(saved.kind === 'loaded' ? saved.data : DEFAULT_SETTINGS),
    setSpeed: (speed) => {
      change({ speed });
    },
    setStepMode: (isStepMode) => {
      change({ isStepMode });
    },
    setTerminalFontSize: (terminalFontSize) => {
      change({ terminalFontSize });
    },
    setMotion: (motion) => {
      change({ motion });
    },
  };
});
