import { findRecordedBlock } from '../../../../tests/real-output';
import { DockerSession } from '../../testing/docker-session';
import { RecordedIds } from '../../testing/recorded-ids';

const INSPECT = '10-inspect.md';
const IMAGES = '07-images.md';
const CONTAINERS = '08-containers.md';
const FLAGS = '06-help-and-flags.md';
const BASICS = '01-images-containers-volumes-networks.md';
/** 10-inspect.md was recorded on the evening of 28 December 2026. */
const RECORDING_MS = Date.UTC(2026, 11, 28, 17, 10, 0);
const ZERO_TIME = '0001-01-01T00:00:00Z';

/** Fields the simulator leaves out, as real-output/README.md allows. */
const LEFT_OUT = new Set(['ConsoleSize', 'ImageManifestDescriptor', 'Metadata']);
const TIMES = new Set(['Created', 'StartedAt', 'FinishedAt']);
/** Values that real Docker makes up on each run, as the simulator does too. */
const MADE_UP = new Set([
  'SandboxID',
  'SandboxKey',
  'EndpointID',
  'MacAddress',
  'Gateway',
  'IPAddress',
  'NetworkID',
]);

/**
 * Makes a recorded and a simulated inspect comparable: drops the fields the simulator
 * leaves out, replaces made-up values by what kind they are, and drops the "::" port
 * bindings that only the IPv6 engine of the recording has.
 */
