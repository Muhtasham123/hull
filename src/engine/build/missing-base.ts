import { hasCatalogueRepository } from '../catalogue/catalogue-index';
import { shortRepository } from '../commands/docker/image-reference';
import { findClosestWord } from '../dockerfile/closest-word';
import type { StageBase } from './stages';

/** Names that Docker suggests for a base image that does not exist. */
const COMMON_BASES = ['alpine', 'busybox', 'centos', 'debian', 'golang', 'ubuntu', 'fedora'];

/** Docker's words for a FROM that Docker Hub does not have, from 24-dockerfile-errors.md. */
export function describeMissingBase(name: string, base: StageBase & { kind: 'image' }): string {
  const start = `${base.text}: failed to resolve source metadata for ${name}: `;
  if (hasCatalogueRepository(shortRepository(base.reference))) {
    return `${start}${name}: not found`;
  }
  const suggestion = findClosestWord(base.text, COMMON_BASES);
  const end = suggestion === null ? '' : ` (did you mean ${suggestion}?)`;
  return `${start}pull access denied, repository does not exist or may require authorization: server message: insufficient_scope: authorization failed${end}`;
}
