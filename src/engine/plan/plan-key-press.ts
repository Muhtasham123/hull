import type { Machine } from '../types/machine';
import type { CommandPlan, LiveView } from '../types/plan';
import { planEndLiveView } from './plan-interrupt';

/** A key typed while a program draws its screen. Null when the program ignores the key. */
export function planKeyPress(view: LiveView, key: string, machine: Machine): CommandPlan | null {
  return view.program === 'top' && key === 'q' ? planEndLiveView(view, machine) : null;
}
