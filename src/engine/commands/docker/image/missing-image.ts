import { CATALOGUE_INDEX, hasCatalogueRepository } from '../../../catalogue/catalogue-index';
import { isWellKnownImage } from '../../../catalogue/well-known-images';
import { PlanBuilder } from '../../../plan/plan-builder';
import type { Machine } from '../../../types/machine';
import type { CommandPlan } from '../../../types/plan';
import type { ImageReference } from '../image-reference';
import { fullName, shortName, shortRepository } from '../image-reference';

/*
 * What to say about an image that the simulated Docker Hub does not have. Docker's own error
 * is only true for a name that does not exist on the real Docker Hub either.
 */

/** Our own message for a real image or tag that the simulator does not have. */
export function planImageNotSimulated(machine: Machine, reference: ImageReference): CommandPlan {
  const message = `This simulator does not have the image \`${shortName(reference)}\`.`;
  return new PlanBuilder(machine).fail(message, 1, describeWhatIsHere(reference));
}

export function isRealButNotSimulated(reference: ImageReference): boolean {
  return isWellKnownImage(shortRepository(reference), reference.tag);
}

function describeWhatIsHere(reference: ImageReference): string {
  const repository = shortRepository(reference);
  const tags = CATALOGUE_INDEX.filter((entry) => entry.repository === repository).map(
    ({ tag }) => tag,
  );
  if (tags.length > 0) {
    return `of ${repository} it has these tags: ${tags.join(', ')}.`;
  }
  const repositories = new Set(CATALOGUE_INDEX.map((entry) => entry.repository));
  return `it has these images: ${[...repositories].sort().join(', ')}.`;
}

/** Docker's message. The texts are copied from docs/real-output/07-images.md. */
export function describeMissingImage(reference: ImageReference): string {
  const repository = shortRepository(reference);
  if (hasCatalogueRepository(repository)) {
    const name = fullName(reference);
    return `failed to resolve reference "${name}": ${name}: not found`;
  }
  return `pull access denied for ${repository}, repository does not exist or may require 'docker login'`;
}