function comparable(value: unknown, key = ''): unknown {
  if (Array.isArray(value)) {
    return value
      .filter((item: unknown) => !(isRecord(item) && item['HostIp'] === '::'))
      .map((item: unknown) => comparable(item));
  }
  if (isRecord(value)) {
    const result: Record<string, unknown> = {};
    for (const [name, inner] of Object.entries(value)) {
      if (!LEFT_OUT.has(name)) {
        result[name] = comparable(inner, name);
      }
    }
    return result;
  }
  if (TIMES.has(key) && value !== ZERO_TIME) {
    return 'a time';
  }
  if (key === 'Pid' && value !== 0) {
    return 'a process ID';
  }
  if (MADE_UP.has(key) && value !== '') {
    return 'a made-up value';
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asComparableJson(lines: readonly string[]): string {
  return JSON.stringify(comparable(JSON.parse(lines.join('\n'))), null, 4);
}

class Recording {
  readonly session = new DockerSession({ nowMs: RECORDING_MS, terminalColumns: 160 });
  readonly ids = new RecordedIds();

  constructor() {
    for (const image of ['alpine', 'nginx:alpine', 'ubuntu', 'redis:alpine', 'hello-world']) {
      this.session.run(`docker pull ${image}`);
    }
  }

  /** Runs a line that prints a container ID, and learns which recorded ID it stands for. */
  start(command: string): void {
    this.ids.learnFrom(
      this.session.run(command).lines.join('\n'),
      findRecordedBlock(INSPECT, command).lines.join('\n'),
    );
    this.session.wait(1000);
  }

  /** Learns the ID of a container that never printed it, from its recorded inspect. */
  learnIdOf(name: string, recordedCommand: string): void {
    const recorded = findRecordedBlock(INSPECT, recordedCommand).lines.join('\n');
    this.ids.learnFrom(
      this.session.run(`docker inspect --format '{{.Id}}' ${name}`).lines.join('\n'),
      recorded.match(/"Id": "([0-9a-f]{64})"/)?.[1] ?? '',
    );
  }

  run(command: string) {
    const result = this.session.run(command);
    return { ...result, lines: result.lines.map((line) => this.ids.apply(line)) };
  }

  /** Compares JSON output with the recording, after making both comparable. */
  expectJson(command: string, fileName = INSPECT): void {
    const recorded = findRecordedBlock(fileName, command);
    const result = this.run(command);
    expect({ command, json: asComparableJson(result.lines), exitCode: result.exitCode }).toEqual({
      command,
      json: asComparableJson(recorded.lines),
      exitCode: recorded.exitCode,
    });
  }

  /** Compares the output line for line, and the exit code. */
  expectSame(command: string, fileName = INSPECT): void {
    const recorded = findRecordedBlock(fileName, command);
    const result = this.run(command);
    expect({ command, lines: result.lines, exitCode: result.exitCode }).toEqual({
      command,
      lines: recorded.lines,
      exitCode: recorded.exitCode,
    });
  }
}

function startedRecording(): Recording {
  const recording = new Recording();
  recording.start('docker run -d --name web -p 8080:80 nginx:alpine');
  recording.start('docker run -d --name plain nginx:alpine');
  return recording;
}

describe('docker inspect of a container', () => {
  it('prints the recorded JSON of a running container, with and without ports', () => {
    const recording = startedRecording();
    recording.expectJson('docker inspect plain');
    // Recorded through "| head -3" after web stopped and started again; --format=json
    // prints a single line anyway.
    recording.run('docker stop web');
    recording.run('docker start web');
    const recorded = findRecordedBlock(INSPECT, 'docker inspect --format=json web | head -3');
    expect(asComparableJson(recording.run('docker inspect --format=json web').lines)).toBe(
      asComparableJson(recorded.lines),
    );
  });

  it('follows the container through pause, create, exit and stop', () => {
    const recording = startedRecording();
    recording.run('docker pause plain');
    recording.expectJson("docker inspect --format '{{json .State}}' plain");
    recording.run('docker unpause plain');
    recording.start('docker create --name made alpine');
    recording.expectJson('docker inspect made');
    recording.expectSame('docker run --name done alpine echo hi');
    recording.learnIdOf('done', 'docker inspect done');
    recording.expectJson('docker inspect done');
    recording.run("docker run --name fail alpine sh -c 'exit 3'");
    recording.expectJson("docker inspect --format '{{json .State}}' fail");
    recording.run('docker stop web');
    recording.expectJson('docker inspect web');
    recording.run('docker start web');
    recording.expectJson("docker inspect --format '{{json .NetworkSettings}}' made");
    recording.expectJson("docker inspect --format '{{json .NetworkSettings}}' done");
    // Started again, web keeps the time it stopped.
    recording.expectJson("docker inspect --format ''  web");
  });

  it('shows the options of docker run where Docker keeps them', () => {
    const recording = new Recording();
    // The recorded container also had -e PATH=/x, which hid sleep from it. Here a shell
    // that waits stands in for sleep, whose restart policy is not simulated yet.
    recording.session.run(
      'docker run -dit --name opts -e A=1 -u nobody -w /tmp -m 64m --cpus 0.5 ' +
        '--restart on-failure:3 --label team=blue --hostname box ' +
        '-p 127.0.0.1:9090:80/tcp -p 5353:53/udp alpine',
    );
    const recorded = JSON.parse(findRecordedBlock(INSPECT, 'docker inspect opts').lines.join('\n'));
    const simulated = JSON.parse(recording.run('docker inspect opts').lines.join('\n'));
    const pick = (data: {
      HostConfig: Record<string, unknown>;
      Config: Record<string, unknown>;
    }) => ({
      ports: data.HostConfig['PortBindings'],
      restart: data.HostConfig['RestartPolicy'],
      memory: [
        data.HostConfig['Memory'],
        data.HostConfig['MemorySwap'],
        data.HostConfig['NanoCpus'],
      ],
      user: data.Config['User'],
      exposed: data.Config['ExposedPorts'],
      workingDir: data.Config['WorkingDir'],
      labels: data.Config['Labels'],
      hostname: data.Config['Hostname'],
    });

    expect(pick(simulated[0])).toEqual(pick(recorded[0]));
    expect(simulated[0].Config.Env).toEqual([
      'A=1',
      'PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin',
    ]);
  });

  it('puts the variables of -e first, as Docker does', () => {
    const recording = new Recording();
    recording.start('docker run -d --name envone -e A=1 nginx:alpine');
    recording.expectSame("docker inspect --format '{{json .Config.Env}}' envone");
    recording.expectSame('docker exec envone env');
  });

  it('keeps -i, -t, --rm, -P and the published addresses as typed', () => {
    const recording = new Recording();
    recording.start('docker run -dit --name sh1 alpine');
    recording.expectJson("docker inspect --format '{{json .Config}}' sh1");
    recording.start('docker run -d -i --name ionly alpine');
    recording.expectJson("docker inspect --format '{{json .Config}}' ionly");
    recording.start('docker run -d --rm --name gone alpine sleep 1000');
    recording.expectSame(
      "docker inspect --format '{{.HostConfig.AutoRemove}} {{json .HostConfig.RestartPolicy}}' gone",
    );
    recording.start('docker run -d --name zero -p 0.0.0.0:8181:80 nginx:alpine');
    recording.expectSame(
      "docker inspect --format '{{json .HostConfig.PortBindings}} {{json .NetworkSettings.Ports}}' zero",
    );
    recording.start('docker run -d --name pall -P nginx:alpine');
    const pall =
      "docker inspect --format '{{json .HostConfig.PortBindings}} {{.HostConfig.PublishAllPorts}} {{json .NetworkSettings.Ports}}' pall";
    // The recording also has a binding on "::", which the simulated host has no IPv6 for.
    expect(findRecordedBlock(INSPECT, pall).lines[0]).toContain(
      '{} true {"80/tcp":[{"HostIp":"0.0.0.0","HostPort":"32768"},',
    );
    expect(recording.run(pall).lines).toEqual([
      '{} true {"80/tcp":[{"HostIp":"0.0.0.0","HostPort":"32768"}]}',
    ]);
  });

  it('prints the recorded JSON of Ubuntu and Redis containers', () => {
    const recording = new Recording();
    recording.start('docker run -d --name ub ubuntu sleep 1000');
    recording.expectJson('docker inspect ub');
    recording.start('docker run -d --name rd redis:alpine');
    recording.expectJson('docker inspect rd');
  });
});

describe('docker inspect --format', () => {
  it('prints fields of each object, one line each', () => {
    const recording = startedRecording();
    recording.expectSame("docker inspect --format '{{.Name}}' web plain");
    recording.expectSame("docker inspect --format '{{.Name}}' web nope plain");
    recording.expectSame("docker inspect --format '{{json .State.Health}}' web");
    recording.expectSame("docker inspect --format '{{.State.Health}}' web");
  });

  it('prints Go values as Go does', () => {
    const recording = new Recording();
    recording.start('docker run -d --name envone -e A=1 nginx:alpine');
    recording.expectSame("docker inspect --format '{{.HostConfig.RestartPolicy}}' envone");
    recording.expectSame(
      "docker inspect --format '{{.Config.Labels}} {{.Config.Volumes}} {{.HostConfig.Binds}} {{.HostConfig.PidsLimit}} {{.Args}}' envone",
    );
    recording.start('docker run -d --name pids --pids-limit 50 alpine sleep 1000');
    recording.expectSame(
      "docker inspect --format '{{.HostConfig.PidsLimit}} {{json .HostConfig.PidsLimit}}' pids",
    );
    recording.expectSame("docker inspect --format '{{.Config.ExposedPorts}}' nginx:alpine", IMAGES);
    recording.expectSame(
      "docker inspect --format '{{.Config.Cmd}} {{.Config.Entrypoint}} {{.Config.Volumes}} {{.Config.ExposedPorts}}' redis:alpine",
    );
    recording.expectSame("docker inspect -f '{{.Config.Cmd}}' ubuntu");
  });

  it('prints the State struct with its fields in order', () => {
    const recording = new Recording();
    recording.start('docker run -d --name envone -e A=1 nginx:alpine');
    const [line = ''] = recording.run("docker inspect --format '{{.State}}' envone").lines;
    const [recorded = ''] = findRecordedBlock(
      INSPECT,
      "docker inspect --format '{{.State}}' envone",
    ).lines;
    const withoutValues = (text: string) =>
      text.replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, 'TIME').replace(/ \d+ 0 /, ' PID 0 ');

    expect(withoutValues(line)).toBe(withoutValues(recorded));
  });

  it('prints the recorded error for a field the object does not have', () => {
    const recording = startedRecording();
    recording.expectSame("docker inspect --format '{{.Nope}}' web");
    recording.expectSame("docker inspect --format '{{.State.Nope}}' web");
    recording.expectSame("docker inspect --format 'x {{.State.Nope}}' web");
    recording.expectSame("docker inspect --format '{{.Nope}}' alpine");
    recording.expectSame(
      "docker inspect --format '{{.NetworkSettings.IPAddress}}' web",
      CONTAINERS,
    );
  });

  it('prints the process IDs of a created, an exited and a running container', () => {
    const recording = startedRecording();
    recording.start('docker create --name made alpine');
    recording.run('docker run --name done alpine echo hi');
    const result = recording.run(
      "docker container inspect --format '{{.State.Pid}} {{.State.Status}}' made done web",
    );

    expect(result.lines.map((line) => line.replace(/^[1-9]\d* /, 'PID '))).toEqual([
      '0 created',
      '0 exited',
      'PID running',
    ]);
  });
});

describe('docker inspect of an image', () => {
  const loop =
    'for i in hello-world alpine alpine:3.24 nginx:alpine nginx redis:alpine redis busybox ubuntu ubuntu:24.04 postgres postgres:17-alpine; do echo "=== $i"; docker image inspect "$i"; done';

  /** The recorded JSON of each catalogue image, from the loop in 07-images.md. */
  function recordedImages(): Map<string, string[]> {
    const images = new Map<string, string[]>();
    let name = '';
    for (const line of findRecordedBlock(IMAGES, loop).lines) {
      if (line.startsWith('=== ')) {
        name = line.slice('=== '.length);
        images.set(name, []);
      } else {
        images.get(name)?.push(line);
      }
    }
    return images;
  }

  it('prints the recorded JSON of every catalogue image', () => {
    for (const [name, lines] of recordedImages()) {
      const session = new DockerSession({ nowMs: RECORDING_MS, terminalColumns: 160 });
      session.run(`docker pull ${name}`);
      const result = session.run(`docker image inspect ${name}`);

      expect({ name, json: asComparableJson(result.lines) }).toEqual({
        name,
        json: asComparableJson(lines),
      });
    }
  });

  it('answers plain docker inspect and --type image the same way', () => {
    const recording = new Recording();
    recording.expectJson('docker inspect alpine', IMAGES);
    recording.expectJson('docker inspect --type image alpine', IMAGES);
    recording.expectSame(
      "docker inspect --format '{{json .Config.ExposedPorts}}' nginx:alpine",
      IMAGES,
    );
    recording.expectSame("docker inspect --format '{{.Id}} {{.Created}} {{.Size}}' alpine", IMAGES);
    recording.expectSame("docker inspect --format '{{json .Config}}' alpine", IMAGES);
    recording.expectSame("docker inspect --format '{{json .RootFS}}' alpine", IMAGES);
  });

  it('lists every name of an image that has two', () => {
    const recording = new Recording();
    recording.run('docker tag alpine myalpine');
    recording.expectJson('docker image inspect alpine');
    recording.expectSame(
      "docker image inspect --format '{{json .RepoTags}} {{json .RepoDigests}}' myalpine",
    );
    recording.expectSame("docker inspect --format '{{.Id}}' alpine myalpine");
    recording.expectSame("docker inspect --format '{{.Id}}' alpine:3.24");
  });

  it('prints the recorded JSON of more images', () => {
    const recording = new Recording();
    recording.session.run('docker pull busybox');
    recording.expectJson('docker image inspect redis:alpine');
    recording.expectJson('docker image inspect busybox');
    recording.expectJson('docker image inspect ubuntu');
  });
});

describe('docker inspect errors', () => {
  it('prints Docker words for names that are not there', () => {
    const recording = startedRecording();
    recording.expectSame('docker inspect nope', IMAGES);
    recording.expectSame('docker image inspect nope', IMAGES);
    recording.expectSame('docker container inspect nope', CONTAINERS);
    recording.expectSame('docker container inspect alpine', CONTAINERS);
    recording.expectSame('docker inspect --type container alpine', IMAGES);
    recording.expectSame('docker inspect --type image web');
    recording.expectSame('docker image inspect web');
    recording.expectSame('docker inspect nope', BASICS);
  });

  it('prints the JSON it found before the error for the rest', () => {
    const recording = startedRecording();
    const result = recording.run('docker inspect web nope');

    expect(result.lines.at(-1)).toBe('error: no such object: nope');
    expect(result.exitCode).toBe(1);
  });

  it('checks the type and the number of names', () => {
    const recording = new Recording();
    recording.expectSame('docker inspect --type nope x', FLAGS);
    recording.expectSame('docker inspect', FLAGS);
  });

  it.each([
    '{{.Nope.Deeper}}',
    '{{.HostConfig.LogConfig.Nope}}',
    '{{.Config.Labels.Nope}}',
    '{{.NetworkSettings.Networks.foo.IPAddress}}',
    '{{json .Config.Labels.Nope}}',
  ])('says what is missing for %s', (template) => {
    const recording = new Recording();
    recording.run('docker pull alpine');
    recording.run('docker create --name tpl alpine sleep 1');
    recording.expectSame(`docker inspect --format '${template}' tpl`, INSPECT);
  });

  it('says what it does not support yet', () => {
    const recording = startedRecording();
    for (const line of [
      'docker inspect -s web',
      'docker inspect --type volume web',
      'docker inspect bridge',
      "docker inspect --format '{{.Nope}}' web plain",
      "docker inspect --format '{{.Config}}' web",
      'docker image inspect --platform linux/arm64 alpine',
    ]) {
      expect(recording.run(line).lines[0]).toMatch(/^This simulator does not support/);
    }
  });

  it('leaves the machine as it was', () => {
    const recording = startedRecording();
    const before = recording.session.machine;
    recording.run('docker inspect web');

    expect(recording.session.machine.containers).toEqual(before.containers);
  });
});
