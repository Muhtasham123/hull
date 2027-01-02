import type { BuildScript, Vertex } from './vertex';

/** No command plays longer than 8 seconds (08-simulator-spec.md, "Durations"). */
const LONGEST_BUILD_MS = 7600;

/** Makes the RUN steps of a long build shorter, and when that is not enough, every step. */
export function fitDurations(script: BuildScript): BuildScript {
  const flexible = sumDurations(script.vertices.filter(({ canBeShortened }) => canBeShortened));
  const fixed = sumDurations(script.vertices) - flexible;
  if (fixed + flexible <= LONGEST_BUILD_MS) {
    return script;
  }
  const room = LONGEST_BUILD_MS - fixed;
  const isRoomLeft = room >= flexible / 10 && flexible > 0;
  const factor = isRoomLeft ? room / flexible : LONGEST_BUILD_MS / (fixed + flexible);
  const vertices = script.vertices.map((vertex) =>
    vertex.canBeShortened || !isRoomLeft ? shorten(vertex, factor) : vertex,
  );
  return { ...script, vertices };
}

function sumDurations(vertices: readonly Vertex[]): number {
  return vertices.reduce((total, { durationMs }) => total + durationMs, 0);
}

function shorten(vertex: Vertex, factor: number): Vertex {
  return {
    ...vertex,
    durationMs: Math.floor(vertex.durationMs * factor),
    log: vertex.log.map((line) => ({ ...line, afterMs: line.afterMs * factor })),
    details: vertex.details.map((detail) => ({
      ...detail,
      durationMs: detail.durationMs * factor,
    })),
  };
}
