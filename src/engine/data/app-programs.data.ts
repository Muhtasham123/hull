import { planAppProgram } from '../app-programs/plan-app-program';
import { answerAppRequest } from '../app-programs/server-answer';
import { endOfAppServer } from '../app-programs/server-end';
import type { EngineData } from './engine-data';

/** The reader of small JavaScript, Python and Go programs: only pages that run one load it. */
export const APP_PROGRAMS_DATA: EngineData['app-programs'] = {
  plan: planAppProgram,
  answer: answerAppRequest,
  end: endOfAppServer,
};
