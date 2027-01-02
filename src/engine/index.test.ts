import * as engine from './index';

describe('the public functions of the engine', () => {
  it('are the ones 08-simulator-spec.md, section 13, lists, and nothing else', () => {
    expect(Object.keys(engine).sort()).toEqual([
      'HOST_KERNEL',
      'MissingEngineData',
      'applyEvent',
      'applyEvents',
      'assertMachineIsValid',
      'collectAskedData',
      'createMachine',
      'findDataOfMachine',
      'findEditorTarget',
      'findImageOf',
      'formatBinarySize',
      'formatDecimalSize',
      'getPrompt',
      'getPromptParts',
      'hostPidOf',
      'listChanges',
      'listCommands',
      'listEditableFiles',
      'listExpressFiles',
      'listLastingProcesses',
      'listListeningPorts',
      'measureUsage',
      'planAnswer',
      'planElapsedTime',
      'planFileSave',
      'planInterrupt',
      'planKeyPress',
      'planLine',
      'planWhileAttached',
      'provideEngineData',
      'readEditedFile',
      'readUnfinishedLine',
      'rememberLines',
      'suggestCompletions',
    ]);
  });

  it('play a typed line from a fresh machine to the next prompt', () => {
    const nowMs = Date.UTC(2027, 0, 1);
    let machine = engine.createMachine('index', nowMs);
    const plan = engine.planLine('mkdir notes && cd notes', machine, nowMs);
    for (const step of plan.steps) {
      machine = engine.applyEvents(machine, step.events);
    }

    expect(plan.exitCode).toBe(0);
    expect(engine.getPrompt(machine)).toBe('student@hull:~/notes$ ');
    expect(engine.planElapsedTime(machine, nowMs + 1000)).toEqual([]);
  });
});
