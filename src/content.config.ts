import { glob } from 'astro/loaders';
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { MODULE_IDS } from './config/modules';

const SCENE_IDS = [
  'overview',
  'layers',
  'build',
  'network',
  'storage',
  'registry',
  'compose',
  'kernel',
  'swarm',
] as const;

/** Turns "03-containers/04-ports.mdx" into "containers/ports", so reordering keeps links working. */
function createLessonId({ entry }: { entry: string }): string {
  return entry.replace(/\.mdx$/, '').replace(/(^|\/)\d+-/g, '$1');
}

const lessons = defineCollection({
  loader: glob({
    base: './src/content/lessons',
    pattern: '**/*.mdx',
    generateId: createLessonId,
  }),
  schema: z.object({
    title: z.string().max(60),
    summary: z.string().max(160),
    module: z.enum(MODULE_IDS),
    order: z.number().int().positive(),
    minutes: z.number().int().min(3).max(30),
    level: z.enum(['beginner', 'intermediate', 'advanced']),
    scene: z.enum(SCENE_IDS),
    labId: z.string().nullable(),
    commands: z.array(z.string()),
  }),
});

const glossary = defineCollection({
  loader: glob({ base: './src/content/glossary', pattern: '*.md' }),
  schema: z.object({
    term: z.string(),
    // One or two whole sentences.
    definition: z.string().min(20).max(200).endsWith('.'),
  }),
});

export const collections = { lessons, glossary };
