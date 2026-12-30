# 07. Diagrams

All diagrams are written in Mermaid, so they can be edited as text. To see them in VS Code, install `bierner.markdown-mermaid` and open the Markdown preview. GitHub shows them without any setup.

| # | Diagram | Type |
|---|---|---|
| 1 | [Who uses the system](#1-who-uses-the-system) | Context |
| 2 | [Main parts](#2-main-parts) | Architecture |
| 3 | [Layers and allowed imports](#3-layers-and-allowed-imports) | Package |
| 4 | [Inside the simulator](#4-inside-the-simulator) | Component |
| 5 | [What people can do](#5-what-people-can-do) | Use case |
| 6 | [The simulated machine](#6-the-simulated-machine) | Class |
| 7 | [Plans, events and commands](#7-plans-events-and-commands) | Class |
| 8 | [Stores and workspace](#8-stores-and-workspace) | Class |
| 9 | [Lessons and labs](#9-lessons-and-labs) | Class |
| 10 | [Running a command](#10-running-a-command) | Sequence |
| 11 | [docker run, step by step](#11-docker-run-step-by-step) | Sequence |
| 12 | [docker build and the cache](#12-docker-build-and-the-cache) | Activity |
| 13 | [One container talking to another](#13-one-container-talking-to-another) | Sequence |
| 14 | [docker compose up](#14-docker-compose-up) | Sequence |
| 15 | [Opening a lesson](#15-opening-a-lesson) | Sequence |
| 16 | [Container states](#16-container-states) | State |
| 17 | [Playback states](#17-playback-states) | State |
| 18 | [A student's path through a lesson](#18-a-students-path-through-a-lesson) | Activity |
| 19 | [Saved data](#19-saved-data) | Entity relationship |
| 20 | [Pages of the site](#20-pages-of-the-site) | Site map |
| 21 | [How data flows](#21-how-data-flows) | Data flow |
| 22 | [Deployment](#22-deployment) | Deployment |

## 1. Who uses the system

```mermaid
flowchart LR
  student(["Student"])
  teacher(["Teacher"])
  author(["Content author"])
  hull["HULL<br/>static website"]
  storage[("Browser storage<br/>on the student's device")]
  host["Cloudflare Pages"]
  repo["GitHub repository"]

  student -->|"reads, types commands"| hull
  teacher -->|"shares lesson links"| student
  hull <-->|"progress, settings, labs"| storage
  host -->|"serves files"| hull
  author -->|"writes lessons and code"| repo
  repo -->|"builds on every push"| host
```

There is no arrow from HULL to a real Docker or to a server of ours. That is deliberate.

## 2. Main parts

```mermaid
flowchart TB
  subgraph build["Made once, at build time"]
    mdx["Lessons<br/>MDX files"] --> astro["Astro"]
    glossary["Glossary<br/>Markdown files"] --> astro
    astro --> html["HTML and CSS"]
  end

  subgraph browser["In the student's browser"]
    html --> page["Lesson text"]
    subgraph workspace["Workspace, one React application"]
      terminal["Shell<br/>xterm.js"]
      visualizer["Machine view<br/>SVG and Motion"]
      editor["File editor<br/>CodeMirror"]
      lab["Tasks and hints"]
      playback["Playback"]
      store["Stores<br/>Zustand"]
    end
    engine["Simulator<br/>plain TypeScript"]
    saved[("localStorage")]
  end

  page -->|"insert command"| terminal
  terminal -->|"typed line"| store
  store -->|"line and machine"| engine
  engine -->|"plan"| store
  store --> playback
  playback -->|"output"| terminal
  playback -->|"events"| visualizer
  editor -->|"saved files"| store
  store -->|"machine"| lab
  store <--> saved
```

## 3. Layers and allowed imports

```mermaid
flowchart TB
  pages["6. Pages and layouts"]
  content["5. Lessons and labs"]
  features["4. Features<br/>terminal, visualizer, editor, lab, playback"]
  stores["3. Stores"]
  components["2. Shared components"]
  engine["1. Engine"]

  pages --> content
  pages --> features
  pages --> components
  content --> engine
  content --> components
  features --> stores
  features --> components
  features --> engine
  stores --> engine
```

An arrow means "may import". Anything not drawn is forbidden. In particular, nothing points out of the engine or the shared components.

## 4. Inside the simulator

```mermaid
flowchart LR
  line(["Typed line"]) --> tokenizer["Tokenizer"]
  tokenizer --> parser["Shell parser"]
  parser --> planLine["planLine"]
  planLine --> expansion["Expansion<br/>variables, substitution"]
  planLine --> registry["Command registry"]
  registry --> optionParser["Option parser"]
  optionParser --> handlers

  subgraph handlers["Command handlers"]
    docker["docker"]
    compose["docker compose"]
    hostCommands["host shell"]
    inContainer["inside a container"]
    filters["text filters"]
  end

  subgraph knowledge["Knowledge the handlers use"]
    catalogue["Image catalogue"]
    behaviours["Process behaviours"]
    dockerfile["Dockerfile and cache"]
    composeFile["Compose file"]
    files["Simulated files"]
    format["Docker formatting"]
  end

  handlers --> knowledge
  handlers --> planBuilder["PlanBuilder"]
  planBuilder --> applyEvent["applyEvent"]
  planBuilder --> plan(["CommandPlan"])
```

## 5. What people can do

```mermaid
flowchart LR
  student(["Student"])
  teacher(["Teacher"])
  author(["Content author"])

  subgraph learning["Learning"]
    browse(["Browse the curriculum"])
    read(["Read a lesson"])
    insert(["Insert a command from the text"])
    search(["Search"])
  end

  subgraph practising["Practising"]
    run(["Run a command"])
    watch(["Watch the machine"])
    stepThrough(["Go step by step"])
    inspect(["Inspect an object"])
    edit(["Edit a file"])
    solve(["Solve a lab"])
    hint(["Ask for a hint"])
    reset(["Reset a lab"])
    play(["Use the playground"])
  end

  subgraph keeping["Keeping progress"]
    resume(["Continue where I stopped"])
    export(["Export or import progress"])
    settings(["Change speed and motion"])
  end

  subgraph authoring["Authoring"]
    write(["Write a lesson and lab"])
    check(["Check that a lab can be solved"])
  end

  student --- browse & read & search
  student --- run & solve & play & edit
  student --- resume & export & settings
  teacher --- browse
  teacher --- read
  author --- write

  read -.->|"may lead to"| insert
  insert -.->|"leads to"| run
  run -.->|"includes"| watch
  watch -.->|"may use"| stepThrough
  watch -.->|"may use"| inspect
  solve -.->|"includes"| run
  solve -.->|"may use"| hint
  solve -.->|"may use"| reset
  write -.->|"includes"| check
```

| Use case | Starts with | Ends with | If something goes wrong |
|---|---|---|---|
| Run a command | Enter at the prompt | Output printed, machine updated, prompt returned | Docker's error text with an optional hint |
| Solve a lab | Opening a lesson with a lab | All tasks ticked and saved | Hints, or a reset |
| Go step by step | Turning on step mode | Last step shown | Ctrl+C leaves at the current step |
| Continue where I stopped | Home page | The last lesson with its machine restored | If saved data is damaged, a fresh start with a notice |

## 6. The simulated machine

```mermaid
classDiagram
  direction LR

  class Machine {
    +string seed
    +number eventCount
    +FileTree hostFiles
  }
  class Image {
    +string id
    +string[] tags
    +number contentSizeBytes
    +number diskUsageBytes
    +number createdAtMs
    +BehaviourId behaviourId
  }
  class ImageLayer {
    +string digest
    +string createdBy
    +number sizeBytes
    +boolean isMetadataOnly
  }
  class ImageConfig {
    +string[] entrypoint
    +string[] cmd
    +string workingDir
    +string user
    +string[] exposedPorts
  }
  class Healthcheck {
    +string[] test
    +number intervalMs
    +number retries
  }
  class Container {
    +string id
    +string name
    +string imageId
    +ContainerStatus status
    +HealthStatus health
    +number exitCode
    +RestartPolicy restartPolicy
    +FileTree writableLayer
  }
  class PublishedPort {
    +number hostPort
    +number containerPort
    +string protocol
  }
  class Mount {
    <<union>>
    volume
    bind
    tmpfs
  }
  class NetworkEndpoint {
    +string networkId
    +string ipAddress
    +string[] aliases
  }
  class ResourceLimits {
    +number memoryBytes
    +number cpus
    +number pids
  }
  class Network {
    +string id
    +string name
    +string driver
    +string subnet
    +boolean isInternal
  }
  class Volume {
    +string name
    +FileTree files
  }
  class Registry {
    +string host
    +boolean requiresLogin
    +boolean isLoggedIn
  }
  class BuildCacheEntry {
    +string key
    +number lastUsedAtMs
  }
  class ShellSession {
    <<union>>
    host
    container
  }

  Machine "1" *-- "*" Image
  Machine "1" *-- "*" Container
  Machine "1" *-- "3..*" Network
  Machine "1" *-- "*" Volume
  Machine "1" *-- "1..*" Registry
  Machine "1" *-- "*" BuildCacheEntry
  Machine "1" *-- "1..*" ShellSession
  Image "1" *-- "1..*" ImageLayer
  Image "1" *-- "1" ImageConfig
  ImageConfig "1" *-- "0..1" Healthcheck
  Container "*" --> "1" Image : runs
  Container "1" *-- "*" PublishedPort
  Container "1" *-- "*" Mount
  Container "1" *-- "*" NetworkEndpoint
  Container "1" *-- "1" ResourceLimits
  NetworkEndpoint "*" --> "1" Network : plugs into
  Mount "*" --> "0..1" Volume : uses
  Registry "1" o-- "*" Image : holds
  BuildCacheEntry "1" *-- "1" ImageLayer
```

## 7. Plans, events and commands

```mermaid
classDiagram
  class CommandDefinition {
    +string[] path
    +string summary
    +string usage
    +OptionDefinition[] options
    +plan(input, context) CommandPlan
  }
  class CommandContext {
    +Machine machine
    +number nowMs
    +string stdin
  }
  class ParsedCommand {
    +string[] arguments
    +Record options
  }
  class PlanBuilder {
    -ExecutionStep[] steps
    -Machine workingMachine
    +machine Machine
    +addStep(input) void
    +succeed(attachment) CommandPlan
    +fail(message, exitCode, hint) CommandPlan
  }
  class CommandPlan {
    +ExecutionStep[] steps
    +number exitCode
    +Attachment attachment
  }
  class ExecutionStep {
    +string title
    +string narration
    +number durationMs
  }
  class OutputLine {
    +string stream
    +string text
    +OutputTone tone
    +string replaceKey
  }
  class MachineEvent {
    <<union>>
    +string type
  }
  class StateEvent {
    <<union>>
    changes the machine
  }
  class TraceEvent {
    <<union>>
    only shown
  }
  class Attachment {
    <<union>>
    foreground-container
    following-logs
    question
    live-view
  }

  CommandDefinition ..> ParsedCommand : reads
  CommandDefinition ..> CommandContext : reads
  CommandDefinition ..> PlanBuilder : uses
  PlanBuilder ..> CommandPlan : creates
  CommandPlan "1" *-- "*" ExecutionStep
  CommandPlan "1" *-- "0..1" Attachment
  ExecutionStep "1" *-- "*" MachineEvent
  ExecutionStep "1" *-- "*" OutputLine
  MachineEvent <|-- StateEvent
  MachineEvent <|-- TraceEvent
```

## 8. Stores and workspace

```mermaid
classDiagram
  class WorkspaceStore {
    +string labId
    +Machine machine
    +CommandPlan currentPlan
    +Machine[] snapshots
    +number appliedStepCount
    +number viewedStepIndex
    +PlaybackStatus playbackStatus
    +submitLine(line) void
    +applyNextStep() void
    +interrupt() void
    +viewStep(index) void
    +resetLab() void
  }
  class SettingsStore {
    +Speed speed
    +boolean isStepMode
    +number terminalFontSize
    +MotionChoice motion
  }
  class ProgressStore {
    +Record lessons
    +string lastLessonId
    +SaveProblem saveProblem
    +openLesson(lessonId) void
    +markTasksDone(lessonId, taskIds, allTaskIds) void
    +clearTasks(lessonId) void
    +startAgain() void
  }
  class Storage {
    +loadSaved(key, format) LoadResult
    +save(key, format, data) boolean
    +removeSaved(key) void
    +listSavedKeys(start) string[]
  }
  class Workspace {
    <<component>>
  }
  class TerminalPanel {
    <<component>>
  }
  class Visualizer {
    <<component>>
  }
  class EditorPanel {
    <<component>>
  }
  class LabPanel {
    <<component>>
  }
  class PlaybackBar {
    <<component>>
  }

  Workspace *-- TerminalPanel
  Workspace *-- Visualizer
  Workspace *-- PlaybackBar
  Workspace *-- EditorPanel
  Workspace *-- LabPanel
  TerminalPanel ..> WorkspaceStore
  Visualizer ..> WorkspaceStore
  EditorPanel ..> WorkspaceStore
  PlaybackBar ..> WorkspaceStore
  PlaybackBar ..> SettingsStore
  LabPanel ..> WorkspaceStore
  LabPanel ..> ProgressStore
  WorkspaceStore ..> Storage
  SettingsStore ..> Storage
  ProgressStore ..> Storage
```

## 9. Lessons and labs

```mermaid
classDiagram
  class ModuleInfo {
    +ModuleId id
    +string title
    +string summary
  }
  class Lesson {
    +string id
    +string title
    +string summary
    +number order
    +number minutes
    +string level
    +SceneId scene
    +string labId
    +string[] commands
  }
  class GlossaryTerm {
    +string term
    +string definition
  }
  class LabDefinition {
    +string id
    +string title
    +string[] solution
    +createStartingMachine(nowMs) Machine
  }
  class LabTask {
    +string id
    +string instruction
    +string[] hints
    +isDone(progress) boolean
  }
  class LabProgress {
    +Machine machine
    +Machine startingMachine
    +CommandRecord[] history
  }

  ModuleInfo "1" o-- "1..*" Lesson
  Lesson "1" --> "0..1" LabDefinition : practises with
  Lesson "*" ..> "*" GlossaryTerm : mentions
  LabDefinition "1" *-- "1..5" LabTask
  LabTask ..> LabProgress : checks
```

## 10. Running a command

```mermaid
sequenceDiagram
  actor Student
  participant Shell
  participant Store as Workspace store
  participant Engine
  participant View as Machine view
  participant Lab

  Student->>Shell: types a line, presses Enter
  Shell->>Store: submitLine(line)
  Store->>Engine: planElapsedTime(machine, now)
  Engine-->>Store: events that are due
  Store->>Engine: planLine(line, machine, now)
  Engine-->>Store: plan with steps
  Note over Store: prompt is locked

  loop each step
    Store->>View: events of this step
    View->>View: play motions
    Store->>Store: apply events, save snapshot
    Store->>Shell: output of this step
    Store->>Lab: new machine
    Lab-->>Student: ticks finished tasks
    opt step mode
      Student->>Store: Next
    end
  end

  alt plan has an attachment
    Note over Store: attached until Ctrl+C
    Student->>Shell: Ctrl+C
    Shell->>Store: interrupt()
    Store->>Engine: planInterrupt(attachment, machine, now)
    Engine-->>Store: plan that stops it
  end

  Store->>Shell: show prompt
```

## 11. docker run, step by step

The parts below are simulated. This is also what the student sees.

```mermaid
sequenceDiagram
  participant CLI as docker CLI
  participant Daemon as Docker daemon
  participant Hub as Registry
  participant Runtime as containerd and runc
  participant Kernel as Linux kernel

  CLI->>Daemon: create container from nginx:alpine
  Daemon->>Daemon: is the image here?
  alt image is missing
    Daemon->>Hub: ask for the manifest
    Hub-->>Daemon: list of layers
    loop each missing layer
      Hub-->>Daemon: compressed layer
      Daemon->>Daemon: unpack layer
    end
  end
  alt name is already used
    Daemon-->>CLI: Conflict, exit code 125
  else name is free
    Daemon->>Daemon: create container and writable layer
    CLI->>Daemon: start container
    Daemon->>Daemon: connect network, open host port
    alt host port is taken
      Daemon-->>CLI: port is already allocated, exit code 125
      Note over Daemon: container stays in Created state
    else host port is free
      Daemon->>Runtime: start the process
      Runtime->>Kernel: namespaces, cgroups, stacked layers
      Kernel-->>Runtime: process is running
      Runtime-->>Daemon: started
      Daemon-->>CLI: container ID
    end
  end
```

## 12. docker build and the cache

```mermaid
flowchart TB
  start(["docker build -t app ."]) --> readFile{"Dockerfile valid?"}
  readFile -->|"no"| parseError["Print parse error<br/>exit code 1"]
  readFile -->|"yes"| context["Send files to the daemon<br/>without .dockerignore matches"]
  context --> next{"Another instruction?"}
  next -->|"yes"| key["Work out the cache key:<br/>parent key, instruction, copied files"]
  key --> parentHit{"All earlier steps<br/>were cached?"}
  parentHit -->|"no"| execute
  parentHit -->|"yes"| hit{"Key in cache?"}
  hit -->|"yes"| cached["Reuse layer<br/>print CACHED"]
  hit -->|"no"| execute["Run the instruction"]
  execute --> worked{"Succeeded?"}
  worked -->|"no"| buildError["Print failing line<br/>exit code 1"]
  worked -->|"yes"| storeLayer["Save layer in cache"]
  cached --> next
  storeLayer --> next
  next -->|"no"| export["Create image from the last stage"]
  export --> tag["Move the tag to the new image"]
  tag --> done(["Exit code 0"])
```

## 13. One container talking to another

```mermaid
sequenceDiagram
  participant Web as Container web
  participant DNS as Docker's name service
  participant Net as Network appnet
  participant Cache as Container cache

  Web->>DNS: where is "cache"?
  alt both are on the same user-made network
    DNS-->>Web: 172.18.0.2
    Web->>Net: packet for 172.18.0.2
    Net->>Cache: deliver
    Cache-->>Web: reply
  else no shared network, or the default bridge
    DNS-->>Web: no such name
    Note over Web: ping: bad address 'cache'
  end
```

## 14. docker compose up

```mermaid
sequenceDiagram
  participant CLI as docker compose
  participant File as compose.yaml
  participant Daemon as Docker daemon

  CLI->>File: read and fill in variables
  alt file is not valid
    CLI-->>CLI: print validation error, exit code 1
  else file is valid
    CLI->>CLI: compare with what is running
    CLI->>Daemon: create network shop_default
    CLI->>Daemon: create volume shop_cache-data
    CLI->>Daemon: pull or build missing images
    CLI->>Daemon: start cache
    loop until healthy
      Daemon->>Daemon: run health check
    end
    CLI->>Daemon: start web, which depends on cache
    CLI-->>CLI: print summary
  end
```

## 15. Opening a lesson

```mermaid
sequenceDiagram
  actor Student
  participant Browser
  participant Host as Cloudflare Pages
  participant Workspace
  participant Saved as localStorage

  Student->>Browser: opens /learn/containers/ports
  Browser->>Host: page
  Host-->>Browser: HTML with the full lesson text
  Note over Browser: the lesson can be read now
  Browser->>Host: workspace code
  Host-->>Browser: JavaScript
  Browser->>Workspace: start with labId
  Workspace->>Host: code of this lab only
  Host-->>Workspace: lab definition
  Workspace->>Saved: saved machine for this lab?
  alt valid saved machine
    Saved-->>Workspace: machine and history
  else none or damaged
    Workspace->>Workspace: createStartingMachine()
  end
  Workspace-->>Student: prompt is ready
```

## 16. Container states

```mermaid
stateDiagram-v2
  [*] --> created: docker create
  created --> running: docker start
  running --> paused: docker pause
  paused --> running: docker unpause
  running --> exited: process ends or docker stop
  running --> exited: docker kill, code 137
  running --> restarting: process ends and policy says restart
  restarting --> running: next try
  restarting --> exited: no tries left
  exited --> running: docker start
  created --> [*]: docker rm
  exited --> [*]: docker rm
  running --> [*]: docker rm -f
```

`docker run` is `create` followed by `start`. With `--rm`, a container is removed as soon as it exits. The status `dead` exists in Docker for failed removals; the simulator has the word but never produces it.

## 17. Playback states

```mermaid
stateDiagram-v2
  [*] --> idle
  idle --> playing: Enter
  playing --> playing: step finished, more to come
  playing --> paused: pause, or step mode
  paused --> playing: continue, or next step
  playing --> attached: last step done, command still running
  playing --> idle: last step done
  playing --> idle: Ctrl+C
  paused --> idle: Ctrl+C
  attached --> playing: Ctrl+C starts the stopping plan
  attached --> idle: container ended by itself
```

Looking back through steps is not a state. It only changes which snapshot is drawn, and is possible in every state except `playing`.

## 18. A student's path through a lesson

```mermaid
flowchart TB
  open(["Open a lesson"]) --> read["Read the problem and the idea"]
  read --> tryIt["Insert or type a command"]
  tryIt --> watch["Watch what happens"]
  watch --> clear{"Clear?"}
  clear -->|"no"| replay["Replay in step mode"]
  replay --> watch
  clear -->|"yes"| more{"More theory?"}
  more -->|"yes"| read
  more -->|"no"| lab["Start the lab"]
  lab --> attempt["Try a task"]
  attempt --> done{"Task ticked?"}
  done -->|"no"| stuck{"Stuck?"}
  stuck -->|"no"| attempt
  stuck -->|"yes"| hint["Open the next hint"]
  hint --> attempt
  done -->|"yes"| allDone{"All tasks done?"}
  allDone -->|"no"| attempt
  allDone -->|"yes"| save["Lesson marked complete"]
  save --> local["Try it on a real computer"]
  local --> next(["Next lesson"])
```

## 19. Saved data

There is no database. This is what the browser keeps.

```mermaid
erDiagram
  PROGRESS ||--o{ LESSON_PROGRESS : contains
  LESSON_PROGRESS }o--|| LESSON : "is about"
  LESSON |o--o| LAB : "practises with"
  LAB ||--o| SAVED_LAB : "may have"
  SAVED_LAB ||--|| MACHINE : stores
  SAVED_LAB ||--o{ HISTORY_LINE : stores

  PROGRESS {
    number version
    string lastLessonId
  }
  LESSON_PROGRESS {
    string lessonId PK
    number completedAtMs
    string doneTaskIds
  }
  LESSON {
    string id PK
    string labId FK
  }
  LAB {
    string id PK
  }
  SAVED_LAB {
    string labId PK
    number version
  }
  MACHINE {
    string seed
    number eventCount
  }
  HISTORY_LINE {
    number position
    string line
  }
  SETTINGS {
    number version
    string speed
    boolean isStepMode
    number terminalFontSize
    string motion
  }
```

`LESSON` and `LAB` are files of the site. The rest is in `localStorage`.

## 20. Pages of the site

```mermaid
flowchart TB
  home["Home<br/>/"]
  curriculum["Curriculum<br/>/curriculum"]
  lesson["Lesson<br/>/learn/module/lesson"]
  playground["Playground<br/>/playground"]
  commands["Command reference<br/>/commands"]
  glossary["Glossary<br/>/glossary"]
  about["About and legal<br/>/about"]

  home -->|"Start"| lesson
  home -->|"Continue"| lesson
  home --> curriculum
  home --> playground
  curriculum --> lesson
  lesson -->|"Previous, next"| lesson
  lesson --> glossary
  lesson --> commands
  commands -->|"Taught in"| lesson
  playground --> commands
  home --> about
```

## 21. How data flows

```mermaid
flowchart LR
  input["Typed line"] --> planning["Plan the line"]
  machine[("Machine")] --> planning
  files["Edited files"] -->|"file events"| machine
  planning --> steps["Steps"]
  steps -->|"events"| reducer["applyEvent"]
  reducer --> machine
  steps -->|"output"| screen["Shell text"]
  steps -->|"events"| cues["cuesForEvent"]
  machine --> scene["buildScene"]
  cues --> picture["Moving picture"]
  scene --> picture
  steps -->|"narration"| caption["Explanation line"]
  machine --> checks["Task checks"]
  checks --> progress[("Progress")]
```

The machine has one way in, through `applyEvent`. Everything on screen is worked out from the machine and the current step.

## 22. Deployment

```mermaid
flowchart LR
  subgraph computer["Developer's computer"]
    code["VS Code with Claude Code"]
    localChecks["npm run verify"]
  end
  subgraph github["GitHub"]
    repository["Repository"]
    actions["Automatic checks"]
  end
  subgraph cloudflare["Cloudflare"]
    builder["Build<br/>npm run build"]
    preview["Preview address<br/>per branch"]
    production["Live site"]
  end
  visitor(["Student's browser"])

  code --> localChecks -->|"push"| repository
  repository --> actions
  repository --> builder
  builder -->|"other branches"| preview
  builder -->|"main"| production
  production -->|"static files over HTTPS"| visitor
```
