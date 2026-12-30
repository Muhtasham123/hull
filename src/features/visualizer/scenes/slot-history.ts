import type { Machine } from '@/engine';
import { NO_SLOTS, updateSlots } from './slots';
import type { Slots } from './slots';

/** The part of the workspace that decides who stands where. */
export interface SnapshotsOfPlan {
  planNumber: number;
  /** The machine before the plan, and then after each step. */
  snapshots: readonly Machine[];
  /** The present machine, which can be newer than the last snapshot. */
  machine: Machine;
  viewedStepIndex: number | null;
}

/**
 * Remembers the places of all objects at every step of a plan, so that looking back shows
 * each object where it stood.
 */
export class SlotHistory {
  private planNumber = 0;
  private atSnapshots: Slots[] = [];
  private present: Slots = NO_SLOTS;

  clear(): void {
    this.planNumber = 0;
    this.atSnapshots = [];
    this.present = NO_SLOTS;
  }

  /** Gives places to what is new. */
  follow({ planNumber, snapshots, machine }: SnapshotsOfPlan): void {
    if (planNumber !== this.planNumber) {
      this.planNumber = planNumber;
      this.atSnapshots = [];
    }
    let latest = this.atSnapshots.at(-1) ?? this.present;
    for (const snapshot of snapshots.slice(this.atSnapshots.length)) {
      latest = updateSlots(latest, snapshot);
      this.atSnapshots.push(latest);
    }
    this.present = updateSlots(latest, machine);
  }

  shownBy({ viewedStepIndex }: Pick<SnapshotsOfPlan, 'viewedStepIndex'>): Slots {
    return viewedStepIndex === null
      ? this.present
      : (this.atSnapshots[viewedStepIndex] ?? this.present);
  }
}
