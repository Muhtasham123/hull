/**
 * Real Docker made random IDs; the simulator makes its own. To compare output with a
 * recording, each simulated ID is swapped for the recorded one it stands for.
 */
export class RecordedIds {
  private readonly pairs = new Map<string, string>();

  /** Learns the pairs from a line both printed, such as the ID after "docker run -d". */
  learnFrom(simulatedLine: string, recordedLine: string): void {
    const simulated = simulatedLine.match(/[0-9a-f]{64}/g) ?? [];
    const recorded = recordedLine.match(/[0-9a-f]{64}/g) ?? [];
    simulated.forEach((id, index) => {
      const match = recorded[index];
      if (match !== undefined) {
        this.pairs.set(id, match);
      }
    });
  }

  apply(text: string): string {
    let result = text;
    for (const [simulated, recorded] of this.pairs) {
      result = result
        .replaceAll(simulated, recorded)
        .replaceAll(simulated.slice(0, 12), recorded.slice(0, 12));
    }
    return result;
  }
}
