import { findCatalogueImage } from '../../../catalogue/catalogue';
import { containersOfImage } from '../../../state/selectors';
import type { Image, Machine } from '../../../types/machine';
import { readImageReference, shortRepository } from '../image-reference';

/*
 * Which images "docker images" lists. Docker turns the REPOSITORY[:TAG] argument into a
 * "reference" filter, and matches it with Go's path.Match against both "nginx:alpine"
 * and "nginx", so "nginx" lists every tag of nginx.
 */

/** One line of the list: an image with one of its tags, or an image without a tag. */
export interface ImageRow {
  image: Image;
  /** Such as "nginx:alpine", or null for an image without a tag. */
  name: string | null;
}

export interface ImageFilters {
  /** Patterns such as "nginx" or "ngin*". A row matches when it matches any of them. */
  references: string[];
  /** True or false from "--filter dangling=...", or null when it was not given. */
  dangling: boolean | null;
}

export type FilterReading = { kind: 'read'; filters: ImageFilters } | { kind: 'unsupported' };

/** Reads every "--filter" and the optional argument. Filters the simulator lacks say so. */
export function readImageFilters(
  filterTexts: readonly string[],
  argument: string | undefined,
): FilterReading {
  const filters: ImageFilters = { references: [], dangling: null };
  if (argument !== undefined) {
    filters.references.push(argument);
  }
  for (const text of filterTexts) {
    const separator = text.indexOf('=');
    const key = text.slice(0, separator);
    const value = text.slice(separator + 1);
    if (key === 'reference') {
      filters.references.push(value);
    } else if (key === 'dangling' && (value === 'true' || value === 'false')) {
      filters.dangling = value === 'true';
    } else {
      return { kind: 'unsupported' };
    }
  }
  const hasPatternClass = filters.references.some((pattern) => /[[\\]/.test(pattern));
  return hasPatternClass ? { kind: 'unsupported' } : { kind: 'read', filters };
}

/** Every image with each of its tags, and images without a tag once. */
export function listImageRows(machine: Machine): ImageRow[] {
  return Object.values(machine.images).flatMap((image): ImageRow[] => {
    if (image.tags.length === 0) {
      return [{ image, name: null }];
    }
    return [...image.tags].sort().map((name) => ({ image, name }));
  });
}

export function filterImageRows(rows: readonly ImageRow[], filters: ImageFilters): ImageRow[] {
  return rows.filter(
    (row) => matchesDangling(row, filters.dangling) && matchesReferences(row, filters.references),
  );
}

function matchesDangling(row: ImageRow, dangling: boolean | null): boolean {
  if (dangling === null) {
    return true;
  }
  return dangling === (row.name === null);
}

function matchesReferences(row: ImageRow, patterns: readonly string[]): boolean {
  if (patterns.length === 0) {
    return true;
  }
  const { name } = row;
  if (name === null) {
    return false;
  }
  const repository = repositoryOf(name);
  return patterns.some((pattern) => {
    const expression = globToExpression(pattern);
    return expression.test(name) || expression.test(repository);
  });
}

/** Go's path.Match: "*" is any run of characters but "/", "?" is one such character. */
function globToExpression(pattern: string): RegExp {
  const parts = [...pattern].map((character) => {
    if (character === '*') {
      return '[^/]*';
    }
    if (character === '?') {
      return '[^/]';
    }
    return character.replace(/[.+^${}()|]/g, '\\$&');
  });
  return new RegExp(`^${parts.join('')}$`);
}

/** "nginx" from "nginx:alpine", "localhost:5000/app" from "localhost:5000/app:v1". */
export function repositoryOf(name: string): string {
  return name.slice(0, name.lastIndexOf(':'));
}

export function tagOf(name: string): string {
  return name.slice(name.lastIndexOf(':') + 1);
}

export function isImageInUse(machine: Machine, image: Image): boolean {
  return containersOfImage(machine, image.id).length > 0;
}

/**
 * True when the tag came from a pull of this very image, so Docker knows its digest in
 * that repository. A tag made with "docker tag" has no recorded digest.
 */
export function isPulledTag(image: Image, name: string): boolean {
  const reading = readImageReference(name);
  if (reading.kind !== 'name') {
    return false;
  }
  const entry = findCatalogueImage(shortRepository(reading.reference), reading.reference.tag);
  return entry !== null && entry.image.id === image.id;
}
