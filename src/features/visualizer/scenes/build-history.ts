import type { CommandPlan } from '@/engine';
import { endBuild, findBuildProgress } from './build-progress';
import type { BuildProgress } from './build-progress';

/** The part of the workspace that tells how far a build is. */
export interface BuildsOfPlan {
  planNumber: number;
  currentPlan: CommandPlan | null;
  appliedStepCount: number;
}

/** Keeps the last build, so that its picture stays while the student looks at the result. */
export class BuildHistory {
  private plan: BuildsOfPlan = { planNumber: 0, currentPlan: null, appliedStepCount: 0 };
  private earlier: BuildProgress | null = null;

  clear(): void {
    this.plan = { planNumber: 0, currentPlan: null, appliedStepCount: 0 };
    this.earlier = null;
  }

  follow({ planNumber, currentPlan, appliedStepCount }: BuildsOfPlan): void {
    if (planNumber !== this.plan.planNumber) {
      const ended = this.progressAt(this.plan.appliedStepCount);
      this.earlier = ended === null ? this.earlier : endBuild(ended);
    }
    this.plan = { planNumber, currentPlan, appliedStepCount };
  }

  /** The build after so many steps of the plan, or the one before it. */
  shownAt(stepCount: number): BuildProgress | null {
    return this.progressAt(stepCount) ?? this.earlier;
  }

  private progressAt(stepCount: number): BuildProgress | null {
    return findBuildProgress(this.plan.currentPlan?.steps ?? [], stepCount);
  }
}
