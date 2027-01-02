/** What a question of Docker takes as yes: only "y" and "Y". "yes" is a no. */
export function isYes(answer: string): boolean {
  return answer.trim().toLowerCase() === 'y';
}
